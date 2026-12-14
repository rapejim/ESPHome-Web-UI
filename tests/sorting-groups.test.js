"use strict";
// ESPHome sorting groups and weights (web_server version 3): defaults taken
// from the YAML, editor changes winning over them, and no change for version 2.
const test = require("node:test");
const assert = require("node:assert/strict");
const { setupDom } = require("./fixtures/dom.js");

const document = setupDom();
// linkedom's <select> has a read-only value: select the matching option instead.
Object.defineProperty(Object.getPrototypeOf(document.createElement("select")), "value", {
  configurable: true,
  get() { return this.querySelector("option[selected]")?.value ?? this.querySelector("option")?.value ?? ""; },
  set(value) { for (const option of this.querySelectorAll("option")) option.toggleAttribute("selected", option.value === value); },
});
const { DASHBOARD_CONFIG, mergeDashboardConfig, getDashboardEntityConfig, serializeDashboardConfig, sortingGroupList, withSortingGroups } = require("../web/src/dashboard-config.js");
const { ESPHomeClient } = require("../web/src/esphome-client.js");
const { DashboardEditor } = require("../web/src/dashboard-editor.js");
const { createDevServer } = require("../scripts/dev-server.js");

const known = new Map([["Riego", 20], ["Salón", 10]]);
const entity = (id, attributes = {}) => ({ id, domain: id.split("/")[0], name: id.split("/")[1], attributes });
const temp = entity("sensor/Temp", { sorting_group: "Salón", sorting_weight: 3 });
const valve = entity("valve/Riego", { sorting_group: "Riego", sorting_weight: 1 });

test("an ESPHome group's weight is its order among all groups", () => {
  const groups = sortingGroupList(DASHBOARD_CONFIG, known);
  assert.deepEqual(groups.map((g) => [g.id, g.title, g.order, g.weight]), [["sg:Salón", "Salón", 10, 10], ["sg:Riego", "Riego", 20, 20]]);
  // Equal orders sort by title.
  assert.deepEqual(sortingGroupList(DASHBOARD_CONFIG, new Map([["Beta", 10], ["Alfa", 10]])).map((g) => g.name), ["Alfa", "Beta"]);
  // A group only named by an entity takes ESPHome's default weight (50).
  assert.deepEqual(sortingGroupList(DASHBOARD_CONFIG, new Map([["Zeta", 60], ["Solo", undefined], ["Alfa", 40]])).map((g) => g.name), ["Alfa", "Solo", "Zeta"]);
});

test("without editor changes, entities take the YAML group and weight", () => {
  const config = withSortingGroups(DASHBOARD_CONFIG, known);
  const shown = getDashboardEntityConfig(temp, config);
  assert.deepEqual([shown.group.id, shown.group.title, shown.group.order, shown.order], ["sg:Salón", "Salón", 10, 3]);
  assert.equal(getDashboardEntityConfig(valve, config).group.order, 20);
});

test("a version 2 configuration (no sorting groups) is unchanged", () => {
  const plain = entity("sensor/Temp");
  const before = getDashboardEntityConfig(plain, DASHBOARD_CONFIG);
  const after = getDashboardEntityConfig(plain, withSortingGroups(DASHBOARD_CONFIG, new Map()));
  assert.deepEqual([after.group.id, after.order], [before.group.id, before.order]);
  assert.deepEqual(serializeDashboardConfig(withSortingGroups(DASHBOARD_CONFIG, new Map()), [plain]), {});
});

test("editor changes win over the YAML: group title and order, entity group and order", () => {
  const saved = { sortingGroups: { "Riego": { title: "Jardín", order: 5 } }, entities: { "sensor/Temp": { g: "sg:Riego", o: 7 }, "valve/Riego": { g: "controls" } } };
  const config = withSortingGroups(mergeDashboardConfig(DASHBOARD_CONFIG, saved), known);
  const riego = config.esphomeGroups.find((g) => g.name === "Riego");
  assert.deepEqual([riego.title, riego.order, riego.weight], ["Jardín", 5, 20]);
  const shown = getDashboardEntityConfig(temp, config);
  assert.deepEqual([shown.group.id, shown.group.title, shown.order], ["sg:Riego", "Jardín", 7]);
  assert.equal(getDashboardEntityConfig(valve, config).group.id, "controls");
  // Saved again unchanged, and a reset ({}) goes back to the YAML.
  assert.deepEqual(serializeDashboardConfig(config, [temp, valve]), saved);
  const reset = withSortingGroups(mergeDashboardConfig(DASHBOARD_CONFIG, {}), known);
  assert.equal(getDashboardEntityConfig(temp, reset).group.title, "Salón");
});

test("saved sorting group changes are validated and empty ones dropped", () => {
  const merged = mergeDashboardConfig(DASHBOARD_CONFIG, { sortingGroups: { A: { title: "  ", order: "x" }, B: { title: "B" }, C: { order: 5000 }, D: null, E: [] } });
  assert.deepEqual(merged.sortingGroups, { C: { order: 999 } });
  assert.deepEqual(mergeDashboardConfig(DASHBOARD_CONFIG, { sortingGroups: [1] }).sortingGroups, {});
});

test("the client reports sorting_group events", () => {
  let source;
  class FakeEventSource { constructor() { source = this; this.listeners = new Map(); } addEventListener(type, callback) { this.listeners.set(type, callback); } close() {} }
  const client = new ESPHomeClient({ EventSourceClass: FakeEventSource, setIntervalFn: () => 1, clearIntervalFn: () => {} });
  const groups = [], errors = [];
  client.on("sortingGroup", (group) => groups.push(group));
  client.on("protocolError", (error) => errors.push(error));
  client.connect();
  const send = (data) => source.listeners.get("sorting_group")({ data });
  send('{"name":"Salón","sorting_weight":10}');
  send('{"name":""}');
  send("{bad");
  assert.deepEqual(groups, [{ name: "Salón", sorting_weight: 10 }]);
  assert.equal(errors.length, 1);
});

test("the editor lists ESPHome groups, offers them to every entity and saves only changes", () => {
  const previews = [];
  const editor = new DashboardEditor();
  document.body.append(editor);
  const sensor = { ...temp, attributes: temp.attributes };
  const plain = entity("switch/Enchufe");
  editor.setData(withSortingGroups(DASHBOARD_CONFIG, known), [sensor, plain], async () => {}, (config) => previews.push(config), false, true);
  const cards = [...editor.querySelectorAll(".editor-group.esphome")];
  assert.equal(cards.length, 2);
  const [title, order] = cards[1].querySelectorAll("input");
  assert.equal(title.getAttribute("placeholder"), "Riego");
  assert.equal(title.value, "");
  assert.equal(order.value, "20", "filled with the YAML weight");
  // Every entity can be placed in an ESPHome group; its YAML group is chosen.
  const choices = (id) => [...editor.querySelector(`[aria-label="Grupo"] input[name="group-${id}"]`).closest("[role=radiogroup]").querySelectorAll("input")];
  assert.ok(choices("switch/Enchufe").some((input) => input.value === "sg:Riego"));
  assert.equal(choices("sensor/Temp").find((input) => input.checked).value, "sg:Salón");
  title.value = "Jardín";
  title.dispatchEvent(new globalThis.window.Event("input", { bubbles: true }));
  order.value = "5";
  order.dispatchEvent(new globalThis.window.Event("input", { bubbles: true }));
  assert.deepEqual(previews.at(-1), { sortingGroups: { Riego: { title: "Jardín", order: 5 } } });
  order.value = "20";
  order.dispatchEvent(new globalThis.window.Event("input", { bubbles: true }));
  assert.deepEqual(previews.at(-1), { sortingGroups: { Riego: { title: "Jardín" } } }, "the YAML weight is not saved");
  order.value = "";
  order.dispatchEvent(new globalThis.window.Event("input", { bubbles: true }));
  title.value = "";
  title.dispatchEvent(new globalThis.window.Event("input", { bubbles: true }));
  assert.deepEqual(previews.at(-1), {});
});

test("the dev server sends sorting groups and weights only in version 3 mode", async () => {
  const events = async (options) => {
    const server = createDevServer({ frozen: true, ...options });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const controller = new AbortController();
    try {
      const response = await fetch(`http://127.0.0.1:${server.address().port}/events`, { signal: controller.signal });
      const reader = response.body.getReader();
      let text = "";
      while (!text.includes("water_heater/Termo")) text += new TextDecoder().decode((await reader.read()).value);
      return text;
    } finally {
      controller.abort();
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
  };
  const v3 = await events({ v3: true });
  assert.match(v3, /event: sorting_group\ndata: {"name":"Riego","sorting_weight":20}/);
  assert.match(v3, /"name_id":"sensor\/Temperatura salón".*"sorting_weight":1,"sorting_group":"Salón"/);
  const v2 = await events({});
  assert.doesNotMatch(v2, /sorting_/);
});

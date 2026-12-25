"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { setupDom, fire } = require("./fixtures/dom.js");

const document = setupDom();
globalThis.innerWidth = 800;
globalThis.innerHeight = 600;
const { copyText } = require("../web/src/clipboard.js");
const { createContextMenu, menuItem, menuSection } = require("../web/src/context-menu.js");
const { createInlineTexts } = require("../web/src/inline-text.js");
const { DASHBOARD_CONFIG, configBytes, getDashboardEntityConfig, mergeDashboardConfig, serializeDashboardConfig } = require("../web/src/dashboard-config.js");
const { DashboardEditor } = require("../web/src/dashboard-editor.js");
const { h } = require("../web/src/dom.js");

const wifi = { id: "sensor/WiFi", name: "WiFi", domain: "sensor", attributes: { entity_category: "diagnostic" } };

test("fixed groups can be renamed and reordered, and only the changes are saved", () => {
  const saved = { sortingGroups: { "#diagnostic": { title: "Sistema", order: 5 }, "#config": { title: "Configuración" }, "#other": {} } };
  const config = mergeDashboardConfig(DASHBOARD_CONFIG, saved);
  const { group } = getDashboardEntityConfig(wifi, config);
  assert.deepEqual([group.id, group.title, group.order], ["diagnostic", "Sistema", 5]);
  assert.deepEqual(serializeDashboardConfig(config, [wifi]), { sortingGroups: { "#diagnostic": { title: "Sistema", order: 5 } } });
  const original = getDashboardEntityConfig(wifi, DASHBOARD_CONFIG).group;
  assert.deepEqual([original.title, original.order], ["Diagnóstico", 40]);
});

test("a YAML group called like a fixed one is a different group", () => {
  const config = mergeDashboardConfig(DASHBOARD_CONFIG, { sortingGroups: { diagnostic: { title: "Otro" } } });
  assert.equal(getDashboardEntityConfig(wifi, config).group.title, "Diagnóstico");
});

test("the size of a configuration is measured in bytes, not characters", () => {
  assert.equal(configBytes({ a: "ñ" }), 10);
});

test("the editor offers the fixed groups in use, with their name and order", () => {
  const editor = new DashboardEditor(), previews = [];
  document.body.append(editor);
  editor.setData(DASHBOARD_CONFIG, [wifi], async () => {}, (config) => previews.push(config));
  const cards = [...editor.querySelectorAll(".editor-group.esphome")];
  assert.equal(cards.length, 1);
  const [title, order] = cards[0].querySelectorAll("input");
  assert.equal(title.getAttribute("placeholder"), "Diagnóstico");
  assert.equal(order.value, "40");
  title.value = "Sistema";
  fire(title, "input");
  assert.deepEqual(previews.at(-1).sortingGroups, { "#diagnostic": { title: "Sistema" } });
  // The groups offered to the entity take the new name.
  assert.ok([...editor.querySelectorAll(".editor-entity-group span")].some((item) => item.textContent === "Sistema"));
});

function inlineText(text) {
  const saved = [], heading = h("h3", null, text.value), root = h("div", null, heading);
  document.body.append(root);
  const texts = createInlineTexts(() => {});
  texts.set(heading, { max: 32, label: "Nombre", save: (value) => saved.push(value), ...text });
  const [pencil, restore] = root.querySelectorAll(".inline-tool");
  const type = (value) => { fire(pencil, "click"); root.querySelector("input").value = value; };
  return { saved, heading, root, texts, pencil, restore, type, submit: () => fire(root.querySelector("form"), "submit") };
}

test("a text is saved on confirm, not on cancel, and an empty name is ignored", () => {
  const t = inlineText({ value: "Consumo", base: "Consumo" });
  assert.equal(t.restore.hidden, true);
  t.type(" Energía ");
  assert.equal(t.texts.editing, true);
  t.submit();
  assert.deepEqual(t.saved, ["Energía"]);
  assert.equal(t.texts.editing, false);
  t.type("Otro");
  fire(t.root.querySelector(".inline-no"), "click");
  t.type("Otro");
  fire(t.root.querySelector("input"), "keydown", { key: "Escape" });
  t.type("  ");
  t.submit();
  assert.deepEqual(t.saved, ["Energía"]);
  // A tile that leaves the page takes its half-edited text with it.
  t.type("Otro");
  t.root.remove();
  assert.equal(t.texts.editing, false);
});

test("a changed text can be restored and a description can be emptied", () => {
  const name = inlineText({ value: "Energía", base: "Consumo" });
  assert.equal(name.restore.hidden, false);
  assert.match(name.restore.getAttribute("aria-label"), /Consumo/);
  fire(name.restore, "click");
  assert.deepEqual(name.saved, ["Consumo"]);
  const description = inlineText({ value: "Contador", optional: true });
  assert.equal(description.restore.hidden, true, "there is no default description");
  description.type("");
  description.submit();
  assert.deepEqual(description.saved, [""]);
  // Leaving the edit mode takes the buttons away and keeps the element.
  description.texts.set(description.heading, null);
  assert.equal(description.heading.parentElement, description.root);
  assert.equal(description.root.querySelectorAll("button").length, 0);
});

test("the menu moves with the keyboard and gives the focus back", () => {
  const origin = h("button", null, "…"), root = h("div", null, origin), chosen = [];
  document.body.append(root);
  const menu = createContextMenu(root);
  menu.open("Luz", 10, 10, origin, [menuItem("Uno", () => chosen.push(1)), menuItem("Dos", () => chosen.push(2), true)]);
  const el = root.querySelector("[role=menu]"), [one, two] = el.querySelectorAll("button");
  const key = (name) => fire(el, "keydown", { key: name });
  assert.equal(document.activeElement, one);
  assert.equal(two.getAttribute("role"), "menuitemradio");
  assert.equal(two.getAttribute("aria-checked"), "true");
  key("ArrowUp");
  assert.equal(document.activeElement, two);
  key("ArrowDown");
  assert.equal(document.activeElement, one);
  key("End");
  assert.equal(document.activeElement, two);
  key("Escape");
  assert.equal(root.querySelector("[role=menu]"), null);
  // Sections take single and nested items, and have a name only if given.
  menu.open("Luz", 10, 10, origin, [menuSection(null, [[menuItem("Uno"), menuItem("Dos")], [], menuItem("Tres")]), menuSection("Tamaño", menuItem("Auto", null, true), true)]);
  const [plain, sizes] = root.querySelectorAll("[role=group]");
  assert.equal(plain.textContent, "UnoDosTres");
  assert.equal(plain.getAttribute("aria-label"), null);
  assert.equal(sizes.getAttribute("aria-label"), "Tamaño");
  assert.equal(sizes.querySelectorAll("button").length, 1);
  fire(root.querySelector("[role=menu]"), "keydown", { key: "Escape" });
  assert.equal(document.activeElement, origin);
});

test("text is copied with a hidden field when there is no clipboard API", async () => {
  let selected = null;
  Object.getPrototypeOf(document.createElement("textarea")).select = function select() { selected = this.value; };
  document.execCommand = (command) => command === "copy";
  globalThis.isSecureContext = false;
  assert.equal(await copyText("22.4 °C"), true);
  assert.equal(selected, "22.4 °C");
  assert.equal(document.querySelector(".copy-field"), null);
  document.execCommand = () => { throw new Error("blocked"); };
  assert.equal(await copyText("x"), false);
  delete globalThis.isSecureContext;
});

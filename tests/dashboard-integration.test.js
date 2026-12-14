"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { ESPHomeEntityRegistry } = require("../web/src/entity-registry.js");
const { DASHBOARD_CONFIG, mergeDashboardConfig, getDashboardEntityConfig, serializeDashboardConfig } = require("../web/src/dashboard-config.js");

const { setupDom } = require("./fixtures/dom.js");
const document = setupDom();
const element = (tag = "div") => document.createElement(tag);

function loadApplication({ AdapterClass = class {} } = {}) {
  // The app module extends HTMLElement and registers custom elements, so it is
  // loaded once with minimal browser globals; collaborators are replaced
  // through its static hooks.
  const { ESPHomeWebUI } = require("../web/src/poc-app.js");
  const { createDefaultESPHomeComponentRegistry, DEFAULT_CARDS } = require("../web/src/component-registry.js");
  const componentCalls = new Map();
  // Domain components are replaced by counters; "*" keeps the real generic tile.
  const cards = { "*": DEFAULT_CARDS["*"] };
  for (const [domain, [, , loadDetails]] of Object.entries(DEFAULT_CARDS)) {
    if (domain === "*") continue;
    componentCalls.set(domain, { creates: 0, updates: 0, disposals: 0 });
    cards[domain] = [
      (entity) => {
        componentCalls.get(domain).creates++;
        const card = element("article");
        card.entityId = entity.id;
        return card;
      },
      (card, entity) => {
        componentCalls.get(domain).updates++;
        card.lastEntity = entity;
      },
      loadDetails,
    ];
  }
  ESPHomeWebUI.Adapter = AdapterClass;
  return {
    App: ESPHomeWebUI,
    createComponents: () => createDefaultESPHomeComponentRegistry(cards),
    componentCalls,
  };
}

function createAppHarness({ adapter = null } = {}) {
  const loaded = loadApplication();
  const app = Object.create(loaded.App.prototype);
  const dashboardSections = element("div");
  app._sections = dashboardSections;
  app._entityCards = new Map();
  app._groupContainers = new Map();
  app._componentRegistry = loaded.createComponents();
  app._dashboardConfig = DASHBOARD_CONFIG;
  app._deviceInfo = {};
  app._bar = { set() {}, remove() {}, clear() {} };
  app._registry = new ESPHomeEntityRegistry();
  app._adapter = adapter || {
    forgetEntity() {},
    loadEntityCapabilities: () => new Promise(() => {}),
  };
  app._registry.subscribe(({ type, entity }) => {
    if (type === "added" || type === "updated") app._renderEntity(entity);
    else if (type === "removed") app._disposeEntityCard(entity.id);
    else if (type === "cleared") app._disposeAllEntityCards();
  });
  return { app, loaded, dashboardSections };
}

test("dashboard composition covers supported domains, fallback, partial updates and card uniqueness", () => {
  const { app, loaded, dashboardSections } = createAppHarness();
  const domains = [
    "sensor", "text_sensor", "binary_sensor", "switch", "button", "light",
    "fan", "climate", "cover", "number", "select",
  ];

  for (const domain of domains) {
    app._registry.update({ name_id: domain + "/demo", name: domain, state: "initial", unit_of_measurement: "u" });
  }
  app._registry.update({ name_id: "custom_domain/demo", name: "Custom", state: "ready" });

  assert.equal(app._entityCards.size, domains.length + 1);
  assert.equal([...app._entityCards.values()].filter((record) => record.instance.parentElement).length, domains.length + 1);
  for (const domain of domains) assert.equal(loaded.componentCalls.get(domain).creates, 1);

  const sensorCard = app._entityCards.get("sensor/demo").instance;
  app._registry.update({ name_id: "sensor/demo", state: "updated" });
  app._registry.update({ name_id: "sensor/demo", state: "latest", accuracy_decimals: 1 });
  assert.equal(loaded.componentCalls.get("sensor").creates, 1);
  assert.equal(loaded.componentCalls.get("sensor").updates, 2);
  assert.equal(app._entityCards.get("sensor/demo").instance, sensorCard);
  assert.equal(app._registry.get("sensor/demo").attributes.unit_of_measurement, "u");
  assert.equal(app._registry.get("sensor/demo").attributes.accuracy_decimals, 1);

  const fallback = app._entityCards.get("custom_domain/demo").instance;
  assert.equal(fallback.className, "card tile generic-card");
  assert.equal(fallback.querySelector(".tile-name").textContent, "Custom");
  app._registry.update({ name_id: "custom_domain/demo", state: "updated" });
  assert.equal(app._entityCards.get("custom_domain/demo").instance, fallback);
  assert.equal(fallback.querySelector(".tile-value strong").textContent, "updated");

  // Sensors (with binary sensors), controls and the generic fallback group.
  assert.equal(dashboardSections.children.length, 3);
});

test("entity group changes move the existing card without creating a duplicate", () => {
  const { app } = createAppHarness();
  app._dashboardConfig = mergeDashboardConfig(DASHBOARD_CONFIG, {
    groups: [
      ...DASHBOARD_CONFIG.groups,
      { id: "climate-readings", title: "Clima", domains: ["sensor"], layout: "sensors", order: 5 },
    ],
    entities: { "sensor/room": { group: "readings" } },
  });
  app._registry.update({ name_id: "sensor/room", name: "Temperatura", state: "20" });
  const card = app._entityCards.get("sensor/room").instance;
  const originalGroup = card.parentElement;
  assert.equal(originalGroup.parentElement.dataset.groupId, "readings");

  app._dashboardConfig.entities["sensor/room"].group = "climate-readings";
  app._registry.update({ name_id: "sensor/room", state: "21" });

  assert.equal(app._entityCards.size, 1);
  assert.equal(app._entityCards.get("sensor/room").instance, card);
  assert.notEqual(card.parentElement, originalGroup);
  assert.equal(card.parentElement.parentElement.dataset.groupId, "climate-readings");
  assert.equal(originalGroup.children.length, 0);
});

test("remove and clear dispose cards, release adapter entity state and remove empty groups", async () => {
  const forgotten = [];
  const { app, loaded, dashboardSections } = createAppHarness({
    forgetEntity: (id) => forgotten.push(id),
    loadEntityCapabilities: () => new Promise(() => {}),
  });
  app._adapter.forgetEntity = (id) => forgotten.push(id);
  app._registry.update({ name_id: "switch/relay", state: "ON" });
  app._registry.update({ name_id: "sensor/temp", state: "20" });
  const switchCard = app._entityCards.get("switch/relay").instance;
  const sensorCard = app._entityCards.get("sensor/temp").instance;
  let fired = false;
  require("../web/src/draft.js").later(sensorCard, "draft", () => { fired = true; }, 10);

  assert.equal(app._registry.remove("switch/relay"), true);
  assert.equal(switchCard.parentElement, null);
  assert.equal(app._entityCards.has("switch/relay"), false);
  assert.deepEqual(forgotten, ["switch/relay"]);
  assert.equal(loaded.componentCalls.get("switch").creates, 1);

  app._registry.clear();
  assert.equal(sensorCard.parentElement, null);
  assert.equal(sensorCard._timers, null, "pending tile timers are cancelled");
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(fired, false);
  assert.equal(app._entityCards.size, 0);
  assert.equal(dashboardSections.children.length, 0);
  assert.deepEqual(forgotten, ["switch/relay", "sensor/temp"]);
});

test("loaded entity capabilities flow back through the registry and update the existing card", async () => {
  let resolveDetails;
  const { app, loaded } = createAppHarness({
    adapter: {
      forgetEntity() {},
      loadEntityCapabilities: () => new Promise((resolve) => { resolveDetails = resolve; }),
    },
  });
  const entity = app._registry.update({ name_id: "climate/room", name: "Clima", state: "OFF" });
  const card = app._entityCards.get(entity.id).instance;
  assert.equal(typeof resolveDetails, "function");
  resolveDetails({
    name_id: "climate/room",
    supported_modes: ["off", "heat", "cool"],
    min_temp: 16,
    max_temp: 30,
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(app._registry.get(entity.id).attributes.supported_modes.length, 3);
  assert.equal(app._registry.get(entity.id).attributes.min_temp, 16);
  assert.equal(app._entityCards.get(entity.id).instance, card);
  assert.equal(loaded.componentCalls.get("climate").creates, 1);
  assert.equal(loaded.componentCalls.get("climate").updates, 1);
});

test("late capability responses cannot recreate an entity removed from the registry", async () => {
  let resolveDetails;
  const { app } = createAppHarness({
    adapter: {
      forgetEntity() {},
      loadEntityCapabilities: () => new Promise((resolve) => { resolveDetails = resolve; }),
    },
  });
  const entity = app._registry.update({ name_id: "climate/room", name: "Clima", state: "OFF" });
  const loading = app._loadEntityDetails(entity);
  assert.equal(typeof resolveDetails, "function");
  app._registry.remove(entity.id);
  resolveDetails({ name_id: "climate/room", state: "OFF", supported_modes: ["heat"] });
  await loading;
  assert.equal(app._registry.get(entity.id), null);
  assert.equal(app._entityCards.has(entity.id), false);
});

class FakeAdapter {
  constructor() {
    this.listeners = new Map();
    this.closed = false;
    this.connectCount = 0;
  }
  on(type, callback) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(callback);
    return () => this.listeners.get(type)?.delete(callback);
  }
  emit(type, value) { for (const callback of this.listeners.get(type) || []) callback(value); }
  connect() { this.connectCount++; }
  close() { this.closed = true; }
  forgetEntity() {}
  getDashboardConfig() { return Promise.resolve(null); }
  loadEntityCapabilities() { return new Promise(() => {}); }
}

test("application disconnect disposes cards and unsubscribes adapter listeners; reconnect restores existing entities", async () => {
  const adapters = [];
  const AdapterClass = class extends FakeAdapter { constructor() { super(); adapters.push(this); } };
  const loaded = loadApplication({ AdapterClass });
  const app = Object.create(loaded.App.prototype);
  const dashboardSections = element("div");
  app._sections = dashboardSections;
  app._status = element("div");
  app._status.append(element("span"));
  app._entityCards = new Map();
  app._groupContainers = new Map();
  app._componentRegistry = loaded.createComponents();
  app._dashboardConfig = DASHBOARD_CONFIG;
  app._deviceInfo = {};
  app._bar = { set() {}, remove() {}, clear() {} };
  app._registry = new ESPHomeEntityRegistry();
  app._editor = null;
  // A DOM reconnect retains the registry created during the first mount.
  app._registry.update({ name_id: "sensor/retained", state: "20" });
  app._registry.subscribe(({ type, entity }) => {
    if (type === "added" || type === "updated") app._renderEntity(entity);
    else if (type === "removed") app._disposeEntityCard(entity.id);
    else if (type === "cleared") app._disposeAllEntityCards();
  });

  app._connectClient();
  const firstAdapter = adapters[0];
  const firstCard = app._entityCards.get("sensor/retained").instance;
  assert.equal(firstAdapter.connectCount, 1);
  assert.equal(firstAdapter.listeners.get("state").size, 1);

  app._disconnectClient();
  assert.equal(firstAdapter.closed, true);
  assert.equal(firstAdapter.listeners.get("state").size, 0);
  assert.equal(firstCard.parentElement, null);
  assert.equal(app._entityCards.size, 0);

  app._connectClient();
  const secondAdapter = adapters[1];
  assert.equal(secondAdapter.connectCount, 1);
  assert.equal(app._entityCards.size, 1);
  assert.notEqual(app._entityCards.get("sensor/retained").instance, firstCard);
  firstAdapter.emit("state", { name_id: "sensor/stale", state: "must-not-appear" });
  assert.equal(app._registry.get("sensor/stale"), null);
  secondAdapter.emit("state", { name_id: "sensor/new", state: "25" });
  assert.ok(app._registry.get("sensor/new"));
  assert.equal(app._entityCards.size, 2);
  await Promise.resolve();
  await Promise.resolve();
});

test("commands mark the triggering button and its card as pending, then ok or error", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1000 });
  const removed = [];
  const element = () => ({ dataset: {}, setAttribute(name, value) { this[name] = value; }, removeAttribute(name) { removed.push(name); delete this[name]; } });
  const card = { ...element(), contains: (node) => node === button };
  const button = element();
  let fail = false;
  let resolveCommand;
  const { app } = createAppHarness({ adapter: { executeEntityCommand: () => new Promise((resolve, reject) => { resolveCommand = () => fail ? reject(new Error("timeout")) : resolve(); }) } });
  app._feedback = { dataset: {} };
  app._entityCards.set("switch/Bomba", { instance: card });

  app._lastTrigger = { el: button, at: Date.now() };
  const sent = app._sendEntity("switch/Bomba", "turn_on");
  assert.equal(button.dataset.command, "pending");
  assert.equal(card.dataset.command, "pending");
  assert.equal(button["aria-busy"], "true");
  resolveCommand();
  await sent;
  assert.equal(button.dataset.command, "ok");
  assert.equal(card.dataset.command, "ok");
  assert.equal(button["aria-busy"], undefined);
  t.mock.timers.tick(1200);
  assert.equal(button.dataset.command, undefined, "the ok mark fades away");

  fail = true;
  const failed = app._sendEntity("switch/Bomba", "turn_on");
  assert.equal(button.dataset.command, undefined, "without a recent click only the card is marked");
  assert.equal(card.dataset.command, "pending");
  resolveCommand();
  await failed;
  assert.equal(card.dataset.command, "error");
  assert.match(app._feedback.textContent, /timeout/);
});

test("the shell offers group navigation and a one-line log with the latest message", () => {
  const adapters = [];
  const loaded = loadApplication({ AdapterClass: class extends FakeAdapter { constructor() { super(); adapters.push(this); } } });
  const app = new loaded.App();
  loaded.App.createComponentRegistry = loaded.createComponents;
  document.body.append(app);
  app.connectedCallback();
  // The editor needs select.value, which linkedom lacks; it is not under test.
  app._renderEditor = () => {};
  const adapter = adapters.at(-1);
  adapter.emit("state", { name_id: "sensor/t", state: "20" });
  adapter.emit("state", { name_id: "switch/s", state: "ON" });
  adapter.emit("log", "[I][app]: listo");
  const shell = app.querySelector(".shell");
  const buttons = () => [...app.querySelectorAll(".nav button")].map((button) => button.textContent);
  assert.deepEqual(buttons(), ["Todo", ...[...app.querySelectorAll(".section h2")].map((h2) => h2.textContent), "Registro", "Ajustes"]);
  assert.equal(app.querySelector(".log-last").textContent, "[I][app]: listo");
  assert.ok(app.querySelector("#device-actions"), "slot reserved for device actions");

  const [first, second] = app.querySelectorAll(".section");
  app.querySelector(`.nav [data-view="g:${second.dataset.groupId}"]`).click();
  assert.equal(shell.dataset.view, "group");
  assert.equal(first.classList.contains("off"), true);
  assert.equal(second.classList.contains("off"), false);
  assert.equal(app.querySelector(`.nav [data-view="g:${second.dataset.groupId}"]`).getAttribute("aria-current"), "page");

  app.querySelector('.nav [data-view="logs"]').click();
  assert.equal(shell.dataset.view, "logs");
  assert.equal(app.querySelector(".logs-panel").open, true);
  assert.equal(first.classList.contains("off"), false);

  // Removing the group in view goes back to every group.
  app.querySelector(`.nav [data-view="g:${second.dataset.groupId}"]`).click();
  for (const [id, record] of app._entityCards) if (second.contains(record.instance)) app._disposeEntityCard(id);
  assert.equal(second.parentElement, null);
  assert.equal(shell.dataset.view, "all");
  assert.equal(app.querySelector(".nav [aria-current]").textContent, "Todo");
  app.disconnectedCallback();
});

test("the editor previews unsaved changes live and can go back to the saved configuration", () => {
  const { app } = createAppHarness();
  app._savedConfig = app._dashboardConfig;
  app._title = element("h1");
  app._subtitle = element("p");
  let editorRenders = 0;
  app._renderEditor = () => { editorRenders++; };
  app._registry.update({ name_id: "custom_domain/room", name: "Sala", state: "20" });
  const card = app._entityCards.get("custom_domain/room").instance;
  app._previewDashboardConfig({ deviceName: "Vista previa", entities: { "custom_domain/room": { label: "Salón", size: "2x2" } } });
  assert.equal(app._title.textContent, "Vista previa");
  assert.equal(card.querySelector(".tile-name").textContent, "Salón");
  assert.equal(card.dataset.size, "2x2");
  assert.equal(editorRenders, 0, "previewing keeps the editor as it is");
  app._previewDashboardConfig({ entities: { "custom_domain/room": { visible: false } } });
  assert.equal(app._entityCards.has("custom_domain/room"), false);
  app._previewDashboardConfig(null);
  assert.equal(app._dashboardConfig, app._savedConfig);
  assert.equal(app._entityCards.get("custom_domain/room").instance.querySelector(".tile-name").textContent, "Sala");
  assert.equal(editorRenders, 1, "discarding resets the editor fields");
});

test("configurations saved by earlier versions still load", () => {
  // Shape written by v0.2x: custom groups with domains, per-entity label,
  // group, order and visibility; no size, spark or top.
  const saved = { deviceName: "Casa", showUnconfiguredEntities: false,
    groups: [{ id: "readings", title: "Lecturas" }, { id: "clima", title: "Clima", domains: ["sensor", "climate"], order: 5 }],
    entities: { "sensor/t": { visible: true, label: "Temp", group: "clima", order: 2 }, "bad": "x" } };
  const config = mergeDashboardConfig(DASHBOARD_CONFIG, saved);
  assert.deepEqual(config.groups.map((g) => g.id), ["readings", "clima"]);
  assert.deepEqual(config.groups[0].domains, DASHBOARD_CONFIG.groups[0].domains);
  assert.equal(config.sparklines, true);
  assert.equal(config.entities.bad, undefined);
  const entity = { id: "sensor/t", domain: "sensor", name: "t", attributes: {} };
  const shown = getDashboardEntityConfig(entity, config);
  assert.deepEqual([shown.visible, shown.label, shown.group.id, shown.order, shown.size, shown.spark, shown.top], [true, "Temp", "clima", 2, "", true, false]);
  assert.equal(getDashboardEntityConfig({ id: "sensor/u", domain: "sensor", attributes: {} }, config).visible, false);
});

test("a group chosen against the ESPHome metadata group is saved; the metadata group itself is not", () => {
  const wifi = { id: "sensor/wifi", domain: "sensor", name: "wifi", attributes: { entity_category: 2 } };
  assert.equal(getDashboardEntityConfig(wifi, DASHBOARD_CONFIG).group.id, "diagnostic");
  const save = (group) => serializeDashboardConfig({ ...DASHBOARD_CONFIG, entities: { "sensor/wifi": { group } } }, [wifi]);
  assert.deepEqual(save("diagnostic"), {});
  assert.deepEqual(save("readings"), { entities: { "sensor/wifi": { g: "readings" } } });
  const moved = mergeDashboardConfig(DASHBOARD_CONFIG, save("readings"));
  assert.equal(getDashboardEntityConfig(wifi, moved).group.id, "readings");
});

test("ESPHome sorting groups place their sections by weight as they arrive", () => {
  const { app, dashboardSections } = createAppHarness();
  app._savedConfig = app._dashboardConfig;
  app._sortingGroups = new Map();
  app._title = element("h1");
  app._subtitle = element("p");
  app._renderEditor = () => {};
  app._registry.update({ name_id: "sensor/a", name: "A", state: "1", sorting_group: "Riego" });
  app._registry.update({ name_id: "sensor/b", name: "B", state: "1", sorting_group: "Salón" });
  app._registry.update({ name_id: "sensor/c", name: "C", state: "1" });
  const order = () => [...dashboardSections.children].map((section) => section.dataset.groupId);
  app._setSortingGroup("Riego", 20);
  app._setSortingGroup("Salón", 10);
  // Salón (10) ties with Sensores (10) and goes first by title; Riego (20).
  assert.deepEqual(order(), ["sg:Salón", "readings", "sg:Riego"]);
  app._previewDashboardConfig({ sortingGroups: { "Riego": { title: "Jardín", order: 1 } } });
  assert.deepEqual(order(), ["sg:Riego", "sg:Salón", "readings"]);
  assert.equal(dashboardSections.querySelector('[data-group-id="sg:Riego"] h2').textContent, "Jardín");
});

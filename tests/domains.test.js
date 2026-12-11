"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { setupDom, fire } = require("./fixtures/dom.js");
const { DOMAINS } = require("../web/src/domains.js");
const { createEntityCard, rangeValue, rangeParams, optionParams } = require("../web/src/entity-engine.js");
const { DEFAULT_CARDS } = require("../web/src/component-registry.js");
const { getDashboardEntityConfig, DASHBOARD_CONFIG } = require("../web/src/dashboard-config.js");
const { clearTimers } = require("../web/src/draft.js");

const read = (domain, entity) => DOMAINS[domain].read({ attributes: {}, ...entity });

test("simple domains are descriptors rendered by the engine; composite domains keep their modules", () => {
  for (const domain of ["sensor", "text_sensor", "binary_sensor", "switch", "button", "number", "select", "*"]) {
    assert.equal(typeof DOMAINS[domain].read, "function", domain);
    assert.ok(DEFAULT_CARDS[domain], domain);
  }
  for (const domain of ["light", "fan", "climate", "cover"]) assert.equal(DOMAINS[domain], undefined, domain);
  assert.equal(DEFAULT_CARDS.number[2], true, "range and options load the detail capabilities");
  assert.equal(DEFAULT_CARDS.select[2], true);
  assert.equal(DEFAULT_CARDS.sensor[2], false);
});

test("sensor keeps the unit apart and has safe fallbacks", () => {
  assert.deepEqual(read("sensor", { name: "Humedad", state: "49.3 %", description: "Sonda interior", attributes: { unit_of_measurement: "%" } }), { name: "Humedad", value: "49.3", unit: "%", state: "Sonda interior", size: "1x1" });
  assert.equal(read("sensor", { objectId: "custom", state: null }).value, "—");
  assert.equal(read("sensor", { objectId: "custom", state: null }).name, "custom");
});

test("text sensor shows its text and long values take a wide tile", () => {
  assert.equal(read("text_sensor", { name: "Estado", state: "Conectado" }).value, "Conectado");
  assert.equal(read("text_sensor", { attributes: { value: "Listo" } }).value, "Listo");
  assert.equal(read("text_sensor", { state: "" }).value, "—");
  assert.equal(read("text_sensor", { objectId: "rssi", state: -62 }).value, "-62");
  assert.equal(read("text_sensor", { state: "Un texto bastante largo" }).size, "2x1");
});

test("binary sensor normalizes ON and OFF and keeps unknown states explicit", () => {
  assert.equal(read("binary_sensor", { state: "ON" }).active, true);
  assert.equal(read("binary_sensor", { state: false }).value, "Inactivo");
  assert.equal(read("binary_sensor", { state: "unknown" }).value, "Desconocido");
  assert.equal(read("binary_sensor", { state: "unknown" }).active, null);
});

test("switch sends explicit turn_on/turn_off, never toggle", () => {
  setupDom();
  const [create, update] = createEntityCard(DOMAINS.switch), calls = [];
  const card = create({ id: "switch/r", name: "Relé", state: "ON", attributes: {} }, (...args) => calls.push(args));
  assert.equal(card.querySelector(".tile-state").textContent, "Encendido");
  card.querySelector("[role=switch]").click();
  update(card, { id: "switch/r", name: "Relé", state: "unknown", attributes: {} });
  card.querySelector("[role=switch]").click();
  assert.deepEqual(calls.map((call) => call.slice(0, 2)), [["switch/r", "turn_off"], ["switch/r", "turn_on"]]);
  assert.equal(card.querySelector("[role=switch]").getAttribute("aria-label"), "Relé");
});

test("button presses with its descriptor action", () => {
  setupDom();
  const calls = [];
  const card = DEFAULT_CARDS.button[0]({ id: "button/b", name: "Reiniciar WiFi", attributes: { device_class: "restart" } }, (...args) => calls.push(args));
  assert.equal(card.querySelector(".tile-state").textContent, "restart");
  card.querySelector(".button").click();
  assert.deepEqual(calls[0].slice(0, 2), ["button/b", "press"]);
  assert.equal(read("button", {}).name, "Botón");
});

test("number reads value, range, step, unit and mode", () => {
  const { range } = read("number", { name: "Consigna", state: "21.5", attributes: { min_value: 5, max_value: 35, step: 0.5, uom: "°C", mode: 2 } });
  assert.deepEqual(range, { value: 21.5, min: 5, max: 35, step: 0.5, unit: "°C", box: false });
  const empty = read("number", { state: "", attributes: { value: "", min_value: "", max_value: "NA" } });
  assert.equal(empty.range.value, null); assert.equal(empty.range.min, null); assert.equal(empty.range.max, null);
  assert.equal(empty.state, "Sin valor");
  assert.equal(read("number", { attributes: { mode: 1 } }).range.box, true);
});

test("range commands are clamped and only finite values are sent", () => {
  assert.equal(rangeValue(99, 0, 10), 10);
  assert.equal(rangeValue(-2, 0, 10), 0);
  assert.equal(rangeParams(4.5, { min: 0, max: 10 }).get("value"), "4.5");
  assert.equal(rangeParams(50, { min: 0, max: 10 }).get("value"), "10");
  assert.equal(rangeParams("bad", { min: 0, max: 10 }).has("value"), false);
  assert.equal(rangeParams(7, { min: null, max: null }).get("value"), "7");
});

test("number tiles use a slider with a range and a box without one or in box mode", () => {
  setupDom();
  const [create, update] = DEFAULT_CARDS.number, calls = [];
  const entity = { id: "number/n", name: "Brillo", attributes: { value: 60, min_value: 0, max_value: 100, step: 5, mode: 2 } };
  const card = create(entity, (...args) => calls.push(args));
  const slider = card.querySelector(".slider"), box = card.querySelector(".field.row");
  assert.equal(slider.hidden, false); assert.equal(box.hidden, true);
  const input = slider.querySelector("input");
  input.value = "200";
  fire(input, "change");
  assert.equal(calls[0][1], "set");
  assert.equal(calls[0][2].get("value"), "100");
  update(card, { ...entity, attributes: { ...entity.attributes, mode: 1 } });
  assert.equal(slider.hidden, true); assert.equal(box.hidden, false);
  update(card, { ...entity, attributes: { value: 3 } });
  assert.equal(slider.hidden, true); assert.equal(box.hidden, false);
  clearTimers(card);
});

test("select reads unique options and only sends advertised ones", () => {
  const v = read("select", { state: "home", attributes: { option: ["home", "away", "home"], value: "home" } });
  assert.deepEqual(v.options, ["home", "away"]); assert.equal(v.selected, "home");
  assert.deepEqual(read("select", { attributes: { option: "home" } }).options, []);
  assert.equal(optionParams("away", ["home", "away"]).get("option"), "away");
  assert.equal(optionParams("bad", ["home"]).has("option"), false);
  setupDom();
  const calls = [];
  const card = DEFAULT_CARDS.select[0]({ id: "select/m", name: "Modo", attributes: { option: ["A", "B"], value: "A" } }, (...args) => calls.push(args));
  [...card.querySelectorAll(".chip")].find((chip) => chip.dataset.value === "B").click();
  assert.equal(calls[0][2].get("option"), "B");
  const empty = DEFAULT_CARDS.select[0]({ id: "select/e", name: "Vacío", attributes: {} }, () => {});
  assert.equal(empty.hidden, true, "a select without options is hidden");
  clearTimers(card);
});

test("ESPHome metadata groups and orders entities unless the saved configuration says otherwise", () => {
  const entity = (attributes, domain = "sensor") => ({ id: `${domain}/x`, domain, name: "x", attributes });
  assert.equal(getDashboardEntityConfig(entity({})).group.id, "readings");
  for (const category of ["diagnostic", "config", 1, 2]) assert.equal(getDashboardEntityConfig(entity({ entity_category: category })).group.id, "system", String(category));
  assert.equal(getDashboardEntityConfig(entity({ entity_category: 0 })).group.id, "readings");
  const sorted = getDashboardEntityConfig(entity({ sorting_group: "Cocina", sorting_weight: 15 }));
  assert.equal(sorted.group.title, "Cocina");
  assert.equal(sorted.order, 15);
  const config = { ...DASHBOARD_CONFIG, entities: { "sensor/x": { group: "readings", order: 3 } } };
  const saved = getDashboardEntityConfig(entity({ entity_category: "diagnostic", sorting_weight: 15 }), config);
  assert.equal(saved.group.id, "readings");
  assert.equal(saved.order, 3);
});

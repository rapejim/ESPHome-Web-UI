"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { setupDom, fire } = require("./fixtures/dom.js");
const { DOMAINS } = require("../web/src/domains.js");
const { createEntityCard, needsDetails, rangeValue, rangeParams, optionParams, inputValue } = require("../web/src/entity-engine.js");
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
  assert.deepEqual(read("sensor", { name: "Humedad", state: "49.3 %", description: "Sonda interior", attributes: { unit_of_measurement: "%" } }), { name: "Humedad", value: "49.3", unit: "%", state: "Sonda interior", size: "1x1", trend: 49.3 });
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
  for (const [category, group] of [["config", "config"], [1, "config"], ["diagnostic", "diagnostic"], [2, "diagnostic"]]) assert.equal(getDashboardEntityConfig(entity({ entity_category: category })).group.id, group, String(category));
  assert.equal(getDashboardEntityConfig(entity({ entity_category: 0 })).group.id, "readings");
  const sorted = getDashboardEntityConfig(entity({ sorting_group: "Cocina", sorting_weight: 15 }));
  assert.equal(sorted.group.title, "Cocina");
  assert.equal(sorted.order, 15);
  const config = { ...DASHBOARD_CONFIG, entities: { "sensor/x": { group: "readings", order: 3 } } };
  const saved = getDashboardEntityConfig(entity({ entity_category: "diagnostic", sorting_weight: 15 }), config);
  assert.equal(saved.group.id, "readings");
  assert.equal(saved.order, 3);
});

// R8: new ESPHome domains on the declarative engine.
const calls = () => { const list = []; return [list, (...args) => list.push([...args.slice(0, 2), String(args[2] ?? "")])]; };
const mount = (domain, entity) => {
  setupDom();
  const [list, command] = calls(), [create, update] = createEntityCard(DOMAINS[domain]);
  const card = create({ id: `${domain}/x`, name: "X", attributes: {}, ...entity }, command);
  return { card, list, update: (e) => update(card, { id: `${domain}/x`, name: "X", attributes: {}, ...e }), buttons: () => [...card.querySelectorAll(".actions .button")] };
};

test("new domains have a descriptor, an editor chip and a default group", () => {
  const all = DASHBOARD_CONFIG.groups.flatMap((g) => g.domains);
  for (const domain of ["lock", "valve", "text", "date", "time", "datetime", "event", "update", "alarm_control_panel", "water_heater"]) {
    assert.equal(typeof DOMAINS[domain].read, "function", domain);
    assert.ok(DEFAULT_CARDS[domain], domain);
    assert.ok(all.includes(domain), domain);
  }
  assert.equal(needsDetails(DOMAINS.text), true);
  assert.equal(needsDetails(DOMAINS.event), false);
  assert.equal(needsDetails(DOMAINS.lock), false);
});

test("lock sends lock/unlock/open, confirms unlocking and disables what does not apply", () => {
  const { card, list, update, buttons } = mount("lock", { state: "LOCKED" });
  globalThis.confirm = () => false;
  assert.equal(card.querySelector(".tile-state").textContent, "Bloqueada");
  assert.deepEqual(buttons().map((b) => b.disabled), [true, false, false]);
  buttons()[1].click();
  assert.equal(list.length, 0, "cancelled confirmation sends nothing");
  globalThis.confirm = () => true;
  buttons()[1].click();
  update({ state: "UNLOCKING" });
  assert.ok(buttons().every((b) => b.disabled));
  update({ state: "UNLOCKED" });
  buttons()[0].click();
  delete globalThis.confirm;
  assert.deepEqual(list, [["lock/x", "unlock", ""], ["lock/x", "lock", ""]]);
  assert.equal(card.classList.contains("on"), true);
});

test("valve opens, stops, closes and sets the position", () => {
  const { card, list, update, buttons } = mount("valve", { state: "OPEN", attributes: { position: 0.4, current_operation: "IDLE" } });
  assert.match(card.querySelector(".tile-state").textContent, /40 %/);
  assert.deepEqual(buttons().map((b) => b.disabled), [false, true, false]);
  buttons()[2].click();
  update({ state: "OPEN", attributes: { position: 0.4, current_operation: "CLOSING" } });
  assert.equal(buttons()[1].disabled, false);
  assert.ok(buttons()[1].classList.contains("primary"));
  assert.deepEqual(rangeParams(1.5, read("valve", { attributes: { position: 0.4 } }).range, "position").toString(), "position=1");
  assert.deepEqual(list[0], ["valve/x", "close", ""]);
  assert.equal(read("valve", { state: "CLOSED" }).size, "2x1", "without position there is no slider");
});

test("text, date, time and datetime edit their value in ESPHome format", () => {
  assert.equal(inputValue("text", "12:34"), "12:34");
  assert.equal(inputValue("time", "07:30"), "07:30:00");
  assert.equal(inputValue("datetime-local", "2026-01-20T07:30"), "2026-01-20 07:30:00");
  assert.equal(inputValue("date", "2026-01-20"), "2026-01-20");
  const { card, list } = mount("datetime", { state: "2026-01-20 07:30:00", attributes: { value: "2026-01-20 07:30:00" } });
  const input = card.querySelector("input");
  assert.equal(input.type, "datetime-local");
  assert.equal(input.value, "2026-01-20T07:30:00");
  input.value = "2026-02-01T08:00";
  fire(input, "change");
  assert.deepEqual(list, [["datetime/x", "set", "value=2026-02-01+08%3A00%3A00"]]);
  const text = read("text", { attributes: { value: "Hola", min_length: 1, max_length: 8, pattern: "[a-z]+", mode: 0 } });
  assert.deepEqual(text.input, { value: "Hola", min: 1, max: 8, pattern: "[a-z]+", password: false });
  assert.equal(read("text", { attributes: { value: "", mode: 1 } }).input.password, true);
  const t = mount("text", { state: "Hola", attributes: { value: "Hola", max_length: 8, mode: 1 } });
  assert.equal(t.card.querySelector("input").type, "password");
  assert.equal(t.card.querySelector("input").maxLength, 8);
});

test("event shows the last event type and update installs only when available", () => {
  assert.equal(read("event", { attributes: { event_type: "double" } }).value, "double");
  assert.equal(read("event", {}).value, "—");
  globalThis.confirm = () => true;
  const { card, list, update } = mount("update", { state: "UPDATE AVAILABLE", attributes: { value: "2026.12.1", current_version: "2026.12.0" } });
  assert.equal(card.querySelector(".tile-value").textContent, "2026.12.0");
  assert.match(card.querySelector(".tile-state").textContent, /2026\.12\.1/);
  card.querySelector(".button").click();
  update({ state: "NO UPDATE", attributes: { value: "2026.12.1", current_version: "2026.12.1" } });
  assert.equal(card.querySelector(".button").disabled, true);
  delete globalThis.confirm;
  assert.deepEqual(list, [["update/x", "install", ""]]);
});

test("alarm panel arms and disarms with an optional code that is cleared after sending", () => {
  const { card, list, update, buttons } = mount("alarm_control_panel", { state: "DISARMED" });
  assert.equal(card.querySelector(".tile-state").textContent, "Desarmada");
  assert.equal(buttons()[0].disabled, true);
  const code = card.querySelector("input[type=password]");
  code.value = "1234";
  buttons()[2].click();
  assert.equal(code.value, "");
  update({ state: "ARMED_AWAY" });
  assert.deepEqual(buttons().map((b) => b.disabled), [false, false, true, false]);
  buttons()[0].click();
  assert.deepEqual(list, [["alarm_control_panel/x", "arm_away", "code=1234"], ["alarm_control_panel/x", "disarm", ""]]);
  assert.equal(card.classList.contains("on"), true);
});

test("water heater sets the target temperature and the mode", () => {
  const view = read("water_heater", { state: "ECO", attributes: { current_temperature: 48, target_temperature: 55, modes: ["OFF", "ECO"], min_temp: 30, max_temp: 70, step: 1 } });
  assert.equal(view.value, "48.0");
  assert.equal(view.state, "Eco");
  assert.deepEqual(view.range, { value: 55, min: 30, max: 70, step: 1, unit: "°C" });
  assert.equal(rangeParams(80, view.range, "target_temperature").toString(), "target_temperature=70");
  assert.equal(optionParams("ECO", view.options, "mode").toString(), "mode=ECO");
  assert.equal(optionParams("GAS", view.options, "mode").size, 0);
});

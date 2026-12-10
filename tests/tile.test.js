"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { setupDom } = require("./fixtures/dom.js");
const { createTile, setTile } = require("../web/src/tile.js");
const { hold, pick, later, clearTimers } = require("../web/src/draft.js");
const { DEFAULT_CARDS } = require("../web/src/component-registry.js");

test("tiles share one anatomy: head with icon, value, name, state and body", () => {
  setupDom();
  const card = createTile({ id: "sensor/t" }, "sensor-card", { icon: "◔", value: true, body: true });
  assert.equal(card.className, "card tile sensor-card");
  assert.equal(card.dataset.entityId, "sensor/t");
  assert.deepEqual([...card.children].map((node) => node.className), ["tile-head", "tile-value", "tile-name", "tile-state", "tile-body"]);
  assert.equal(card.querySelector(".tile-icon").getAttribute("aria-hidden"), "true");
  setTile(card, { name: "Temperatura", value: "22.4", unit: "°C", state: "", active: true, size: "1x1" });
  assert.equal(card.querySelector(".tile-value").textContent, "22.4°C");
  assert.equal(card.querySelector(".tile-state").hidden, true, "an empty state line is hidden");
  assert.equal(card.classList.contains("on"), true);
  assert.equal(card.dataset.state, "on");
  assert.equal(card.dataset.size, "1x1");
  setTile(card, { value: null, unit: "", active: null });
  assert.equal(card.querySelector(".tile-value strong").textContent, "—");
  assert.equal(card.querySelector(".tile-value small").hidden, true);
  assert.equal(card.dataset.state, "unknown");
});

test("every domain renders the common tile with a valid size", () => {
  setupDom();
  const entities = {
    sensor: { state: "21.5 °C", attributes: { unit_of_measurement: "°C" } },
    text_sensor: { state: "Conectado" },
    binary_sensor: { state: "ON" },
    switch: { state: "OFF" },
    button: {},
    light: { state: "ON", attributes: { brightness: 100 } },
    fan: { state: "ON", attributes: { speed_level: 1, speed_count: 3 } },
    climate: { attributes: { mode: "HEAT", target_temperature: 21 } },
    cover: { state: "OPEN", attributes: { position: 0.5 } },
    number: { attributes: { value: 5, min_value: 0, max_value: 10 } },
    select: { attributes: { value: "A", option: ["A", "B"] } },
    "*": { state: "LOCKED" },
  };
  for (const [domain, [create]] of Object.entries(DEFAULT_CARDS)) {
    const card = create({ id: `${domain}/x`, domain, name: "Entidad", attributes: {}, ...entities[domain] }, () => {});
    assert.match(card.className, /^card tile /, domain);
    assert.match(card.dataset.size, /^[12]x[123]$/, domain);
    assert.equal(card.querySelector(".tile-name").textContent, "Entidad", domain);
    clearTimers(card);
  }
});

test("sensor tiles show the number big and the unit small", () => {
  setupDom();
  const card = DEFAULT_CARDS.sensor[0]({ id: "sensor/t", name: "Temperatura", state: "22.4 °C", attributes: { unit_of_measurement: "°C" } });
  assert.equal(card.querySelector(".tile-value strong").textContent, "22.4");
  assert.equal(card.querySelector(".tile-value small").textContent, "°C");
});

test("switch tiles use the large toggle", () => {
  setupDom();
  const calls = [];
  const [create, update] = DEFAULT_CARDS.switch;
  const card = create({ id: "switch/s", name: "Enchufe", state: "OFF" }, (...args) => calls.push(args));
  const toggle = card.querySelector("[role=switch]");
  assert.equal(toggle.getAttribute("aria-checked"), "false");
  assert.equal(toggle.getAttribute("aria-label"), "Enchufe");
  toggle.click();
  update(card, { id: "switch/s", name: "Enchufe", state: "ON" });
  toggle.click();
  assert.deepEqual(calls.map((call) => call[1]), ["turn_on", "turn_off"]);
  assert.equal(toggle.getAttribute("aria-checked"), "true");
  assert.equal(card.querySelector(".tile-state").textContent, "Encendido");
});

test("drafts keep sent values until the device confirms them or they expire", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let refreshed = 0;
  const card = { _refresh: () => refreshed++ };
  hold(card, { value: 5, option: "B" }, 3000);
  assert.equal(pick(card, "value", 3), 5, "an older state does not overwrite the draft");
  assert.equal(pick(card, "value", 5), 5);
  assert.equal("value" in card._draft, false, "a confirmed value leaves the draft");
  assert.equal(pick(card, "other", 1), 1);
  t.mock.timers.tick(3000);
  assert.equal(card._draft, null);
  assert.equal(refreshed, 1);
  assert.equal(pick(card, "option", "A"), "A");
  let fired = 0;
  later(card, "send", () => fired++, 100);
  later(card, "send", () => fired++, 100);
  t.mock.timers.tick(100);
  assert.equal(fired, 1, "later() debounces by key");
  later(card, "send", () => fired++, 100);
  clearTimers(card);
  t.mock.timers.tick(100);
  assert.equal(fired, 1);
});

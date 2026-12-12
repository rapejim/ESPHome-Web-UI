"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { setupDom } = require("./fixtures/dom.js");
const { createTile, setTrend, TREND } = require("../web/src/tile.js");
const { createDeviceBar } = require("../web/src/device-bar.js");
const { DASHBOARD_CONFIG, isTopEntity, getDashboardEntityConfig, mergeDashboardConfig, serializeDashboardConfig } = require("../web/src/dashboard-config.js");
const { DOMAINS, duration } = require("../web/src/domains.js");
const { createEntityCard } = require("../web/src/entity-engine.js");

const tile = () => createTile({ id: "sensor/t", domain: "sensor", attributes: {} }, "sensor-card", { value: true });
const points = (card) => card.querySelector(".spark polyline")?.getAttribute("points").split(" ") || [];

test("the trend keeps a bounded ring of samples and draws at most once per second", () => {
  setupDom();
  const card = tile();
  setTrend(card, 20, 0);
  assert.equal(card.querySelector(".spark"), null, "one sample draws nothing");
  setTrend(card, 21, 1000);
  assert.equal(points(card).length, 2);
  const before = card.querySelector("polyline").getAttribute("points");
  setTrend(card, 30, 1500);
  assert.equal(card.querySelector("polyline").getAttribute("points"), before, "no redraw within the same second");
  assert.equal(card._tile.trend.v.at(-1), 30, "the last sample is replaced");
  for (let i = 0; i < TREND * 3; i++) setTrend(card, i % 7, 2000 + i * 1000);
  assert.equal(card._tile.trend.v.length, TREND);
  assert.equal(points(card).length, TREND);
  assert.ok(points(card).every((p) => /^\d+,[\d.]+$/.test(p)));
  setTrend(card, "NA", 1e9);
  assert.equal(card._tile.trend.v.length, TREND, "non-numeric values are ignored");
});

test("turning the trend off removes the sparkline and frees its samples", () => {
  setupDom();
  const card = tile();
  setTrend(card, 1, 0);
  setTrend(card, 2, 1000);
  setTrend(card, false);
  assert.equal(card.querySelector(".spark"), null);
  assert.equal(card._tile.trend, null);
});

test("sensor and number tiles feed the trend unless the dashboard disables it", () => {
  setupDom();
  const [create, update] = createEntityCard(DOMAINS.sensor);
  const entity = (state, spark) => ({ id: "sensor/t", domain: "sensor", name: "T", state, attributes: { unit_of_measurement: "°C" }, spark });
  const card = create(entity("20.0 °C"), () => {});
  assert.equal(card._tile.trend.v[0], 20);
  update(card, entity("21.0 °C", false));
  assert.equal(card._tile.trend, null);
  assert.equal(DOMAINS.number.read({ state: "5", attributes: { value: 5 } }).trend, 5);
});

test("diagnostic metrics and device buttons go to the top bar by default; the editor choice wins", () => {
  const e = (domain, attributes) => ({ id: domain + "/x", domain, attributes });
  assert.equal(isTopEntity(e("sensor", { entity_category: 2, device_class: "signal_strength" })), true);
  assert.equal(isTopEntity(e("sensor", { entity_category: "diagnostic", device_class: "duration" })), true);
  assert.equal(isTopEntity(e("sensor", { device_class: "temperature" })), false, "room temperature stays in the grid");
  assert.equal(isTopEntity(e("button", { device_class: "restart" })), true);
  assert.equal(isTopEntity(e("button", { entity_category: 1 })), true);
  assert.equal(isTopEntity(e("button", {})), false);
  const config = mergeDashboardConfig(DASHBOARD_CONFIG, { sparklines: false, entities: { "button/x": { top: false } } });
  assert.equal(getDashboardEntityConfig(e("button", { device_class: "restart" }), config).top, false);
  assert.equal(getDashboardEntityConfig(e("sensor", {}), config).spark, false, "global switch");
  assert.equal(getDashboardEntityConfig(e("sensor", {}), DASHBOARD_CONFIG).spark, true);
});

test("only choices that differ from the defaults are saved", () => {
  const entities = [{ id: "sensor/a", domain: "sensor", name: "a", attributes: { entity_category: 2, device_class: "temperature" } }, { id: "sensor/b", domain: "sensor", name: "b", attributes: {} }];
  const saved = serializeDashboardConfig({ ...DASHBOARD_CONFIG, sparklines: false, entities: { "sensor/a": { top: true, spark: false }, "sensor/b": { top: true } } }, entities);
  assert.deepEqual(saved, { sparklines: false, entities: { "sensor/a": { spark: false }, "sensor/b": { top: true } } });
  assert.deepEqual(serializeDashboardConfig(DASHBOARD_CONFIG), {});
});

test("the top bar shows metrics, formats uptime and confirms device buttons", () => {
  setupDom();
  const root = document.createElement("div"), sent = [];
  const bar = createDeviceBar(root, (...args) => sent.push(args));
  bar.set({ id: "sensor/wifi", domain: "sensor", state: "-61 dBm", attributes: { unit_of_measurement: "dBm", device_class: "signal_strength" } }, "Señal WiFi");
  bar.set({ id: "sensor/up", domain: "sensor", state: "273900 s", attributes: { unit_of_measurement: "s", device_class: "duration" } }, "Tiempo activo");
  bar.set({ id: "button/r", domain: "button", attributes: { device_class: "restart" } }, "Reiniciar");
  assert.deepEqual([...root.children].map((el) => el.textContent), ["-61 dBm", "3d 4h", ""]);
  assert.equal(root.querySelector("button").getAttribute("aria-label"), "Reiniciar");
  globalThis.confirm = () => false;
  root.querySelector("button").click();
  assert.equal(sent.length, 0, "cancelled restart sends nothing");
  globalThis.confirm = (text) => text === "¿Reiniciar?";
  root.querySelector("button").click();
  delete globalThis.confirm;
  assert.deepEqual(sent, [["button/r", "press"]]);
  bar.set({ id: "sensor/wifi", domain: "sensor", state: "-70 dBm", attributes: { unit_of_measurement: "dBm" } }, "Señal WiFi");
  assert.equal(root.children.length, 3, "updates reuse the item");
  assert.equal(root.firstElementChild.textContent, "-70 dBm");
  bar.remove("sensor/wifi");
  assert.equal(root.children.length, 2);
  bar.clear();
  assert.equal(root.children.length, 0);
  assert.deepEqual([59, 3600 + 120, 86400 * 2 + 3600].map(duration), ["0m", "1h 2m", "2d 1h"]);
  const uptime = DOMAINS.sensor.read({ state: "3720 s", attributes: { unit_of_measurement: "s", device_class: "duration" } });
  assert.deepEqual([uptime.value, uptime.unit, uptime.trend], ["1h 2m", "", 3720]);
});

test("30 sensors at 1 Hz stay cheap: one draw per tile and second", () => {
  setupDom();
  const [create, update] = createEntityCard(DOMAINS.sensor);
  const entity = (i, v) => ({ id: "sensor/s" + i, domain: "sensor", name: "S" + i, state: `${v} °C`, attributes: { unit_of_measurement: "°C" } });
  const cards = Array.from({ length: 30 }, (_, i) => create(entity(i, 20), () => {}));
  const realNow = Date.now;
  let now = 0;
  Date.now = () => now;
  const start = process.hrtime.bigint();
  try {
    for (let second = 1; second <= 120; second++) {
      now = second * 1000;
      cards.forEach((card, i) => update(card, entity(i, 20 + Math.sin(second + i))));
    }
  } finally { Date.now = realNow; }
  const perUpdate = Number(process.hrtime.bigint() - start) / 1e6 / (30 * 120);
  assert.ok(cards.every((card) => card._tile.trend.v.length === 60));
  assert.ok(perUpdate < 1, `update takes ${perUpdate.toFixed(3)} ms`);
});

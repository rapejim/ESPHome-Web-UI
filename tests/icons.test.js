"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const esbuild = require("esbuild");
const { setupDom } = require("./fixtures/dom.js");
const { ICONS, icon } = require("../web/src/icons.js");
const { iconFor, DOMAINS, CLASSES, OPTIONS, ALIASES } = require("../web/src/icon-map.js");
const { DEFAULT_CARDS, createDefaultESPHomeComponentRegistry } = require("../web/src/component-registry.js");
const { clearTimers } = require("../web/src/draft.js");

const ICON_BUDGET = 6656;
const entity = (domain, attributes = {}, state = null) => ({ id: `${domain}/x`, domain, name: "x", state, attributes });

test("the icon set and its mapping stay within 6.5 KB minified", () => {
  const result = esbuild.buildSync({ entryPoints: [path.join(__dirname, "../web/src/icon-map.js")], bundle: true, minify: true, format: "esm", target: "es2021", write: false });
  const size = result.outputFiles[0].contents.length;
  assert.ok(size <= ICON_BUDGET, `icons ${size} B > ${ICON_BUDGET} B`);
});

test("every mapped name exists in the set and every icon is valid path data", () => {
  const mapped = [...Object.values(DOMAINS), ...Object.values(CLASSES), ...Object.values(OPTIONS), ...Object.values(ALIASES), "dots-horizontal", "door-open", "window-open", "garage-open", "lock-open"];
  for (const name of mapped) assert.ok(ICONS[name], name);
  for (const [name, d] of Object.entries(ICONS)) {
    assert.match(d, /^(\*?M[-\d. ,a-zA-Z]+)(\|\*?M[-\d. ,a-zA-Z]+)*$/, name);
    assert.doesNotMatch(d, /NaN|undefined/, name);
  }
});

test("icons follow domain, device_class, state and the ESPHome icon attribute", () => {
  assert.equal(iconFor(entity("sensor")), "gauge");
  assert.equal(iconFor(entity("sensor", { device_class: "temperature" })), "thermometer");
  assert.equal(iconFor(entity("sensor", { device_class: "humidity" })), "water");
  assert.equal(iconFor(entity("sensor", { device_class: "signal_strength" })), "wifi");
  assert.equal(iconFor(entity("binary_sensor", { device_class: "motion" }, true)), "motion-sensor");
  assert.equal(iconFor(entity("binary_sensor", { device_class: "door" }, false)), "door");
  assert.equal(iconFor(entity("binary_sensor", { device_class: "door" }, true)), "door-open");
  assert.equal(iconFor(entity("binary_sensor", { device_class: "window" }, "ON")), "window-open");
  assert.equal(iconFor(entity("cover", { device_class: "garage" }, "CLOSED")), "garage");
  assert.equal(iconFor(entity("cover", { device_class: "garage" }, "OPEN")), "garage-open");
  assert.equal(iconFor(entity("cover", {}, "OPEN")), "window-shutter");
  assert.equal(iconFor(entity("lock", {}, "LOCKED")), "lock");
  assert.equal(iconFor(entity("lock", {}, "UNLOCKED")), "lock-open");
  assert.equal(iconFor(entity("switch", { device_class: "outlet" })), "power-plug");
  assert.equal(iconFor(entity("button", { device_class: "restart" })), "restart");
  assert.equal(iconFor(entity("climate", { mode: "COOL" })), "snowflake");
  assert.equal(iconFor(entity("climate", { mode: "OFF" })), "thermometer");
  assert.equal(iconFor(entity("valve")), "valve");
  assert.equal(iconFor(entity("media_player")), "dots-horizontal", "unknown domains get the generic icon");
  assert.equal(iconFor(entity("sensor", { device_class: "nonsense" })), "gauge");
  // The entity's own icon wins when the set has it, also through aliases and
  // -outline variants; otherwise the mapping applies.
  assert.equal(iconFor(entity("sensor", { icon: "mdi:leaf", device_class: "temperature" })), "leaf");
  assert.equal(iconFor(entity("sensor", { icon: "mdi:lightbulb-outline" })), "lightbulb");
  assert.equal(iconFor(entity("sensor", { icon: "mdi:water-percent" })), "water");
  assert.equal(iconFor(entity("sensor", { icon: "mdi:rocket", device_class: "temperature" })), "thermometer");
  assert.equal(iconFor(entity("sensor", { icon: 42 })), "gauge");
});

test("every tile draws an SVG icon and redraws it when the state changes it", () => {
  setupDom();
  for (const [domain, [create]] of Object.entries(DEFAULT_CARDS)) {
    const card = create(entity(domain === "*" ? "event" : domain), () => {});
    const svgEl = card.querySelector(".tile-icon svg");
    assert.ok(svgEl, domain);
    assert.equal(card.querySelector(".tile-icon").textContent, "", `${domain} has no text glyph`);
    clearTimers(card);
  }
  const registry = createDefaultESPHomeComponentRegistry();
  const component = registry.get("binary_sensor");
  const door = entity("binary_sensor", { device_class: "door" }, false);
  const card = component.create(door, { command: () => {} });
  const d = () => card.querySelector(".tile-icon path").getAttribute("d");
  assert.equal(d(), ICONS.door);
  const before = card.querySelector(".tile-icon svg");
  component.update(card, { ...door, state: false }, { command: () => {} });
  assert.equal(card.querySelector(".tile-icon svg"), before, "an unchanged icon is not redrawn");
  component.update(card, { ...door, state: true }, { command: () => {} });
  assert.equal(d(), ICONS["door-open"]);
});

test("icon() draws the named icon and no source keeps Unicode pictograms", () => {
  setupDom();
  assert.equal(icon("battery").querySelectorAll("path").length, 2);
  const dir = path.join(__dirname, "../web/src");
  for (const file of fs.readdirSync(dir).filter((name) => name.endsWith(".js"))) {
    assert.doesNotMatch(fs.readFileSync(path.join(dir, file), "utf8"), /[←-⇿⌀-⏿①-➿\u{1F300}-\u{1FAFF}]/u, file);
  }
});

"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { ESPHomeComponentRegistry, disposeComponentCard } = require("../web/src/component-registry.js");

test("registers and resolves components by domain", () => {
  const create = () => ({});
  const update = () => {};
  const dispose = () => {};
  const registry = new ESPHomeComponentRegistry({ sensor: { create, update, dispose } });
  assert.equal(registry.has("sensor"), true);
  assert.equal(registry.get("sensor").create, create);
  assert.equal(registry.get("missing"), null);
  assert.deepEqual(registry.getDomains(), ["sensor"]);
});

test("supports incremental registration and replacing a domain", () => {
  const registry = new ESPHomeComponentRegistry();
  registry.register("switch", { create: () => "first", update: () => {}, dispose() {} });
  registry.register("switch", { create: () => "second", update: () => {}, dispose() {} });
  assert.equal(registry.get("switch").create(), "second");
  assert.deepEqual(registry.getDomains(), ["switch"]);
});

test("rejects component definitions without the complete lifecycle contract", () => {
  const registry = new ESPHomeComponentRegistry();
  assert.throws(() => registry.register("", { create() {}, update() {}, dispose() {} }), /dominio/);
  assert.throws(() => registry.register("sensor", { create() {}, update() {} }), /create\(\).*update\(\).*dispose\(\)/);
  assert.throws(() => registry.register("sensor", { create() {}, dispose() {} }), /create\(\).*update\(\).*dispose\(\)/);
});

test("keeps detail loading as explicit component metadata", () => {
  const registry = new ESPHomeComponentRegistry({ climate: { create() {}, update() {}, dispose() {}, loadDetails: true } });
  assert.equal(registry.get("climate").loadDetails, true);
});

test("dispose clears pending tile timers and detaches the instance", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { later } = require("../web/src/draft.js");
  const card = { removed: false, remove() { this.removed = true; } };
  let fired = 0;
  later(card, "send", () => fired++, 100);
  later(card, "draft", () => fired++, 3000);
  disposeComponentCard(card);
  t.mock.timers.tick(5000);
  assert.equal(fired, 0);
  assert.equal(card._timers, null);
  assert.equal(card.removed, true);
});

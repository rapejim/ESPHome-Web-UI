"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { ESPHomeComponentRegistry } = require("../web/src/component-registry.js");

test("registers and resolves components by domain", () => {
  const create = () => ({});
  const update = () => {};
  const registry = new ESPHomeComponentRegistry({ sensor: { create, update } });
  assert.equal(registry.has("sensor"), true);
  assert.equal(registry.get("sensor").create, create);
  assert.equal(registry.get("missing"), null);
  assert.deepEqual(registry.getDomains(), ["sensor"]);
});

test("supports incremental registration and replacing a domain", () => {
  const registry = new ESPHomeComponentRegistry();
  registry.register("switch", { create: () => "first", update: () => {} });
  registry.register("switch", { create: () => "second", update: () => {} });
  assert.equal(registry.get("switch").create(), "second");
  assert.deepEqual(registry.getDomains(), ["switch"]);
});

test("rejects invalid component definitions", () => {
  const registry = new ESPHomeComponentRegistry();
  assert.throws(() => registry.register("", { create() {}, update() {} }), /dominio/);
  assert.throws(() => registry.register("sensor", { create() {} }), /create\(\).*update\(\)/);
});

test("keeps detail loading as explicit component metadata", () => {
  const registry = new ESPHomeComponentRegistry({
    climate: { create() {}, update() {}, loadDetails: true },
  });
  assert.equal(registry.get("climate").loadDetails, true);
});

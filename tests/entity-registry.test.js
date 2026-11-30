"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { ESPHomeEntityRegistry } = require("../web/src/entity-registry.js");

test("normalizes name_id and falls back to id", () => {
  const byName = ESPHomeEntityRegistry.normalize({ name_id: "sensor/Room temperature", state: "21.5" });
  const byId = ESPHomeEntityRegistry.normalize({ id: "binary_sensor/window", state: "ON" });
  assert.equal(byName.domain, "sensor");
  assert.equal(byName.objectId, "Room temperature");
  assert.equal(byId.id, "binary_sensor/window");
  assert.equal(byId.state, "ON");
});

test("rejects malformed or missing entity identifiers", () => {
  assert.equal(ESPHomeEntityRegistry.normalize(null), null);
  assert.equal(ESPHomeEntityRegistry.normalize({ state: "ON" }), null);
  assert.equal(ESPHomeEntityRegistry.normalize({ id: "/empty-domain" }), null);
  assert.equal(ESPHomeEntityRegistry.normalize({ id: "sensor/" }), null);
});

test("adds an entity and notifies subscribers", () => {
  const registry = new ESPHomeEntityRegistry();
  const changes = [];
  registry.subscribe((change) => changes.push(change));
  const entity = registry.update({ id: "sensor/temperature", state: "20.1", unit_of_measurement: "°C" });
  assert.equal(entity.domain, "sensor");
  assert.equal(registry.get("sensor/temperature").state, "20.1");
  assert.equal(changes[0].type, "added");
});

test("updates existing entity while preserving previously received attributes", () => {
  const registry = new ESPHomeEntityRegistry();
  registry.update({ id: "sensor/temperature", state: "20.1", unit_of_measurement: "°C" });
  const change = registry.update({ id: "sensor/temperature", state: "20.8" });
  assert.equal(change.type, undefined);
  assert.equal(change.state, "20.8");
  assert.equal(change.attributes.unit_of_measurement, "°C");
  assert.equal(registry.getAll().length, 1);
});

test("filters entities by domain", () => {
  const registry = new ESPHomeEntityRegistry();
  registry.update({ id: "sensor/temperature", state: "20" });
  registry.update({ id: "binary_sensor/window", state: "OFF" });
  assert.equal(registry.getByDomain("sensor").length, 1);
  assert.equal(registry.getByDomain("binary_sensor")[0].objectId, "window");
});

test("supports unsubscribe and clear", () => {
  const registry = new ESPHomeEntityRegistry();
  let count = 0;
  const unsubscribe = registry.subscribe(() => count++);
  registry.update({ id: "sensor/a", state: "1" });
  unsubscribe();
  registry.clear();
  assert.equal(count, 1);
  assert.equal(registry.getAll().length, 0);
});


test("removes an entity and notifies subscribers with the removed instance", () => {
  const registry = new ESPHomeEntityRegistry();
  const changes = [];
  registry.subscribe((change) => changes.push(change));
  const entity = registry.update({ id: "switch/relay", state: "ON" });
  assert.equal(registry.remove(entity.id), true);
  assert.equal(registry.get(entity.id), null);
  assert.equal(changes.at(-1).type, "removed");
  assert.equal(changes.at(-1).entity, entity);
  assert.equal(registry.remove(entity.id), false);
});

test("clear reports the entities that need lifecycle disposal", () => {
  const registry = new ESPHomeEntityRegistry();
  registry.update({ id: "sensor/a", state: "1" });
  registry.update({ id: "switch/b", state: "ON" });
  let change;
  registry.subscribe((value) => { change = value; });
  registry.clear();
  assert.equal(change.type, "cleared");
  assert.deepEqual(change.entities.map((entity) => entity.id), ["sensor/a", "switch/b"]);
  assert.equal(registry.getAll().length, 0);
});


test("partial updates preserve valid attributes and explicitly clear unavailable capabilities", () => {
  const registry = new ESPHomeEntityRegistry();
  registry.update({
    id: "light/rgb",
    state: "ON",
    unit_of_measurement: "°C",
    color: { r: 255, g: 0, b: 0 },
  });

  const updated = registry.update({ id: "light/rgb", state: "OFF", color: null });

  assert.equal(updated.attributes.unit_of_measurement, "°C");
  assert.equal(updated.attributes.color, null);
  assert.equal(updated.state, "OFF");
});

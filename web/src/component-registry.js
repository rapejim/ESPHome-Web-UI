(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) Object.assign(root, api);
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  function clearTimerHandles(value) {
    if (value === null || value === undefined) return;
    if (typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
      for (const handle of Object.values(value)) clearTimerHandles(handle);
      return;
    }
    clearTimeout(value);
    clearInterval(value);
  }
  function disposeComponentCard(card) {
    if (!card) return;
    for (const key of Object.keys(card)) {
      if (!/timer/i.test(key)) continue;
      clearTimerHandles(card[key]);
      card[key] = null;
    }
    if (typeof card.remove === "function") card.remove();
  }
  class ESPHomeComponentRegistry {
    constructor(components = {}) {
      this.components = new Map();
      for (const [domain, component] of Object.entries(components)) this.register(domain, component);
    }
    register(domain, component) {
      if (typeof domain !== "string" || !domain) throw new TypeError("El dominio debe ser una cadena no vacía.");
      if (!component || typeof component.create !== "function" || typeof component.update !== "function" || typeof component.dispose !== "function") {
        throw new TypeError(`El componente "${domain}" debe implementar create(), update() y dispose().`);
      }
      this.components.set(domain, { create: component.create, update: component.update, dispose: component.dispose, loadDetails: component.loadDetails === true });
      return this;
    }
    get(domain) { return this.components.get(domain) || null; }
    has(domain) { return this.components.has(domain); }
    getDomains() { return [...this.components.keys()].filter((domain) => domain !== "*"); }
  }
  function createDefaultESPHomeComponentRegistry() {
    const adapt = (create, update, loadDetails = false) => ({
      create: (entity, context) => create(entity, context.command, context.api),
      update: (instance, entity, context) => update(instance, entity, context.command, context.api),
      dispose: disposeComponentCard,
      loadDetails,
    });
    return new ESPHomeComponentRegistry({
      sensor: adapt(createSensorCard, updateSensorCard),
      text_sensor: adapt(createTextSensorCard, updateTextSensorCard),
      binary_sensor: adapt(createBinarySensorCard, updateBinarySensorCard),
      switch: adapt(createSwitchCard, updateSwitchCard),
      button: adapt(createButtonCard, updateButtonCard),
      light: adapt(createLightCard, updateLightCard, true),
      fan: adapt(createFanCard, updateFanCard),
      climate: adapt(createClimateCard, updateClimateCard, true),
      cover: adapt(createCoverCard, updateCoverCard, true),
      number: adapt(createNumberCard, updateNumberCard, true),
      select: adapt(createSelectCard, updateSelectCard, true),
      "*": {
        create: (entity, context) => context.createFallbackCard(entity),
        update: (instance, entity, context) => context.updateFallbackCard(instance, entity),
        dispose: disposeComponentCard,
      },
    });
  }
  return { ESPHomeComponentRegistry, createDefaultESPHomeComponentRegistry, disposeComponentCard };
});
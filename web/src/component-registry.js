(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) Object.assign(root, api);
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  class ESPHomeComponentRegistry {
    constructor(components = {}) {
      this.components = new Map();
      for (const [domain, component] of Object.entries(components)) this.register(domain, component);
    }
    register(domain, component) {
      if (typeof domain !== "string" || !domain) throw new TypeError("El dominio debe ser una cadena no vacía.");
      if (!component || typeof component.create !== "function" || typeof component.update !== "function") {
        throw new TypeError(`El componente "${domain}" debe implementar create() y update().`);
      }
      this.components.set(domain, {
        create: component.create,
        update: component.update,
        loadDetails: component.loadDetails === true,
      });
      return this;
    }
    get(domain) { return this.components.get(domain) || null; }
    has(domain) { return this.components.has(domain); }
    getDomains() { return [...this.components.keys()].filter((domain) => domain !== "*"); }
  }

  function createDefaultESPHomeComponentRegistry() {
    const simple = (create, update) => ({
      create: (entity) => create(entity),
      update: (card, entity) => update(card, entity),
    });
    const command = (create, update, loadDetails = false) => ({
      create: (entity, context) => create(entity, context.onCommand),
      update: (card, entity) => update(card, entity),
      loadDetails,
    });
    return new ESPHomeComponentRegistry({
      sensor: simple(createSensorCard, updateSensorCard),
      text_sensor: simple(createTextSensorCard, updateTextSensorCard),
      binary_sensor: simple(createBinarySensorCard, updateBinarySensorCard),
      switch: command(createSwitchCard, updateSwitchCard),
      button: command(createButtonCard, updateButtonCard),
      light: command(createLightCard, updateLightCard),
      fan: command(createFanCard, updateFanCard),
      climate: command(createClimateCard, updateClimateCard, true),
      cover: command(createCoverCard, updateCoverCard, true),
      number: command(createNumberCard, updateNumberCard, true),
      select: command(createSelectCard, updateSelectCard, true),
      "*": {
        create: (entity, context) => context.createFallbackCard(entity),
        update: (card, entity, context) => context.updateFallbackCard(card, entity),
      },
    });
  }
  return { ESPHomeComponentRegistry, createDefaultESPHomeComponentRegistry };
});

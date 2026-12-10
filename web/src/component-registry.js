import { createSensorCard, updateSensorCard } from "./sensor-component.js";
import { createTextSensorCard, updateTextSensorCard } from "./text-sensor-component.js";
import { createBinarySensorCard, updateBinarySensorCard } from "./binary-sensor-component.js";
import { createSwitchCard, updateSwitchCard } from "./switch-component.js";
import { createButtonCard, updateButtonCard } from "./button-component.js";
import { createLightCard, updateLightCard } from "./light-component.js";
import { createFanCard, updateFanCard } from "./fan-component.js";
import { createClimateCard, updateClimateCard } from "./climate-component.js";
import { createCoverCard, updateCoverCard } from "./cover-component.js";
import { createNumberCard, updateNumberCard } from "./number-component.js";
import { createSelectCard, updateSelectCard } from "./select-component.js";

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
  // Card implementations per domain: [create, update, loadDetails].
  const DEFAULT_CARDS = {
    sensor: [createSensorCard, updateSensorCard],
    text_sensor: [createTextSensorCard, updateTextSensorCard],
    binary_sensor: [createBinarySensorCard, updateBinarySensorCard],
    switch: [createSwitchCard, updateSwitchCard],
    button: [createButtonCard, updateButtonCard],
    light: [createLightCard, updateLightCard, true],
    fan: [createFanCard, updateFanCard],
    climate: [createClimateCard, updateClimateCard, true],
    cover: [createCoverCard, updateCoverCard, true],
    number: [createNumberCard, updateNumberCard, true],
    select: [createSelectCard, updateSelectCard, true],
  };
  function createDefaultESPHomeComponentRegistry(cards = DEFAULT_CARDS) {
    const components = {};
    for (const [domain, [create, update, loadDetails = false]] of Object.entries(cards)) {
      components[domain] = {
        create: (entity, context) => create(entity, context.command, context.api),
        update: (instance, entity, context) => update(instance, entity, context.command, context.api),
        dispose: disposeComponentCard,
        loadDetails,
      };
    }
    components["*"] = {
      create: (entity, context) => context.createFallbackCard(entity),
      update: (instance, entity, context) => context.updateFallbackCard(instance, entity),
      dispose: disposeComponentCard,
    };
    return new ESPHomeComponentRegistry(components);
  }
  export { DEFAULT_CARDS, ESPHomeComponentRegistry, createDefaultESPHomeComponentRegistry, disposeComponentCard };

import { createLightCard, updateLightCard } from "./light-component.js";
import { createFanCard, updateFanCard } from "./fan-component.js";
import { createClimateCard, updateClimateCard } from "./climate-component.js";
import { createCoverCard, updateCoverCard } from "./cover-component.js";
import { clearTimers } from "./draft.js";
import { createEntityCard } from "./entity-engine.js";
import { DOMAINS } from "./domains.js";
import { setIcon } from "./tile.js";

// Pending timers (debounced commands, drafts) are cancelled with the card.
function disposeComponentCard(card) {
  if (!card) return;
  clearTimers(card);
  card.remove?.();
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

// Card implementations per domain: [create, update, loadDetails]. Simple
// domains come from their descriptors (domains.js); light, fan, climate and
// cover are composite. "*" renders any other domain as a read-only tile.
const DEFAULT_CARDS = {
  ...Object.fromEntries(Object.entries(DOMAINS).map(([domain, d]) => [domain, [...createEntityCard(d), d.control === "range" || d.control === "options"]])),
  light: [createLightCard, updateLightCard, true],
  fan: [createFanCard, updateFanCard],
  climate: [createClimateCard, updateClimateCard, true],
  cover: [createCoverCard, updateCoverCard, true],
};

function createDefaultESPHomeComponentRegistry(cards = DEFAULT_CARDS) {
  const components = {};
  for (const [domain, [create, update, loadDetails = false]] of Object.entries(cards)) {
    components[domain] = {
      create: (entity, context) => create(entity, context.command, context.api),
      update: (instance, entity, context) => { update(instance, entity, context.command, context.api); setIcon(instance, entity); },
      dispose: disposeComponentCard,
      loadDetails,
    };
  }
  return new ESPHomeComponentRegistry(components);
}

export { DEFAULT_CARDS, ESPHomeComponentRegistry, createDefaultESPHomeComponentRegistry, disposeComponentCard };

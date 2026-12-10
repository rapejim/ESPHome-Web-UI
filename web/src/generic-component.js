import { createTile, setTile } from "./tile.js";

// Read-only tile for domains without a dedicated component.
function createGenericCard(entity) {
  const card = createTile(entity, "generic-card", { icon: "•", value: true });
  updateGenericCard(card, entity);
  return card;
}
function updateGenericCard(card, entity) {
  const a = entity.attributes || {}, raw = entity.state ?? a.state ?? a.value;
  setTile(card, { name: entity.name || entity.id, value: raw, unit: a.unit_of_measurement || a.uom || "", state: entity.description || entity.domain, size: "1x1" });
}
export { createGenericCard, updateGenericCard };

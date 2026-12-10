import { createTile, setTile } from "./tile.js";

function getTextSensorPresentation(entity) {
  const a = entity.attributes || {}, raw = entity.state ?? a.value ?? a.state;
  return { title: entity.name || entity.objectId || "Sensor de texto", value: raw == null || raw === "" ? "—" : String(raw), description: entity.description || "" };
}
function createTextSensorCard(entity) {
  const card = createTile(entity, "text-card", { icon: "≡", value: true });
  updateTextSensorCard(card, entity);
  return card;
}
// Long texts take a wide tile.
function updateTextSensorCard(card, entity) {
  const v = getTextSensorPresentation(entity);
  setTile(card, { name: v.title, value: v.value, state: v.description, size: v.value.length > 14 ? "2x1" : "1x1" });
}
export { getTextSensorPresentation, createTextSensorCard, updateTextSensorCard };

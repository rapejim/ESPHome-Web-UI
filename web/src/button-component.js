import { button } from "./controls.js";
import { createTile, setTile } from "./tile.js";

function getButtonPresentation(entity) {
  return { name: entity.name || entity.objectId || "Botón", description: entity.attributes?.device_class || "Acción" };
}
function createButtonCard(entity, onPress) {
  const card = createTile(entity, "button-card", { icon: "↯" });
  card._tile.head.append(button("Pulsar", () => onPress(entity.id, "press"), "primary"));
  updateButtonCard(card, entity);
  return card;
}
function updateButtonCard(card, entity) {
  const v = getButtonPresentation(entity);
  setTile(card, { name: v.name, state: v.description, size: "1x1" });
}
export { getButtonPresentation, createButtonCard, updateButtonCard };

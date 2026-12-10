import { createTile, setTile } from "./tile.js";

const ON = [true, 1, "ON", "on", "true", "True"], OFF = [false, 0, "OFF", "off", "false", "False"];
function getBinarySensorPresentation(entity) {
  const active = ON.includes(entity.state) ? true : OFF.includes(entity.state) ? false : null;
  return { title: entity.name || entity.objectId || "Sensor binario", active, value: active === null ? "Desconocido" : active ? "Activo" : "Inactivo", description: entity.attributes?.device_class || entity.description || "" };
}
function createBinarySensorCard(entity) {
  const card = createTile(entity, "binary-card", { icon: "◉", value: true });
  updateBinarySensorCard(card, entity);
  return card;
}
function updateBinarySensorCard(card, entity) {
  const v = getBinarySensorPresentation(entity);
  setTile(card, { name: v.title, value: v.value, state: v.description, active: v.active, size: "1x1" });
}
export { getBinarySensorPresentation, createBinarySensorCard, updateBinarySensorCard };

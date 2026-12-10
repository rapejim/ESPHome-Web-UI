import { createTile, setTile } from "./tile.js";

// ESPHome sends the state already formatted ("22.4 °C"); the unit is shown
// small next to the number, so it is removed from the value.
function getSensorPresentation(entity) {
  const a = entity.attributes || {}, unit = a.unit_of_measurement || a.uom || "";
  let value = entity.state == null || entity.state === "" ? "—" : String(entity.state);
  if (unit && value.endsWith(unit)) value = value.slice(0, -unit.length).trim();
  return { title: entity.name || entity.objectId || "Sensor", value, unit, description: entity.description || "" };
}
function createSensorCard(entity) {
  const card = createTile(entity, "sensor-card", { icon: "◔", value: true });
  updateSensorCard(card, entity);
  return card;
}
function updateSensorCard(card, entity) {
  const v = getSensorPresentation(entity);
  setTile(card, { name: v.title, value: v.value, unit: v.unit, state: v.description, size: "1x1" });
}
export { getSensorPresentation, createSensorCard, updateSensorCard };

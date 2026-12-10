import { toggle, setToggle } from "./controls.js";
import { createTile, setTile } from "./tile.js";

function getSwitchPresentation(entity) {
  const raw = entity.state;
  const isOn = raw === true || raw === 1 || raw === "ON" || raw === "on" || raw === "true";
  const isOff = raw === false || raw === 0 || raw === "OFF" || raw === "off" || raw === "false";
  return { name: entity.name || entity.objectId || "Interruptor", isOn: isOn ? true : isOff ? false : null, state: isOn ? "Encendido" : isOff ? "Apagado" : "Desconocido", action: isOn ? "turn_off" : "turn_on" };
}
function createSwitchCard(entity, onCommand) {
  const card = createTile(entity, "switch-card", { icon: "⏻" });
  card._toggle = toggle(entity.name, () => onCommand(entity.id, card._action || "turn_on"));
  card._tile.head.append(card._toggle);
  updateSwitchCard(card, entity);
  return card;
}
function updateSwitchCard(card, entity) {
  const v = getSwitchPresentation(entity);
  card._action = v.action;
  setToggle(card._toggle, v.isOn);
  card._toggle.setAttribute("aria-label", v.name);
  setTile(card, { name: v.name, state: v.state, active: v.isOn, size: "1x1" });
}
export { getSwitchPresentation, createSwitchCard, updateSwitchCard };

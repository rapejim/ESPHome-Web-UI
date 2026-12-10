import { svg } from "./dom.js";
import { toggle, setToggle, toggleRow, slider, setSlider, sliderValue } from "./controls.js";
import { later, hold, pick } from "./draft.js";
import { createTile, setTile } from "./tile.js";

const isFanOn = (s) => s === true || s === 1 || s === "ON" || s === "on" || s === "true";
function getFanPresentation(e) {
  const a = e.attributes || {}, speed = Number(a.speed_level), count = Number(a.speed_count);
  const supportsSpeed = Number.isFinite(speed) && Number.isFinite(count) && count >= 1;
  return {
    name: e.name || e.objectId || "Ventilador", isOn: isFanOn(e.state), state: isFanOn(e.state) ? "Encendido" : "Apagado",
    speedLevel: supportsSpeed ? Math.max(1, Math.min(count, Math.floor(speed) || 1)) : 1, speedCount: supportsSpeed ? Math.floor(count) : 1,
    supportsSpeed, oscillation: isFanOn(a.oscillation), supportsOscillation: "oscillation" in a,
  };
}
function buildFanCommandParams(o) {
  const p = new URLSearchParams();
  if (o.supportsSpeed) {
    const max = Math.max(1, Math.floor(Number(o.speedCount) || 1)), n = Math.floor(Number(o.speedLevel));
    if (Number.isFinite(n)) p.set("speed_level", String(Math.max(1, Math.min(max, n))));
  }
  if (o.supportsOscillation) p.set("oscillation", o.oscillation ? "ON" : "OFF");
  return p;
}
const ICON = ["M16 16c-1-8 7-12 11-7 3 4-1 9-7 8M16 16c8-1 12 7 7 11-4 3-9-1-8-7M16 16c1 8-7 12-11 7-3-4 1-9 7-8M16 16C8 17 4 9 9 5c4-3 9 1 8 7", "*M18.4 16a2.4 2.4 0 1 1-4.8 0a2.4 2.4 0 1 1 4.8 0"];

function createFanCard(e, send) {
  const card = createTile(e, "fan-card", { icon: svg(ICON, 32), body: true });
  const schedule = () => later(card, "send", () => {
    const o = { ...card._view, speedLevel: sliderValue(card._speed), oscillation: card._osc.getAttribute("aria-checked") === "true" };
    hold(card, { speed: o.speedLevel, osc: o.oscillation });
    send(e.id, "turn_on", buildFanCommandParams(o));
  }, 100);
  const power = toggle(e.name, () => send(e.id, card._view.isOn ? "turn_off" : "turn_on"));
  card._speed = slider("Velocidad", { onChange: schedule });
  const [row, osc] = toggleRow("Oscilación", () => { setToggle(osc, osc.getAttribute("aria-checked") !== "true"); schedule(); });
  Object.assign(card, { _power: power, _osc: osc, _oscRow: row, _refresh: () => updateFanCard(card, card._entity) });
  card._tile.head.append(power);
  card._tile.body.append(card._speed, row);
  updateFanCard(card, e);
  return card;
}
function updateFanCard(card, e) {
  const v = card._view = getFanPresentation(e);
  card._entity = e;
  setTile(card, { name: v.name, state: v.state, active: v.isOn, size: v.supportsSpeed || v.supportsOscillation ? "2x2" : "1x1" });
  setToggle(card._power, v.isOn);
  card._speed.hidden = !v.supportsSpeed;
  card._oscRow.hidden = !v.supportsOscillation;
  card._tile.body.hidden = !v.supportsSpeed && !v.supportsOscillation;
  const drafted = card._draft && "speed" in card._draft;
  setSlider(card._speed, pick(card, "speed", v.speedLevel), { min: 1, max: v.speedCount, step: 1, force: drafted });
  setToggle(card._osc, pick(card, "osc", v.oscillation));
}
export { isFanOn, getFanPresentation, buildFanCommandParams, createFanCard, updateFanCard };

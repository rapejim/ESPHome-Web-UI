import { h } from "./dom.js";
import { num, clamp, formatNumber, slider, setSlider, sliderValue, numberInput, setNumberInput } from "./controls.js";
import { hold, pick } from "./draft.js";
import { createTile, setTile } from "./tile.js";

function getNumberPresentation(entity) {
  const a = entity.attributes || {}, value = num(a.value) ?? num(entity.state), min = num(a.min_value) ?? num(a.min), max = num(a.max_value) ?? num(a.max), step = num(a.step);
  return {
    name: entity.name || entity.objectId || "Número", value, min, max, step: step > 0 ? step : 1,
    unit: typeof a.uom === "string" ? a.uom : typeof a.unit_of_measurement === "string" ? a.unit_of_measurement : "",
    mode: a.mode === 1 || a.mode === "box" ? "box" : "slider", hasRange: min !== null && max !== null && max > min,
  };
}
const clampNumber = (value, min, max) => { const n = num(value); return n === null ? null : clamp(n, num(min) ?? n, num(max) ?? n); };
function buildNumberCommandParams(value, min, max) {
  const raw = num(value), n = raw === null ? null : Number.isFinite(min) && Number.isFinite(max) ? clampNumber(raw, min, max) : raw, p = new URLSearchParams();
  if (n !== null) p.set("value", String(n));
  return p;
}

// Slider when the device reports a range, number box otherwise.
function createNumberCard(entity, onCommand) {
  const card = createTile(entity, "number-card", { icon: "±", body: true });
  const send = (value) => {
    const v = card._view, params = buildNumberCommandParams(value, v.hasRange ? v.min : null, v.hasRange ? v.max : null);
    if (!params.has("value")) return;
    hold(card, { value: Number(params.get("value")) });
    onCommand(entity.id, "set", params);
  };
  card._slider = slider("Valor", { onChange: send });
  card._input = numberInput("Valor", () => send(card._input.value));
  card._box = h("label", { className: "field row" }, h("span", null, "Valor"), card._input);
  card._tile.body.append(card._slider, card._box);
  card._refresh = () => updateNumberCard(card, card._entity);
  updateNumberCard(card, entity);
  return card;
}
function updateNumberCard(card, entity) {
  const v = card._view = getNumberPresentation(entity);
  card._entity = entity;
  const value = pick(card, "value", v.value, (a, b) => Math.abs(a - b) < 1e-6);
  setTile(card, { name: v.name, state: v.value === null ? "Sin valor" : "", size: "2x1" });
  card._slider.hidden = !v.hasRange || value === null;
  card._box.hidden = v.hasRange;
  if (v.hasRange) setSlider(card._slider, value === null ? null : clampNumber(value, v.min, v.max), { min: v.min, max: v.max, step: v.step, format: (n) => formatNumber(n, v.step, v.unit), force: card._draft && "value" in card._draft });
  else setNumberInput(card._input, value, { step: v.step });
}
export { getNumberPresentation, clampNumber, buildNumberCommandParams, createNumberCard, updateNumberCard };

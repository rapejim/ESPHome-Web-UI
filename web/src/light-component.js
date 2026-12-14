import { h } from "./dom.js";
import { num, clamp, toggle, setToggle, slider, setSlider, sliderValue } from "./controls.js";
import { dropdown } from "./option-control.js";
import { later, hold, pick } from "./draft.js";
import { createTile, setTile } from "./tile.js";
import * as T from "./i18n/index.js";

const channel = (value) => clamp(Math.round(num(value) ?? 0), 0, 255);
const list = (value) => Array.isArray(value) ? [...new Set(value.filter((item) => typeof item === "string" && item.length))] : [];
const hasRgb = (color) => !!color && ["r", "g", "b"].every((key) => num(color[key]) !== null);

function getLightPresentation(entity) {
  const a = entity.attributes || {};
  const color = a.color && typeof a.color === "object" ? a.color : null;
  const colorMode = typeof a.color_mode === "string" ? a.color_mode.toLowerCase() : "";
  const supportsColor = hasRgb(color) || ["rgb", "rgbw", "rgbct", "rgbww"].includes(colorMode);
  const brightness = num(a.brightness);
  const white = num(a.white_value ?? (colorMode === "rgbww" ? undefined : color?.w));
  const temp = num(a.color_temp), colorTemp = temp > 0 ? Math.round(temp) : null;
  const minMireds = num(a.min_mireds), maxMireds = num(a.max_mireds);
  const effects = list(a.effects);
  const isOn = entity.state === "ON" || entity.state === true;
  return {
    name: entity.name || entity.objectId || T.lightName,
    isOn,
    state: isOn ? T.lightOn : T.lightOff,
    colorMode,
    supportsColor,
    supportsBrightness: brightness !== null,
    brightness: brightness !== null ? channel(brightness) : 255,
    color: supportsColor ? (hasRgb(color) ? color : { r: 255, g: 255, b: 255 }) : null,
    supportsWhite: white !== null || ["white", "rgbw"].includes(colorMode),
    whiteValue: white !== null ? channel(white) : 0,
    supportsColorTemperature: colorTemp !== null || ["color_temp", "rgbct"].includes(colorMode),
    colorTemp,
    minMireds: minMireds > 0 ? Math.ceil(minMireds) : null,
    maxMireds: maxMireds > 0 ? Math.floor(maxMireds) : null,
    effects,
    effect: typeof a.effect === "string" ? a.effect : "None",
    supportsEffects: effects.length > 1,
  };
}

// Colour temperature: ESPHome speaks mireds, people read kelvin (warm on the left).
const toKelvin = (mireds) => Math.round(1e6 / mireds);
function getKelvinRange(view) {
  let low = view.maxMireds ? toKelvin(view.maxMireds) : 2000;
  let high = view.minMireds ? toKelvin(view.minMireds) : 6500;
  if (view.colorTemp) { const k = toKelvin(view.colorTemp); low = Math.min(low, k); high = Math.max(high, k); }
  return [low, high];
}
// Approximate RGB of a black body at `kelvin` (Tanner Helland's fit).
function kelvinToRgb(kelvin) {
  const t = clamp(kelvin, 1000, 40000) / 100;
  const r = t <= 66 ? 255 : 329.7 * (t - 60) ** -0.1332;
  const g = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * (t - 60) ** -0.0755;
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  return [r, g, b].map(channel);
}
const toHex = (c) => "#" + [c.r, c.g, c.b].map((v) => channel(v).toString(16).padStart(2, "0")).join("");

function buildLightCommandParams(s = {}) {
  const params = new URLSearchParams();
  params.set("transition", String(clamp(num(s.transition ?? 0.3) ?? 0.3, 0, 10)));
  if (s.supportsBrightness && num(s.brightness) !== null) params.set("brightness", String(channel(s.brightness)));
  const hex = String(s.color ?? "").replace(/^#/, "");
  if (s.supportsColor && /^[0-9a-f]{6}$/i.test(hex)) ["r", "g", "b"].forEach((key, i) => params.set(key, String(parseInt(hex.slice(i * 2, i * 2 + 2), 16))));
  if (s.supportsWhite && num(s.whiteValue) !== null) params.set("white_value", String(channel(s.whiteValue)));
  if (s.supportsColorTemperature && num(s.colorTemp) > 0) {
    const min = s.minMireds ?? 1, max = s.maxMireds ?? 65535;
    if (min > 0 && max >= min) params.set("color_temp", String(clamp(Math.round(s.colorTemp), min, max)));
  }
  if (typeof s.effect === "string" && s.effect) params.set("effect", s.effect);
  return params;
}

const percent = (value) => Math.round(value / 2.55) + " %";
// Transition times in seconds, written with the decimal separator of the language.
const TRANSITIONS = ["0", "0.1", "0.3", "0.5", "1", "2", "5", "10"].map((value) => [value, +value ? Number(value).toLocaleString(T.LOCALE) + " s" : T.instant]);
const effectLabel = (value) => [value === "None" ? T.noEffect : value];

function createLightCard(entity, onCommand) {
  const card = createTile(entity, "light-card", { body: true });
  const send = (action, params) => onCommand(entity.id, action, params);
  const schedule = () => later(card, "send", flush, 100);
  const c = card._controls = {
    toggle: toggle(entity.name, () => {
      clearTimeout(card._timers?.send);
      card._view.isOn ? send("turn_off", buildLightCommandParams({ transition: c.transition.value })) : send("turn_on", buildLightCommandParams(settings()));
    }),
    color: h("input", { type: "color", className: "color", "aria-label": T.pickColor, oninput: () => tint(card, c.color.value), onchange: schedule }),
    brightness: slider(T.brightness, { format: percent, onChange: schedule }),
    white: slider(T.whiteChannel, { format: percent, onChange: schedule }),
    temp: slider(T.temperature, { className: "ct", format: (k) => Math.round(k) + " K", onInput: (k) => paintTemp(card, k), onChange: schedule }),
    effect: dropdown(T.effect, effectLabel),
    transition: h("select", { className: "input", "aria-label": T.transitionTime }, TRANSITIONS.map(([value, label]) => h("option", { value, selected: value === "0.3" }, label))),
  };
  c.colorField = h("label", { className: "field row" }, h("span", null, T.color), c.color);
  c.transitionField = h("label", { className: "field row" }, h("span", null, T.transition), c.transition);

  function settings() {
    const v = card._view;
    return {
      supportsColor: v.supportsColor, supportsBrightness: v.supportsBrightness, supportsWhite: v.supportsWhite,
      supportsColorTemperature: v.supportsColorTemperature, minMireds: v.minMireds, maxMireds: v.maxMireds, color: c.color.value, brightness: sliderValue(c.brightness), whiteValue: sliderValue(c.white),
      colorTemp: v.supportsColorTemperature ? Math.round(1e6 / sliderValue(c.temp)) : null, transition: c.transition.value,
    };
  }
  function flush() {
    const s = settings();
    hold(card, { color: s.color, brightness: s.brightness, white: s.whiteValue, temp: s.colorTemp }, 4000);
    send("turn_on", buildLightCommandParams(s));
  }
  function sendEffect(value) {
    hold(card, { effect: value }, 4000);
    send("turn_on", buildLightCommandParams({ effect: value, transition: c.transition.value }));
  }
  card._sendEffect = sendEffect;
  card._tile.head.append(c.toggle);
  card._tile.body.append(c.colorField, c.brightness, c.white, c.temp, c.effect.field, c.transitionField);
  card._refresh = () => updateLightCard(card, card._entity);
  updateLightCard(card, entity);
  return card;
}

// The tile tint (and with it the preview dot) follows the light colour.
const tint = (card, hex) => card.style.setProperty("--tint", [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" "));

// The tile tint follow the white tone unless the light shows a colour.
function paintTemp(card, kelvin) {
  const v = card._view;
  if (v.supportsColor && v.colorMode !== "color_temperature" || !(kelvin > 0)) return;
  card.style.setProperty("--tint", kelvinToRgb(kelvin).join(" "));
}

function updateLightCard(card, entity) {
  const v = card._view = getLightPresentation(entity), c = card._controls;
  card._entity = entity;
  const extra = v.supportsColor || v.supportsBrightness || v.supportsWhite || v.supportsColorTemperature || v.supportsEffects;
  setTile(card, { name: v.name, state: v.state, active: v.isOn, size: extra ? "2x2" : "1x1" });
  setToggle(c.toggle, v.isOn);
  c.colorField.hidden = !v.supportsColor;
  c.brightness.hidden = !v.supportsBrightness;
  c.white.hidden = !v.supportsWhite;
  c.temp.hidden = !v.supportsColorTemperature;
  c.transitionField.hidden = !extra;
  const drafted = (key) => card._draft && key in card._draft;
  if (v.supportsColor) {
    const hex = pick(card, "color", toHex(v.color), (a, b) => a.toLowerCase() === b.toLowerCase());
    if (drafted("color") || document.activeElement !== c.color) c.color.value = hex;
    tint(card, hex);
  }
  if (v.supportsBrightness) setSlider(c.brightness, pick(card, "brightness", v.brightness), { min: 0, max: 255, step: 1, force: drafted("brightness") });
  if (v.supportsWhite) setSlider(c.white, pick(card, "white", v.whiteValue), { min: 0, max: 255, step: 1, force: drafted("white") });
  if (v.supportsColorTemperature) {
    const [min, max] = getKelvinRange(v), mireds = pick(card, "temp", v.colorTemp);
    setSlider(c.temp, mireds ? toKelvin(mireds) : null, { min, max, step: 50, force: drafted("temp") });
    paintTemp(card, sliderValue(c.temp));
  }
  c.effect.update(v.supportsEffects ? v.effects : [], pick(card, "effect", v.effect), card._sendEffect);
}

export { getLightPresentation, buildLightCommandParams, createLightCard, updateLightCard, kelvinToRgb, getKelvinRange };

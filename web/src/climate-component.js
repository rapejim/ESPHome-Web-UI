import { svg } from "./dom.js";
import { num, slider, setSlider } from "./controls.js";
import { dropdown } from "./option-control.js";
import { hold, pick } from "./draft.js";
import { createTile, setTile } from "./tile.js";

const list = (value) => Array.isArray(value) ? [...new Set(value.filter((item) => typeof item === "string" && item.length))] : [];
const number = num;
const LABELS={HEATING:"Calentando",COOLING:"Enfriando",IDLE:"En reposo",DRYING:"Deshumidificando",FAN:"Ventilando",OFF:"Apagado",HEAT:"Calor",COOL:"Frío",AUTO:"Automático",HEAT_COOL:"Calor / frío",FAN_ONLY:"Solo ventilador",DRY:"Deshumidificar",ON:"Encendido",LOW:"Bajo",MEDIUM:"Medio",HIGH:"Alto",MIDDLE:"Intermedio",FOCUS:"Dirigido",DIFFUSE:"Difuso",QUIET:"Silencioso",BOTH:"Ambos",VERTICAL:"Vertical",HORIZONTAL:"Horizontal",NONE:"Ninguno",ECO:"Eco",AWAY:"Ausente",BOOST:"Potencia",COMFORT:"Confort",HOME:"Casa",SLEEP:"Sueño",ACTIVITY:"Actividad"};
const ICONS={OFF:"⏻",HEAT:"☀",COOL:"❄",AUTO:"A",HEAT_COOL:"↔",FAN_ONLY:"✣",DRY:"💧",ON:"⏻",LOW:"Ⅰ",MEDIUM:"Ⅱ",HIGH:"Ⅲ",MIDDLE:"Ⅱ",QUIET:"◌",FOCUS:"➤",DIFFUSE:"✣",BOTH:"↕",VERTICAL:"↕",HORIZONTAL:"↔",NONE:"—",ECO:"♧",AWAY:"⌂",BOOST:"⚡",COMFORT:"♥",HOME:"⌂",SLEEP:"☾",ACTIVITY:"↗"};

function getClimatePresentation(entity){
  const a=entity.attributes||{},modes=list(a.modes),fanModes=list([...(a.fan_modes||[]),...(a.custom_fan_modes||[])]),swingModes=list(a.swing_modes),presets=list([...(a.presets||[]),...(a.custom_presets||[])]);
  const low=number(a.target_temperature_low),high=number(a.target_temperature_high),target=number(a.target_temperature);
  return {name:entity.name||entity.objectId||"Climatización",mode:typeof a.mode==="string"?a.mode:"OFF",action:typeof a.action==="string"?a.action:"",modes,fanModes,swingModes,presets,fanMode:typeof a.custom_fan_mode==="string"?a.custom_fan_mode:(typeof a.fan_mode==="string"?a.fan_mode:""),swingMode:typeof a.swing_mode==="string"?a.swing_mode:"",preset:typeof a.custom_preset==="string"?a.custom_preset:(typeof a.preset==="string"?a.preset:""),currentTemperature:number(a.current_temperature),currentHumidity:number(a.current_humidity),targetTemperature:target,targetLow:low,targetHigh:high,twoPoint:low!==null&&high!==null,minTemperature:number(a.min_temp),maxTemperature:number(a.max_temp),step:number(a.step)>0?number(a.step):0.5,unit:a.temperature_unit===1?"°F":a.temperature_unit===2?"K":"°C"};
}
function buildClimateCommandParams(values = {}) {
  const p = new URLSearchParams();
  for (const k of ["mode", "fan_mode", "swing_mode", "preset"]) if (typeof values[k] === "string" && values[k]) p.set(k, values[k]);
  for (const k of ["target_temperature", "target_temperature_low", "target_temperature_high"]) { const v = num(values[k]); if (v !== null) p.set(k, String(v)); }
  return p;
}
const label = (value) => LABELS[value] || String(value).replaceAll("_", " ");
// Chip content: icon and translated label. Power states use an SVG so they
// render the same with every font.
const decorate = (value) => [value === "OFF" || value === "ON" ? svg(["M12 2v10M6.2 6.2a8 8 0 1 0 11.6 0"]) : ICONS[value] || "•", " " + label(value)];

const FIELDS = [["mode", "Modo", "modes"], ["fan_mode", "Ventilador", "fanModes", "fanMode"], ["swing_mode", "Oscilación", "swingModes", "swingMode"], ["preset", "Programa", "presets", "preset"]];
const TARGETS = [["target_temperature", "Temperatura objetivo", "targetTemperature"], ["target_temperature_low", "Temperatura mínima", "targetLow"], ["target_temperature_high", "Temperatura máxima", "targetHigh"]];

function createClimateCard(entity, onCommand) {
  const card = createTile(entity, "climate-card", { icon: "♨", value: true, body: true });
  const send = (values) => {
    if (!values.mode && !values.fan_mode && !values.swing_mode && !values.preset) hold(card, values, 5000);
    onCommand(entity.id, "set", buildClimateCommandParams(values));
  };
  card._targets = TARGETS.map(([key, text]) => slider(text, { onChange: (value) => send({ [key]: value }) }));
  card._fields = FIELDS.map(([key, title]) => dropdown(title, decorate));
  card._send = send;
  card._tile.body.append(...card._targets, ...card._fields.map((field) => field.field));
  card._refresh = () => updateClimateCard(card, card._entity);
  updateClimateCard(card, entity);
  return card;
}

function updateClimateCard(card, entity) {
  const v = getClimatePresentation(entity);
  card._entity = entity;
  const current = v.currentTemperature === null ? "—" : v.currentTemperature.toFixed(1);
  setTile(card, {
    name: v.name, value: current, unit: v.currentTemperature === null ? "" : v.unit,
    state: [label(v.mode), v.action && label(v.action), v.currentHumidity !== null && Math.round(v.currentHumidity) + " %"].filter(Boolean).join(" · "),
    active: v.mode !== "OFF", size: "2x3",
  });
  card.dataset.mode = v.mode.toLowerCase();
  // One target slider, or a low/high pair for two-point thermostats.
  const shown = v.twoPoint ? [1, 2] : v.targetTemperature !== null ? [0] : [];
  const format = (value) => Number(value).toFixed(1) + " " + v.unit;
  TARGETS.forEach(([key, , prop], index) => {
    const field = card._targets[index], server = v[prop];
    field.hidden = !shown.includes(index);
    if (field.hidden) return;
    const value = pick(card, key, server, (a, b) => Math.abs(a - b) < 0.001);
    const min = v.minTemperature ?? Math.max(0, value - 10), max = v.maxTemperature ?? value + 10;
    setSlider(field, value, { min, max, step: v.step, format, force: card._draft && key in card._draft });
  });
  FIELDS.forEach(([key, , options, prop = key], index) => card._fields[index].update(v[options], v[prop], (value) => card._send({ [key]: value })));
}

export { getClimatePresentation, buildClimateCommandParams, createClimateCard, updateClimateCard };

import { ICONS } from "./icons.js";

// Which icon a tile shows, from the most to the least specific:
//   1. the entity's own `icon` (mdi:<name>) when that drawing is in the set;
//   2. its device_class, with an "open" variant for doors, windows, garages
//      and locks;
//   3. the climate mode;
//   4. the domain, and a generic icon for anything else.
// Adding a mapping: list the device_class (or domain) next to an icon name.
const DOMAINS = {
  sensor: "gauge", text_sensor: "text", binary_sensor: "circle-double", switch: "toggle-switch",
  button: "gesture-tap", light: "lightbulb", fan: "fan", cover: "window-shutter", climate: "thermometer",
  number: "plus-minus", select: "format-list-bulleted", lock: "lock", valve: "valve", text: "form-textbox",
  date: "calendar", time: "clock", datetime: "calendar", event: "bell", update: "update", alarm_control_panel: "shield", water_heater: "water",
};
const CLASSES = {};
for (const [icon, list] of Object.entries({
  "thermometer": "temperature",
  "water": "humidity moisture water precipitation volume_storage",
  "battery": "battery battery_charging",
  "wifi": "signal_strength connectivity",
  "flash": "energy power voltage current apparent_power reactive_power power_factor",
  "weather-sunny": "illuminance light",
  "cloud": "aqi co co2 carbon_dioxide carbon_monoxide gas smoke pm1 pm25 pm10 nitrogen_dioxide volatile_organic_compounds",
  "clock": "duration timestamp date",
  "alert": "problem safety tamper",
  "volume-high": "sound sound_pressure",
  "motion-sensor": "motion moving occupancy presence",
  "door": "door gate opening",
  "window-closed": "window",
  "garage": "garage garage_door",
  "lock": "lock",
  "window-shutter": "awning blind curtain damper shade shutter",
  "power-plug": "outlet plug",
  "toggle-switch": "switch",
  "restart": "restart",
  "update": "update",
  "fire": "heat",
  "snowflake": "cold",
  "gauge": "pressure atmospheric_pressure",
})) for (const name of list.split(" ")) CLASSES[name] = icon;
const OPEN = { "door": "door-open", "window-closed": "window-open", "garage": "garage-open", "lock": "lock-open" };
// Other common MDI names for drawings of the set.
const ALIASES = {
  "power-socket-eu": "power-plug", "water-percent": "water", "thermostat": "thermometer", "blinds": "window-shutter",
  "run": "motion-sensor", "walk": "motion-sensor", "lightning-bolt": "flash", "brightness-5": "weather-sunny",
  "timer": "clock", "molecule-co2": "cloud",
};
// Options of climate drop-downs (modes, fan, swing, presets).
const OPTIONS = {
  OFF: "power", ON: "power", HEAT: "fire", COOL: "snowflake", AUTO: "autorenew", HEAT_COOL: "thermometer",
  FAN_ONLY: "fan", DRY: "water", LOW: "fan-speed-1", MEDIUM: "fan-speed-2", MIDDLE: "fan-speed-2", HIGH: "fan-speed-3",
  QUIET: "volume-low", FOCUS: "target", DIFFUSE: "weather-windy", BOTH: "arrow-all", VERTICAL: "arrow-up-down",
  HORIZONTAL: "arrow-left-right", NONE: "minus", ECO: "leaf", AWAY: "motion-sensor", BOOST: "flash",
  COMFORT: "heart", HOME: "home", SLEEP: "weather-night", ACTIVITY: "motion-sensor",
};

const isOpen = (state) => ["ON", "TRUE", "OPEN", "OPENING", "UNLOCKED", "UNLOCKING"].includes(String(state).toUpperCase());

function iconFor(entity) {
  const a = entity.attributes || {};
  const own = /^mdi:(.+)$/.exec(a.icon)?.[1];
  if (own) for (const name of [own, own.replace(/-(outline|variant)$/, "")]) {
    const icon = ALIASES[name] || name;
    if (ICONS[icon]) return icon;
  }
  const icon = CLASSES[a.device_class];
  if (icon) return OPEN[icon] && isOpen(entity.state) ? OPEN[icon] : icon;
  if (entity.domain === "climate" && a.mode !== "OFF" && OPTIONS[a.mode]) return OPTIONS[a.mode];
  if (entity.domain === "lock") return isOpen(entity.state) ? "lock-open" : "lock";
  return DOMAINS[entity.domain] || "dots-horizontal";
}

const optionIcon = (value) => OPTIONS[value] || null;

export { iconFor, optionIcon, DOMAINS, CLASSES, OPTIONS, ALIASES };

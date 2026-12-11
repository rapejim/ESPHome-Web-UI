import { num } from "./controls.js";

// Descriptors of the simple domains, rendered by entity-engine.js. Light,
// fan, climate and cover are composite domains with their own modules.
// Adding a domain: describe how to read it and which control it uses.
const ON = [true, 1, "ON", "on", "true", "True"], OFF = [false, 0, "OFF", "off", "false", "False"];
const onOff = (state) => ON.includes(state) ? true : OFF.includes(state) ? false : null;
const nameOf = (e, fallback) => e.name || e.objectId || fallback;
const unitOf = (a) => typeof a.unit_of_measurement === "string" ? a.unit_of_measurement : typeof a.uom === "string" ? a.uom : "";
const text = (value) => value == null || value === "" ? "—" : String(value);

const DOMAINS = {
  // ESPHome sends the state already formatted ("22.4 °C"); the unit is shown
  // small next to the number, so it is removed from the value.
  sensor: { kind: "sensor", value: true, read(e) {
    const unit = unitOf(e.attributes || {});
    let value = text(e.state);
    if (unit && value.endsWith(unit)) value = value.slice(0, -unit.length).trim();
    return { name: nameOf(e, "Sensor"), value, unit, state: e.description || "", size: "1x1" };
  } },
  // Long texts take a wide tile.
  text_sensor: { kind: "text", value: true, read(e) {
    const a = e.attributes || {}, value = text(e.state ?? a.value ?? a.state);
    return { name: nameOf(e, "Sensor de texto"), value, state: e.description || "", size: value.length > 14 ? "2x1" : "1x1" };
  } },
  binary_sensor: { kind: "binary", value: true, read(e) {
    const active = onOff(e.state);
    return { name: nameOf(e, "Sensor binario"), active, value: active === null ? "Desconocido" : active ? "Activo" : "Inactivo", state: e.attributes?.device_class || e.description || "", size: "1x1" };
  } },
  switch: { kind: "switch", control: "toggle", read(e) {
    const active = onOff(e.state);
    return { name: nameOf(e, "Interruptor"), active, state: active === null ? "Desconocido" : active ? "Encendido" : "Apagado", size: "1x1" };
  } },
  button: { kind: "button", control: "momentary", read: (e) => ({ name: nameOf(e, "Botón"), state: e.attributes?.device_class || "Acción", size: "1x1" }) },
  // Slider when the device reports a range, number box otherwise or when
  // ESPHome asks for one (mode box = 1).
  number: { kind: "number", control: "range", read(e) {
    const a = e.attributes || {}, value = num(a.value) ?? num(e.state), step = num(a.step);
    const range = { value, min: num(a.min_value) ?? num(a.min), max: num(a.max_value) ?? num(a.max), step: step > 0 ? step : 1, unit: unitOf(a), box: a.mode === 1 || a.mode === "box" };
    return { name: nameOf(e, "Número"), state: value === null ? "Sin valor" : "", size: "2x1", range };
  } },
  select: { kind: "select", control: "options", read(e) {
    const a = e.attributes || {};
    return { name: nameOf(e, "Selector"), size: "2x1", options: Array.isArray(a.option) ? [...new Set(a.option.filter((x) => typeof x === "string"))] : [], selected: typeof a.value === "string" ? a.value : typeof e.state === "string" ? e.state : "" };
  } },
  // Read-only tile for any domain without a descriptor.
  "*": { kind: "generic", value: true, read(e) {
    const a = e.attributes || {};
    return { name: e.name || e.id, value: e.state ?? a.state ?? a.value, unit: unitOf(a), state: e.description || e.domain, size: "1x1" };
  } },
};

export { DOMAINS, onOff };

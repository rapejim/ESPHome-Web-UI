import { num } from "./controls.js";

// Descriptors of the simple domains, rendered by entity-engine.js. Light,
// fan, climate and cover are composite domains with their own modules.
// Adding a domain: describe how to read it and which control it uses.
const ON = [true, 1, "ON", "on", "true", "True"], OFF = [false, 0, "OFF", "off", "false", "False"];
const onOff = (state) => ON.includes(state) ? true : OFF.includes(state) ? false : null;
const nameOf = (e, fallback) => e.name || e.objectId || fallback;
const unitOf = (a) => typeof a.unit_of_measurement === "string" ? a.unit_of_measurement : typeof a.uom === "string" ? a.uom : "";
const text = (value) => value == null || value === "" ? "—" : String(value);
const upper = (e) => String(e.state ?? e.attributes?.state ?? "").toUpperCase();
const LOCK = { LOCKED: "Bloqueada", UNLOCKED: "Desbloqueada", JAMMED: "Atascada", LOCKING: "Bloqueando…", UNLOCKING: "Desbloqueando…", OPENING: "Abriendo…", OPEN: "Abierta" };
const ALARM = { DISARMED: "Desarmada", ARMED_HOME: "En casa", ARMED_AWAY: "Ausente", ARMED_NIGHT: "Noche", ARMED_VACATION: "Vacaciones", PENDING: "Pendiente", ARMING: "Armando…", DISARMING: "Desarmando…", TRIGGERED: "¡Disparada!" };
const UPDATE = { "NO UPDATE": "Al día", "UPDATE AVAILABLE": "Actualización disponible", INSTALLING: "Instalando…" };
const HEATER = { OFF: "Apagado", ECO: "Eco", ELECTRIC: "Eléctrico", PERFORMANCE: "Rendimiento", HIGH_DEMAND: "Alta demanda", HEAT_PUMP: "Bomba de calor", GAS: "Gas" };
function duration(s) {
  const d = Math.floor(s / 86400), hours = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
  return d ? `${d}d ${hours}h` : hours ? `${hours}h ${m}m` : `${m}m`;
}
const list = (value) => Array.isArray(value) ? value.filter((x) => typeof x === "string") : [];
// Editable date and time values: ESPHome sends them in `value`.
const datetime = (kind, input, fallback) => ({ kind, control: "input", input, read: (e) => ({ name: nameOf(e, fallback), size: "2x1", input: { value: String(e.attributes?.value ?? e.state ?? "") } }) });

const DOMAINS = {
  // ESPHome sends the state already formatted ("22.4 °C"); the unit is shown
  // small next to the number, so it is removed from the value.
  // Durations in seconds (uptime) read as days, hours and minutes.
  sensor: { kind: "sensor", value: true, read(e) {
    const a = e.attributes || {};
    let unit = unitOf(a), value = text(e.state);
    if (unit && value.endsWith(unit)) value = value.slice(0, -unit.length).trim();
    const n = num(value);
    if (unit === "s" && a.device_class === "duration" && n !== null) { value = duration(n); unit = ""; }
    return { name: nameOf(e, "Sensor"), value, unit, state: e.description || "", size: "1x1", trend: n };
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
    return { name: nameOf(e, "Número"), state: value === null ? "Sin valor" : "", size: "2x1", range, trend: value };
  } },
  select: { kind: "select", control: "options", read(e) {
    const a = e.attributes || {};
    return { name: nameOf(e, "Selector"), size: "2x1", options: Array.isArray(a.option) ? [...new Set(a.option.filter((x) => typeof x === "string"))] : [], selected: typeof a.value === "string" ? a.value : typeof e.state === "string" ? e.state : "" };
  } },
  // Lock: unlocking and opening ask for confirmation; busy states disable all.
  lock: { kind: "lock", control: "actions", actions: [["lock", "Bloquear"], ["unlock", "Desbloquear"], ["open", "Abrir"]], confirm: ["unlock", "open"], read(e) {
    const s = upper(e), busy = s.endsWith("ING");
    return { name: nameOf(e, "Cerradura"), state: LOCK[s] || s, active: s === "UNLOCKED" || s === "OPEN" || s === "JAMMED", size: "2x1",
      disabled: busy ? ["lock", "unlock", "open"] : [{ LOCKED: "lock", UNLOCKED: "unlock", OPEN: "unlock" }[s]] };
  } },
  // Valve: like a cover; position (0-1) only when the valve reports it.
  valve: { kind: "valve", control: ["actions", "range"], actions: [["open", "Abrir"], ["stop", "Detener"], ["close", "Cerrar"]], rangeParam: "position", rangeLabel: "Posición", read(e) {
    const a = e.attributes || {}, moving = a.current_operation === "OPENING" || a.current_operation === "CLOSING", position = num(a.position), closed = upper(e) === "CLOSED";
    return { name: nameOf(e, "Válvula"), active: !closed, size: position === null ? "2x1" : "2x2",
      state: moving ? (a.current_operation === "OPENING" ? "Abriendo…" : "Cerrando…") : closed ? "Cerrada" : position === null ? "Abierta" : `Abierta · ${Math.round(position * 100)} %`,
      primary: moving ? "stop" : null, disabled: moving ? [] : ["stop"],
      range: { value: position, min: 0, max: 1, step: 0.01, format: (n) => Math.round(n * 100) + " %" } };
  } },
  // Text: password entities are masked by ESPHome and edited blank.
  text: { kind: "text-input", control: "input", input: "text", read(e) {
    const a = e.attributes || {};
    return { name: nameOf(e, "Texto"), size: "2x1", input: { value: a.mode === 1 ? "" : String(a.value ?? e.state ?? ""), min: num(a.min_length), max: num(a.max_length), pattern: a.pattern, password: a.mode === 1 } };
  } },
  date: datetime("date", "date", "Fecha"),
  time: datetime("time", "time", "Hora"),
  datetime: datetime("datetime", "datetime-local", "Fecha y hora"),
  // Event: the last event type, which ESPHome sends when the event fires.
  // No details request: ESPHome answers GET /event/… with 404 (handleRequest
  // has no event branch) and already sends device_class and event_types in
  // the full state it lists on connection.
  event: { kind: "event", value: true, read: (e) => ({ name: nameOf(e, "Evento"), value: text(e.attributes?.event_type), state: e.attributes?.device_class || "Último evento", size: "1x1" }) },
  update: { kind: "update", value: true, details: true, control: "momentary", label: "Instalar", action: "install", confirm: true, read(e) {
    const a = e.attributes || {}, s = upper(e);
    return { name: nameOf(e, a.title || "Actualización"), value: text(a.current_version || a.value), state: s === "UPDATE AVAILABLE" ? `${UPDATE[s]}: ${a.value}` : UPDATE[s] || s, active: s === "UPDATE AVAILABLE", disabled: s !== "UPDATE AVAILABLE", size: "2x1" };
  } },
  // Alarm panel: an optional code goes with every action.
  alarm_control_panel: { kind: "alarm", control: "actions", code: true, actions: [["disarm", "Desarmar"], ["arm_home", ALARM.ARMED_HOME], ["arm_away", ALARM.ARMED_AWAY], ["arm_night", ALARM.ARMED_NIGHT]], read(e) {
    const s = upper(e);
    // The action matching the current state is disabled (ARMED_HOME -> arm_home).
    return { name: nameOf(e, "Alarma"), state: ALARM[s] || s, active: s !== "DISARMED" && s in ALARM, size: "2x2",
      disabled: [s === "DISARMED" ? "disarm" : s.replace("ARMED_", "arm_").toLowerCase()] };
  } },
  water_heater: { kind: "heater", value: true, control: ["range", "options"], rangeParam: "target_temperature", rangeLabel: "Temperatura objetivo", optionParam: "mode", optionLabel: "Modo", decorate: (m) => [HEATER[m] || m], read(e) {
    const a = e.attributes || {}, current = num(a.current_temperature), s = upper(e), unit = a.temperature_unit === 1 ? "°F" : "°C";
    return { name: nameOf(e, "Calentador"), value: current === null ? "—" : current.toFixed(1), unit: current === null ? "" : unit, state: HEATER[s] || s, active: s !== "OFF", size: "2x2",
      options: list(a.modes), selected: s, range: { value: num(a.target_temperature), min: num(a.min_temp), max: num(a.max_temp), step: num(a.step) || 0.5, unit } };
  } },
  // Read-only tile for any domain without a descriptor.
  "*": { kind: "generic", value: true, read(e) {
    const a = e.attributes || {};
    return { name: e.name || e.id, value: e.state ?? a.state ?? a.value, unit: unitOf(a), state: e.description || e.domain, size: "1x1" };
  } },
};

export { DOMAINS, onOff, duration };

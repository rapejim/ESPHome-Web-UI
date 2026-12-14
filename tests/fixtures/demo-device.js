"use strict";
// Simulated ESPHome device used by the development server and the visual
// tests. Payloads follow the shape of web_server SSE `state` events; entries in
// `details` are merged into the `?detail=all` response of the entity.

const device = { title: "Dispositivo demo", comment: "Simulación local de ESPHome", ota: false, log: true, lang: "es" };

const entities = [
  { name_id: "sensor/Temperatura salón", name: "Temperatura salón", state: "22.4 °C", value: 22.4, uom: "°C", unit_of_measurement: "°C", device_class: "temperature" },
  { name_id: "sensor/Humedad salón", name: "Humedad salón", state: "48 %", value: 48, uom: "%", unit_of_measurement: "%", device_class: "humidity" },
  { name_id: "sensor/Consumo", name: "Consumo", state: "905 Wh", value: 905, uom: "Wh", unit_of_measurement: "Wh", device_class: "energy" },
  { name_id: "sensor/Señal WiFi", name: "Señal WiFi", state: "-61 dBm", value: -61, uom: "dBm", unit_of_measurement: "dBm", device_class: "signal_strength", entity_category: "diagnostic" },
  { name_id: "text_sensor/Estado", name: "Estado", state: "Conectado", value: "Conectado" },
  { name_id: "sensor/Tiempo activo", name: "Tiempo activo", state: "273900 s", value: 273900, uom: "s", unit_of_measurement: "s", device_class: "duration", entity_category: "diagnostic" },
  { name_id: "sensor/Temperatura interna", name: "Temperatura interna", state: "41.2 °C", value: 41.2, uom: "°C", unit_of_measurement: "°C", device_class: "temperature", entity_category: "diagnostic" },
  { name_id: "text_sensor/Versión", name: "Versión", state: "2026.12.0", value: "2026.12.0", entity_category: "diagnostic" },
  { name_id: "binary_sensor/Movimiento", name: "Movimiento", state: "ON", value: true, device_class: "motion" },
  { name_id: "binary_sensor/Puerta", name: "Puerta", state: "OFF", value: false, device_class: "door" },
  { name_id: "switch/Enchufe", name: "Enchufe", state: "ON", value: true, device_class: "outlet" },
  { name_id: "switch/Relé riego", name: "Relé riego", state: "OFF", value: false, icon: "mdi:water" },
  { name_id: "button/Reiniciar", name: "Reiniciar", device_class: "restart", entity_category: "config" },
  { name_id: "button/Modo seguro", name: "Modo seguro", entity_category: "config" },
  { name_id: "light/Luz RGB", name: "Luz RGB", state: "ON", brightness: 200, color_mode: "rgb", color: { r: 255, g: 80, b: 200 }, effect: "None" },
  { name_id: "light/Luz cálida", name: "Luz cálida", state: "OFF", brightness: 128, color_mode: "color_temperature", color_temp: 370, min_mireds: 153, max_mireds: 500 },
  { name_id: "fan/Ventilador techo", name: "Ventilador techo", state: "ON", value: true, speed_level: 2, speed_count: 3, oscillation: false },
  { name_id: "cover/Persiana salón", name: "Persiana salón", state: "OPEN", value: 0.6, position: 0.6, tilt: 0.3, current_operation: "IDLE", device_class: "shutter" },
  { name_id: "cover/Puerta garaje", name: "Puerta garaje", state: "CLOSED", value: 0, current_operation: "IDLE", device_class: "garage" },
  { name_id: "climate/Climatización", name: "Climatización", state: "HEAT", mode: "HEAT", current_temperature: 20.5, target_temperature: 22, fan_mode: "AUTO", preset: "HOME", action: "HEATING" },
  { name_id: "number/Brillo pantalla", name: "Brillo pantalla", state: "60", value: 60, min_value: 0, max_value: 100, step: 5, mode: 2, uom: "%" },
  { name_id: "number/Consigna humedad", name: "Consigna humedad", state: "50", value: 50, min_value: 30, max_value: 80, step: 1, mode: 1, uom: "%" },
  { name_id: "select/Modo", name: "Modo", state: "Auto", value: "Auto", option: ["Auto", "Eco", "Turbo", "Noche"] },
  { name_id: "lock/Cerradura", name: "Cerradura", state: "LOCKED", value: 1 },
  { name_id: "valve/Válvula riego", name: "Válvula riego", state: "OPEN", value: 0.4, position: 0.4, current_operation: "IDLE" },
  { name_id: "text/Mensaje pantalla", name: "Mensaje pantalla", state: "Hola", value: "Hola", min_length: 0, max_length: 32, pattern: "" },
  { name_id: "date/Fecha riego", name: "Fecha riego", state: "2026-01-20", value: "2026-01-20" },
  { name_id: "time/Hora despertador", name: "Hora despertador", state: "07:30:00", value: "07:30:00" },
  { name_id: "datetime/Próximo riego", name: "Próximo riego", state: "2026-01-20 07:30:00", value: "2026-01-20 07:30:00" },
  { name_id: "event/Timbre", name: "Timbre", event_type: "single" },
  { name_id: "update/Firmware", name: "Firmware", state: "UPDATE AVAILABLE", value: "2026.12.1", entity_category: 1 },
  { name_id: "alarm_control_panel/Alarma", name: "Alarma", state: "DISARMED", value: 0 },
  { name_id: "water_heater/Termo", name: "Termo", state: "ECO", value: 1, current_temperature: 48, target_temperature: 55 },
];

const details = {
  "light/Luz RGB": { effects: ["None", "Arcoíris", "Pulso lento"] },
  "event/Timbre": { event_types: ["single", "double"], device_class: "doorbell" },
  "update/Firmware": { current_version: "2026.12.0", title: "Firmware", release_url: "" },
  "water_heater/Termo": { modes: ["OFF", "ECO", "PERFORMANCE"], min_temp: 30, max_temp: 70, step: 1, temperature_unit: 0 },
  "climate/Climatización": {
    modes: ["OFF", "HEAT", "COOL", "HEAT_COOL", "FAN_ONLY"],
    fan_modes: ["AUTO", "LOW", "MEDIUM", "HIGH"],
    swing_modes: ["OFF", "VERTICAL"],
    swing_mode: "OFF",
    presets: ["HOME", "AWAY", "ECO"],
    min_temp: 16, max_temp: 30, step: 0.5,
  },
  "cover/Persiana salón": { supports_position: true, supports_tilt: true },
  "cover/Puerta garaje": { supports_position: false, supports_tilt: false },
};

// web_server version 3 (dev server --v3): the YAML's sorting_groups, sent as
// `sorting_group` events, and the web_server sorting_group_id/sorting_weight
// of some entities, which ESPHome adds to their detail.
const sortingGroups = [
  { name: "Riego", sorting_weight: 20 },
  { name: "Salón", sorting_weight: 10 },
];
const sorting = {
  "sensor/Temperatura salón": ["Salón", 1],
  "sensor/Humedad salón": ["Salón", 2],
  "light/Luz RGB": ["Salón", 3],
  "cover/Persiana salón": ["Salón", 4],
  "switch/Relé riego": ["Riego", 1],
  "valve/Válvula riego": ["Riego", 2],
  "datetime/Próximo riego": ["Riego", 3],
  "date/Fecha riego": ["Riego", 4],
  "sensor/Consumo": [null, 5],
};

const logs = [
  "[I][app:100]: Running through setup()",
  "[D][sensor:094]: 'Temperatura salón': Sending state 22.40 °C",
  "[W][wifi:120]: Signal strength is weak",
];

function createDemoDevice({ v3 = false } = {}) {
  const state = new Map(entities.map((entity) => [entity.name_id, structuredClone(entity)]));
  const detail = structuredClone(details);
  if (v3) {
    for (const [id, [group, weight]] of Object.entries(sorting)) {
      detail[id] = { ...detail[id], sorting_weight: weight, ...(group ? { sorting_group: group } : {}) };
    }
  }
  return { device: { ...device }, state, details: detail, logs: [...logs], sortingGroups: v3 ? structuredClone(sortingGroups) : [] };
}

module.exports = { createDemoDevice };

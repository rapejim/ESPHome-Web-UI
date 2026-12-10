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
  { name_id: "text_sensor/Versión", name: "Versión", state: "2026.12.0", value: "2026.12.0", entity_category: "diagnostic" },
  { name_id: "binary_sensor/Movimiento", name: "Movimiento", state: "ON", value: true, device_class: "motion" },
  { name_id: "binary_sensor/Puerta", name: "Puerta", state: "OFF", value: false, device_class: "door" },
  { name_id: "switch/Enchufe", name: "Enchufe", state: "ON", value: true, device_class: "outlet" },
  { name_id: "switch/Relé riego", name: "Relé riego", state: "OFF", value: false, icon: "mdi:water" },
  { name_id: "button/Reiniciar", name: "Reiniciar", device_class: "restart", entity_category: "config" },
  { name_id: "light/Luz RGB", name: "Luz RGB", state: "ON", brightness: 200, color_mode: "rgb", color: { r: 255, g: 80, b: 200 }, effect: "None" },
  { name_id: "light/Luz cálida", name: "Luz cálida", state: "OFF", brightness: 128, color_mode: "color_temperature", color_temp: 370, min_mireds: 153, max_mireds: 500 },
  { name_id: "fan/Ventilador techo", name: "Ventilador techo", state: "ON", value: true, speed_level: 2, speed_count: 3, oscillation: false },
  { name_id: "cover/Persiana salón", name: "Persiana salón", state: "OPEN", value: 0.6, position: 0.6, tilt: 0.3, current_operation: "IDLE", device_class: "shutter" },
  { name_id: "cover/Puerta garaje", name: "Puerta garaje", state: "CLOSED", value: 0, current_operation: "IDLE", device_class: "garage" },
  { name_id: "climate/Climatización", name: "Climatización", state: "HEAT", mode: "HEAT", current_temperature: 20.5, target_temperature: 22, fan_mode: "AUTO", preset: "HOME", action: "HEATING" },
  { name_id: "number/Brillo pantalla", name: "Brillo pantalla", state: "60", value: 60, min_value: 0, max_value: 100, step: 5, mode: 2, uom: "%" },
  { name_id: "number/Consigna humedad", name: "Consigna humedad", state: "50", value: 50, min_value: 30, max_value: 80, step: 1, mode: 1, uom: "%" },
  { name_id: "select/Modo", name: "Modo", state: "Auto", value: "Auto", option: ["Auto", "Eco", "Turbo", "Noche"] },
  { name_id: "lock/Cerradura", name: "Cerradura", state: "LOCKED" },
];

const details = {
  "light/Luz RGB": { effects: ["None", "Arcoíris", "Pulso lento"] },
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

const logs = [
  "[I][app:100]: Running through setup()",
  "[D][sensor:094]: 'Temperatura salón': Sending state 22.40 °C",
  "[W][wifi:120]: Signal strength is weak",
];

function createDemoDevice() {
  const state = new Map(entities.map((entity) => [entity.name_id, structuredClone(entity)]));
  return { device: { ...device }, state, details: structuredClone(details), logs: [...logs] };
}

module.exports = { createDemoDevice };

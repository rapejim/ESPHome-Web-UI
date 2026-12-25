# Ejemplos

[English version](README.en.md)

Dos configuraciones listas para grabar. Crean entidades de prueba (sensores, luz, ventilador, climatización, persiana…), así que no hace falta conectar nada a la placa.

| Archivo | Placa | Framework | `web_server` |
| --- | --- | --- | --- |
| `esp32-basic.yaml` | ESP32 DevKit (ESP32 clásico) | Arduino | versión 2 |
| `esp32-c6-mini.yaml` | ESP32-C6 Super Mini | ESP-IDF | versión 3, con grupos y orden en el YAML |

El segundo usa `esp32-c6-devkitc-1` como definición de placa. Si la tuya es otra variante de C6 Mini, comprueba el modelo exacto antes de grabarla.

## Uso

1. Sustituye en el YAML los datos de la Wi-Fi y cambia las contraseñas de `web_server` y `ota`. Las incluidas son solo de ejemplo.
2. Con la placa conectada por USB, ejecuta desde la carpeta que contiene `examples/`:

   ```bash
   esphome run examples/esp32-basic.yaml
   ```

3. Abre la dirección IP del dispositivo en el navegador.

Los YAML usan rutas relativas (`../components` y `../web/dist/`), así que mantén juntas las carpetas `examples/`, `components/` y `web/`. Para la interfaz en inglés, cambia `js_include` a `../web/dist/ui.min.en.js`.

La guía completa, también para el ESPHome Dashboard y Home Assistant, está en [Instalación rápida](https://github.com/rapejim/ESPHome-Web-UI/wiki/Instalación-rápida). Para ponerla en tu propio YAML, consulta [Añadir a un dispositivo existente](https://github.com/rapejim/ESPHome-Web-UI/wiki/Añadir-a-un-dispositivo-existente).

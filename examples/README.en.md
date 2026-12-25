# Examples

[Versión en español](README.md)

Two configurations ready to flash. They create test entities (sensors, light, fan, climate, cover…), so nothing needs to be connected to the board.

| File | Board | Framework | `web_server` |
| --- | --- | --- | --- |
| `esp32-basic.yaml` | ESP32 DevKit (classic ESP32) | Arduino | version 2 |
| `esp32-c6-mini.yaml` | ESP32-C6 Super Mini | ESP-IDF | version 3, with groups and order in the YAML |

The second one uses `esp32-c6-devkitc-1` as its board definition. If yours is a different C6 Mini variant, check the exact model before flashing it.

## Usage

1. Replace the Wi-Fi details in the YAML and change the `web_server` and `ota` passwords. The ones included are only examples.
2. With the board connected over USB, run this from the folder that contains `examples/`:

   ```bash
   esphome run examples/esp32-basic.yaml
   ```

3. Open the device's IP address in your browser.

The YAML files use relative paths (`../components` and `../web/dist/`), so keep the `examples/`, `components/` and `web/` folders together. The examples show the interface in Spanish; for English, change `js_include` to `../web/dist/ui.min.en.js`.

The full guide, also for the ESPHome Dashboard and Home Assistant, is in [Quick start](https://github.com/rapejim/ESPHome-Web-UI/wiki/Quick-start). To add it to your own YAML, see [Add the UI to an existing device](https://github.com/rapejim/ESPHome-Web-UI/wiki/Add-the-UI-to-an-existing-device).

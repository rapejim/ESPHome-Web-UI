# ESP32 proof of concept

The PoC includes two board-specific configurations that share the same local frontend, minified into `web/dist/ui.min.es.js` and `web/dist/ui.min.css`. For the English interface, change `js_include` to `../web/dist/ui.min.en.js`; each firmware carries a single language. Both examples use virtual numeric and text sensors, a switch, an RGB light, a fan, a climate entity and a virtual cover, so no external peripherals are required.

[Versión en español](README.md)

## Available examples

| File | Target board | Framework |
| --- | --- | --- |
| `esp32-basic.yaml` | ESP32 DevKit (classic ESP32) | Arduino |
| `esp32-c6-mini.yaml` | ESP32-C6 Super Mini (ESP32-C6 DevKitC-1 board definition) | ESP-IDF |

**ESP32-C6 note:** this example targets the common ESP32-C6 Super Mini variant. It uses `esp32-c6-devkitc-1` as the ESPHome/PlatformIO board definition and ESP-IDF. If your board is a different C6 Mini variant, check its exact model before flashing.

## Before compiling or flashing

Edit the YAML file for the example you intend to use. Keep the repository layout: both YAML files load the local `dashboard_storage` component from `../components`, so that directory must be available next to `examples`:

1. Replace `REPLACE_WITH_WIFI_SSID` and `REPLACE_WITH_WIFI_PASSWORD` with your Wi-Fi credentials.
2. Change the web interface username and password. The committed values are demonstration placeholders and must not be used on a real network.
3. Keep the device on a trusted local network. This PoC uses HTTP Digest authentication but does not provide HTTPS.

## Build with ESPHome

Run the commands for your board from the repository root.

Classic ESP32:

```bash
esphome config examples/esp32-basic.yaml
esphome compile examples/esp32-basic.yaml
esphome run examples/esp32-basic.yaml
```

ESP32-C6 Mini:

```bash
esphome config examples/esp32-c6-mini.yaml
esphome compile examples/esp32-c6-mini.yaml
esphome run examples/esp32-c6-mini.yaml
```

The local component requires these three files under `components/dashboard_storage/`: `__init__.py`, `dashboard_storage.h` and `dashboard_storage.cpp`. Preserve that directory structure if preparing the flash environment outside the repository.

Connect the board over USB for the first flash. After it joins Wi-Fi, open its IP address in a browser; the web server credentials will be requested.

Network updates use ESPHome's native OTA (`ota: platform: esphome`, port 3232) with its own password. Do not rely on `web_server` OTA: its uploader only sends Basic auth, which the web server, set to Digest, rejects (the upload stops around 13 % and the log shows `Only Digest authorization supported`). If a firmware without native OTA is already installed, upload once over USB or with `curl --digest -u admin:PASSWORD -F "update=@firmware.ota.bin" http://IP/update`.

## What to test

- Temperature and humidity update every five seconds.
- The text sensor displays the “Connected” status without a numeric unit.
- The switch can be turned on and off.
- The color picker sends red, green and blue values to the light.
- The demo cover supports open, close, stop, position and tilt; commands are logged.
- State changes and log messages arrive through Server-Sent Events on `/events`. The saved dashboard configuration is served from `/dashboard-config` and persists in ESP32 preferences.
- All UI assets are served by the ESP32. The browser does not need a CDN or internet access.

## Implementation notes

ESPHome's web server (version 2 or 3) builds a minimal HTML shell containing an `<esp-app>` element. With `js_url: ""` and `js_include`, the device serves our module at `/0.js`; the module defines the `esp-app` custom element and supplies the complete interface. `css_include` serves the stylesheet at `/0.css`.

`esp32-basic.yaml` uses `version: 2` and `esp32-c6-mini.yaml` uses `version: 3` with `sorting_groups` and `sorting_weight`, to show the groups and order defined in the YAML (see "web_server version 2 or 3" in the [README](../README.en.md)).

The examples deliberately do not set `local: true`: that option embeds ESPHome's bundled frontend, whereas this PoC uses the configurable HTML shell and local include routes. Empty `js_url` and `css_url` values prevent external asset requests.

The PoC reuses ESPHome's existing APIs:

- `GET /events`: initial states, real-time updates and log messages.
- `POST /switch/{entity}/turn_on` and `turn_off`: switch control.
- `POST /light/{entity}/turn_on?r=...&g=...&b=...`: RGB light control.
- `POST /climate/{entity}/set?...`: mode, temperature, fan, swing and preset changes. The frontend queries `GET /climate/{entity}?detail=all` to discover advertised capabilities.
- `POST /cover/{entity}/open`, `close` and `stop`: basic cover control. `POST /cover/{entity}/set?position=...&tilt=...` adjusts position and tilt; the frontend queries `GET /cover/{entity}?detail=all` to discover available capabilities.

The frontend uses `name_id` when available and falls back to `id`, maintaining compatibility with ESPHome's entity identifier transition.

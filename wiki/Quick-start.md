🇪🇸 [[Versión en español|Instalación rápida]]

# Quick start

This guide gets an ESP32 running one of the project's examples. The examples create test entities (sensors, light, fan, climate, cover…), so nothing has to be wired to the board. If you already have your own YAML, go straight to [[Add the UI to an existing device]].

You need an ESP32 board, a USB cable and ESPHome: the ESPHome Dashboard or the Home Assistant add-on, or ESPHome on the command line.

## 1. Download the project

Download `esphome-web-ui-vX.Y.Z.zip` from the [latest version](https://github.com/rapejim/ESPHome-Web-UI/releases/latest) and unzip it. This creates the `esphome-web-ui/` folder with the examples (`examples/`) and the two folders the interface needs:

| Folder | What for |
| --- | --- |
| `web/dist/` | The interface that is flashed to the ESP: the styles (`ui.min.css`) and one file per language, `ui.min.en.js` (English) or `ui.min.es.js` (Spanish). |
| `components/dashboard_storage/` | The component that saves your customizations on the ESP. |

## 2. Pick an example

| Example | Board |
| --- | --- |
| [`examples/esp32-basic.yaml`](https://github.com/rapejim/ESPHome-Web-UI/blob/main/examples/esp32-basic.yaml) | ESP32 DevKit (classic ESP32), Arduino framework, `web_server` version 2 |
| [`examples/esp32-c6-mini.yaml`](https://github.com/rapejim/ESPHome-Web-UI/blob/main/examples/esp32-c6-mini.yaml) | ESP32-C6 Super Mini, ESP-IDF framework, `web_server` version 3 with groups in the YAML |

If your board is a different one, use the closest example and change the `esp32:` block (`board` and `framework`).

## 3. Change Wi-Fi and passwords

In the example YAML:

1. Replace `REPLACE_WITH_WIFI_SSID` and `REPLACE_WITH_WIFI_PASSWORD` with your Wi-Fi details.
2. Change `username` and `password` under `web_server` → `auth`. The browser will ask for them.
3. Change the `password` under `ota`, which protects over-the-air updates.
4. The examples show the interface in Spanish. For English, change `js_include` to `ui.min.en.js` (`../web/dist/ui.min.en.js` in the example). Each firmware carries a single language.

> ⚠️ Never keep the example passwords on a real device.

## 4. Compile and flash the firmware

Choose the way you use ESPHome.

### With the ESPHome Dashboard or the Home Assistant add-on

The Dashboard only lists the YAML files that sit directly in its configuration folder (`/config/esphome/` in Home Assistant), so the project has to be copied there and the example's paths adjusted.

1. Copy the `esphome-web-ui/` folder from the ZIP into `/config/esphome/`, for example with the File editor, Samba or Studio Code Server add-ons. The `web/dist/` and `components/` folders are enough:

   ```text
   /config/esphome/
   ├── my-device.yaml
   └── esphome-web-ui/
       ├── components/
       │   └── dashboard_storage/
       └── web/
           └── dist/
               ├── ui.min.css
               ├── ui.min.en.js
               └── ui.min.es.js
   ```

2. Copy the chosen example as `/config/esphome/my-device.yaml`.
3. Change its paths, which are relative to the YAML's folder:

   ```yaml
   external_components:
     - source:
         type: local
         path: esphome-web-ui/components

   web_server:
     # …
     css_include: "esphome-web-ui/web/dist/ui.min.css"
     js_include: "esphome-web-ui/web/dist/ui.min.en.js"
   ```

4. In the Dashboard, open the device and click **Install**. The first time, plug the board into your computer or the Home Assistant server over USB and choose the USB option. After that it updates over Wi-Fi.

### With the command line

From the `esphome-web-ui/` folder, with the board plugged in over USB:

```bash
esphome run examples/esp32-basic.yaml
```

No paths need changing here: the example already points to `../components` and `../web/dist/`. For the English interface, remember the last point of step 3.

## 5. Open the interface

Once the ESP joins your Wi-Fi, find its IP address in the ESPHome log (`IP Address` line) or on your router, and open it in the browser: `http://192.168.1.50` (with your IP). Enter the user name and password from step 3.

You should see something like this:

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/dashboard-laptop-light.png" alt="The interface with the example entities" width="720">

## What to check

- The top right corner says **Connected**.
- The test temperature and humidity change every few seconds.
- The switch, the light and the fan respond when you use them.
- The log, at the bottom of the page, receives the device's messages.
- The top bar shows Wi-Fi signal, uptime and internal temperature, and has the restart and safe mode buttons.

If any of this does not happen, see [[Troubleshooting]].

## Next steps

- Put the interface on your own device: [[Add the UI to an existing device]].
- Learn each part of the screen: [[UI tour]].
- Change names, groups and order: [[Customize the dashboard]].

# ESPHome Web UI

[![CI](https://github.com/rapejim/ESPHome-Web-UI/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rapejim/ESPHome-Web-UI/actions/workflows/ci.yml)
[![Version](https://img.shields.io/github/v/release/rapejim/ESPHome-Web-UI?label=version)](https://github.com/rapejim/ESPHome-Web-UI/releases/latest)
[![License: MPL 2.0](https://img.shields.io/badge/license-MPL%202.0-blue)](LICENSE)

🇪🇸 [Versión en español](README.md)

A modern web interface for your ESPHome devices. It replaces the page that comes with ESPHome's `web_server` and is served by the ESP32 itself, with no Internet, external servers or Home Assistant required.

<p align="center">
  <img src="wiki/images/en/dashboard-laptop-light.png" alt="The interface on a laptop, light theme" width="70%">
  <img src="wiki/images/en/dashboard-mobile-dark.png" alt="The interface on a phone, dark theme" width="20%">
</p>

## ✨ Features

- 🏠 **Fully local.** The ESP serves the page, the styles and the icons.
- 📱 **Fits any screen.** Phone, tablet, laptop and large monitor, with light and dark themes.
- 🔎 **Works with no setup.** It discovers the device's entities and gives each one its card, icon and color.
- 🎨 **Customizable from the browser.** Change names, groups, order and sizes without touching the YAML; they are saved on the ESP.
- 📈 **More at a glance.** Sensor trends, device metrics and a real-time log.
- 🪶 **Lightweight.** It takes about 39 KB of flash memory.

It is available in Spanish and English. You choose the language when compiling.

## ✅ What you need

- An **ESP32** board (classic, S2, S3, C3, C6…).
- A recent version of **ESPHome**: the Home Assistant add-on, the ESPHome Dashboard or the command line.
- An up-to-date browser.

Boards, browsers and entity types are listed in [Requirements and compatibility](https://github.com/rapejim/ESPHome-Web-UI/wiki/Requirements-and-compatibility).

## 🚀 Installation

1. **Download** the ZIP of the [latest version](https://github.com/rapejim/ESPHome-Web-UI/releases/latest).
2. **Unzip it** next to your device's YAML (in Home Assistant, inside `/config/esphome/`). This creates the `esphome-web-ui/` folder.
3. **Add** this to your YAML. If you already have a `web_server:` block, complete yours:

   ```yaml
   external_components:
     - source:
         type: local
         path: esphome-web-ui/components

   web_server:
     version: 3
     log: true
     css_url: ""
     css_include: "esphome-web-ui/web/dist/ui.min.css"
     js_url: ""
     js_include: "esphome-web-ui/web/dist/ui.min.en.js"   # in Spanish: ui.min.es.js
     auth:
       type: digest
       username: admin
       password: "change-this-password"

   dashboard_storage:
   ```

4. **Install** the firmware from ESPHome, as usual.
5. **Open** the device's IP address in your browser, for example `http://192.168.1.50`.

Would you rather try an example first? Follow the [Quick start](https://github.com/rapejim/ESPHome-Web-UI/wiki/Quick-start), which needs nothing connected to the board.

## 📖 Documentation

Everything else is in the **[Wiki](https://github.com/rapejim/ESPHome-Web-UI/wiki/Home-EN)**:

- [Add the UI to an existing device](https://github.com/rapejim/ESPHome-Web-UI/wiki/Add-the-UI-to-an-existing-device), with every YAML option explained.
- [UI tour](https://github.com/rapejim/ESPHome-Web-UI/wiki/UI-tour)
- [Customize the dashboard](https://github.com/rapejim/ESPHome-Web-UI/wiki/Customize-the-dashboard)
- [Troubleshooting](https://github.com/rapejim/ESPHome-Web-UI/wiki/Troubleshooting)

## 💬 Help and bugs

If something does not work, check [Troubleshooting](https://github.com/rapejim/ESPHome-Web-UI/wiki/Troubleshooting) first. If that does not solve it, or you have an idea, [open an issue](https://github.com/rapejim/ESPHome-Web-UI/issues) with the version shown in the interface's footer.

## 📄 License

[Mozilla Public License 2.0](LICENSE). You may use, modify and redistribute it, also inside projects under other licenses. If you distribute modified versions of its files, those files must stay under the MPL 2.0 with their source code available.

---

**For developers:** the technical information is in [docs/](docs/development.en.md).

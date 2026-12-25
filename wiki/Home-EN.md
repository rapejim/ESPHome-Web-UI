🇪🇸 [[Versión en español|Home]]

# ESPHome Web UI

A modern web interface for your ESPHome devices. It replaces the page that ESPHome's `web_server` ships with, and the ESP32 serves it by itself: no Internet, external servers or Home Assistant needed.

<p align="center">
  <img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/dashboard-laptop-light.png" alt="The UI on a laptop, light theme" width="68%">
  <img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/dashboard-mobile-dark.png" alt="The UI on a phone, dark theme" width="22%">
</p>

## Why use it

- 🏠 **Fully local.** The ESP serves the page, styles and icons. It works without an Internet connection.
- 📱 **Fits any screen.** Phone, tablet, laptop and large monitor, with light and dark themes.
- ✨ **Zero setup.** It discovers the device's entities and picks a card, icon and colour for each one.
- 🛠️ **Customizable from the browser.** Names, groups, order and card sizes are changed in the editor and saved on the ESP, without touching the YAML.
- 🪶 **Lightweight.** It takes about 39 KB of flash memory.

## Start here

| | |
| --- | --- |
| 🚀 [[Quick start]] | Your first device up and running with an example, step by step. |
| ➕ [[Add the UI to an existing device]] | You already have your YAML: add just what is needed. |
| ✅ [[Requirements and compatibility]] | Boards, ESPHome version, browsers and supported entities. |
| 🧭 [[UI tour]] | What each part of the screen does. |
| 🎨 [[Customize the dashboard]] | The editor: names, groups, order and sizes. |
| 📲 [[Install as an app]] | With its own window and icon, on a phone or computer. |
| ❓ [[Frequently asked questions]] | Memory, languages, Home Assistant, license… |
| 🩺 [[Troubleshooting]] | Something does not work as expected. |

Do you see the warning that the device does not have the `dashboard_storage` component? See [how to add it](https://github.com/rapejim/ESPHome-Web-UI/wiki/Troubleshooting#the-editor-says-dashboard_storage-is-missing).

## Project status

[Version 1.0](https://github.com/rapejim/ESPHome-Web-UI/releases) is the first stable one. It runs on real ESP32 boards and is tested automatically on every change. The installed version is shown in the footer of the interface.

If you find a bug or have an idea, [open an issue](https://github.com/rapejim/ESPHome-Web-UI/issues).

## For developers

This Wiki explains how to use the interface. Technical information (architecture, design system, adding entity types, build and tests) lives in [`docs/`](https://github.com/rapejim/ESPHome-Web-UI/blob/main/docs/development.en.md), in the repository.

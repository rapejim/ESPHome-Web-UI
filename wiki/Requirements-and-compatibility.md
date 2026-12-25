🇪🇸 [[Versión en español|Requisitos y compatibilidad]]

# Requirements and compatibility

What you need to use the interface, and what to expect from it.

## Boards

| Board | Status |
| --- | --- |
| **ESP32** (classic, S2, S3, C3, C6…), with the Arduino or ESP-IDF framework | ✅ Supported. Tested on ESP32 DevKit and ESP32-C6 Super Mini. |
| **ESP8266, RP2040 and others** | ⚠️ Untested. The interface should load, but **customizations cannot be saved** (see below). |

Editor customizations are stored in the ESP's memory by a component of this project, `dashboard_storage`, which only exists for ESP32. On other boards ESPHome rejects the configuration if you include it ("This feature is only available on esp32"), so it has to be removed. Without it the interface works the same: it shows every entity, they can be controlled as usual and the editor lets you preview changes, but it warns that they cannot be saved.

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/storage-missing.png" alt="Editor warning when dashboard_storage is missing" width="720">

## ESPHome

- Tested with the **stable release** of ESPHome (2026.11 as of December 2026). Every change to the project compiles the examples with the current stable release.
- `web_server` **version 3** is recommended: it also lets you group and sort entities from the YAML. **Version 2** is compatible too and works the same, except for those grouping and sorting options.
- It works the same with the ESPHome Dashboard, the Home Assistant add-on or the command line.

## Language

The interface is available in English and Spanish. The language is chosen at compile time with the `js_include` file: `ui.min.en.js` or `ui.min.es.js`. Each firmware carries a single language, to save memory. Entity names are the ones in your YAML, in whatever language you write them.

## Browsers

Any current browser: Chrome or Edge 111+, Firefox 113+ and Safari 16.2+ (all from 2023 or later), on desktop, tablet or phone.

The interface can also be installed as an app. How to do it on each platform: [Install the interface as an app](https://github.com/rapejim/ESPHome-Web-UI/blob/main/docs/install-app.en.md).

## Memory

- **Flash:** about 32 KB (ESPHome stores the interface compressed).
- **Saved customizations:** up to 4 KB of the ESP's memory, enough to customize 20 to 40 entities. The editor shows how much you are using.
- **History:** the ESP keeps no history. The charts behind the cards are drawn by the browser from the moment you open the page.

## Entity types

The interface recognises each entity the device publishes and gives it the right card.

| Entity type (domain) | What you see | What you can do |
| --- | --- | --- |
| Sensors (`sensor`, `text_sensor`) | Value with its unit and a trend chart | View only |
| Binary sensors (`binary_sensor`) | Active or inactive, with an icon for its type (door, motion…) | View only |
| Events (`event`) | Last event received | View only |
| Switches (`switch`) | State | Turn on and off |
| Buttons (`button`) | Button | Press |
| Updates (`update`) | Installed and available version | Install (asks for confirmation) |
| Lights (`light`) | Colour and brightness | Turn on, brightness, RGB colour, colour temperature, effects |
| Fans (`fan`) | State and speed | Turn on, speed and oscillation |
| Climate (`climate`) | Current and target temperature, mode | Mode, temperature, fan, swing and presets the device announces |
| Covers (`cover`) | Position | Open, close, stop, position and tilt |
| Valves (`valve`) | Position | Open, close, stop and position |
| Numbers (`number`) | Value | Slider or number box |
| Selects (`select`) | Selected option | Pick an option |
| Text, date and time (`text`, `date`, `time`, `datetime`) | Value | Type or pick |
| Locks (`lock`) | State | Lock; unlock and open ask for confirmation |
| Alarm (`alarm_control_panel`) | State | Arm and disarm, with a code if needed |
| Water heater (`water_heater`) | Temperature and mode | Target temperature and mode |

Cards only show the controls the device announces: if a cover does not support position, there is no position slider.

Types that ESPHome's `web_server` does not publish (such as `media_player` or `siren`) cannot be controlled from any web interface; if one ever arrives, it is shown on a read-only card.

## What it does not do

- It does not combine several ESPs in one dashboard: each device serves its own interface.
- It does not replace Home Assistant: there are no automations or history. Both work side by side unchanged.
- It does not provide HTTPS by itself, just like ESPHome's `web_server`. To access it from outside your home, use a reverse proxy with HTTPS.

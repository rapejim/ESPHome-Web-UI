🇪🇸 [[Versión en español|Añadir a un dispositivo existente]]

# Add the UI to an existing device

If you already have an ESP32 with its YAML and only want to change its web page, add the blocks on this page. Your sensors and automations stay as they are, and the Home Assistant connection keeps working.

First, download the ZIP of the [latest version](https://github.com/rapejim/ESPHome-Web-UI/releases/latest) and unzip it next to your YAML, as explained in [[Quick start]]. The blocks use the `esphome-web-ui/` folder created beside the YAML; change the paths if you put it elsewhere.

## Blocks to add

```yaml
external_components:
  - source:
      type: local
      path: esphome-web-ui/components
    components: [dashboard_storage]

web_server:
  port: 80
  version: 3
  log: true
  css_url: ""
  css_include: "esphome-web-ui/web/dist/ui.min.css"
  js_url: ""
  js_include: "esphome-web-ui/web/dist/ui.min.en.js"
  auth:
    type: digest
    username: admin
    password: "change-this-password"

dashboard_storage:

ota:
  - platform: esphome
    password: "another-password"
```

If you already have a `web_server:` or `ota:` block, complete yours instead of adding a second one.

## What each part does

| Line | What it is for |
| --- | --- |
| `external_components` | Loads the `dashboard_storage` component from the project folder. |
| `version: 3` | The recommended `web_server` version: it lets you group and sort entities from the YAML (see below). `version: 2` works too, without those options. |
| `log: true` | Sends the device log to the interface. With `false`, the log panel stays empty. |
| `css_url: ""` and `js_url: ""` | Stop the page from loading ESPHome's interface from the Internet. |
| `css_include` and `js_include` | Embed the interface in the firmware. Paths are relative to the YAML's folder. The `js_include` file picks the language: `ui.min.en.js` (English) or `ui.min.es.js` (Spanish). |
| `auth` | User name and password the browser asks for. Change them. |
| `dashboard_storage:` | Saves editor customizations in the ESP's memory. It only exists for ESP32: on other boards, remove this line and the `external_components` one (see [[Requirements and compatibility]]). |
| `ota` with `platform: esphome` | Over-the-air updates with their own password. See the note below. |

### Only if you access it over HTTPS through a proxy

Over HTTP (`http://192.168.x.x`) it is not needed. If you will access the device over HTTPS through a reverse proxy, also add this setting to your `esp32:` block:

```yaml
esp32:
  # …your board and framework, unchanged…
  framework:
    # …
    sdkconfig_options:
      CONFIG_HTTPD_MAX_REQ_HDR_LEN: "4096"
```

Over HTTPS, Chrome and Edge send more headers and the proxy adds its own; without this setting the ESP answers with error 431. The full setup is in [[HTTPS access with a reverse proxy]]. It only uses extra memory when long headers arrive, and frees it after each request.

### Do not add `local: true`

The `local: true` option of `web_server` embeds ESPHome's own interface in the firmware. With it, this one would not be used.

### Over-the-air updates

Use ESPHome's native OTA (`ota: platform: esphome`), which is what the Dashboard and `esphome run` use. The `web_server`'s own OTA does not work here: the tool that uploads the firmware only does basic authentication and the server, protected with `digest`, rejects it (the upload stops at about 13 % and the log shows `Only Digest authorization supported`).

## Tips for a good-looking dashboard without the editor

The interface picks icon, colour, group and control type from what your YAML already says:

- **`device_class`** on sensors and binary sensors picks the icon and format (temperature, humidity, door, motion…).
- **`icon: mdi:…`** changes the icon, if that drawing is in the set included with the interface. Otherwise the one for its `device_class` or type is used.
- **`entity_category: config`** moves the entity to the "Configuration" group, and **`entity_category: diagnostic`** to the "Diagnostic" group. Diagnostic temperature, Wi-Fi signal and uptime sensors, and the restart and safe mode buttons, also appear in the top bar.
- **`mode: slider`** or **`mode: box`** on a `number` picks a slider or a number box.
- **`internal: true`** hides the entity from the interface (and from Home Assistant).

Example with the usual top bar metrics:

```yaml
sensor:
  - platform: wifi_signal
    name: "WiFi signal"
    update_interval: 60s
  - platform: uptime
    name: "Uptime"
    entity_category: diagnostic
    update_interval: 60s
  - platform: internal_temperature
    name: "Internal temperature"
    update_interval: 60s

safe_mode:

button:
  - platform: restart
    name: "Restart"
  - platform: safe_mode
    name: "Safe mode"
```

### Groups and order from the YAML (version 3)

With `version: 3` you can create groups in the YAML and decide which group each entity goes in, and in what order:

```yaml
web_server:
  version: 3
  # …the rest of the options above…
  sorting_groups:
    - id: climate_group
      name: "Climate"
      sorting_weight: 15

sensor:
  - platform: template
    name: "Temperature"
    # …
    web_server:
      sorting_group_id: climate_group
      sorting_weight: 1
```

- A **group's** `sorting_weight` is its position among all groups. The interface's own groups use these numbers: Sensors 10, Controls 20, Configuration 30, Diagnostic 40 and Other entities 1000. So 15 places the group between Sensors and Controls. Without a number, ESPHome uses 50, after Diagnostic. Groups with the same number are sorted alphabetically.
- An **entity's** `sorting_weight` sorts it within its group: lower comes first.
- Whatever you change in the [[editor|Customize the dashboard]] takes priority over the YAML.

With `version: 2`, ESPHome fails to compile if these options are present. In that case, group and sort from the editor.

## Compile and check

Compile and install as usual. When you open the device's IP you should see the new interface with all your entities. If you see the usual ESPHome page or a blank page, see [[Troubleshooting]].

🇪🇸 [[Versión en español|Solución de problemas]]

# Troubleshooting

Find the symptom you see. Each section explains the likely cause and how to fix it.

## The usual ESPHome page shows up, or a blank page

- **You have `local: true` in `web_server`.** That option loads ESPHome's own interface. Remove it.
- **`js_url: ""` or `css_url: ""` is missing.** Without them, the page tries to load ESPHome's interface from the Internet. Add them as in [[Add the UI to an existing device]].
- **The browser keeps the old page.** Reload without cache: Ctrl+F5 on Windows and Linux, Cmd+Shift+R on Mac, or open a private window.
- **Old browser.** Browsers older than 2023 may show a blank page. See [[Requirements and compatibility]].

## Compilation fails

| Message | Cause and fix |
| --- | --- |
| `Could not find file` in `js_include` or `css_include` | The path does not point to `web/dist/`. Paths are relative to the YAML's folder. Check the folder layout in [[Quick start]]. |
| `Could not find directory` in `external_components` | The `external_components` path does not point to the project's `components/` folder, or one of its three files (`__init__.py`, `dashboard_storage.h`, `dashboard_storage.cpp`) is missing. |
| `This feature is only available on [esp32]` | Your board is not an ESP32. Remove `dashboard_storage:` and its `external_components`; the interface will work without saving customizations. |
| `'sorting_groups' is only valid when 'version' is 3` or `sorting_weight on entities is not supported in web_server version 2` | Those options only exist in version 3. Set `version: 3` in `web_server` (recommended), or remove them and sort from the [[editor|Customize the dashboard]]. |

## The editor says dashboard_storage is missing

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/storage-missing.png" alt="Editor warning when dashboard_storage is missing" width="720">

The firmware does not include the component that saves customizations. Everything works, but editor changes are only a preview and are lost when you reload.

- **On an ESP32:** add `dashboard_storage:` and its `external_components` block (see [[Add the UI to an existing device]]) and install the firmware again.
- **On other boards:** not possible; the component only exists for ESP32.

## "431 Header fields are too long" error

It happens with Chrome and Edge over HTTPS through a reverse proxy: the browser and the proxy send more headers than ESPHome allows by default. It does not happen over HTTP, where the setting is not needed. Add this to the YAML and install again:

```yaml
esp32:
  framework:
    sdkconfig_options:
      CONFIG_HTTPD_MAX_REQ_HDR_LEN: "4096"
```

## Values do not update, or "Disconnected" appears

The interface receives changes over a connection that stays open with the ESP (`/events`). If it drops, it says "Disconnected" and reconnects on its own.

- **Weak Wi-Fi signal.** Check the signal metric: below about -80 dBm the connection drops often.
- **Too many tabs or devices open at once.** The ESP accepts few simultaneous connections and closes the oldest one when a new one arrives. Close tabs you are not using, including the ESPHome page on other computers.
- **Behind a reverse proxy**, values arrive late, in bursts or only on reload. The proxy is holding the response back before sending it (ESPHome does not tell it not to). In Nginx, add this to the site configuration, and in Nginx Proxy Manager, to the *Advanced* tab of the proxy host:

  ```nginx
  proxy_buffering off;
  ```

  Caddy and Traefik pass these events through without holding them and need no changes.

## An entity is missing

- It has `internal: true` in the YAML.
- It is hidden in the editor: find it under **Entities** and turn on **Show**.
- "Show new entities automatically" is off in the editor, so new entities start hidden.
- It is in another group: click **All** in the navigation.

## A control is missing on a card

The interface only shows what the device says it supports. If a cover has no position slider, or a climate entity does not show a mode, check that entity's YAML (for example `has_position: true` on a cover or `supported_modes` on a climate entity).

## The editor does not let me save

You have reached the 4 KB customization limit. The editor footer shows the space used. See how to free up space in [[Customize the dashboard]].

## It cannot be installed as an app

Chrome and Edge only install apps from HTTPS. Over HTTP (`http://192.168.x.x`) they do not offer to install it or show the `not-from-secure-origin` error. The solutions are in [Install the interface as an app](https://github.com/rapejim/ESPHome-Web-UI/blob/main/docs/install-app.en.md): Safari on iPhone, iPad and Mac, a Chrome and Edge setting, or a proxy with HTTPS.

## It asks for the password every time

That is the `auth` protection of `web_server`. Some browsers, and installed apps above all, do not remember HTTP credentials and ask again when opened. Save them in the browser's or system's password manager to fill them in faster.

## Wi-Fi update stops at about 13 %

The firmware is being uploaded through the `web_server` OTA, which does not work with `auth: digest`. Add ESPHome's native OTA to the YAML:

```yaml
ota:
  - platform: esphome
    password: "another-password"
```

If the installed firmware does not have it yet, install it once over USB or with:

```bash
curl --digest -u admin:YOUR_PASSWORD -F "update=@firmware.ota.bin" http://192.168.1.50/update
```

## How to report a bug

If none of this solves it, [open an issue](https://github.com/rapejim/ESPHome-Web-UI/issues/new) with:

1. The interface version, shown in the page footer.
2. The ESPHome version and the board.
3. The browser and device (for example, Chrome on Android or Safari on iPhone).
4. The relevant part of the YAML (`web_server`, `external_components`, the failing entity), **without passwords**.
5. The log lines from the moment of the failure and, if you can, a screenshot.

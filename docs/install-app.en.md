# Installing the interface as an app

[Español](instalar-app.md)

The interface can be added to the home screen, the Dock or the applications menu to open in its own window, without browser chrome, with the device name and its own icon.

Nothing has to be configured in the firmware: `web/src/app-meta.js` builds, in the browser, the manifest (as a `data:` URL), the icon (a PNG drawn on a `<canvas>`) and the `theme-color` and Apple tags. None of that takes flash beyond about 0.4 KB of compressed JS.

## The limitation: HTTP

ESPHome's `web_server` only serves HTTP, without TLS, and Chromium-based browsers (Chrome, Edge, Samsung Internet…) only install apps from secure origins: HTTPS or `localhost`. On `http://192.168.x.x` they refuse installation with the `not-from-secure-origin` error. Safari has no such restriction for adding websites to the home screen or the Dock.

There is no service worker either: it also requires a secure origin, and the interface cannot work without a connection to the ESP.

## Per platform

| Platform | How | Over HTTP |
|---|---|---|
| iPhone / iPad (Safari) | Share → “Add to Home Screen”. On iOS 26, “Open as Web App” is on by default. | Yes. |
| Mac (Safari 17+) | File → “Add to Dock”. | Yes. |
| Android (Chrome, Brave…) | Menu → “Install app” or “Add to Home screen”. | It only creates a shortcut that opens the address in the full browser, even with the setting below. HTTPS is needed to get a standalone app. |
| Windows / macOS / Linux (Chrome, Edge) | Menu → “Cast, save and share” → “Install page as app”. | Only with the setting below; without it, the browser does not offer to install. |
| Any, behind an HTTPS proxy | The browser's install option. | Not applicable: with HTTPS it installs everywhere. |

### Chrome and Edge: treating the ESP as a secure origin

On the phone or computer you install from:

1. Open `chrome://flags/#unsafely-treat-insecure-origin-as-secure` (in Edge, `edge://flags/#unsafely-treat-insecure-origin-as-secure`).
2. Enter the ESP's address, for example `http://192.168.1.50`, enable it and restart the browser.
3. Open the interface and install it from the menu.

The setting only affects that browser and the listed addresses. Use it only with devices on your own network.

### With HTTPS

If you reach the ESP through a reverse proxy with HTTPS (Nginx Proxy Manager, Caddy, the Home Assistant add-on…), the interface installs in any browser without settings.

Over HTTPS, Chrome and Edge send more headers than over HTTP (`sec-ch-ua*`, `sec-fetch-*`) and the proxy adds its own (`X-Forwarded-*`, `X-Real-IP`). Together they exceed the 1024 bytes ESPHome allows by default, and the ESP answers `431` with the text “Header fields are too long”. Raise the limit in the YAML, as the examples do:

```yaml
esp32:
  framework:
    sdkconfig_options:
      CONFIG_HTTPD_MAX_REQ_HDR_LEN: "4096"
```

It reserves no fixed memory: ESP-IDF grows the buffer in 128-byte blocks to the real size of the headers and frees it after each request.

## Authentication

With `auth` in `web_server`, the installed app may ask for the username and password when it opens, because some platforms do not share HTTP credentials with the browser.

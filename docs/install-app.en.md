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
| Android (Chrome) | Menu → “Add to Home screen”. | It is not installed as an app; the shortcut may open as a browser tab. To install it, use the setting below. |
| Windows / macOS / Linux (Chrome, Edge) | Menu → “Cast, save and share” → “Install page as app”. | Without the setting below, Chrome does not see it as an installable app; the manual option may not be available. |
| Any, behind an HTTPS proxy | The browser's install option. | Not applicable: with HTTPS it installs everywhere. |

### Chrome and Edge: treating the ESP as a secure origin

On the phone or computer you install from:

1. Open `chrome://flags/#unsafely-treat-insecure-origin-as-secure` (in Edge, `edge://flags/#unsafely-treat-insecure-origin-as-secure`).
2. Enter the ESP's address, for example `http://192.168.1.50`, enable it and restart the browser.
3. Open the interface and install it from the menu.

The setting only affects that browser and the listed addresses. Use it only with devices on your own network.

### With HTTPS

If you reach the ESP through a reverse proxy with HTTPS (Caddy, Nginx, the Home Assistant add-on…), the interface installs in any browser without settings.

## Authentication

With `auth` in `web_server`, the installed app may ask for the username and password when it opens, because some platforms do not share HTTP credentials with the browser.

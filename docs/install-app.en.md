# Installing the interface as an app: how it works

[Español](instalar-app.md)

The steps to install it on each platform are in the Wiki: [Install as an app](https://github.com/rapejim/ESPHome-Web-UI/wiki/Install-as-an-app). This page explains how it is built.

- **No firmware changes.** `web/src/app-meta.js` builds, in the browser, the manifest (as a `data:` URL), the icon (a PNG drawn on a `<canvas>`) and the `theme-color` and Apple tags. It only takes about 0.4 KB of compressed JS.
- **HTTP and secure origins.** ESPHome's `web_server` only serves HTTP, without TLS, and Chromium-based browsers only install apps from HTTPS or `localhost`: over `http://192.168.x.x` they fail with `not-from-secure-origin`. Safari has no such restriction.
- **No service worker.** It also requires a secure origin, and the interface cannot work without a connection to the ESP.
- **Headers over HTTPS.** Behind a proxy, Chrome and Edge send more headers (`sec-ch-ua*`, `sec-fetch-*`) and the proxy adds its own (`X-Forwarded-*`, `X-Real-IP`). Together they exceed the 1024 bytes ESPHome allows by default and the ESP answers `431`. The examples raise the limit with `CONFIG_HTTPD_MAX_REQ_HDR_LEN: "4096"`. It reserves no fixed memory: ESP-IDF grows the buffer in 128-byte blocks to the real size of the headers and frees it after each request. The proxy setup is in the Wiki: [HTTPS access with a reverse proxy](https://github.com/rapejim/ESPHome-Web-UI/wiki/HTTPS-access-with-a-reverse-proxy).
- **Authentication.** With `auth` in `web_server`, the installed app may ask for the username and password when it opens, because some platforms do not share HTTP credentials with the browser.

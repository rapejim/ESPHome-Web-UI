🇪🇸 [[Versión en español|Instalar como app]]

# Install as an app

You can add the interface to the home screen, the Dock or the applications menu. It opens in its own window, without the browser bar, with the device's name and its own icon. Nothing has to be changed in the firmware.

## How to do it on each platform

| Platform | Steps | Does it work over HTTP? |
| --- | --- | --- |
| **iPhone and iPad** (Safari) | Share → "Add to Home Screen". If "Open as Web App" appears, leave it on. | ✅ Yes |
| **Mac** (Safari 17 or later) | File → "Add to Dock" | ✅ Yes |
| **Android** (Chrome, Brave…) | Menu → "Install app" or "Add to Home screen" | ⚠️ It only creates a shortcut that opens in the browser. HTTPS is needed to get an app. |
| **Windows, Mac and Linux** (Chrome, Edge) | Menu → "Cast, save and share" → "Install page as app" | ⚠️ Only with the setting below |

The ESP serves the page over HTTP (`http://192.168.x.x`), and Chrome and Edge only install apps from secure addresses. With [[HTTPS through a proxy|HTTPS access with a reverse proxy]] it installs on every platform without any setting.

## Chrome and Edge on a computer, without HTTPS

You can tell the browser to trust the address of your ESP:

1. Open `chrome://flags/#unsafely-treat-insecure-origin-as-secure` (in Edge, `edge://flags/#unsafely-treat-insecure-origin-as-secure`).
2. Enter the ESP's address, for example `http://192.168.1.50`. If you have several, separate them with commas.
3. Enable it, restart the browser and install the interface from the menu.

> ⚠️ The setting only affects that browser and the addresses you enter, but it does not encrypt anything. Use it only with devices on your own network.

## Good to know

- **The app's name** is the dashboard's. Change it in the [[editor|Customize the dashboard]] before installing.
- **Use a fixed IP address** for the ESP, by reserving it on your router. If the address changes, the app stops opening.
- **It does not work without a connection to the ESP.** The app is the same page you see in the browser.
- **It may ask for the username and password when it opens**, because some platforms do not share credentials with the browser. Save them in your password manager.
- **It updates itself** when you install a new firmware on the ESP.

## Common problems

- **The browser does not offer to install it, or shows `not-from-secure-origin`.** You are connecting over HTTP: use the setting above or HTTPS.
- **"431 Header fields are too long" appears over HTTPS.** A setting is missing in the YAML. See [[HTTPS access with a reverse proxy]].

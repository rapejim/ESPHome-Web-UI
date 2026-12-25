🇪🇸 [[Versión en español|Seguridad]]

# Security

Whoever gets into the interface can control everything the device publishes: lights, covers, locks or the restart button. These are the steps worth taking.

## The essentials

- **Set a username and password** in `web_server`, and do not keep the ones from the examples. Without `auth`, anyone on your network can control the device.
- **Use `type: digest`.** With `basic`, the password travels over the network in a form that can be read; with `digest`, it does not.
- **Set a different password in `ota`.** Whoever can upload a firmware controls the device completely.
- **Do not open the ESP's port on your router.**

```yaml
web_server:
  # …
  auth:
    type: digest
    username: !secret web_username
    password: !secret web_password

ota:
  - platform: esphome
    password: !secret ota_password
```

With `!secret`, the passwords stay in `secrets.yaml` and you can share the YAML without showing them.

## What the password does not protect

The ESP uses HTTP. Even though the password is not sent as is, **values and commands travel unencrypted**, and someone connected to the same network could see them. So:

- Use it on a trusted network, never on public or guest Wi-Fi.
- If you can, put your home devices on a separate network.
- To encrypt the connection, use [[HTTPS with a reverse proxy|HTTPS access with a reverse proxy]]. The stretch between the proxy and the ESP is still HTTP.

## Access from outside your home

The safest option is a **VPN** to your home, such as WireGuard or Tailscale: you connect as if you were on your network and publish nothing.

If you would rather publish the interface, always do it through a proxy with HTTPS, with a password and, if possible, with access restricted by IP address or a second factor on the proxy. Do not publish locks or alarms this way.

## Sensitive entities

- `internal: true` in the YAML removes an entity from the interface and from Home Assistant.
- **Hiding a card in the editor does not protect it**: it is just not shown, and still responds to anyone who has the password.
- The confirmation when unlocking or opening prevents accidental taps, not unauthorized access.

## The Chrome and Edge setting to install the app

The ["treat as secure origin"](https://github.com/rapejim/ESPHome-Web-UI/wiki/Install-as-an-app#chrome-and-edge-on-a-computer-without-https) setting makes the browser trust an HTTP address as if it were HTTPS, but it does not encrypt anything. Only enter addresses on your own network, and remove it if you stop using it.

## Reporting a security problem

If you find a security flaw, [open an issue](https://github.com/rapejim/ESPHome-Web-UI/issues) without details that would let others exploit it and ask for a private contact. Never include passwords or public addresses.

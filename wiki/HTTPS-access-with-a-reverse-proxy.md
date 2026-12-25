🇪🇸 [[Versión en español|Acceso por HTTPS con proxy inverso]]

# HTTPS access with a reverse proxy

ESPHome's `web_server` only offers HTTP. A reverse proxy (a server on your network that receives the HTTPS connection and passes it on to the ESP) gives you an address like `https://living.example.com`, with which:

- The connection is encrypted between your browser and the proxy.
- The interface can be [[installed as an app|Install as an app]] in every browser.

It is optional: inside your network, the interface works just the same over HTTP.

## Before you start

- A proxy already running with its certificate, on a machine that can reach the ESP.
- A fixed IP address for the ESP.
- A **subdomain of its own** for each device. The interface does not work in a subfolder such as `example.com/living/`.

## 1. Prepare the ESP

Add this setting to your `esp32:` block and install the firmware. The examples already include it.

```yaml
esp32:
  # …your board and framework, unchanged…
  framework:
    # …
    sdkconfig_options:
      CONFIG_HTTPD_MAX_REQ_HDR_LEN: "4096"
```

Over HTTPS, the browser and the proxy send more headers than ESPHome allows by default. Without the setting, the ESP answers "431 Header fields are too long".

## 2. Configure the proxy

The proxy must do two things:

- **Keep the site's name** (the `Host` header). ESPHome rejects commands if it does not match the address you see in the browser.
- **Not hold back the response** (*buffering*), because values arrive over a connection that stays open.

### Nginx Proxy Manager

It is also available as a Home Assistant add-on.

1. Create a *Proxy Host* with your domain, *Scheme* `http`, the ESP's IP address and port `80`.
2. Leave *Cache Assets* off.
3. Under *SSL*, choose your certificate and enable *Force SSL*.
4. Under *Advanced*, add:

   ```nginx
   proxy_buffering off;
   ```

### Nginx

```nginx
server {
    listen 443 ssl;
    server_name living.example.com;
    ssl_certificate     /path/fullchain.pem;
    ssl_certificate_key /path/privkey.pem;

    location / {
        proxy_pass http://192.168.1.50;
        proxy_set_header Host $http_host;
        proxy_buffering off;
    }
}
```

### Caddy

It needs no settings: it keeps the name and does not hold back this kind of response.

```caddyfile
living.example.com {
    reverse_proxy 192.168.1.50:80
}
```

## 3. Check it

1. Open `https://living.example.com`: it must say **Connected**.
2. Wait for a value to change without reloading.
3. Turn something on or off.

## Common problems

| Symptom | Cause and solution |
| --- | --- |
| "431 Header fields are too long" | The setting in step 1 is missing, or the firmware was not installed again. |
| Values arrive in bursts or only on reload | The proxy holds back the response: add `proxy_buffering off;`. |
| Values are shown, but commands and "Save changes" fail with "Device error (HTTP 403)" | The proxy changes the `Host` header, or drops the port if you use one other than 443. In Nginx, set `proxy_set_header Host $http_host;`. If you cannot change the proxy, add your address to the YAML as shown below. |
| It asks for the password again and again | The proxy has its own password (in Nginx Proxy Manager, an *Access List* with users), which clashes with the ESP's. Use only one of them, or restrict access by IP address. |

To allow a specific address from the ESP:

```yaml
web_server:
  # …
  allowed_origins:
    - "https://living.example.com"
```

Before opening the proxy to the Internet, read [[Security]].

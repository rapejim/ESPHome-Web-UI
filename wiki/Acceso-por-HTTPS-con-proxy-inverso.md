🇬🇧 [[English version|HTTPS access with a reverse proxy]]

# Acceso por HTTPS con proxy inverso

El `web_server` de ESPHome solo ofrece HTTP. Un proxy inverso (un servidor de tu red que recibe la conexión HTTPS y la pasa al ESP) te da una dirección como `https://salon.example.com`, con la que:

- La conexión va cifrada entre tu navegador y el proxy.
- La interfaz se [[instala como app|Instalar como app]] en todos los navegadores.

Es opcional: dentro de tu red, la interfaz funciona igual por HTTP.

## Antes de empezar

- Un proxy ya funcionando con su certificado, en un equipo que llegue al ESP.
- Una IP fija para el ESP.
- Un **subdominio propio** para cada dispositivo. La interfaz no funciona en una subcarpeta como `example.com/salon/`.

## 1. Prepara el ESP

Añade este ajuste a tu bloque `esp32:` e instala el firmware. Los ejemplos ya lo incluyen.

```yaml
esp32:
  # …tu board y framework, sin cambios…
  framework:
    # …
    sdkconfig_options:
      CONFIG_HTTPD_MAX_REQ_HDR_LEN: "4096"
```

Por HTTPS, el navegador y el proxy envían más cabeceras de las que ESPHome admite por defecto. Sin el ajuste, el ESP responde «431 Header fields are too long».

## 2. Configura el proxy

El proxy tiene que cumplir dos cosas:

- **Conservar el nombre del sitio** (la cabecera `Host`). ESPHome rechaza las órdenes si no coincide con la dirección que ves en el navegador.
- **No acumular la respuesta** (*buffering*), porque los valores llegan por una conexión que queda abierta.

### Nginx Proxy Manager

También está disponible como complemento de Home Assistant.

1. Crea un *Proxy Host* con tu dominio, *Scheme* `http`, la IP del ESP y el puerto `80`.
2. Deja desactivado *Cache Assets*.
3. En *SSL*, elige tu certificado y activa *Force SSL*.
4. En *Advanced*, añade:

   ```nginx
   proxy_buffering off;
   ```

### Nginx

```nginx
server {
    listen 443 ssl;
    server_name salon.example.com;
    ssl_certificate     /ruta/fullchain.pem;
    ssl_certificate_key /ruta/privkey.pem;

    location / {
        proxy_pass http://192.168.1.50;
        proxy_set_header Host $http_host;
        proxy_buffering off;
    }
}
```

### Caddy

No necesita ajustes: conserva el nombre y no acumula este tipo de respuestas.

```caddyfile
salon.example.com {
    reverse_proxy 192.168.1.50:80
}
```

## 3. Comprueba

1. Abre `https://salon.example.com`: debe poner **Conectado**.
2. Espera a que cambie algún valor sin recargar.
3. Enciende o apaga algo.

## Problemas habituales

| Síntoma | Causa y solución |
| --- | --- |
| «431 Header fields are too long» | Falta el ajuste del paso 1, o el firmware no se ha vuelto a instalar. |
| Los valores llegan a golpes o solo al recargar | El proxy acumula la respuesta: añade `proxy_buffering off;`. |
| Se ven los valores, pero las órdenes y «Guardar cambios» fallan con «Error del dispositivo (HTTP 403)» | El proxy cambia la cabecera `Host`, o le quita el puerto si usas uno distinto de 443. En Nginx, pon `proxy_set_header Host $http_host;`. Si no puedes cambiar el proxy, añade tu dirección al YAML como se ve debajo. |
| Pide la contraseña una y otra vez | El proxy tiene su propia contraseña (en Nginx Proxy Manager, una *Access List* con usuarios), que choca con la del ESP. Usa solo una de las dos, o limita el acceso por IP. |

Para permitir una dirección concreta desde el ESP:

```yaml
web_server:
  # …
  allowed_origins:
    - "https://salon.example.com"
```

Antes de abrir el proxy a Internet, lee [[Seguridad]].

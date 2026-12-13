# Instalar la interfaz como app

[English](install-app.en.md)

La interfaz se puede añadir a la pantalla de inicio, al Dock o al menú de aplicaciones para abrirla en su propia ventana, sin barra del navegador, con el nombre del dispositivo y un icono propio.

No hace falta configurar nada en el firmware: `web/src/app-meta.js` crea en el navegador el manifiesto, como URL `data:`, el icono, un PNG dibujado en un `<canvas>`, y las etiquetas `theme-color` y de Apple. Todo eso no ocupa nada en la flash más allá de unos 0,4 KB del JS comprimido.

## La limitación: HTTP

El `web_server` de ESPHome solo sirve HTTP, sin TLS, y los navegadores basados en Chromium (Chrome, Edge, Samsung Internet…) solo instalan apps desde orígenes seguros: HTTPS o `localhost`. Sobre `http://192.168.x.x` rechazan la instalación con el error `not-from-secure-origin`. Safari no tiene esa restricción para añadir webs a la pantalla de inicio o al Dock.

Tampoco hay service worker: también exige un origen seguro, y la interfaz no puede funcionar sin conexión con el ESP.

## Por plataforma

| Plataforma | Cómo | Por HTTP |
|---|---|---|
| iPhone / iPad (Safari) | Compartir → «Añadir a pantalla de inicio». En iOS 26, «Abrir como app web» viene activado. | Sí. |
| Mac (Safari 17+) | Archivo → «Añadir al Dock». | Sí. |
| Android (Chrome, Brave…) | Menú → «Instalar app» o «Añadir a pantalla de inicio». | Solo crea un acceso directo que abre la dirección en el navegador completo, también con el ajuste de abajo. Para tenerla como app independiente hace falta HTTPS. |
| Windows / macOS / Linux (Chrome, Edge) | Menú → «Enviar, guardar y compartir» → «Instalar página como aplicación». | Solo con el ajuste de abajo; sin él, no ofrece la instalación. |
| Cualquiera, detrás de un proxy HTTPS | La opción de instalar del navegador. | No aplica: con HTTPS se instala en todos. |

### Chrome y Edge: tratar el ESP como origen seguro

En el móvil o el ordenador desde el que vas a instalar:

1. Abre `chrome://flags/#unsafely-treat-insecure-origin-as-secure` (en Edge, `edge://flags/#unsafely-treat-insecure-origin-as-secure`).
2. Escribe la dirección del ESP, por ejemplo `http://192.168.1.50`, actívalo y reinicia el navegador.
3. Abre la interfaz e instálala desde el menú.

El ajuste solo afecta a ese navegador y a las direcciones indicadas. Úsalo solo con dispositivos de tu red.

### Con HTTPS

Si accedes al ESP a través de un proxy inverso con HTTPS (Nginx Proxy Manager, Caddy, el complemento de Home Assistant…), la interfaz se instala en cualquier navegador sin ajustes.

Por HTTPS, Chrome y Edge envían más cabeceras que por HTTP (`sec-ch-ua*`, `sec-fetch-*`) y el proxy añade las suyas (`X-Forwarded-*`, `X-Real-IP`). Juntas superan los 1024 bytes que ESPHome admite por defecto, y el ESP responde `431` con el texto «Header fields are too long». Súbelo en el YAML, como en los ejemplos:

```yaml
esp32:
  framework:
    sdkconfig_options:
      CONFIG_HTTPD_MAX_REQ_HDR_LEN: "4096"
```

No reserva memoria fija: ESP-IDF amplía el buffer en bloques de 128 bytes según el tamaño real de las cabeceras y lo libera al terminar cada petición.

## Autenticación

Con `auth` en `web_server`, la app instalada puede pedir el usuario y la contraseña al abrirse, porque algunas plataformas no comparten las credenciales HTTP con el navegador.

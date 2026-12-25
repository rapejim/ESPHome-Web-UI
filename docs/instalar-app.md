# Instalar la interfaz como app: cómo funciona

[English](install-app.en.md)

Los pasos para instalarla en cada plataforma están en la Wiki: [Instalar como app](https://github.com/rapejim/ESPHome-Web-UI/wiki/Instalar-como-app). Aquí se explica cómo está hecho.

- **Sin cambios en el firmware.** `web/src/app-meta.js` crea en el navegador el manifiesto, como URL `data:`, el icono, un PNG dibujado en un `<canvas>`, y las etiquetas `theme-color` y de Apple. Solo ocupa unos 0,4 KB del JS comprimido.
- **HTTP y orígenes seguros.** El `web_server` de ESPHome solo sirve HTTP, sin TLS, y los navegadores basados en Chromium solo instalan apps desde HTTPS o `localhost`: por `http://192.168.x.x` fallan con `not-from-secure-origin`. Safari no tiene esa restricción.
- **Sin service worker.** También exige un origen seguro, y la interfaz no puede funcionar sin conexión con el ESP.
- **Cabeceras por HTTPS.** Tras un proxy, Chrome y Edge envían más cabeceras (`sec-ch-ua*`, `sec-fetch-*`) y el proxy añade las suyas (`X-Forwarded-*`, `X-Real-IP`). Juntas superan los 1024 bytes que ESPHome admite por defecto y el ESP responde `431`. Los ejemplos lo suben con `CONFIG_HTTPD_MAX_REQ_HDR_LEN: "4096"`. No reserva memoria fija: ESP-IDF amplía el buffer en bloques de 128 bytes según el tamaño real de las cabeceras y lo libera al terminar cada petición. La configuración del proxy está en la Wiki: [Acceso por HTTPS con proxy inverso](https://github.com/rapejim/ESPHome-Web-UI/wiki/Acceso-por-HTTPS-con-proxy-inverso).
- **Autenticación.** Con `auth` en `web_server`, la app instalada puede pedir el usuario y la contraseña al abrirse, porque algunas plataformas no comparten las credenciales HTTP con el navegador.

🇬🇧 [[English version|Install as an app]]

# Instalar como app

Puedes añadir la interfaz a la pantalla de inicio, al Dock o al menú de aplicaciones. Se abre en su propia ventana, sin la barra del navegador, con el nombre del dispositivo y un icono propio. No hay que cambiar nada en el firmware.

## Cómo hacerlo en cada plataforma

| Plataforma | Pasos | ¿Funciona por HTTP? |
| --- | --- | --- |
| **iPhone y iPad** (Safari) | Compartir → «Añadir a pantalla de inicio». Si aparece «Abrir como app web», déjalo activado. | ✅ Sí |
| **Mac** (Safari 17 o posterior) | Archivo → «Añadir al Dock» | ✅ Sí |
| **Android** (Chrome, Brave…) | Menú → «Instalar app» o «Añadir a pantalla de inicio» | ⚠️ Solo crea un acceso directo que se abre en el navegador. Para tener una app hace falta HTTPS. |
| **Windows, Mac y Linux** (Chrome, Edge) | Menú → «Enviar, guardar y compartir» → «Instalar página como aplicación» | ⚠️ Solo con el ajuste de abajo |

El ESP sirve la página por HTTP (`http://192.168.x.x`), y Chrome y Edge solo instalan apps desde direcciones seguras. Con [[HTTPS a través de un proxy|Acceso por HTTPS con proxy inverso]] se instala en todas las plataformas sin ajustes.

## Chrome y Edge en el ordenador, sin HTTPS

Puedes decirle al navegador que confíe en la dirección de tu ESP:

1. Abre `chrome://flags/#unsafely-treat-insecure-origin-as-secure` (en Edge, `edge://flags/#unsafely-treat-insecure-origin-as-secure`).
2. Escribe la dirección del ESP, por ejemplo `http://192.168.1.50`. Si tienes varios, sepáralos con comas.
3. Actívalo, reinicia el navegador e instala la interfaz desde el menú.

> ⚠️ El ajuste solo afecta a ese navegador y a las direcciones que escribas, pero no cifra nada. Úsalo solo con dispositivos de tu propia red.

## Conviene saber

- **El nombre de la app** es el del panel. Cámbialo en el [[editor|Personalizar el dashboard]] antes de instalarla.
- **Usa una IP fija** para el ESP, reservándola en el router. Si la dirección cambia, la app deja de abrir.
- **No funciona sin conexión con el ESP.** La app es la misma página que ves en el navegador.
- **Puede pedir usuario y contraseña al abrirse**, porque algunas plataformas no comparten las credenciales con el navegador. Guárdalas en el gestor de contraseñas.
- **Se actualiza sola** al instalar un firmware nuevo en el ESP.

## Problemas habituales

- **El navegador no ofrece instalarla, o muestra `not-from-secure-origin`.** Estás entrando por HTTP: usa el ajuste de arriba o HTTPS.
- **Por HTTPS aparece «431 Header fields are too long».** Falta un ajuste en el YAML. Ver [[Acceso por HTTPS con proxy inverso]].

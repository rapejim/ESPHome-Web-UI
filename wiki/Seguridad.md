🇬🇧 [[English version|Security]]

# Seguridad

Quien entra en la interfaz puede controlar todo lo que publica el dispositivo: luces, persianas, cerraduras o el reinicio. Estas son las medidas que conviene tomar.

## Lo imprescindible

- **Pon usuario y contraseña** en `web_server`, y no dejes los de los ejemplos. Sin `auth`, cualquiera en tu red puede controlar el dispositivo.
- **Usa `type: digest`.** Con `basic`, la contraseña viaja por la red de forma que se puede leer; con `digest`, no.
- **Pon otra contraseña en `ota`.** Quien pueda subir un firmware controla el dispositivo por completo.
- **No abras el puerto del ESP en el router.**

```yaml
web_server:
  # …
  auth:
    type: digest
    username: !secret web_usuario
    password: !secret web_clave

ota:
  - platform: esphome
    password: !secret ota_clave
```

Con `!secret`, las contraseñas quedan en `secrets.yaml` y puedes compartir el YAML sin enseñarlas.

## Lo que no protege la contraseña

El ESP usa HTTP. Aunque la contraseña no se envíe tal cual, **los valores y las órdenes viajan sin cifrar**, y alguien conectado a la misma red podría verlos. Por eso:

- Úsala en una red de confianza, nunca en una wifi pública o de invitados.
- Si puedes, pon los dispositivos domésticos en una red separada.
- Para cifrar la conexión, usa [[HTTPS con un proxy inverso|Acceso por HTTPS con proxy inverso]]. El tramo entre el proxy y el ESP sigue siendo HTTP.

## Acceso desde fuera de casa

La opción más segura es una **VPN** hasta tu casa, como WireGuard o Tailscale: entras como si estuvieras en tu red y no publicas nada.

Si prefieres publicar la interfaz, hazlo siempre a través de un proxy con HTTPS, con contraseña y, si puede ser, con acceso limitado por IP o con un segundo factor en el proxy. No publiques así cerraduras ni alarmas.

## Entidades delicadas

- `internal: true` en el YAML quita una entidad de la interfaz y de Home Assistant.
- **Ocultar una tarjeta en el editor no la protege**: solo deja de verse, y sigue respondiendo a quien tenga la contraseña.
- La confirmación al desbloquear o abrir evita toques accidentales, no accesos indebidos.

## El ajuste de Chrome y Edge para instalar la app

El ajuste [«tratar como origen seguro»](https://github.com/rapejim/ESPHome-Web-UI/wiki/Instalar-como-app#chrome-y-edge-en-el-ordenador-sin-https) hace que el navegador confíe en una dirección HTTP como si fuera HTTPS, pero no cifra nada. Escribe solo direcciones de tu red y quítalo si dejas de usarlo.

## Avisar de un problema de seguridad

Si encuentras un fallo de seguridad, [abre una issue](https://github.com/rapejim/ESPHome-Web-UI/issues) sin detalles que permitan aprovecharlo y pide un contacto privado. No incluyas nunca contraseñas ni direcciones públicas.

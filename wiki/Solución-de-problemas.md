🇬🇧 [[English version|Troubleshooting]]

# Solución de problemas

Busca el síntoma que ves. Cada apartado explica la causa probable y cómo resolverlo.

## Sale la página de ESPHome de siempre, o una página en blanco

- **Tienes `local: true` en `web_server`.** Esa opción carga la interfaz propia de ESPHome. Quítala.
- **Falta `js_url: ""` o `css_url: ""`.** Sin ellos, la página intenta cargar la interfaz de ESPHome desde Internet. Añádelos como en [[Añadir a un dispositivo existente]].
- **El navegador guarda la página anterior.** Recarga sin caché: Ctrl+F5 en Windows y Linux, Cmd+Mayús+R en Mac, o abre una ventana privada.
- **Navegador antiguo.** Con navegadores anteriores a 2023 la página puede quedarse en blanco. Ver [[Requisitos y compatibilidad]].

## La compilación falla

| Mensaje | Causa y solución |
| --- | --- |
| `Could not find file` en `js_include` o `css_include` | La ruta no apunta a `web/dist/`. Las rutas son relativas a la carpeta del YAML. Revisa la estructura de carpetas de [[Instalación rápida]]. |
| `Could not find directory` en `external_components` | La ruta de `external_components` no apunta a la carpeta `components/` del proyecto, o falta alguno de sus tres ficheros (`__init__.py`, `dashboard_storage.h`, `dashboard_storage.cpp`). |
| `This feature is only available on [esp32]` | Tu placa no es ESP32. Quita `dashboard_storage:` y su `external_components`; la interfaz funcionará sin guardar la personalización. |
| `'sorting_groups' is only valid when 'version' is 3` o `sorting_weight on entities is not supported in web_server version 2` | Esas opciones solo existen en la versión 3. Pon `version: 3` en `web_server` (recomendado) o quítalas y ordena desde el [[editor|Personalizar el dashboard]]. |

## El editor avisa de que falta dashboard_storage

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/storage-missing.png" alt="Aviso del editor cuando falta dashboard_storage" width="720">

El firmware no incluye el componente que guarda la personalización. Todo funciona, pero los cambios del editor solo se ven en vista previa y se pierden al recargar.

- **En un ESP32:** añade `dashboard_storage:` y su bloque `external_components` (ver [[Añadir a un dispositivo existente]]) y vuelve a instalar el firmware.
- **En otras placas:** no es posible; el componente solo existe para ESP32.

## Error «431 Header fields are too long»

Ocurre con Chrome y Edge al entrar por HTTPS a través de un proxy inverso: el navegador y el proxy envían más cabeceras de las que ESPHome admite por defecto. Por HTTP no ocurre y el ajuste no hace falta. Añade al YAML y vuelve a instalar:

```yaml
esp32:
  framework:
    sdkconfig_options:
      CONFIG_HTTPD_MAX_REQ_HDR_LEN: "4096"
```

## Los valores no se actualizan o aparece «Desconectado»

La interfaz recibe los cambios por una conexión que queda abierta con el ESP (`/events`). Si se corta, pone «Desconectado» y se reconecta sola.

- **Señal Wi-Fi débil.** Mira la métrica de señal: por debajo de unos -80 dBm la conexión se corta a menudo.
- **Demasiadas pestañas o dispositivos abiertos a la vez.** El ESP admite pocas conexiones simultáneas y cierra la más antigua cuando llega una nueva. Cierra las pestañas que no uses, también la página de ESPHome de otros equipos.
- **Detrás de un proxy inverso**, los valores llegan con retraso, a golpes o solo al recargar. El proxy está acumulando la respuesta antes de enviarla (ESPHome no le pide que no lo haga). En Nginx, añade a la configuración del sitio, y en Nginx Proxy Manager, en la pestaña *Advanced* del proxy host:

  ```nginx
  proxy_buffering off;
  ```

  Caddy y Traefik envían estos eventos sin acumularlos y no necesitan ningún ajuste.

## Una entidad no aparece

- Tiene `internal: true` en el YAML.
- Está oculta en el editor: búscala en **Entidades** y activa **Mostrar**.
- «Mostrar entidades nuevas automáticamente» está desactivado en el editor, así que las entidades nuevas empiezan ocultas.
- Está en otro grupo: pulsa **Todo** en la navegación.

## Falta un control en una tarjeta

La interfaz solo muestra lo que el dispositivo dice que admite. Si una persiana no tiene deslizador de posición, o una climatización no muestra un modo, revisa el YAML de esa entidad (por ejemplo `has_position: true` en una persiana o `supported_modes` en una climatización).

## El editor no deja guardar

Has llegado al límite de 4 KB de personalización. El pie del editor muestra el espacio usado. Consulta cómo liberar espacio en [[Personalizar el dashboard]].

## No se puede instalar como app

Chrome y Edge solo instalan apps desde HTTPS. Por HTTP (`http://192.168.x.x`) no ofrecen la instalación o muestran el error `not-from-secure-origin`. Las soluciones están en [Instalar la interfaz como app](https://github.com/rapejim/ESPHome-Web-UI/blob/main/docs/instalar-app.md): Safari en iPhone, iPad y Mac, un ajuste de Chrome y Edge, o un proxy con HTTPS.

## Pide la contraseña cada vez

Es la protección `auth` de `web_server`. Algunos navegadores, y sobre todo las apps instaladas, no recuerdan las credenciales HTTP y las vuelven a pedir al abrir. Guárdalas en el gestor de contraseñas del navegador o del sistema para rellenarlas más rápido.

## La actualización por Wi-Fi se corta hacia el 13 %

El firmware se está subiendo por la OTA del `web_server`, que no funciona con `auth: digest`. Añade la OTA nativa de ESPHome al YAML:

```yaml
ota:
  - platform: esphome
    password: "otra-clave"
```

Si el firmware instalado aún no la tiene, instálalo una vez por USB o con:

```bash
curl --digest -u admin:TU_CLAVE -F "update=@firmware.ota.bin" http://192.168.1.50/update
```

## Cómo reportar un fallo

Si nada de esto lo resuelve, [abre una issue](https://github.com/rapejim/ESPHome-Web-UI/issues/new) con:

1. La versión de la interfaz, que aparece en el pie de la página.
2. La versión de ESPHome y la placa.
3. El navegador y el dispositivo (por ejemplo, Chrome en Android o Safari en iPhone).
4. La parte del YAML relevante (`web_server`, `external_components`, la entidad que falla), **sin contraseñas**.
5. Las líneas del registro del momento del fallo y, si puedes, una captura.

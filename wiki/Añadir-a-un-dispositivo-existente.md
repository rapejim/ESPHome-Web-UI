🇬🇧 [[English version|Add the UI to an existing device]]

# Añadir la interfaz a un dispositivo existente

Si ya tienes un ESP32 con su YAML y solo quieres cambiar su página web, añade los bloques de esta página. No hay que tocar tus sensores ni tus automatizaciones, y la conexión con Home Assistant sigue igual.

Antes, copia las carpetas `web/dist/` y `components/` del proyecto junto a tu YAML, como se explica en [[Instalación rápida]]. En estos bloques están en una carpeta `esphome-web-ui/` al lado del YAML; cambia las rutas si las pones en otro sitio.

## Bloques que hay que añadir

```yaml
external_components:
  - source:
      type: local
      path: esphome-web-ui/components
    components: [dashboard_storage]

web_server:
  port: 80
  version: 2
  log: true
  css_url: ""
  css_include: "esphome-web-ui/web/dist/ui.min.css"
  js_url: ""
  js_include: "esphome-web-ui/web/dist/ui.min.es.js"
  auth:
    type: digest
    username: admin
    password: "cambia-esta-clave"

dashboard_storage:

ota:
  - platform: esphome
    password: "otra-clave"
```

Si ya tienes un bloque `web_server:` u `ota:`, completa el tuyo en lugar de añadir otro.

## Qué hace cada parte

| Línea | Para qué sirve |
| --- | --- |
| `external_components` | Carga el componente `dashboard_storage` desde la carpeta del proyecto. |
| `version: 2` | La versión del `web_server` sobre la que funciona la interfaz. |
| `log: true` | Envía el registro del dispositivo a la interfaz. Con `false`, el panel de registro queda vacío. |
| `css_url: ""` y `js_url: ""` | Evitan que la página cargue la interfaz de ESPHome desde Internet. |
| `css_include` y `js_include` | Graban la interfaz dentro del firmware. Las rutas son relativas a la carpeta del YAML. El fichero de `js_include` elige el idioma: `ui.min.es.js` (español) o `ui.min.en.js` (inglés). |
| `auth` | Usuario y contraseña que pide el navegador. Cámbialos. |
| `dashboard_storage:` | Guarda la personalización del editor en la memoria del ESP. Solo existe para ESP32: en otras placas, quita esta línea y la de `external_components` (ver [[Requisitos y compatibilidad]]). |
| `ota` con `platform: esphome` | Actualizaciones por Wi-Fi con su propia contraseña. Ver la nota de abajo. |

### Solo si accedes por HTTPS a través de un proxy

Por HTTP (`http://192.168.x.x`) no hace falta. Si vas a entrar por HTTPS a través de un proxy inverso, añade también este ajuste en tu bloque `esp32:`:

```yaml
esp32:
  # …tu board y framework, sin cambios…
  framework:
    # …
    sdkconfig_options:
      CONFIG_HTTPD_MAX_REQ_HDR_LEN: "4096"
```

Por HTTPS, Chrome y Edge envían más cabeceras y el proxy añade las suyas; sin este ajuste el ESP responde con el error 431. Solo gasta memoria de más cuando llegan cabeceras largas, y la libera tras cada petición.

### No añadas `local: true`

La opción `local: true` de `web_server` graba en el firmware la interfaz propia de ESPHome. Con ella no se usaría esta.

### Actualizaciones por Wi-Fi

Usa la OTA nativa de ESPHome (`ota: platform: esphome`), que es la que usan el Dashboard y `esphome run`. La OTA del propio `web_server` no sirve aquí: el programa que sube el firmware solo sabe autenticarse de forma básica y el servidor, protegido con `digest`, lo rechaza (la subida se corta hacia el 13 % y el registro muestra `Only Digest authorization supported`).

## Consejos para que se vea bien sin usar el editor

La interfaz decide icono, color, grupo y tipo de control a partir de lo que ya dice tu YAML:

- **`device_class`** en sensores y sensores binarios elige el icono y el formato (temperatura, humedad, puerta, movimiento…).
- **`icon: mdi:…`** cambia el icono, si ese dibujo está en el conjunto que incluye la interfaz. Si no, se usa el de su `device_class` o su tipo.
- **`entity_category: diagnostic`** o **`config`** lleva la entidad al grupo «Sistema». Los sensores de diagnóstico de temperatura, señal Wi-Fi y tiempo activo, y los botones de reinicio y modo seguro, aparecen además en la barra superior.
- **`mode: slider`** o **`mode: box`** en un `number` elige deslizador o casilla numérica.
- **`internal: true`** oculta la entidad en la interfaz (y en Home Assistant).

Ejemplo con las métricas habituales de la barra superior:

```yaml
sensor:
  - platform: wifi_signal
    name: "Señal WiFi"
    update_interval: 60s
  - platform: uptime
    name: "Tiempo activo"
    entity_category: diagnostic
    update_interval: 60s
  - platform: internal_temperature
    name: "Temperatura interna"
    update_interval: 60s

safe_mode:

button:
  - platform: restart
    name: "Reiniciar"
  - platform: safe_mode
    name: "Modo seguro"
```

> ℹ️ ESPHome no permite `sorting_weight` ni `sorting_groups` con la versión 2 del `web_server`. El orden y los grupos se cambian desde el [[editor|Personalizar el dashboard]].

## Compila y comprueba

Compila e instala como siempre. Al abrir la IP del dispositivo deberías ver la nueva interfaz con todas tus entidades. Si ves la página de ESPHome de siempre o una página en blanco, consulta [[Solución de problemas]].

# Prueba de concepto para ESP32

La PoC incluye dos configuraciones de placa que comparten el mismo frontend local, minificado en `web/dist/ui.min.es.js` y `web/dist/ui.min.css`. Para la interfaz en inglés, cambia `js_include` a `../web/dist/ui.min.en.js`; cada firmware lleva un solo idioma. Ambos ejemplos utilizan sensores numéricos y de texto virtuales, un interruptor, una luz RGB, un ventilador, una entidad de climatización y una persiana virtuales, por lo que no necesitan periféricos externos.

[English version](README.en.md)

## Ejemplos disponibles

| Archivo | Placa objetivo | Framework |
| --- | --- | --- |
| `esp32-basic.yaml` | ESP32 DevKit (ESP32 clásico) | Arduino |
| `esp32-c6-mini.yaml` | ESP32-C6 Super Mini (definición de placa ESP32-C6 DevKitC-1) | ESP-IDF |

**Nota sobre ESP32-C6:** el ejemplo está preparado para la variante habitual ESP32-C6 Super Mini y utiliza `esp32-c6-devkitc-1` como definición de placa de ESPHome/PlatformIO, junto con ESP-IDF. Si tu placa es otra variante C6 Mini, comprueba el modelo exacto antes de flashear.

## Antes de compilar o flashear

Edita el YAML del ejemplo que vayas a utilizar. Conserva la estructura del repositorio: ambos YAML cargan el componente local `dashboard_storage` desde `../components`, por lo que esa carpeta debe estar disponible junto al directorio `examples`:

1. Sustituye `REPLACE_WITH_WIFI_SSID` y `REPLACE_WITH_WIFI_PASSWORD` por las credenciales de tu Wi-Fi.
2. Cambia el usuario y la contraseña de la interfaz web. Los valores incluidos en el repositorio son solo marcadores de ejemplo y no deben utilizarse en una red real.
3. Mantén el dispositivo en una red local de confianza. Esta PoC utiliza autenticación HTTP Digest, pero no proporciona HTTPS.

## Compilar con ESPHome

Ejecuta los comandos correspondientes desde la raíz del repositorio.

ESP32 clásico:

```bash
esphome config examples/esp32-basic.yaml
esphome compile examples/esp32-basic.yaml
esphome run examples/esp32-basic.yaml
```

ESP32-C6 Mini:

```bash
esphome config examples/esp32-c6-mini.yaml
esphome compile examples/esp32-c6-mini.yaml
esphome run examples/esp32-c6-mini.yaml
```

El componente local requiere estos tres ficheros, que deben copiarse manteniendo la estructura `components/dashboard_storage/` si preparas el flasheo fuera del repositorio: `__init__.py`, `dashboard_storage.h` y `dashboard_storage.cpp`.

Conecta la placa por USB para el primer flasheo. Cuando se conecte a la Wi-Fi, abre su dirección IP en el navegador; se solicitarán las credenciales del servidor web.

Las actualizaciones por red usan la OTA nativa de ESPHome (`ota: platform: esphome`, puerto 3232) con su propia contraseña. No dependas de la OTA del `web_server`: su subidor solo envía autenticación Basic y el servidor web, configurado con Digest, la rechaza (la subida se corta hacia el 13 % y el log muestra `Only Digest authorization supported`). Si un firmware sin OTA nativa ya está instalado, súbelo una vez por USB o con `curl --digest -u admin:CLAVE -F "update=@firmware.ota.bin" http://IP/update`.

## Qué comprobar

- La temperatura y la humedad se actualizan cada cinco segundos.
- El sensor de texto muestra el estado «Conectado» sin unidad numérica.
- El interruptor se puede encender y apagar.
- El selector de color envía los valores rojo, verde y azul a la luz.
- El ventilador permite probar encendido, velocidad y oscilación sin restaurar su estado desde NVS.
- La entidad de climatización permite probar modos, temperatura objetivo, ventilación, oscilación y presets; sus acciones se registran en los logs.
- La persiana demo permite probar apertura, cierre, parada, posición e inclinación; sus órdenes se registran en los logs.
- Los cambios de estado y los mensajes de log llegan mediante Server-Sent Events a través de `/events`. La configuración guardada del dashboard se sirve desde `/dashboard-config` y persiste en las preferencias del ESP32.
- Todos los recursos de la interfaz se sirven desde el ESP32. El navegador no necesita CDN ni acceso a Internet.

## Notas de implementación

El servidor web de ESPHome (versión 2 o 3) genera una estructura HTML mínima que contiene un elemento `<esp-app>`. Con `js_url: ""` y `js_include`, el dispositivo sirve nuestro módulo en `/0.js`; el módulo define el elemento personalizado `esp-app` y genera toda la interfaz. `css_include` sirve la hoja de estilos en `/0.css`.

`esp32-basic.yaml` usa `version: 2` y `esp32-c6-mini.yaml` usa `version: 3` con `sorting_groups` y `sorting_weight`, para mostrar los grupos y el orden definidos en el YAML (ver «web_server versión 2 o 3» en el [README](../README.md)).

Los ejemplos no configuran `local: true`: esa opción incorpora el frontend incluido en ESPHome, mientras que esta PoC utiliza la estructura HTML configurable y las rutas locales para los recursos. Los valores vacíos de `js_url` y `css_url` evitan solicitudes a recursos externos.

La PoC reutiliza las API existentes de ESPHome:

- `GET /events`: estados iniciales, actualizaciones en tiempo real y mensajes de log.
- `POST /switch/{entity}/turn_on` y `turn_off`: control del interruptor.
- `POST /light/{entity}/turn_on?r=...&g=...&b=...`: control de la luz RGB.
- `POST /climate/{entity}/set?...`: cambios de modo, temperatura, ventilación, oscilación y preset. El frontend consulta `GET /climate/{entity}?detail=all` para descubrir las capacidades anunciadas.
- `POST /cover/{entity}/open`, `close` y `stop`: control básico de persianas. `POST /cover/{entity}/set?position=...&tilt=...` ajusta posición e inclinación; el frontend consulta `GET /cover/{entity}?detail=all` para descubrir las capacidades disponibles.

El frontend utiliza `name_id` cuando está disponible y recurre a `id` como alternativa, para mantener compatibilidad con el cambio de identificadores de entidades de ESPHome.

# Cambios

Cambios de cada versión de ESPHome Web UI, contados para quien la usa. Las versiones siguen [Semantic Versioning](https://semver.org/lang/es/): qué se considera estable está en [Desarrollo](docs/desarrollo.md#versionado).

*Each version includes a summary in English.*

## [1.0.0]

Primera versión estable de ESPHome Web UI: una interfaz web moderna que sustituye a la página del `web_server` de ESPHome y se sirve desde el propio ESP32, sin Internet ni servidores externos.

### Qué incluye

- **Todas las entidades habituales de ESPHome:** sensores, interruptores, botones, luces, ventiladores, climatización, persianas, válvulas, cerraduras, alarmas, calentadores de agua, números, selectores, textos, fechas, eventos y actualizaciones.
- **Se adapta a la pantalla:** móvil, tablet, portátil y monitor grande, con tema claro, oscuro o automático.
- **Editor en el navegador:** cambia nombres, grupos, orden y tamaño de las tarjetas, con vista previa. Se guarda en el ESP32.
- **Grupos y orden desde el YAML** con la versión 3 del `web_server`. La versión 2 también es compatible.
- **Más información a la vista:** tendencia de sensores y números, barra superior con las métricas del dispositivo y registro en tiempo real con filtros.
- **Instalable como app** en el móvil y en el ordenador.
- **En español o en inglés**, a elegir al compilar.
- **Ligera:** unos 32 KB de memoria flash.

### Cómo instalarla

Descarga `esphome-web-ui-v1.0.0.zip` y sigue la [Instalación rápida](https://github.com/rapejim/ESPHome-Web-UI/wiki/Instalación-rápida). Guardar la personalización requiere una placa ESP32.

### 🇬🇧 In English

First stable version of ESPHome Web UI, a modern web interface that replaces ESPHome's `web_server` page and is served by the ESP32 itself. It supports the common ESPHome entities, adapts to any screen, can be customized from the browser, installs as an app and is available in Spanish and English. Download `esphome-web-ui-v1.0.0.zip` and follow the [Quick start](https://github.com/rapejim/ESPHome-Web-UI/wiki/Quick-start).

[1.0.0]: https://github.com/rapejim/ESPHome-Web-UI/releases/tag/v1.0.0

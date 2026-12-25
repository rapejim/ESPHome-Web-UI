# Cambios

Cambios de cada versión de ESPHome Web UI, contados para quien la usa. Las versiones siguen [Semantic Versioning](https://semver.org/lang/es/): qué se considera estable está en [Desarrollo](docs/desarrollo.md#versionado).

*Each version includes a summary in English.*

## [1.1.4-beta.1]

> **Versión beta.** Es para probar el modo edición antes de la versión definitiva. Si prefieres no arriesgar, quédate en la 1.0.0. Cuéntanos qué tal te va, bueno o malo, [abriendo una issue](https://github.com/rapejim/ESPHome-Web-UI/issues/new): indica la placa, el navegador y, si algo falla, los pasos para repetirlo.

Ahora puedes organizar el panel directamente sobre él, sin pasar por el formulario de Ajustes.

### Novedades

- **Modo edición:** se abre con el lápiz de la barra superior. Arrastra tarjetas y grupos con el ratón o con el dedo, o usa el menú de cada tarjeta para moverla, cambiar su grupo o tamaño, ocultarla o ponerla en la barra superior. El ojo de cada tarjeta la oculta o la muestra. Mientras está activo, las tarjetas no envían órdenes.
- **Nombres en el sitio:** edita ahí mismo los de tarjetas, grupos y dispositivo, y recupera el original cuando quieras.
- **Deshacer paso a paso, Descartar y Guardar** en una barra propia, que también indica el espacio usado en el ESP. Nada se graba en el ESP hasta que guardas.
- **Copiar el nombre o el valor** de una entidad con clic derecho o pulsación larga.
- Los grupos «Configuración», «Diagnóstico» y «Otras entidades» también se pueden renombrar y ordenar.
- En la barra superior, los botones de la interfaz (editar, tema y conexión) van juntos y separados de las entidades.

### Correcciones

- Al ocultar una tarjeta sin orden propio y volver a mostrarla, recupera su sitio en lugar de quedar la última.

### Para actualizar

No hay que cambiar el YAML y se conserva tu personalización. La interfaz pasa de unos 32 a unos 39 KB de memoria flash.

### Qué nos ayuda que pruebes

- Arrastrar tarjetas y grupos, sobre todo en móviles y tablets, y en Safari.
- Renombrar, ocultar, guardar y recargar la página para comprobar que todo sigue igual.
- Copiar un valor con clic derecho o pulsación larga.

Para volver a la 1.0.0, instala su ZIP. Conserva la personalización, salvo los nombres y el orden de los grupos «Configuración», «Diagnóstico» y «Otras entidades», que esa versión no usa.

### 🇬🇧 In English

**Beta version**, to try the edit mode before the final release. Please [open an issue](https://github.com/rapejim/ESPHome-Web-UI/issues/new) with your feedback, good or bad: board, browser and, if something fails, the steps to repeat it. To go back, install the 1.0.0 ZIP.

New edit mode, opened with the pencil in the top bar: drag cards and groups, rename them in place, hide them or change their size, with step-by-step undo, discard and save. Right-click or press and hold a card to copy its name or value. The fixed groups can be renamed and sorted too. No YAML changes are needed and your customization is kept; the interface now takes about 39 KB of flash.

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

[1.1.4-beta.1]: https://github.com/rapejim/ESPHome-Web-UI/releases/tag/v1.1.4-beta.1
[1.0.0]: https://github.com/rapejim/ESPHome-Web-UI/releases/tag/v1.0.0

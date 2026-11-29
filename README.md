# ESPHome Web UI

Interfaz web reutilizable y autoalojada para dispositivos ESPHome.

El objetivo del proyecto es sustituir la interfaz web nativa de ESPHome por una interfaz propia, adaptable a móviles, tabletas y ordenadores, servida directamente desde el ESP32. Los recursos necesarios para ejecutarla se alojan en el propio dispositivo: no necesita CDN, fuentes externas, frameworks JavaScript ni conexión a Internet.

[English version](README.en.md)

## Objetivos

- Dar soporte a entidades habituales de ESPHome: sensores, interruptores, luces, ventiladores, climatización y más.
- Adaptarse a móviles, tabletas y ordenadores.
- Mantener la interfaz independiente del hardware y de la configuración de entidades.
- Utilizar HTML, CSS y JavaScript nativos con un consumo reducido de recursos.
- Reutilizar las API HTTP, REST y Server-Sent Events de ESPHome siempre que sea posible.

## Estado del proyecto

La prueba de concepto está validada en hardware ESP32-C6 Mini. Se han comprobado las lecturas, los controles, el visor de logs y la detección/recuperación de desconexiones.

- Fase 1: estructura inicial del repositorio y CI.
- Fase 2: PoC para ESP32 mediante el servidor web integrado de ESPHome, JavaScript local y CSS local.
- Fase 3: ejemplo ESP32-C6 Mini y validación funcional en hardware.
- Fase 4: arquitectura del frontend reutilizable y cliente SSE/REST independiente.
- Fase 5: registro normalizado de entidades.
- Fase 6: componentes genéricos para sensores y sensores binarios, con versión visible en la interfaz.
- Fase 7: componentes genéricos para `switch`, `button` y `light`.
- Fase 8: configuración declarativa y persistencia de dashboards en NVS.
- Fase 9: editor visual del dashboard desde el navegador, sin recompilar ni reflashear.
- Fase 10: componentes genéricos para ventiladores (`fan`).
- Fase 11: componente genérico de climatización (`climate`) con controles adaptados a las capacidades anunciadas por cada entidad.
- Fase 12: componentes genéricos para `number` y `select`, con controles adaptados a sus límites y opciones anunciados.
- Fase 13: componente genérico para `cover`, con controles de apertura, cierre, parada, posición e inclinación según capacidades anunciadas.
- Fase 14: componente de solo lectura para `text_sensor`, integrado en el grupo de lecturas.
- Fase 15: componente `lock` con estados detallados y acciones de bloqueo, desbloqueo y apertura.

Consulta la [arquitectura actual](docs/arquitectura.md) para conocer las capas, responsabilidades y decisiones vigentes.

## Prueba de concepto

Actualmente hay dos configuraciones, ambas con el mismo frontend:

- ESP32 DevKit clásico: [examples/esp32-basic.yaml](examples/esp32-basic.yaml)
- ESP32-C6 Mini: [examples/esp32-c6-mini.yaml](examples/esp32-c6-mini.yaml)
- Instrucciones de configuración y flasheo: [examples/README.md](examples/README.md)
- Módulo JavaScript: [web/poc.js](web/poc.js)
- Hoja de estilos: [web/poc.css](web/poc.css)

La interfaz muestra automáticamente las entidades `sensor`, `text_sensor`, `binary_sensor`, `switch`, `button`, `light`, `fan`, `climate`, `number`, `select`, `cover` y `lock` recibidas desde ESPHome. Utiliza el flujo SSE `/events` para recibir estados y mensajes de log, y los endpoints REST para enviar órdenes. En climatización consulta `detail=all` para descubrir modos, rangos de temperatura, ventilación, oscilación y presets compatibles; solo muestra los controles que anuncia el dispositivo.

## Configuración del dashboard

El dashboard incluye un editor visual accesible desde «Configurar dashboard». Permite cambiar el nombre y subtítulo, decidir si se muestran automáticamente las entidades nuevas, ajustar visibilidad, etiquetas, descripciones, grupos y orden, crear grupos con dominios seleccionados, renombrarlos, ordenarlos, eliminarlos y reasignar sus entidades. También permite restablecer los valores de fábrica guardando una configuración vacía (`{}`). Los cambios se guardan mediante `POST /dashboard-config` en las preferencias NVS del ESP32 y sobreviven a reinicios. El límite actual de almacenamiento es de 768 bytes; el editor muestra el tamaño antes de guardar. La configuración inicial del firmware sigue disponible en `web/src/dashboard-config.js`.

## Versionado

La versión se mantiene en `package.json` siguiendo Semantic Versioning y el build la inserta automáticamente en el pie de página.

## Principios de desarrollo

- No se modifica `main` directamente: los cambios se proponen mediante pull requests.
- Los commits deben ser pequeños y centrados en un único propósito; se agrupan antes de subirlos a GitHub.
- Evitar dependencias en tiempo de ejecución y peticiones a servicios externos.
- Validar las configuraciones ESPHome y compilar los firmwares en GitHub Actions siempre que existan ejemplos.
- Las comprobaciones automáticas se ejecutan en PRs; `workflow_dispatch` permite lanzarlas manualmente.

## Idiomas de la documentación

El español es el idioma principal del proyecto. Los documentos en inglés se mantienen en archivos independientes con el sufijo `.en.md` y enlaces entre ambas versiones.

## Licencia

Pendiente de decidir antes de la primera versión pública.

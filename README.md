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

La arquitectura del frontend está consolidada y documentada. La PoC se ha validado en hardware ESP32-C6 Mini; las pruebas automatizadas cubren transporte, adaptador, registro de entidades, componentes, composición del dashboard y ciclo de vida.

Dominios soportados:

| Dominio | Control | Acciones |
| --- | --- | --- |
| `sensor`, `text_sensor`, `binary_sensor`, `event` | solo lectura | — |
| `switch` | interruptor | `turn_on` / `turn_off` |
| `button`, `update` | botón (`update` pide confirmación) | `press` / `install` |
| `number` | deslizador o caja numérica | `set?value=` |
| `select` | desplegable | `set?option=` |
| `lock` | botones (desbloquear y abrir piden confirmación) | `lock` / `unlock` / `open` |
| `valve` | botones y posición | `open` / `stop` / `close` / `set?position=` |
| `text`, `date`, `time`, `datetime` | campo de texto, fecha u hora | `set?value=` |
| `alarm_control_panel` | botones y código opcional | `disarm` / `arm_home` / `arm_away` / `arm_night` |
| `water_heater` | temperatura objetivo y modo | `set?target_temperature=` / `set?mode=` |
| `light`, `fan`, `climate`, `cover` | módulos compuestos | varias |

Los dominios no implementados (por ejemplo `media_player` o `siren`, que `web_server` no expone) utilizan una tarjeta genérica de solo lectura.

- [Arquitectura actual](docs/arquitectura.md)
- [Sistema de diseño: tokens, primitivas y tamaños](docs/sistema-diseno.md)
- [Instalar la interfaz como app](docs/instalar-app.md)
- [Guía para incorporar un nuevo dominio](docs/adding-domains.md)
- [Ejemplos y configuración ESPHome](examples/README.md)
## Prueba de concepto

Actualmente hay dos configuraciones, ambas con el mismo frontend:

- ESP32 DevKit clásico: [examples/esp32-basic.yaml](examples/esp32-basic.yaml)
- ESP32-C6 Mini: [examples/esp32-c6-mini.yaml](examples/esp32-c6-mini.yaml)
- Instrucciones de configuración y flasheo: [examples/README.md](examples/README.md)
- Módulo JavaScript: [web/poc.js](web/poc.js) (bundle legible generado desde `web/src/`)
- Hoja de estilos: [web/styles/](web/styles/) (fuentes por capas; el build genera `web/poc.css`)
- Recursos que se embeben en el firmware: `web/dist/ui.min.es.js` o `web/dist/ui.min.en.js`, y `web/dist/ui.min.css` (versiones minificadas generadas por `npm run build`)

La interfaz muestra automáticamente las entidades `sensor`, `text_sensor`, `binary_sensor`, `switch`, `button`, `light`, `fan`, `climate`, `number`, `select` y `cover` recibidas desde ESPHome. Utiliza el flujo SSE `/events` para recibir estados y mensajes de log, y los endpoints REST para enviar órdenes. En climatización consulta `detail=all` para descubrir modos, rangos de temperatura, ventilación, oscilación y presets compatibles; solo muestra los controles que anuncia el dispositivo.

## Idioma de la interfaz

La interfaz está en español y en inglés. El idioma se elige al compilar el firmware, cambiando solo el fichero de `js_include` en el YAML:

```yaml
web_server:
  js_include: "../web/dist/ui.min.es.js"   # español
  # js_include: "../web/dist/ui.min.en.js" # inglés
```

Cada firmware lleva un único idioma, así no gasta flash en textos que no usa; para cambiarlo hay que volver a compilar. Las fechas y horas del registro siguen el idioma elegido (`es-ES` o `en-US`). Los nombres de las entidades no se traducen: son los del YAML. Los textos están en `web/src/i18n/` (un fichero por idioma, con los mismos nombres) y un test comprueba que no queda ninguno fuera de los catálogos.

## web_server versión 2 o 3

La interfaz funciona igual con `version: 2` y `version: 3` de `web_server`: con `js_url: ""` y `css_url: ""` ESPHome genera la misma página y expone los mismos endpoints y eventos. Se recomienda la versión 3 porque añade una ventaja: el YAML puede agrupar y ordenar las entidades, y la interfaz lo usa como punto de partida.

```yaml
web_server:
  version: 3
  sorting_groups:
    - id: grupo_clima
      name: "Clima"
      sorting_weight: 15

sensor:
  - platform: template
    name: "Temperatura"
    web_server:
      sorting_group_id: grupo_clima
      sorting_weight: 1
```

Los grupos propios de la interfaz son, por este orden, Sensores (10), Controles (20), Configuración (30, entidades con `entity_category: config`) y Diagnóstico (40, `diagnostic`). Cada `sorting_group` aparece como un grupo con ese nombre y su `sorting_weight` es su posición entre todos ellos: con 15 queda entre Sensores y Controles, con 50 después de Diagnóstico (50 es el valor por defecto de ESPHome). Si dos grupos tienen el mismo orden, se ordenan alfabéticamente. Dentro de cada grupo, las entidades se ordenan por su `sorting_weight`. Desde el editor se pueden renombrar y reordenar estos grupos y mover entidades a otros grupos; lo guardado en el editor siempre prevalece sobre el YAML, y «Restablecer» vuelve a lo que diga el YAML. Con la versión 2 no se pueden usar estas opciones (ESPHome da error al compilar) y la interfaz se comporta como siempre. No uses `local: true` con ninguna versión: incrusta la interfaz oficial de ESPHome en lugar de esta.

## Configuración del dashboard

El dashboard incluye un editor visual accesible desde «Configurar dashboard». Permite cambiar el nombre y subtítulo, decidir si se muestran automáticamente las entidades nuevas, ajustar visibilidad, etiquetas, descripciones, grupos y orden, crear grupos con dominios seleccionados, renombrarlos, ordenarlos, eliminarlos y reasignar sus entidades. También permite restablecer los valores de fábrica guardando una configuración vacía (`{}`). Los cambios se guardan mediante `POST /dashboard-config` en la NVS del ESP32 y sobreviven a reinicios. El límite de almacenamiento es de 4096 bytes (`CONFIG_LIMIT`), suficiente para personalizar 20–40 entidades; el editor muestra el porcentaje usado, con un botón de información que despliega los bytes exactos, y no deja guardar por encima. Los ajustes de cada entidad se guardan con claves de una letra (`v` visible, `l` título, `d` subtítulo, `s` tamaño, `g` grupo, `o` orden, `p` fondo con gráfica, `t` barra superior). El componente `dashboard_storage` solo funciona en ESP32. La configuración inicial del firmware sigue disponible en `web/src/dashboard-config.js`.

Los sensores y números muestran su tendencia reciente como sparkline de fondo (solo en el navegador, sin guardar historial en el ESP). La barra superior resume las métricas del dispositivo (temperatura interna, señal WiFi, tiempo activo) y sus botones (reiniciar, modo seguro), que piden confirmación. Ambas cosas se ajustan en el editor, globalmente o por entidad.

Los cambios del editor se ven en el dashboard mientras se hacen; «Descartar» (o cerrar el editor sin guardar) vuelve a la configuración guardada. El registro del dispositivo se puede filtrar por nivel (error, aviso, info, depuración, detalle) y pausar; guarda como máximo 250 líneas. En el móvil se abre como hoja inferior. En páginas largas aparece un botón flotante para volver arriba, que se puede arrastrar al lado izquierdo o derecho.

## Temas y tokens de diseño

Todos los colores, radios y fuentes salen de las variables CSS de [web/styles/00-tokens.css](web/styles/00-tokens.css), el único fichero donde se escriben colores literales (un test lo comprueba). Hay tema oscuro y claro. Por defecto se sigue la preferencia del sistema, y el botón de la cabecera alterna entre automático, claro y oscuro. La elección se guarda en el navegador (`localStorage`), no en el ESP.

Las tarjetas activas se tiñen con el color de su dominio o estado: la luz toma su propio color RGB, la climatización el de su modo (calor, frío, automático…), los ventiladores, las persianas y los sensores binarios tienen su tono, y el resto usa el acento. Un test verifica el contraste WCAG AA del texto en ambos temas.

## Build y tamaño

ESPHome comprime con gzip los ficheros de `js_include` y `css_include` al compilar, los guarda así en la flash y los sirve con `Content-Encoding: gzip`. Lo que ocupa en el firmware es, por tanto, el tamaño gzip (unos 30 KB en total); los ejemplos incluyen las versiones minificadas de `web/dist/`, que además reducen lo que el navegador tiene que interpretar.

```bash
npm ci              # instala las herramientas de build (solo desarrollo)
npm run build       # genera web/poc.js, web/dist/ui.min.{es,en}.js y ui.min.css, y muestra sus tamaños
npm run size:check  # comprueba los límites de size-budget.json
```

`size-budget.json` fija el tamaño máximo de cada recurso embebido y CI falla si se supera. Al reducir el bundle, baja también el límite. Subirlo requiere justificarlo en la PR. La interfaz no tiene dependencias en tiempo de ejecución: esbuild solo se usa durante el build.

## Previsualización local y pruebas visuales

No hace falta flashear un ESP para ver la interfaz. `npm run dev` levanta un servidor local que imita el `web_server` de ESPHome: sirve `/0.js` y `/0.css`, el flujo SSE `/events`, los endpoints REST y `/dashboard-config`, con un dispositivo simulado que tiene una entidad de cada dominio soportado ([tests/fixtures/demo-device.js](tests/fixtures/demo-device.js)). Cada navegador recibe su propio dispositivo simulado.

```bash
npm run dev                  # http://localhost:8080 con los ficheros minificados
npm run dev -- --lang en     # interfaz en inglés (también con /?lang=en)
npm run dev -- --readable    # bundle legible generado desde web/src/ en cada carga, y web/poc.css
npm run dev -- --frozen      # sin actualizaciones periódicas
npm run dev -- --no-storage  # firmware sin el componente dashboard_storage
npm run dev -- --v3          # web_server versión 3, con grupos y pesos del YAML
```

Las pruebas visuales (Playwright) capturan el dashboard en móvil (390×844), tablet (820×1180), portátil (1280×800) y escritorio (1920×1080), con esquema de color claro y oscuro, y las comparan con las capturas de referencia de `tests/visual/__screenshots__/`. Necesitan Chromium (`npx playwright install chromium`) y la fuente Inter instalada, igual que en CI.

```bash
npm run test:visual          # compara con las capturas de referencia
npm run test:visual:update   # regenera las capturas tras un cambio visual intencionado
```

En CI, el job «Visual regression» adjunta las capturas y las diferencias cuando falla. Si se lanza a mano (`workflow_dispatch`) con `update_snapshots`, regenera las capturas en el entorno de CI y las publica como artefacto. Ninguna de estas herramientas se incluye en el firmware.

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

Este proyecto se distribuye bajo la [Mozilla Public License 2.0](LICENSE) (MPL-2.0).

Puedes usarlo, modificarlo y redistribuirlo, también dentro de firmwares y proyectos con otras licencias, incluidos los cerrados. A cambio, si distribuyes versiones modificadas de los archivos de este proyecto, esos archivos deben seguir bajo la MPL-2.0 y su código fuente debe estar disponible. Los archivos nuevos que añadas por tu cuenta pueden llevar la licencia que prefieras.

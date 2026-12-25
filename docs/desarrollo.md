# Desarrollo

[English version](development.en.md)

Punto de entrada para trabajar en el código de ESPHome Web UI. Para usar la interfaz, consulta la [Wiki](https://github.com/rapejim/ESPHome-Web-UI/wiki).

- [Arquitectura actual](arquitectura.md)
- [Sistema de diseño: tokens, primitivas y tamaños](sistema-diseno.md)
- [Incorporar un nuevo dominio](adding-domains.md)
- [Instalar la interfaz como app: cómo funciona](instalar-app.md)

## Principios

- La interfaz da soporte a las entidades habituales de ESPHome y no depende del hardware ni de la configuración de entidades.
- HTML, CSS y JavaScript nativos, con un consumo reducido de recursos. Sin dependencias en tiempo de ejecución ni peticiones a servicios externos.
- Se reutilizan las API HTTP, REST y Server-Sent Events de ESPHome siempre que sea posible.
- No se modifica `main` directamente: los cambios se proponen mediante pull requests.
- Los commits son pequeños y centrados en un único propósito; se agrupan antes de subirlos a GitHub.
- GitHub Actions valida las configuraciones de `examples/` y compila sus firmwares en cada PR. `workflow_dispatch` permite lanzar las comprobaciones a mano.

## Dónde está cada cosa

| Ruta | Contenido |
| --- | --- |
| `web/src/` | Fuentes JavaScript, en módulos ES |
| `web/src/i18n/` | Textos de la interfaz, un fichero por idioma |
| `web/src/dashboard-config.js` | Configuración inicial del dashboard que lleva el firmware |
| `web/styles/` | Fuentes CSS por capas |
| `web/poc.js`, `web/poc.css` | Versiones legibles generadas por el build |
| `web/dist/` | Ficheros minificados que se graban en el firmware: `ui.min.es.js` o `ui.min.en.js`, y `ui.min.css` |
| `components/dashboard_storage/` | Componente ESPHome que guarda la personalización en NVS (solo ESP32) |
| `examples/` | Configuraciones de ejemplo, que CI valida y compila |
| `wiki/` | Páginas de la Wiki ([cómo editarlas](../wiki/README.md)) |

## Build y tamaño

ESPHome comprime con gzip los ficheros de `js_include` y `css_include` al compilar, los guarda así en la flash y los sirve con `Content-Encoding: gzip`. Lo que ocupa en el firmware es, por tanto, el tamaño gzip (unos 32 KB en total). Minificar reduce además lo que el navegador tiene que interpretar.

```bash
npm ci              # instala las herramientas de build (solo desarrollo)
npm run build       # genera web/poc.js, web/poc.css y web/dist/, y muestra sus tamaños
npm run build:check # comprueba que lo generado coincide con las fuentes
npm run size:check  # comprueba los límites de size-budget.json
npm test            # pruebas unitarias y de integración
npm run test:native # prueba dashboard_storage en el ordenador
```

`size-budget.json` fija el tamaño máximo de cada recurso embebido y CI falla si se supera. Al reducir el bundle, baja también el límite. Subirlo requiere justificarlo en la PR. esbuild solo se usa durante el build.

## Previsualización local

No hace falta flashear un ESP para ver la interfaz. `npm run dev` levanta un servidor local que imita el `web_server` de ESPHome: sirve `/0.js` y `/0.css`, el flujo SSE `/events`, los endpoints REST y `/dashboard-config`, con un dispositivo simulado que tiene una entidad de cada dominio soportado ([tests/fixtures/demo-device.js](../tests/fixtures/demo-device.js)). Cada navegador recibe su propio dispositivo simulado.

```bash
npm run dev                  # http://localhost:8080 con los ficheros minificados
npm run dev -- --lang en     # interfaz en inglés (también con /?lang=en)
npm run dev -- --readable    # bundle legible generado desde web/src/ en cada carga, y web/poc.css
npm run dev -- --frozen      # sin actualizaciones periódicas
npm run dev -- --no-storage  # firmware sin el componente dashboard_storage
npm run dev -- --v3          # web_server versión 3, con grupos y pesos del YAML
```

En PowerShell, escribe el separador entre comillas (`npm run dev "--" --v3`) o llama al script directamente: `node scripts/dev-server.js --v3`.

## Pruebas visuales

Las pruebas visuales (Playwright) capturan el dashboard en móvil (390×844), tablet (820×1180), portátil (1280×800) y escritorio (1920×1080), con esquema de color claro y oscuro, y las comparan con las capturas de referencia de `tests/visual/__screenshots__/`. Necesitan Chromium (`npx playwright install chromium`) y la fuente Inter instalada, igual que en CI.

```bash
npm run test:visual          # compara con las capturas de referencia
npm run test:visual:update   # regenera las capturas tras un cambio visual intencionado
```

En CI, el job «Visual regression» adjunta las capturas y las diferencias cuando falla. Si se lanza a mano (`workflow_dispatch`) con `update_snapshots`, regenera las capturas en el entorno de CI y las publica como artefacto.

## Cómo se comunica con ESPHome

El servidor web de ESPHome (versión 2 o 3) genera una estructura HTML mínima que contiene un elemento `<esp-app>`. Con `js_url: ""` y `js_include`, el dispositivo sirve nuestro módulo en `/0.js`; el módulo define el elemento personalizado `esp-app` y genera toda la interfaz. `css_include` sirve la hoja de estilos en `/0.css`. Los valores vacíos de `js_url` y `css_url` evitan solicitudes externas, y `local: true` no se usa porque incrusta la interfaz oficial de ESPHome en lugar de esta.

- `GET /events`: estados iniciales, actualizaciones en tiempo real y mensajes de log, por Server-Sent Events.
- `POST /<dominio>/<entidad>/<acción>`: órdenes. Por ejemplo, `POST /light/<entidad>/turn_on?r=…&g=…&b=…` o `POST /cover/<entidad>/set?position=…&tilt=…`.
- `GET /<dominio>/<entidad>?detail=all`: capacidades de la entidad (modos, rangos, opciones). La interfaz solo muestra los controles que anuncia el dispositivo.
- `GET` y `POST /dashboard-config`: personalización guardada por `dashboard_storage` ([detalle](arquitectura.md#configuración-y-persistencia-del-dashboard)).

La interfaz utiliza `name_id` cuando está disponible y recurre a `id` como alternativa, para mantener la compatibilidad con el cambio de identificadores de entidades de ESPHome.

### Dominios soportados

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

Los dominios sin implementar (por ejemplo `media_player` o `siren`, que `web_server` no expone) utilizan una tarjeta genérica de solo lectura.

## Textos e idiomas

Los textos de la interfaz están en `web/src/i18n/`, un fichero por idioma con los mismos nombres, y un test comprueba que no queda ninguno fuera de los catálogos. El build genera un bundle por idioma, así cada firmware lleva solo el suyo. Las fechas y horas del registro siguen el idioma elegido (`es-ES` o `en-US`).

El español es el idioma principal de la documentación. Los documentos en inglés se mantienen en archivos independientes con el sufijo `.en.md` y enlaces entre ambas versiones.

## Versionado

La versión se mantiene en `package.json` siguiendo Semantic Versioning y el build la inserta en el pie de página. Desde la 1.0.0 se considera estable lo que usan los dispositivos ya instalados:

- Las claves YAML del componente `dashboard_storage`.
- El formato de la configuración guardada en NVS.
- El endpoint `/dashboard-config` (métodos, formato y códigos de respuesta).
- Las rutas y nombres de los ficheros del ZIP que se citan en los YAML: `components/`, `web/dist/ui.min.css` y `web/dist/ui.min.<idioma>.js`.

Un cambio incompatible en alguno de ellos sube la versión mayor. Una función nueva sube la menor y una corrección, el parche. El código interno, las clases CSS y las versiones legibles (`web/poc.*`) pueden cambiar en cualquier versión.

## Publicar una versión

1. En una PR, sube la versión con `npm version X.Y.Z --no-git-tag-version`, ejecuta `npm run build` y añade su sección a `CHANGELOG.md`, escrita para usuarios y con un resumen en inglés. Esa sección será el texto de la release.
2. Tras integrarla, sube el tag desde `main`: `git tag vX.Y.Z && git push origin vX.Y.Z`.
3. El workflow [Release](../.github/workflows/release.yml) pasa las pruebas, crea el ZIP, compila los ejemplos desde él y publica la release.

Para ensayar la publicación, usa un tag con sufijo, como `vX.Y.Z-rc.1`: se publica como versión preliminar y no aparece como la última. `node scripts/release.js` genera el ZIP y las notas en `build/` sin publicar nada.

Para que otros prueben una función antes de integrarla, publica una beta desde la rama de su PR: usa `X.Y.Z-beta.N` como versión en `package.json` y en `CHANGELOG.md`, para que aparezca en el pie de la interfaz, y sube el tag `vX.Y.Z-beta.N` sobre el último commit de la rama. Antes de integrar la PR, quita el sufijo.

En las PR, el CI comprueba el `CHANGELOG.md` y crea el ZIP. Release solo se ejecuta si la PR cambia `release.yml` o `scripts/release.js`: compila los ejemplos desde el ZIP, pero no publica.

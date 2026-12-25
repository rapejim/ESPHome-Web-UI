# Arquitectura actual de ESPHome Web UI

[English version](architecture.en.md)

## Propósito y alcance

Este documento describe la arquitectura implementada. Es una descripción del código actual, no una arquitectura futura. La guía práctica para añadir un dominio está en [Incorporar un nuevo dominio](adding-domains.md).

## Restricciones y decisiones

- **Runtime autónomo:** los recursos se sirven desde el propio ESP32. Sin CDN, fuentes externas, frameworks ni peticiones de terceros en tiempo de ejecución.
- **Independencia de placa:** el mismo frontend se utiliza en ESP32 clásico, ESP32-C6 y otras placas compatibles con el servidor web de ESPHome.
- **ESPHome como backend:** se reutilizan `web_server`, HTTP/REST y Server-Sent Events; no se implementa un servidor paralelo.
- **Bundle local:** ESPHome recibe un único archivo JavaScript mediante `js_include` (servido como `/0.js`). El código fuente se organiza en módulos y se empaqueta durante el build.
- **CSS local:** estilos propios mediante `css_include`.
- **Autenticación delegada:** HTTP Digest se configura en ESPHome. El frontend no almacena credenciales ni implementa autenticación.
- **Identificadores:** se utiliza `name_id` y `id` como fallback.
- **Sin HTTPS:** la interfaz debe utilizarse en una red local de confianza y con autenticación activada.

## Capas implementadas

### 1. Transporte — `web/src/esphome-client.js`

`ESPHomeClient` mantiene el flujo `/events` mediante `EventSource`, interpreta eventos `state`, `log` y `ping`, gestiona heartbeat y comunica conexión, errores de protocolo y mensajes a través de listeners. También ofrece una operación HTTP genérica.

No conoce rutas REST específicas, entidades, tarjetas ni estilos.

### 2. Adaptador — `web/src/esphome-adapter.js`

`ESPHomeAdapter` encapsula las operaciones REST utilizadas por la aplicación:

- Leer y guardar `/dashboard-config`, incluidos los estados HTTP esperados.
- Consultar capacidades de entidad con `detail=all`.
- Deduplicar consultas concurrentes y mantener caché por entidad.
- Construir rutas y codificar identificadores/parámetros de comandos.
- Cancelar peticiones pendientes y limpiar capacidades al cerrar o retirar entidades.

Los componentes envían órdenes con `context.command` y no deben implementar peticiones HTTP directamente.

### 3. Registro de entidades — `web/src/entity-registry.js`

`ESPHomeEntityRegistry` normaliza eventos SSE y conserva el último estado conocido por entidad. Cada registro contiene identificador, dominio, nombre, estado, atributos y marca temporal. Las actualizaciones parciales fusionan atributos anteriores con los nuevos.

El registro notifica `added`, `updated`, `removed` y `cleared`; la aplicación traduce esos cambios en el ciclo de vida de las tarjetas.

### 4. Componentes por dominio y registro — `web/src/component-registry.js`

Cada dominio soportado proporciona `create`, `update` y `dispose`. `ESPHomeComponentRegistry` valida esos métodos y mantiene el mapeo dominio/componente. La implementación predeterminada incluye `sensor`, `text_sensor`, `binary_sensor`, `switch`, `button`, `light`, `fan`, `climate`, `cover`, `number` y `select`. Los dominios simples (`sensor`, `text_sensor`, `binary_sensor`, `switch`, `button`, `number`, `select` y el genérico `*`) son descriptores de `domains.js` que renderiza el motor declarativo `entity-engine.js`; `light`, `fan`, `climate` y `cover` son compuestos con módulo propio. `*` presenta los dominios sin descriptor con un tile de solo lectura.

Sin configuración guardada, los metadatos de ESPHome colocan las entidades: `entity_category` `config` las lleva a «Configuración» (orden 30) y `diagnostic` a «Diagnóstico» (orden 40), tras «Sensores» (10) y «Controles» (20), `sorting_group` a un grupo con ese nombre y `sorting_weight` fija el orden. Con `web_server` versión 3, ESPHome envía al conectar un evento SSE `sorting_group` (`{name, sorting_weight}`) por cada grupo del YAML; `esphome-client.js` lo emite como `sortingGroup` y `poc-app.js` guarda los pesos. `withSortingGroups()` resuelve esos grupos (`esphomeGroups`): su orden es su peso (por defecto 50) y compite con el de los grupos propios; a igual orden, `_sortChildren()` ordena por título. El editor muestra ese peso en el campo de orden. El editor guarda sus cambios en `sortingGroups` (título y orden por nombre de grupo). La configuración NVS siempre manda.

El contexto que la aplicación entrega a cada componente incluye:

- `command(entityId, action, params)` para enviar acciones.
- `api.executeCommand`, `api.getCapabilities` y `api.loadCapabilities`.

Los componentes no abren SSE, no construyen rutas REST y no dependen de la placa. Los dominios que necesitan capacidades adicionales declaran `loadDetails: true`; la aplicación carga `detail=all` una vez al crear la tarjeta y fusiona el resultado en el registro.

#### Anatomía de tile y primitivas compartidas

Todos los dominios se construyen con las mismas piezas:

- `dom.js`: `h(tag, props, ...children)` crea elementos (el texto siempre entra como nodo de texto, nunca como HTML) y `svg(paths)` dibuja iconos con `currentColor`. Ningún módulo usa `innerHTML`.
- `icons.js` e `icon-map.js`: conjunto de iconos SVG (nombres de Material Design Icons, ≤ 6,5 KB con el mapeo) y elección del icono por atributo `icon`, `device_class`, estado, modo y dominio. `tile.js` lo redibuja solo cuando cambia.
- `tile.js`: anatomía común. `createTile()` crea la cabecera (icono arriba a la izquierda y acción principal a la derecha), el valor grande con unidad pequeña, el nombre, el estado secundario y el cuerpo de controles; `setTile()` los actualiza, marca la tile como activa (`.on`, tinte `--tint`) y fija su tamaño en `data-size` (`1x1`, `2x1`, `2x2` o `2x3`).
- Tendencia (`setTrend()` en `tile.js`): los tiles de `sensor` y `number` guardan en la propia tarjeta las últimas 60 muestras (como mucho una por segundo) y las dibujan como sparkline SVG de fondo. Los datos se liberan con la tarjeta o al desactivar la tendencia (global `sparklines` o por entidad `spark: false`).
- `device-bar.js`: barra superior con métricas del dispositivo (sensores de diagnóstico de temperatura, señal WiFi y tiempo activo) y botones del dispositivo (categoría config o `device_class: restart`), que siempre piden confirmación. La elección por defecto la hace `isTopEntity()` en `dashboard-config.js`; el editor la cambia con `top`.
- `log-panel.js`: panel de registro con resumen de una línea, filtros por nivel (atributo `data-hide`, sin reconstruir líneas), pausa y límite de 250 líneas, también para las pendientes en pausa.
- `app-meta.js`: metadatos para instalar la interfaz como app, creados en el navegador: manifiesto como URL `data:` con el nombre del dispositivo, icono PNG dibujado en canvas a partir del icono `home`, `theme-color` según el tema y etiquetas de Apple. Ver [instalar-app.md](instalar-app.md).
- `to-top.js`: botón flotante «Volver arriba», visible tras bajar 600 px; se arrastra al borde izquierdo o derecho y el lado se guarda en `localStorage`.
- `edit-mode.js`: modo edición del panel y menú contextual de las tarjetas (ver «Modo edición»). Usa `inline-text.js` (textos que se editan en el sitio, con lápiz y restaurar), `context-menu.js` (menú flotante accesible) y `clipboard.js` (copiar, también por HTTP). `space-used.js` es el indicador de espacio usado, compartido con el editor.
- `controls.js`: botón, toggle grande (`role="switch"`), slider con burbujas de valor, mínimo y máximo, campo numérico y utilidades numéricas.
- `option-control.js`: selector desplegable accesible con chips.
- `draft.js`: temporizadores por tile (`later`) y borradores (`hold`/`pick`) que mantienen en pantalla lo que el usuario acaba de enviar hasta que el dispositivo lo confirma.

El tamaño de la tile lo elige el dominio según sus capacidades y se puede cambiar por entidad en el editor («Tamaño»).

Compartir una primitiva no implica compartir semántica de dominio: cada componente conserva sus acciones, capacidades, estructura, drafts y reglas de actualización.

### 5. Aplicación y ciclo de vida — `web/src/poc-app.js`

`ESPHomeWebUI` (elemento `esp-app`) compone el dashboard y conecta las capas anteriores. Mantiene una única tarjeta por identificador de entidad y la mueve entre grupos sin recrearla cuando cambia su configuración.

- Al recibir una entidad visible, crea la tarjeta con el componente registrado.
- En actualizaciones SSE o de capacidades, llama a `update` sobre la misma instancia.
- Al ocultar o eliminar una entidad, llama a `dispose`, libera capacidades y retira la tarjeta.
- Al desconectarse del DOM, elimina tarjetas, desuscribe listeners y cierra el adaptador; al reconectarse, restaura las tarjetas desde el registro conservado.

**Layout adaptativo.** El shell tiene cabecera, navegación (`.nav`), contenido (grupos, avisos y editor), registro y pie. `01-base.css` los coloca según el ancho, sin JavaScript:

| Ancho | Navegación | Rejilla | Registro |
| --- | --- | --- | --- |
| < 600 px | pestañas desplazables arriba | 3 columnas; los tiles anchos ocupan la fila | al final |
| 600–1023 px | pestañas desplazables | 4 columnas | al final |
| 1024–1439 px | barra lateral | 4 columnas | al final |
| ≥ 1440 px | barra lateral | `auto-fill` de 150 px (6–8 columnas) | acoplado a la derecha |

La navegación es el único JS de layout. `_setView()` acepta `all`, `g:<grupo>`, `logs` o `editor`, escribe `data-view` en `.shell` y marca con `.off` los grupos que no están en vista; el CSS oculta lo demás. Plegado, el registro muestra el último mensaje en una línea. `#device-actions` queda reservado para las acciones del dispositivo.

La configuración declarativa y el editor visual se encuentran en `dashboard-config.js` y `dashboard-editor.js`. Los ajustes persistidos se guardan en NVS a través del endpoint `/dashboard-config`.

### Modo edición — `web/src/edit-mode.js`

Permite mover, ocultar, cambiar de tamaño y renombrar sobre el propio panel. No tiene estado propio de configuración: cada cambio se aplica con `_previewDashboardConfig()`, el mismo borrador del editor, y se guarda con `_saveDashboardConfig()` en una sola escritura.

- Tras dibujar cada tarjeta, grupo o cabecera, la aplicación llama a `decorateTile()`, `decorateGroup()` o `decorateHeader()`, que añaden o quitan los controles de edición. Los hijos de la tarjeta quedan `inert`, así que no envían órdenes.
- El arrastre usa eventos de puntero escuchados en `document`: mover el elemento en el DOM anularía `setPointerCapture`. Mientras dura (`dragging`), `_renderEntity()` actualiza los valores pero no recoloca nada.
- El orden se guarda solo hasta la última tarjeta que lo necesita. Las tarjetas sin orden siguen el de llegada desde el dispositivo.
- «Deshacer» guarda el borrador anterior a cada cambio desde que se entró en el modo. `sync()` detecta los cambios hechos desde el editor: varios seguidos cuentan como un paso. Plegar el editor no descarta el borrador mientras el modo está activo.
- Safari en iOS no emite `contextmenu`: una pulsación larga abre el menú. `navigator.clipboard` solo existe con HTTPS o en localhost, y por HTTP se usa `execCommand("copy")`.

### 6. Presentación — `web/styles/`

Los estilos se escriben en `web/styles/*.css` y el build los concatena por orden de nombre en `web/poc.css` (legible y generado) y `web/dist/ui.min.css`. El prefijo numérico fija el orden de la cascada: `00-tokens.css` define las variables de diseño (colores, radios, fuentes y tintes) para el tema oscuro y el claro (`html[data-theme="light"]`); después vienen la base y la rejilla (`01-base.css`), la anatomía de tile con los tintes por dominio y estado (`02-tile.css`), las primitivas (`03-controls.css`), el registro, el editor y la accesibilidad. No hay estilos de botones, sliders o chips por dominio.

Fuera de `00-tokens.css` no se escriben colores literales. `web/src/theme-control.js` resuelve el tema (automático, claro u oscuro), lo guarda en `localStorage` y lo aplica en `data-theme`. La presentación no debe introducir dependencias externas.

## Bundle y orden de carga

`web/src/` contiene módulos ES. `scripts/build.js` los empaqueta con esbuild desde `web/src/poc-app.js` en un único ámbito (IIFE), siguiendo los `import`, y sustituye la versión de `package.json`. En el fichero minificado también se acortan las propiedades internas que empiezan por `_` (`mangleProps`). Genera `web/poc.js` (legible, en español) y un bundle minificado por idioma, `web/dist/ui.min.es.js` y `web/dist/ui.min.en.js`. Los módulos toman sus textos de `web/src/i18n/index.js` (`import * as T`), que reexporta `es.js`; para cada idioma, un plugin de esbuild lo apunta a su catálogo y escribe los textos simples en su sitio como literales, así cada bundle solo contiene un idioma y no paga una variable por texto. Las funciones (textos con valores), listas y mapas se comparten. Para añadir un idioma: copia `en.js` con los mismos nombres, añádelo a `LANGUAGES` en `scripts/build.js` y a `size-budget.json`. El orden de carga lo deciden las dependencias, no una lista manual, y ningún módulo publica nada en `globalThis`: solo se registran los custom elements `esp-app` y `dashboard-editor`.

A partir de `web/styles/`, el build genera también `web/poc.css` y `web/dist/ui.min.css`. Los ficheros de `web/dist/` son los que los ejemplos embeben con `js_include` y `css_include`. `ESPHomeWebUI.Adapter` y `ESPHomeWebUI.createComponentRegistry` son puntos de sustitución estáticos que usan las pruebas de integración.

No edites `web/poc.js`, `web/poc.css` ni `web/dist/` directamente. Ejecuta `npm run build` y comprueba el resultado con `npm run build:check`. `npm run size:check` compara los ficheros embebidos con `size-budget.json`.

## Pruebas y validación

- `npm test`: pruebas unitarias y de integración JavaScript.
- `npm run build`: genera el bundle.
- `npm run build:check`: verifica que el bundle y los ficheros minificados coinciden exactamente con las fuentes.
- `npm run size:check`: comprueba el presupuesto de tamaño de los recursos embebidos.
- `npm run dev`: previsualización local con un dispositivo ESPHome simulado (`scripts/dev-server.js`).
- `npm run test:visual`: pruebas visuales en móvil, tablet, portátil y escritorio, con esquema claro y oscuro.
- `node --check web/poc.js`: comprueba sintaxis del bundle.
- CI valida la configuración ESPHome y compila los ejemplos ESP32 y ESP32-C6.
- Las pruebas de componentes usan un DOM ligero real (`linkedom`, solo en desarrollo, `tests/fixtures/dom.js`). Verifican composición y ciclo de vida, pero no sustituyen pruebas en navegador real ni validación física cuando una función depende del comportamiento real de ESPHome.

La guía [Incorporar un nuevo dominio](adding-domains.md) contiene el procedimiento detallado y la lista de comprobaciones.

## Seguridad y límites

- Activar la autenticación del servidor web y utilizar una red de confianza; no hay HTTPS.
- No ejecutar contenido recibido como HTML. Tratar estados, nombres, atributos y logs como datos no confiables y representarlos como texto.
- Evitar dependencias y buffers innecesarios: el dispositivo tiene memoria limitada.
- El soporte de dominios y capacidades depende de lo que ESPHome anuncie para cada entidad; no se debe asumir que todas las plataformas de un dominio ofrecen las mismas funciones.

## Configuración y persistencia del dashboard

La configuración declarativa se define en `web/src/dashboard-config.js`. Cada entidad puede configurarse por su identificador normalizado con visibilidad, etiqueta, descripción, grupo y orden. Los grupos definen título, dominios, layout y orden.

El editor permite ajustar esos valores desde el navegador. La configuración personalizada se guarda como JSON mediante `/dashboard-config`; el cuerpo está limitado a 4096 bytes (`MAX_CONFIG_SIZE` en el componente y `CONFIG_LIMIT` en `dashboard-config.js`, que deben coincidir). El endpoint utiliza el servidor HTTP y middleware de autenticación/origen de ESPHome. No se incorpora un servidor HTTP ni un sistema de archivos adicional.

El componente `dashboard_storage` (solo ESP32) guarda la configuración en su propio espacio de nombres NVS (`dashboard_ui`, clave `config`) con el tamaño exacto del JSON y no la mantiene en RAM:
- `GET` lee el blob de NVS, lo envía y libera la memoria. Si aún no hay nada guardado responde `200` con `{}`.
- `POST` reserva un buffer del tamaño del cuerpo solo durante la petición, lo valida (objeto JSON y longitud) y lo escribe con `nvs_set_blob`. Responde 202 si se guarda, 204 si no ha cambiado, 400 si no es válido y 500 si falla la escritura.
- El servidor web de ESP-IDF ejecuta `handleBody` y `handleRequest` de una petición seguidos en su tarea, así que no comparte estado con el bucle principal.
- Si `GET /dashboard-config` responde `404`, o la conexión se cierra sin respuesta mientras el flujo de eventos está activo (tras un reintento), el firmware no incluye el componente (se olvidó en el YAML o la placa no es ESP32). Es lo que hace el propio `web_server` con una ruta desconocida: las versiones recientes o con `captive_portal` responden `404` y las demás cierran la conexión. La interfaz abre entonces el editor solo en vista previa, con un aviso y «Guardar» y «Restablecer» desactivados. `npm run dev -- --no-storage` simula este caso.
- Los fallos al guardar muestran mensajes distintos: sin conexión, `400` (no válida o más de 4 KB), `500` (error al escribir en la memoria) y `404` (componente ausente).
- La configuración que guardaban las versiones hasta la 0.36.0 (preferencia de ESPHome de 768 bytes) no se migra: el proyecto aún no se había distribuido.

Los cambios en grupos que no están en `groups` se guardan en `sortingGroups` (título y orden): los del YAML por su nombre y los fijos con `#` y su identificador (`#config`, `#diagnostic`, `#other`).

Los ajustes de cada entidad se guardan con claves de una letra (`v` visible, `l` título, `d` subtítulo, `s` tamaño, `g` grupo, `o` orden, `p` fondo con gráfica, `t` barra superior), que `mergeDashboardConfig` traduce a los nombres largos usados en memoria. `npm run test:native` compila el componente en el host contra un NVS y un servidor simulados (`tests/native/`) y prueba lectura, guardado y límites.

## Fuera del alcance actual

- Implementación específica de todos los dominios ESPHome y de todas las capacidades de cada plataforma.
- HTTPS y autenticación propia.
- Home Assistant como backend.

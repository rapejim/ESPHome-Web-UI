# Incorporar un nuevo dominio

[English version](adding-domains.en.md)

Esta guía describe el procedimiento para añadir un dominio a la interfaz existente sin introducir conexiones, rutas REST ni estado global dentro del componente visual. Está basada en el código actual; si una implementación futura cambia los contratos, debe actualizarse esta guía junto con las pruebas.

## Antes de empezar

1. Comprueba si el comportamiento puede resolverse con un componente existente o con una primitiva visual compartida. Evita duplicar controles ya extraídos.
2. Consulta la documentación de ESPHome para el dominio: eventos SSE, respuesta `detail=all` si procede y acciones REST admitidas.
3. Identifica qué atributos son siempre presentes, cuáles son opcionales y qué capacidades deben consultarse. No supongas que todas las plataformas de un dominio ofrecen las mismas funciones.
4. Mantén el componente independiente de la placa y de la plataforma ESPHome concreta.

## Contrato de un componente

El registro `ESPHomeComponentRegistry` exige tres métodos:

| Método | Responsabilidad |
| --- | --- |
| `create(entity, context)` | Crear y devolver el nodo DOM de la tarjeta para la primera actualización |
| `update(instance, entity, context)` | Actualizar la tarjeta existente sin recrearla |
| `dispose(instance, context)` | Liberar recursos propios antes de retirar la tarjeta |

El componente debe aceptar el mismo contrato en las tres operaciones. `instance` es el valor devuelto por `create` (normalmente un elemento DOM). Las actualizaciones posteriores reutilizan esa instancia.

El contexto que proporciona la aplicación contiene:

- `context.command(entityId, action, params)`: envía una acción a través de la aplicación y del adaptador.

`context.command` es el único punto de entrada para los controles. No construyas URLs, no uses `fetch` ni abras un `EventSource` desde el componente.

### Capacidades adicionales

Registra `loadDetails: true` únicamente si el componente necesita consultar `detail=all`. La aplicación realiza esa consulta una vez al crear la tarjeta y fusiona la respuesta en el registro de entidades; las actualizaciones posteriores llegan por el mismo método `update`.

La consulta puede fallar o responder tarde. El componente debe tolerar capacidades ausentes, parciales o desconocidas y mantener una presentación válida. No inicies consultas repetidas desde `update`.

## Dominios simples: un descriptor

Si el dominio encaja en uno de los controles del motor declarativo (`web/src/entity-engine.js`), no necesita módulo propio: basta con añadir su descriptor a `DOMAINS` en `web/src/domains.js`. El registro lo convierte en tile automáticamente.

| `control` | Interfaz | Acción REST |
| --- | --- | --- |
| `readonly` (por defecto) | solo la tile | — |
| `toggle` | interruptor en la cabecera | `turn_on` / `turn_off` |
| `momentary` | botón en la cabecera (`label`, por defecto `T.press`, «Pulsar») | `action`, por defecto `press` |
| `range` | deslizador, o caja numérica si no hay rango o `range.box` | `set?<rangeParam>=`, por defecto `value` (limitado al rango) |
| `options` | desplegable | `set?<optionParam>=`, por defecto `option` (solo opciones anunciadas) |
| `actions` | fila de botones `actions: [[acción, etiqueta]]`; `confirm` lista las que piden confirmación y `code` añade un campo de código | `<acción>[?code=]` |
| `input` | campo `input`: `text`, `date`, `time` o `datetime-local` | `set?value=` en formato ESPHome (`HH:MM:SS`, `YYYY-MM-DD HH:MM:SS`) |

`control` puede ser una lista (`["actions", "range"]` en `valve`). `range` admite `rangeParam` y `rangeLabel`; `options`, `optionParam`, `optionLabel` y `decorate`; `momentary`, `label`, `action` y `confirm`.

```js
mi_dominio: { kind: "mi-dominio", control: "toggle", read(e) {
  const active = onOff(e.state);
  return { name: e.name, active, state: active ? "Abierto" : "Cerrado", size: "1x1" };
} },
```

`read(entity)` devuelve lo que muestra la tile (`name`, `value`, `unit`, `state`, `active`, `size`) y los datos del control: `range: { value, min, max, step, unit, box, format }`, `options` y `selected`, `disabled` (acciones desactivadas) y `primary`, o `input: { value, min, max, pattern, password }`. Los controles `range`, `options` e `input` (y `details: true`) cargan `detail=all` y protegen los borradores frente a las actualizaciones SSE. Prueba el descriptor en `tests/domains.test.js`.

## Dominios compuestos: procedimiento de implementación

Los dominios con varios controles (`light`, `fan`, `climate`, `cover`) tienen su propio módulo, construido con las mismas primitivas.

### 1. Crear el módulo

Añade el archivo en `web/src/<dominio>-component.js` como **módulo ES**:

- Importa las primitivas compartidas con `import { … } from "./<modulo>.js"`, solo con los nombres que uses (así el bundle puede eliminar lo que no se usa y acortar nombres).
- Exporta las funciones públicas con `export { … }`. No publiques nada en `globalThis`.
- No uses imports dinámicos ni dependencias runtime externas.
- Las pruebas de Node cargan el módulo con `require()` (`web/src/package.json` lo declara como `"type": "module"`).

### 2. Implementar presentación, creación y actualización

Separa la interpretación de atributos de la manipulación DOM cuando mejore la claridad. Normaliza valores defensivamente y construye la tile con `createTile()`/`setTile()` (`tile.js`), `h()` (`dom.js`) y las primitivas de `controls.js` y `option-control.js`; no uses `innerHTML`. Elige el tamaño por defecto (`size` en `setTile`) según las capacidades.

La función `create` debe construir la estructura una sola vez, enlazar los listeners y devolver la tarjeta. `update` debe actualizar textos, estados, capacidades y controles sin duplicar listeners ni reemplazar innecesariamente elementos que el usuario esté editando. Usa `later()`, `hold()` y `pick()` de `draft.js` para el debounce y los borradores, de modo que las actualizaciones SSE no pisen una edición en curso.

Las acciones deben usar los nombres y parámetros REST documentados por ESPHome. No envíes parámetros que la entidad no admita.

### 3. Gestionar recursos

Si el componente crea temporizadores, intervalos, observadores o listeners externos, debe liberarlos en `dispose`. La utilidad común `disposeComponentCard` cancela los temporizadores creados con `later()` y retira el nodo, pero no sustituye la limpieza de recursos externos o suscripciones propias.

No mantengas referencias globales a tarjetas o entidades. Tras eliminar una entidad o desconectar `esp-app`, el componente no debe seguir ejecutando trabajo.

### 4. Registrar el dominio

En `web/src/component-registry.js`, importa las funciones del componente y añade el dominio a `DEFAULT_CARDS` como `[create, update, loadDetails]`:

```js
mi_dominio: [createMiDominioCard, updateMiDominioCard, true],
```

El tercer elemento es opcional y activa la carga de detalles. Omítelo si no se necesita `detail=all`.

El registro admite un componente `*` como fallback para dominios sin implementación específica. No reemplaces ni alteres ese comportamiento al añadir un dominio.

### Iconos

Cada tile muestra un icono SVG del conjunto `web/src/icons.js` (trazados de 24×24 con `currentColor`; los nombres siguen Material Design Icons). `web/src/icon-map.js` elige el icono, de más a menos específico: el atributo `icon` de ESPHome (`mdi:<nombre>`) si el dibujo está en el conjunto, la `device_class` (con variante «abierto» para puertas, ventanas, garajes y cerraduras), el modo del clima, el dominio y, por último, un icono genérico. Para un dominio nuevo basta con añadirlo a `DOMAINS`.

Para añadir un icono, dibújalo en `icons.js` y añade su nombre al mapeo (`DOMAINS`, la lista de `device_class` de `CLASSES`, `OPTIONS` o `ALIASES`). El conjunto y el mapeo no pueden superar 6,5 KB minificados; lo comprueba `tests/icons.test.js` en CI.

### 5. Integrar el bundle

No hay que tocar `scripts/build.js`: esbuild empaqueta desde `web/src/poc-app.js` siguiendo los `import`, así que basta con que el registro importe el componente. El build genera `web/poc.js` y `web/dist/ui.min.{es,en}.js`; no edites esos ficheros a mano. Los textos visibles (nombre por defecto, estados, etiquetas de controles) no se escriben en el módulo: añádelos con el mismo nombre a `web/src/i18n/es.js` y `en.js` y úsalos como `T.nombre`; `tests/i18n.test.js` falla si queda alguno fuera. Si añades estilos, hazlo en `web/styles/` usando solo las variables de `00-tokens.css` (sin colores literales) y mantén los estilos específicos del dominio acotados. Si el dominio tiene un color propio, añade un tinte `--t-*` en los tokens y asígnalo en `02-tile.css`.

## Pruebas

Añade pruebas en `tests/<dominio>-component.test.js`:

- Presentación de estados y atributos válidos, ausentes, parciales y malformados.
- Detección de capacidades opcionales y fallback cuando no están disponibles.
- Creación de la tarjeta y actualización repetida de la misma instancia.
- Acciones correctas, con método/acción/parámetros esperados.
- Actualizaciones SSE mientras el usuario modifica un control, si aplica.
- Limpieza de temporizadores, listeners y otros recursos en `dispose`.
- Exportación del API como módulo ES (cargado con `require()` en las pruebas).
- Integración con el registro y con el adaptador simulado cuando el comportamiento lo requiera.

Si la función afecta a composición o ciclo de vida, amplía también `tests/dashboard-integration.test.js`. No te limites a probar funciones aisladas: cubre al menos una ruta completa de creación, actualización y eliminación.

## Dispositivo simulado

Añade una entidad del nuevo dominio a `tests/fixtures/demo-device.js` (y sus capacidades `detail=all` si las usa) para verla con `npm run dev`. Después, regenera las capturas con `npm run test:visual:update` y revisa las diferencias.

## Verificación local

Desde la raíz del repositorio:

```bash
npm ci
npm test
npm run build
npm run build:check
npm run size:check
node --check web/poc.js
esphome config examples/esp32-basic.yaml
esphome config examples/esp32-c6-mini.yaml
esphome compile examples/esp32-basic.yaml
esphome compile examples/esp32-c6-mini.yaml
```

Ejecuta `npm run build` después de cambiar fuentes o versión y confirma que `npm run build:check` no detecta diferencias. CI debe validar ambos ejemplos y compilar los dos firmwares. Revisa todos los jobs y logs, no solo el resumen de Actions.

Los tests DOM simulados no sustituyen una comprobación en navegador real. Si la función depende de eventos, foco, CSS, SSE o del comportamiento REST del servidor ESPHome, añade pruebas manuales en navegador y hardware antes de integrar la PR.

## Pull request y documentación

- Trabaja en una rama y enlaza la issue correspondiente mediante `Closes #N`.
- Describe los dominios y escenarios afectados, las pruebas ejecutadas y cualquier limitación que no se haya validado físicamente.
- Actualiza la documentación en español y su equivalente inglés.
- No integres directamente en `main`; la integración se realiza tras revisión y validación.

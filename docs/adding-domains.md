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
- `context.api.executeCommand(entityId, action, params)`: API de comandos del adaptador.
- `context.api.getCapabilities(entityId)`: devuelve las capacidades ya almacenadas o `null`.
- `context.api.loadCapabilities(entityId)`: consulta `detail=all` y deduplica solicitudes concurrentes.
- `context.createFallbackCard(entity)` y `context.updateFallbackCard(card, entity)`: utilidades de la tarjeta genérica, si fueran necesarias.

Para los controles de un dominio, utiliza normalmente `context.command`, que es el punto de entrada usado por los componentes actuales. No construyas URLs, no uses `fetch` ni abras un `EventSource` desde el componente.

### Capacidades adicionales

Registra `loadDetails: true` únicamente si el componente necesita consultar `detail=all`. La aplicación realiza esa consulta una vez al crear la tarjeta y fusiona la respuesta en el registro de entidades; las actualizaciones posteriores llegan por el mismo método `update`.

La consulta puede fallar o responder tarde. El componente debe tolerar capacidades ausentes, parciales o desconocidas y mantener una presentación válida. No inicies consultas repetidas desde `update`.

## Procedimiento de implementación

### 1. Crear el módulo

Añade el archivo en `web/src/<dominio>-component.js`. Sigue el patrón UMD de los módulos existentes para que pueda utilizarse tanto desde Node en las pruebas como desde el bundle en el navegador:

- Exporta las funciones públicas mediante `module.exports` cuando esté disponible.
- Expón el mismo API en `globalThis` para el navegador.
- No uses imports dinámicos ni dependencias runtime externas.
- Si depende de primitivas compartidas, resuélvelas desde el global del navegador o mediante `require` en Node.

### 2. Implementar presentación, creación y actualización

Separa la interpretación de atributos de la manipulación DOM cuando mejore la claridad. Normaliza valores defensivamente y no conviertas valores no confiables en HTML: utiliza `textContent`, propiedades DOM y atributos.

La función `create` debe construir la estructura una sola vez, enlazar los listeners y devolver la tarjeta. `update` debe actualizar textos, estados, capacidades y controles sin duplicar listeners ni reemplazar innecesariamente elementos que el usuario esté editando. Conserva los patrones de draft/debounce cuando sean necesarios para que las actualizaciones SSE no pisen una edición en curso.

Las acciones deben usar los nombres y parámetros REST documentados por ESPHome. No envíes parámetros que la entidad no admita.

### 3. Gestionar recursos

Si el componente crea temporizadores, intervalos, observadores o listeners externos, debe liberarlos en `dispose`. La utilidad común `disposeComponentCard` cancela propiedades de la tarjeta cuyo nombre contiene `timer` y retira el nodo, pero no sustituye la limpieza de recursos externos o suscripciones propias.

No mantengas referencias globales a tarjetas o entidades. Tras eliminar una entidad o desconectar `esp-app`, el componente no debe seguir ejecutando trabajo.

### 4. Registrar el dominio

En `web/src/component-registry.js`, añade el dominio a `createDefaultESPHomeComponentRegistry()`. El helper local `adapt` permite conectar las funciones del componente al contrato del registro:

```js
mi_dominio: adapt(createMiDominioCard, updateMiDominioCard, true),
```

El tercer argumento es opcional y activa la carga de detalles. Omítelo (o usa `false`) si no se necesita `detail=all`.

El registro admite un componente `*` como fallback para dominios sin implementación específica. No reemplaces ni alteres ese comportamiento al añadir un dominio.

### 5. Integrar el bundle

En `scripts/build.js`, añade el nuevo módulo a `sourceFiles`. El orden importa:

- Los módulos compartidos deben aparecer antes que los componentes que los consumen.
- Los componentes por dominio deben aparecer antes de `component-registry.js`.
- `component-registry.js` y los módulos que lo usan deben preceder a `poc-app.js`.

La lista de fuentes genera `web/poc.js`; no edites manualmente el bundle. Si añades estilos, hazlo en `web/styles/` usando solo las variables de `00-tokens.css` (sin colores literales) y mantén los estilos específicos del dominio acotados. Si el dominio tiene un color propio, añade un tinte `--t-*` en los tokens y asígnalo en `13-theme-tints.css`.

## Pruebas

Añade pruebas en `tests/<dominio>-component.test.js`:

- Presentación de estados y atributos válidos, ausentes, parciales y malformados.
- Detección de capacidades opcionales y fallback cuando no están disponibles.
- Creación de la tarjeta y actualización repetida de la misma instancia.
- Acciones correctas, con método/acción/parámetros esperados.
- Actualizaciones SSE mientras el usuario modifica un control, si aplica.
- Limpieza de temporizadores, listeners y otros recursos en `dispose`.
- Exportación del API tanto en Node como en el global de navegador.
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

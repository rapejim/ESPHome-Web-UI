# Arquitectura actual del frontend ESPHome Web UI

[English version](architecture.en.md)

## Propósito

Describir la arquitectura que ya está implementada en la PoC y las restricciones que deben conservarse al evolucionarla hacia una biblioteca reutilizable.

## Restricciones y decisiones

1. **Runtime autónomo:** los recursos necesarios se sirven desde el propio ESP32. No se permiten CDN, fuentes externas, frameworks ni peticiones a servicios de terceros en tiempo de ejecución.
2. **Sin lógica específica de placa:** el mismo frontend debe funcionar en ESP32 clásico, ESP32-C6 y otras placas compatibles con el servidor web de ESPHome.
3. **ESPHome como backend:** reutilizar `web_server` y sus interfaces HTTP, REST y SSE; no implementar un servidor paralelo.
4. **Bundle local:** ESPHome permite configurar un único `js_include`, servido como `/0.js`. El código fuente podrá organizarse en módulos, pero se empaquetará durante el desarrollo en un único archivo local. No se dependerá de imports remotos.
5. **Estilos locales:** mantener CSS propio mediante `css_include`, sin hojas externas.
6. **Autenticación delegada:** la autenticación HTTP Digest se configura en ESPHome. El frontend no almacenará credenciales ni intentará implementar autenticación propia.
7. **Compatibilidad de identificadores:** utilizar `name_id` y recurrir a `id` como fallback, como hace la PoC validada.

## Capas implementadas

### 1. Transporte ESPHome

Responsabilidad única de mantener el canal de eventos y ofrecer peticiones HTTP genéricas:

- Suscribirse a `/events` mediante `EventSource`.
- Interpretar eventos `state`, `log` y `ping`.
- Gestionar reconexión y heartbeat.
- Exponer eventos y una operación HTTP genérica, sin conocer los recursos REST de la aplicación.

No debe conocer tarjetas, controles, textos, estilos ni rutas específicas del dashboard.

### 2. Adaptador ESPHome

Capa que traduce la API HTTP/REST nativa de ESPHome a operaciones estables para la aplicación:

- Leer y guardar `/dashboard-config`, incluyendo el tratamiento de `404`, `202` y `204`.
- Consultar capacidades de entidades mediante `detail=all`, deduplicar solicitudes concurrentes y mantener una caché por entidad.
- Construir rutas de órdenes y codificar de forma segura los identificadores y parámetros.
- Normalizar resultados y errores HTTP para que la aplicación no gestione respuestas `fetch`.
- Cancelar peticiones pendientes y limpiar capacidades al cerrar la conexión o retirar entidades.

`web/src/esphome-adapter.js` implementa `ESPHomeAdapter`. Su `componentApi` proporciona `executeCommand`, `getCapabilities` y `loadCapabilities`. La autenticación Digest sigue delegada en el servidor web de ESPHome; no se almacenan credenciales ni se añade un servidor o dependencia runtime.

### 3. Registro y modelo de entidades

Mantener el último estado conocido de las entidades y normalizar sus identificadores.

Cada entidad debe poder identificarse por dominio e identificador ESPHome, conservando nombre visible, estado y atributos disponibles. El registro notificará altas/actualizaciones a la capa de componentes.

El registro está implementado en `web/src/entity-registry.js`; normaliza `name_id` con fallback a `id`, mantiene estado y atributos y notifica altas y actualizaciones.

### 4. Componentes visuales

Componentes independientes por tipo de entidad, con una interfaz común de actualización y ciclo de vida.

Dominios con presentación específica: `sensor`, `text_sensor` y `binary_sensor` (solo lectura); `switch`, `button`, `light`, `fan`, `climate`, `number`, `select` y `cover` (controles). Los dominios todavía no soportados utilizan una tarjeta fallback con estado y atributos básicos.

Los componentes no deben abrir conexiones SSE ni construir rutas HTTP. Reciben un contexto común con `command` y `api`; este último expone `executeCommand`, `getCapabilities` y `loadCapabilities`. El adaptador resuelve las operaciones REST y mantiene las capacidades consultadas.

Los controles visuales compartidos se extraen en módulos independientes de los dominios. `web/src/range-control.js` centraliza el cálculo del progreso, la presentación del valor y la sincronización visual de sliders; `fan`, `cover`, `climate` y `number` lo reutilizan sin compartir lógica de capacidades ni comandos. `web/src/option-control.js` renderiza opciones como botones accesibles con estado `aria-pressed`; `climate` y `select` lo comparten manteniendo sus iconos, etiquetas y acciones particulares. Los componentes conservan sus estructuras y estilos específicos, así como sus drafts, debounce y reglas de actualización.

### 5. Aplicación y presentación

La aplicación compone la cabecera, estado de conexión, grupos de entidades, feedback y visor de logs. El tema y el diseño responsive se mantienen en CSS y tokens visuales, separados de la lógica de transporte. La hoja `web/poc.css` mantiene una única piel para los sliders (`.range-slider`) y estilos compartidos de tarjetas, opciones y campos; los dominios solo añaden geometría o detalles que realmente necesitan. Los breakpoints de 799, 640, 520 y 380 px, junto con la excepción de movimiento reducido para el ventilador activo, forman parte del contrato visual validado.

La PoC actual seguirá siendo el ejemplo de referencia durante la transición.

## Configuración

La configuración de una instalación debe poder declarar, progresivamente:

- Título y descripción del dispositivo.
- Entidades que se muestran y orden.
- Etiquetas y descripciones complementarias.
- Grupos/secciones y opciones visuales.

No se debe asumir que todas las entidades del dispositivo tienen que mostrarse. El descubrimiento automático podrá ayudar, pero la selección final debe ser configurable.

## Estructura de código objetivo

La estructura actual separa:

- Código fuente del cliente ESPHome.
- Registro/modelo de entidades.
- Componentes por dominio.
- Aplicación/demo.
- CSS y recursos visuales.
- Bundle generado que consume `js_include`.

Los archivos generados deben poder reproducirse desde el código fuente mediante un comando documentado. CI comprobará que el bundle está actualizado.

## Pruebas y calidad

- Pruebas unitarias del cliente, normalización de eventos y registro de entidades.
- Comprobación de sintaxis y bundle en CI.
- Validación y compilación de ambos ejemplos ESPHome.
- Pruebas físicas en ESP32-C6 Mini antes de considerar estable una funcionalidad que dependa del comportamiento real del servidor web.

## Seguridad y límites conocidos

- Usar siempre autenticación en el servidor web y una red de confianza; la PoC no proporciona HTTPS.
- No importar código de terceros ni ejecutar contenido recibido como HTML.
- Tratar logs y estados como texto no confiable.
- Limitar memoria usada por logs e historiales en el navegador.
- El número de entidades y clientes simultáneos debe tenerse en cuenta por la memoria limitada del ESP32.

## Persistencia de configuración

La configuración personalizada se guarda como JSON acotado en las preferencias persistentes del ESP32. El endpoint `/dashboard-config` se registra en el servidor HTTP compartido de ESPHome y utiliza su middleware de autenticación y control de origen. El cuerpo está limitado a 768 bytes; no se incorpora un sistema de archivos ni un servidor HTTP adicional. Las escrituras se ejecutan en el bucle principal de ESPHome y solo cuando cambia el contenido.

## Fuera del alcance inmediato

- Soporte completo de todos los dominios ESPHome.
- Editor visual avanzado (por ejemplo, reorganización mediante arrastrar y soltar).
- Integración con Home Assistant como backend.
- Publicación de una primera versión estable y elección de licencia.

## Configuración de dashboards

La configuración declarativa vive en `web/src/dashboard-config.js` y se empaqueta en el bundle local. Cada entidad puede configurarse por su identificador normalizado (`name_id`, con fallback a `id`) con `visible`, `label`, `description`, `group` y `order`. Los grupos declaran título, dominios, tipo de cuadrícula y orden. `showUnconfiguredEntities: false` activa el modo de selección explícita. La cabecera obtiene el nombre real desde `title` en el primer evento SSE `ping`, que ESPHome rellena con `friendly_name` o `name`; `deviceName` permite una etiqueta fija.

## Estado actual y siguiente fase

Las fases funcionales 1–14 están implementadas, incluido `text_sensor`. La auditoría y consolidación actual no añade dominios. La siguiente fase deberá definir API pública, ciclo de vida, empaquetado y compatibilidad para separar la PoC de una biblioteca reutilizable. El CSS acumulado también requiere una revisión visual independiente, con pruebas responsive para evitar regresiones.

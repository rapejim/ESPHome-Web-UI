# Sistema de diseño

[English](design-system.en.md)

La interfaz se construye con unos pocos tokens y primitivas compartidas. Ningún dominio ni panel define colores, botones o deslizadores propios: si algo nuevo los necesita, se reutilizan las piezas de esta guía. Así la interfaz es coherente y el CSS cabe en el presupuesto del ESP.

## Tokens (`web/styles/00-tokens.css`)

Es el único archivo con colores literales. El tema oscuro es el predeterminado y `[data-theme="light"]` sobrescribe la paleta. La aplicación fija `data-theme` según la elección guardada en el navegador o la preferencia del sistema.

| Grupo | Tokens | Uso |
| --- | --- | --- |
| Superficies | `--bg`, `--sf`, `--sf-2`, `--sf-in`, `--sf-ov`, `--sf-inset`, `--btn` | Página, tarjeta, superficie elevada, campos, paneles superpuestos, campos anidados y botón secundario |
| Bordes | `--bd`, `--bd-2` | Borde suave y borde de control |
| Texto | `--fg` … `--fg-5` | De más fuerte a más tenue |
| Acento | `--ac`, `--ac-2`, `--ac-bg`, `--on-ac` | Acción principal, enlaces, selección |
| Estados | `--ok`, `--warn`, `--err` (y variantes `-2`, `-bg`, `-bd`) | Conexión, niveles de registro, acciones destructivas |
| Tintes | `--t-ac`, `--t-light`, `--t-fan`, `--t-cover`, `--t-alert`, `--t-heat`, `--t-cool`, `--t-auto`, `--t-dry` | Color de una tile activa, en tripletes `R G B` para usar `rgb(var(--tint) / alfa)` |
| Radios | `--r-sm`, `--r-md`, `--r-lg`, `--r-xl`, `--r-pill` | Campos, controles, paneles, tiles y píldoras |
| Tipografía | `--font`, `--font-mono` | Texto y registro |

Un test comprueba el contraste WCAG AA del texto sobre las superficies en los dos temas.

## Primitivas (`web/styles/03-controls.css`, `web/src/controls.js`)

| Primitiva | Clase | Dónde se usa |
| --- | --- | --- |
| Botón | `.button` + `primary` / `secondary` / `danger` | Acciones de tiles, registro y editor; `danger` para lo destructivo (restablecer) |
| Interruptor | `.toggle` (44 px de alto) | Acción principal de la tile |
| Interruptor pequeño | `input[type=checkbox]` dentro de `.check` o `.editor-field` | Opciones del registro y del editor |
| Deslizador | `.slider` / `.range` | Valores numéricos, brillo, posición, temperatura |
| Desplegable | `.dd` (`option-control.js`) | Opciones con icono |
| Interruptor de tres posiciones | `.tri` (`input type=range` de 0 a 2) | «Barra superior» del editor: Sí, Auto, No |
| Chips | `.chip`, `.editor-domain-chip`, `.log-level` | Selección múltiple (dominios de un grupo, niveles del registro) o única con `radio` (grupo de una entidad) |
| Control de edición | `.edit-grip`, `.edit-eye`, `.edit-handle`, `.inline-tool` | Solo en el modo edición, en el ámbar de su barra (`--warn`) |
| Menú contextual | `.context-menu` (`context-menu.js`) | Opciones de una tarjeta o de un elemento de la barra superior, en secciones (`menuSection()`) con título y separador |
| Campo | `.input`, `.field` | Texto, números, fechas |
| Píldora | `.metric`, `.connection`, `.theme-toggle` | Barra superior; los controles propios de la interfaz se agrupan en `.app-actions` |

Los objetivos táctiles miden al menos 44 px (menos anchos el lápiz, restaurar y el ojo, que van junto a un texto u otro botón), el foco es visible y las animaciones respetan `prefers-reduced-motion`.

## Tiles (`web/src/tile.js`, `web/styles/02-tile.css`)

Anatomía: icono arriba a la izquierda, acción principal arriba a la derecha, valor grande con unidad pequeña, nombre, estado secundario y cuerpo con controles. Los sensores y números dibujan además su tendencia de fondo.

| Tamaño | Columnas × filas | Uso por defecto |
| --- | --- | --- |
| `1x1` | 1 × 1 | Sensores, interruptores, botones |
| `2x1` | 2 × 1 (fila completa en móvil) | Números, selectores, cerraduras, textos largos, fechas |
| `2x2` | 2 × 2 | Luces, climatización, persianas, alarma, calentador |
| `2x3` | 2 × 3 | Elegible en el editor |

El dominio elige el tamaño según sus capacidades y el editor puede cambiarlo por entidad.

## Perfiles de pantalla

| Perfil | Ancho | Disposición |
| --- | --- | --- |
| Móvil | < 600 px (prueba: 390 × 844) | 3 columnas, pestañas de grupo arriba, registro como hoja inferior |
| Tablet | 600–1023 px (prueba: 820 × 1180) | 4 columnas, registro como vista propia |
| Portátil | 1024–1439 px (prueba: 1280 × 800) | Barra lateral de navegación |
| Escritorio | ≥ 1440 px (prueba: 1920 × 1080) | Columnas automáticas y registro acoplado a la derecha |

Las capturas de referencia de los cuatro perfiles se regeneran con `npm run test:visual:update`.

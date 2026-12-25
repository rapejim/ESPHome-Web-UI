🇬🇧 [[English version|Cards by entity type]]

# Tarjetas por tipo de entidad

Cada entidad de tu dispositivo se muestra en una tarjeta según su tipo. Esta página explica qué enseña cada una, cómo se usa y qué puedes cambiar desde el YAML.

Dos reglas valen para todas:

- **Solo aparecen los controles que el dispositivo anuncia.** Si falta uno, revisa el YAML de esa entidad.
- **El nombre, el icono y el grupo salen del YAML** (`name`, `icon`, `device_class`, `entity_category`). El título, el tamaño y el grupo también se cambian en el [[editor|Personalizar el dashboard]].

## Sensores y eventos

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/cards-sensors.png" alt="Tarjetas de temperatura, humedad, movimiento y timbre" width="900">

| Tipo | Qué muestra |
| --- | --- |
| `sensor` | El valor con su unidad y, de fondo, su [[tendencia|Tendencias y barra de métricas]]. Las duraciones en segundos se leen como días, horas y minutos. |
| `text_sensor` | El texto. Si es largo, la tarjeta ocupa dos columnas. |
| `binary_sensor` | «Activo» o «Inactivo», con la tarjeta teñida cuando está activo. |
| `event` | El último evento recibido desde que abriste la página, por ejemplo `single` en un timbre. |

Son de solo lectura. En el YAML, `device_class` elige el icono, y en puertas, ventanas y garajes el dibujo cambia al abrirse.

## Interruptores, botones y actualizaciones

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/cards-switches.png" alt="Tarjetas de dos interruptores y una actualización de firmware" width="900">

- **Interruptor (`switch`):** se enciende y apaga desde la esquina de la tarjeta.
- **Botón (`button`):** «Pulsar» ejecuta la acción al momento. Los botones de reinicio, modo seguro y los de categoría `config` aparecen además en la barra superior, donde piden confirmación.
- **Actualización (`update`):** muestra la versión instalada y la disponible. «Instalar» pide confirmación y solo se activa si hay una versión nueva.

## Luces

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/cards-lights.png" alt="Tarjetas de una luz RGB encendida y una luz cálida apagada" width="900">

Según lo que admita la luz, la tarjeta ofrece:

- **Color** RGB y **canal blanco** en tiras RGBW.
- **Brillo**, en porcentaje.
- **Temperatura** de color en kelvin: a la izquierda cálida, a la derecha fría.
- **Efecto**, con los que definas en `effects:`.
- **Transición:** cuánto tarda cada cambio, de instantánea a 10 segundos.

La tarjeta toma el color de la luz cuando está encendida. Una luz que solo se enciende y apaga usa una tarjeta pequeña. Al mover un control con la luz apagada, se enciende.

## Climatización y ventiladores

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/cards-climate.png" alt="Tarjetas de climatización en modo calor y de un ventilador de tres velocidades" width="900">

**Climatización (`climate`).** Arriba, la temperatura actual, el modo y lo que está haciendo el equipo. Debajo, la temperatura objetivo (o mínima y máxima, si trabaja con dos) y los desplegables de modo, ventilador, oscilación y programa. El color cambia con el modo: calor, frío, automático…

En el YAML, los límites del deslizador son los de `visual:` (`min_temperature`, `max_temperature` y `temperature_step`), y las opciones de cada desplegable, las que el equipo admite (en la plataforma `template`, `supported_modes` y similares).

**Ventilador (`fan`).** Encendido, velocidad (tantos pasos como `speed_count`) y oscilación.

## Persianas y válvulas

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/cards-covers.png" alt="Tarjetas de una persiana con posición e inclinación y de una válvula con posición" width="900">

- **Abrir, Detener y Cerrar** están siempre. «Detener» se resalta mientras se mueve.
- **Posición** e **Inclinación** aparecen si el dispositivo las conoce (por ejemplo, con `has_position: true` en una persiana `template`). 0 % es cerrada y 100 % abierta.
- Si la persiana no sabe su estado real (`assumed_state: true`), la tarjeta lo indica con «(estado estimado)» y deja activos todos los botones.

El `device_class` elige el icono: persiana, garaje, puerta…

## Números, opciones, textos y fechas

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/cards-inputs.png" alt="Tarjetas de números, selector, texto, fecha, hora y fecha con hora" width="900">

| Tipo | Control | Desde el YAML |
| --- | --- | --- |
| `number` | Deslizador o casilla | `mode: slider` o `mode: box`; límites con `min_value`, `max_value` y `step` |
| `select` | Desplegable | `options` |
| `text` | Campo de texto | `min_length` y `max_length`; con `mode: password` no se muestra el valor |
| `date`, `time`, `datetime` | Selector del navegador | `type` |

El formato de fecha y hora de los selectores lo decide el idioma de tu navegador.

## Cerraduras, alarma y calentador de agua

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/cards-security.png" alt="Tarjetas de alarma, calentador de agua y cerradura" width="900">

- **Cerradura (`lock`):** «Bloquear» actúa al momento; «Desbloquear» y «Abrir» piden confirmación.
- **Alarma (`alarm_control_panel`):** desarmar o armar en casa, ausente o de noche. Escribe el código antes de pulsar si tu panel lo pide; se borra después de cada orden.
- **Calentador de agua (`water_heater`):** temperatura actual, temperatura objetivo y modo.

## Otros tipos

El `web_server` de ESPHome no publica algunos tipos, como `media_player` o `siren`, así que ninguna interfaz web puede mostrarlos. Si llega un tipo que esta interfaz no conoce, aparece en una tarjeta de solo lectura.

## Iconos disponibles

Los iconos se graban en el ESP, así que hay un conjunto limitado. Con `icon: mdi:nombre` puedes elegir cualquiera de estos:

`alert`, `battery`, `bell`, `calendar`, `clock`, `cloud`, `door`, `door-open`, `fan`, `fire`, `flash`, `garage`, `garage-open`, `gauge`, `heart`, `home`, `leaf`, `lightbulb`, `lock`, `lock-open`, `motion-sensor`, `power`, `power-plug`, `restart`, `shield`, `snowflake`, `target`, `thermometer`, `toggle-switch`, `tune`, `update`, `valve`, `volume-high`, `water`, `weather-night`, `weather-sunny`, `weather-windy`, `wifi`, `window-closed`, `window-open`, `window-shutter`.

Con cualquier otro, la tarjeta usa el icono de su `device_class` o de su tipo.

🇬🇧 [[English version|Requirements and compatibility]]

# Requisitos y compatibilidad

Qué necesitas para usar la interfaz y qué puedes esperar de ella.

## Placas

| Placa | Estado |
| --- | --- |
| **ESP32** (clásico, S2, S3, C3, C6…), con framework Arduino o ESP-IDF | ✅ Soportada. Probada en ESP32 DevKit y ESP32-C6 Super Mini. |
| **ESP8266, RP2040 y otras** | ⚠️ Sin probar. La interfaz debería cargar, pero **no se puede guardar la personalización** (ver abajo). |

La personalización del editor se guarda en la memoria del ESP con un componente propio, `dashboard_storage`, que solo existe para ESP32. En otras placas ESPHome rechaza la configuración si lo incluyes («This feature is only available on esp32»), así que hay que quitarlo. Sin él la interfaz funciona igual: muestra todas las entidades, se controlan normalmente y el editor deja probar cambios en vista previa, pero avisa de que no se pueden guardar.

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/storage-missing.png" alt="Aviso del editor cuando falta dashboard_storage" width="720">

## ESPHome

- Se prueba con la **versión estable** de ESPHome (en diciembre de 2026, la 2026.11). Cada cambio del proyecto compila los ejemplos con la estable del momento.
- Se recomienda el `web_server` **versión 3**: además permite ordenar y agrupar las entidades desde el YAML. La **versión 2** también es compatible y funciona igual, salvo esas opciones de orden y grupos.
- Funciona igual con el ESPHome Dashboard, el complemento de Home Assistant o la línea de comandos.

## Idioma

La interfaz está en español y en inglés. El idioma se elige al compilar con el fichero de `js_include`: `ui.min.es.js` o `ui.min.en.js`. Cada firmware lleva un solo idioma, para no ocupar más memoria. Los nombres de las entidades son los de tu YAML, en el idioma en que los escribas.

## Navegadores

Cualquier navegador actual: Chrome o Edge 111+, Firefox 113+ y Safari 16.2+ (todos de 2023 o posteriores), en ordenador, tablet o móvil.

La interfaz también se puede instalar como app. Cómo hacerlo en cada plataforma: [Instalar la interfaz como app](https://github.com/rapejim/ESPHome-Web-UI/blob/main/docs/instalar-app.md).

## Memoria

- **Flash:** unos 31 KB (ESPHome guarda la interfaz comprimida).
- **Personalización guardada:** hasta 4 KB en la memoria del ESP, suficiente para personalizar entre 20 y 40 entidades. El editor muestra cuánto llevas usado.
- **Historial:** el ESP no guarda historial. Las gráficas de fondo de las tarjetas se dibujan en el navegador desde que abres la página.

## Tipos de entidad

La interfaz reconoce cada entidad que publica el dispositivo y le da la tarjeta adecuada.

| Tipo de entidad (dominio) | Qué ves | Qué puedes hacer |
| --- | --- | --- |
| Sensores (`sensor`, `text_sensor`) | Valor con su unidad y gráfica de tendencia | Solo ver |
| Sensores binarios (`binary_sensor`) | Activo o inactivo, con icono según su tipo (puerta, movimiento…) | Solo ver |
| Eventos (`event`) | Último evento recibido | Solo ver |
| Interruptores (`switch`) | Estado | Encender y apagar |
| Botones (`button`) | Botón | Pulsar |
| Actualizaciones (`update`) | Versión instalada y disponible | Instalar (pide confirmación) |
| Luces (`light`) | Color y brillo | Encender, brillo, color RGB, temperatura de color, efectos |
| Ventiladores (`fan`) | Estado y velocidad | Encender, velocidad y oscilación |
| Climatización (`climate`) | Temperatura actual y objetivo, modo | Modo, temperatura, ventilación, oscilación y programas que anuncie el dispositivo |
| Persianas (`cover`) | Posición | Abrir, cerrar, detener, posición e inclinación |
| Válvulas (`valve`) | Posición | Abrir, cerrar, detener y posición |
| Números (`number`) | Valor | Deslizador o casilla numérica |
| Selectores (`select`) | Opción elegida | Elegir opción |
| Texto, fecha y hora (`text`, `date`, `time`, `datetime`) | Valor | Escribir o elegir |
| Cerraduras (`lock`) | Estado | Bloquear; desbloquear y abrir piden confirmación |
| Alarma (`alarm_control_panel`) | Estado | Armar y desarmar, con código si hace falta |
| Calentador de agua (`water_heater`) | Temperatura y modo | Temperatura objetivo y modo |

Las tarjetas solo muestran los controles que el dispositivo anuncia: si una persiana no admite posición, no aparece el deslizador.

Los tipos que el `web_server` de ESPHome no publica (por ejemplo `media_player` o `siren`) no se pueden controlar desde ninguna interfaz web; si alguno llegara, se muestra en una tarjeta de solo lectura.

## Lo que no hace

- No reúne varios ESP en un mismo panel: cada dispositivo sirve su propia interfaz.
- No sustituye a Home Assistant: no hay automatizaciones ni historial. Ambos conviven sin cambios.
- No ofrece HTTPS por sí misma, igual que el `web_server` de ESPHome. Para acceder desde fuera de casa, usa un proxy inverso con HTTPS.

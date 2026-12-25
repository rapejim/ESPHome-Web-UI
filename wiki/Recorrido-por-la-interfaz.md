🇬🇧 [[English version|UI tour]]

# Recorrido por la interfaz

Un paseo por cada parte de la pantalla. Las capturas usan el dispositivo de demostración del proyecto.

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/dashboard-desktop-dark.png" alt="La interfaz en un monitor grande, tema oscuro" width="900">

## Cabecera y barra superior

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/top-bar.png" alt="Cabecera con el nombre del dispositivo y la barra superior" width="900">

- **Nombre y subtítulo** del dispositivo. Por defecto, el nombre de ESPHome (`friendly_name`); se cambian en el [[editor|Personalizar el dashboard]].
- **Métricas del dispositivo:** señal Wi-Fi, tiempo activo, temperatura interna… Aparecen solas si el YAML tiene esos sensores como diagnóstico (ver [[Añadir a un dispositivo existente]]).
- **Botones del dispositivo:** reiniciar y modo seguro. Piden confirmación antes de actuar.
- **Controles de la interfaz**, juntos en una cápsula y separados de lo que pertenece al dispositivo:
  - **Lápiz:** entra en el [[modo edición|Personalizar el dashboard]], para mover y renombrar sobre el propio panel.
  - **Tema:** alterna entre automático (sigue al sistema), claro y oscuro. La elección se guarda en ese navegador, no en el ESP.
  - **Estado de la conexión:** «Conectado» en verde cuando llegan datos del ESP. Si se pierde la conexión, pone «Desconectado», las tarjetas se atenúan y no se pueden usar hasta que vuelve; la interfaz se reconecta sola.

## Navegación por grupos

Las entidades se reparten en grupos: «Sensores» (también los binarios), «Controles», «Configuración» y «Diagnóstico» (según su `entity_category`) y «Otras entidades». Se suman los grupos que definas en el YAML con la versión 3 del `web_server` y los que crees en el editor.

- En portátil y monitor, los grupos están en una barra lateral a la izquierda.
- En móvil y tablet, son pestañas que se desplazan en horizontal bajo la cabecera.

«Todo» muestra todos los grupos; al elegir uno, solo se ve ese. Desde la misma navegación se abren el **Registro** y los **Ajustes** (el editor).

## Tarjetas

Cada entidad es una tarjeta con su icono, nombre, estado y controles.

- **Tamaños:** la interfaz elige el tamaño según el tipo (un sensor es pequeño; una luz con color, o una climatización, más grande). Puedes cambiarlo en el editor.
- **Colores según el estado:** una tarjeta activa se tiñe. La luz toma su propio color, la climatización el de su modo (calor, frío…) y los ventiladores, persianas y sensores binarios tienen su tono.
- **Gráfica de fondo:** los sensores y números dibujan su tendencia reciente. Se genera en el navegador desde que abres la página; el ESP no guarda historial.
- **Solo los controles que existen:** si el dispositivo no anuncia una función (por ejemplo, la inclinación de una persiana), su control no aparece.
- **Acciones delicadas:** desbloquear o abrir una cerradura, instalar una actualización, reiniciar o entrar en modo seguro piden confirmación.

### Cómo sabes que una orden ha llegado

Al pulsar un control, la tarjeta y el control muestran que la orden está en camino. Cuando el ESP responde, lo marcan un momento como correcta o, si falla, como error. El estado que muestra la tarjeta es siempre el que informa el propio dispositivo.

## Registro del dispositivo

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/log-mobile-dark.png" alt="Registro abierto como hoja inferior en un móvil" width="320">

Los mensajes del ESP llegan en tiempo real, igual que en el registro de ESPHome.

- Filtra por nivel: **E** error, **W** aviso, **I** información, **D** depuración, **V** detalle.
- Muestra u oculta la fecha y hora de cada línea.
- **Pausar** congela la lista (los mensajes nuevos se cuentan y aparecen al reanudar); **Limpiar** la vacía.
- Guarda como máximo las 250 últimas líneas.
- En monitores grandes está fijo a la derecha; en pantallas más pequeñas, al pie de la página, y en el móvil se abre como hoja inferior.
- Necesita `log: true` en `web_server`.

## Volver arriba

En páginas largas aparece un botón flotante para volver arriba. Puedes arrastrarlo al lado izquierdo o derecho de la pantalla, y recuerda dónde lo dejaste.

## Pie de página

Muestra la versión de la interfaz instalada en el ESP. Indícala si [reportas un fallo](https://github.com/rapejim/ESPHome-Web-UI/issues).

## En cada pantalla

| Móvil | Tablet | Portátil |
| --- | --- | --- |
| <img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/dashboard-mobile-dark.png" alt="Móvil" width="200"> | <img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/dashboard-tablet-light.png" alt="Tablet" width="280"> | <img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/dashboard-laptop-light.png" alt="Portátil" width="400"> |

La interfaz también se puede instalar como una app, con su propia ventana e icono: [[Instalar como app]].

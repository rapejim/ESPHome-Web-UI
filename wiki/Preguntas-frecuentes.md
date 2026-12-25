🇬🇧 [[English version|Frequently asked questions]]

# Preguntas frecuentes

## ¿Necesito Internet?

No. El ESP sirve la página, los estilos y los iconos. Funciona en una red sin salida a Internet.

## ¿Necesito Home Assistant?

No. Basta con ESPHome para compilar el firmware y un navegador para usarla.

## ¿Cambia algo en Home Assistant?

No. La integración de ESPHome sigue igual, y lo que cambies en un sitio se ve en el otro. Los nombres, grupos y entidades ocultas del editor solo afectan a esta interfaz.

## ¿Puedo ver varios ESP en un mismo panel?

No. Cada dispositivo sirve su propia interfaz. Puedes [[instalar cada uno como app|Instalar como app]] para tenerlos a mano, o reunirlos en Home Assistant.

## ¿Funciona en ESP8266?

No se ha probado. La interfaz debería cargar, pero no podrías guardar la personalización, porque ese componente solo existe para ESP32. Ver [[Requisitos y compatibilidad]].

## ¿Cuánta memoria ocupa?

Unos 32 KB de flash, más un máximo de 4 KB para tu personalización.

## ¿Guarda historial?

No. Las gráficas de las tarjetas se dibujan en el navegador desde que abres la página. Ver [[Tendencias y barra de métricas]].

## ¿En qué idioma está?

En español o en inglés. Se elige al compilar con el fichero de `js_include`: `ui.min.es.js` o `ui.min.en.js`. Los nombres de las entidades son los de tu YAML.

## ¿Puedo volver a la interfaz de ESPHome?

Sí. Quita `css_url`, `css_include`, `js_url` y `js_include` de `web_server`, y también `dashboard_storage:` con su `external_components`. Al instalar el firmware vuelve la página de siempre.

## ¿La pueden usar varias personas a la vez?

Sí, y todas ven los cambios al momento. El ESP admite pocas conexiones simultáneas, así que conviene cerrar las pestañas que no se usen.

## ¿Puede haber usuarios con permisos distintos?

No. `web_server` admite un único usuario y contraseña, y quien entra puede usarlo todo. Para no mostrar una entidad en ningún sitio, usa `internal: true` en el YAML; ocultarla en el editor no la protege.

## ¿Qué licencia tiene?

[Mozilla Public License 2.0](https://github.com/rapejim/ESPHome-Web-UI/blob/main/LICENSE). Puedes usarla, modificarla y redistribuirla, también en productos comerciales. Si distribuyes versiones modificadas de sus archivos, debes publicar el código de esos archivos.

## ¿Cómo pido una mejora o aviso de un fallo?

[Abre una issue](https://github.com/rapejim/ESPHome-Web-UI/issues). Para un fallo, mira antes qué datos incluir en [[Solución de problemas]].

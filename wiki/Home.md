🇬🇧 [[English version|Home-EN]]

# ESPHome Web UI

Una interfaz web moderna para tus dispositivos ESPHome. Sustituye a la página que trae el `web_server` de ESPHome y la sirve el propio ESP32: no necesita Internet, servidores externos ni Home Assistant.

<p align="center">
  <img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/dashboard-laptop-light.png" alt="La interfaz en un portátil, tema claro" width="68%">
  <img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/dashboard-mobile-dark.png" alt="La interfaz en un móvil, tema oscuro" width="22%">
</p>

## Por qué usarla

- 🏠 **Todo en local.** El ESP sirve la página, los estilos y los iconos. Funciona sin conexión a Internet.
- 📱 **Se adapta a cualquier pantalla.** Móvil, tablet, portátil y monitor grande, con tema claro y oscuro.
- ✨ **Sin configurar nada.** Descubre sola las entidades del dispositivo y elige su tarjeta, icono y color.
- 🛠️ **Personalizable desde el navegador.** Nombres, grupos, orden y tamaño de las tarjetas se cambian en el editor y se guardan en el ESP, sin tocar el YAML.
- 🪶 **Ligera.** Ocupa unos 38 KB de la memoria flash.

## Empieza aquí

| | |
| --- | --- |
| 🚀 [[Instalación rápida]] | Tu primer dispositivo funcionando con un ejemplo, paso a paso. |
| ➕ [[Añadir a un dispositivo existente]] | Ya tienes tu YAML: añade solo lo necesario. |
| ✅ [[Requisitos y compatibilidad]] | Placas, versión de ESPHome, navegadores y entidades soportadas. |
| 🧭 [[Recorrido por la interfaz]] | Qué hay en cada parte de la pantalla. |
| 🎨 [[Personalizar el dashboard]] | El editor: nombres, grupos, orden y tamaños. |
| 📲 [[Instalar como app]] | Con su propia ventana e icono, en el móvil o el ordenador. |
| ❓ [[Preguntas frecuentes]] | Memoria, idiomas, Home Assistant, licencia… |
| 🩺 [[Solución de problemas]] | Algo no funciona como esperabas. |

¿Ves el aviso «Este dispositivo no tiene el componente dashboard_storage»? Consulta [cómo añadirlo](https://github.com/rapejim/ESPHome-Web-UI/wiki/Solución-de-problemas#el-editor-avisa-de-que-falta-dashboard_storage).

## Estado del proyecto

La [versión 1.0](https://github.com/rapejim/ESPHome-Web-UI/releases) es la primera estable. Funciona en placas ESP32 reales y se prueba automáticamente en cada cambio. La versión instalada aparece en el pie de la interfaz.

Si encuentras un fallo o tienes una idea, [abre una issue](https://github.com/rapejim/ESPHome-Web-UI/issues).

## Para desarrolladores

Esta Wiki explica cómo usar la interfaz. La información técnica (arquitectura, sistema de diseño, cómo añadir tipos de entidad, compilación y pruebas) está en [`docs/`](https://github.com/rapejim/ESPHome-Web-UI/blob/main/docs/desarrollo.md), en el repositorio.

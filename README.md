# ESPHome Web UI

[![CI](https://github.com/rapejim/ESPHome-Web-UI/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rapejim/ESPHome-Web-UI/actions/workflows/ci.yml)
[![Versión](https://img.shields.io/github/v/release/rapejim/ESPHome-Web-UI?label=versi%C3%B3n)](https://github.com/rapejim/ESPHome-Web-UI/releases/latest)
[![Licencia: MPL 2.0](https://img.shields.io/badge/licencia-MPL%202.0-blue)](LICENSE)

🇬🇧 [English version](README.en.md)

Una interfaz web moderna para tus dispositivos ESPHome. Sustituye a la página que trae el `web_server` de ESPHome y la sirve el propio ESP32, sin Internet, servidores externos ni Home Assistant.

<p align="center">
  <img src="wiki/images/es/dashboard-laptop-light.png" alt="La interfaz en un portátil, con el tema claro" width="70%">
  <img src="wiki/images/es/dashboard-mobile-dark.png" alt="La interfaz en un móvil, con el tema oscuro" width="20%">
</p>

## ✨ Características

- 🏠 **Todo en local.** El ESP sirve la página, los estilos y los iconos.
- 📱 **Para cualquier pantalla.** Móvil, tablet, portátil y monitor grande, con tema claro y oscuro.
- 🔎 **Lista sin configurar nada.** Descubre las entidades del dispositivo y les da su tarjeta, icono y color.
- 🎨 **Personalizable desde el navegador.** Cambia nombres, grupos, orden y tamaños sin tocar el YAML; se guardan en el ESP.
- 📈 **Más información a la vista.** Tendencia de los sensores, métricas del dispositivo y registro en tiempo real.
- 🪶 **Ligera.** Ocupa unos 38 KB de memoria flash.

Está disponible en español y en inglés. El idioma se elige al compilar.

## ✅ Qué necesitas

- Una placa **ESP32** (clásico, S2, S3, C3, C6…).
- Una versión reciente de **ESPHome**: el complemento de Home Assistant, el ESPHome Dashboard o la línea de comandos.
- Un navegador actual.

Tienes el detalle de placas, navegadores y tipos de entidad en [Requisitos y compatibilidad](https://github.com/rapejim/ESPHome-Web-UI/wiki/Requisitos-y-compatibilidad).

## 🚀 Instalación

1. **Descarga** el ZIP de la [última versión](https://github.com/rapejim/ESPHome-Web-UI/releases/latest).
2. **Descomprímelo** junto al YAML de tu dispositivo (en Home Assistant, dentro de `/config/esphome/`). Se crea la carpeta `esphome-web-ui/`.
3. **Añade** esto a tu YAML. Si ya tienes un bloque `web_server:`, completa el tuyo:

   ```yaml
   external_components:
     - source:
         type: local
         path: esphome-web-ui/components

   web_server:
     version: 3
     log: true
     css_url: ""
     css_include: "esphome-web-ui/web/dist/ui.min.css"
     js_url: ""
     js_include: "esphome-web-ui/web/dist/ui.min.es.js"   # en inglés: ui.min.en.js
     auth:
       type: digest
       username: admin
       password: "cambia-esta-clave"

   dashboard_storage:
   ```

4. **Instala** el firmware desde ESPHome, como siempre.
5. **Abre** la IP del dispositivo en el navegador, por ejemplo `http://192.168.1.50`.

¿Prefieres probar antes con un ejemplo? Sigue la [Instalación rápida](https://github.com/rapejim/ESPHome-Web-UI/wiki/Instalación-rápida), que no necesita conectar nada a la placa.

## 📖 Documentación

Todo lo demás está en la **[Wiki](https://github.com/rapejim/ESPHome-Web-UI/wiki)**:

- [Añadir la interfaz a un dispositivo existente](https://github.com/rapejim/ESPHome-Web-UI/wiki/Añadir-a-un-dispositivo-existente), con cada opción del YAML explicada.
- [Recorrido por la interfaz](https://github.com/rapejim/ESPHome-Web-UI/wiki/Recorrido-por-la-interfaz)
- [Personalizar el dashboard](https://github.com/rapejim/ESPHome-Web-UI/wiki/Personalizar-el-dashboard)
- [Solución de problemas](https://github.com/rapejim/ESPHome-Web-UI/wiki/Solución-de-problemas)

## 💬 Ayuda y fallos

Si algo no funciona, mira primero [Solución de problemas](https://github.com/rapejim/ESPHome-Web-UI/wiki/Solución-de-problemas). Si sigue igual, o tienes una idea, [abre una issue](https://github.com/rapejim/ESPHome-Web-UI/issues) con la versión que aparece en el pie de la interfaz.

## 📄 Licencia

[Mozilla Public License 2.0](LICENSE). Puedes usarla, modificarla y redistribuirla, también dentro de proyectos con otras licencias. Si distribuyes versiones modificadas de sus archivos, esos archivos deben seguir bajo la MPL 2.0 y con su código fuente disponible.

---

**Para desarrolladores:** la información técnica está en [docs/](docs/desarrollo.md).

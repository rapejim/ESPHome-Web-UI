🇬🇧 [[English version|Quick start]]

# Instalación rápida

Esta guía deja funcionando un ESP32 con uno de los ejemplos del proyecto. Los ejemplos crean entidades de prueba (sensores, luz, ventilador, climatización, persiana…), así que no hace falta conectar nada a la placa. Si ya tienes tu propio YAML, ve directamente a [[Añadir a un dispositivo existente]].

Necesitas una placa ESP32, un cable USB y ESPHome: el ESPHome Dashboard o el complemento de Home Assistant, o ESPHome en la línea de comandos.

## 1. Descarga el proyecto

Descarga el ZIP desde el botón **Code → Download ZIP** del [repositorio](https://github.com/rapejim/ESPHome-Web-UI) y descomprímelo, o clónalo con Git:

```bash
git clone https://github.com/rapejim/ESPHome-Web-UI.git
```

Para la interfaz solo hacen falta dos carpetas:

| Carpeta | Para qué |
| --- | --- |
| `web/dist/` | La interfaz que se graba en el ESP: los estilos (`ui.min.css`) y un fichero por idioma, `ui.min.es.js` (español) o `ui.min.en.js` (inglés). |
| `components/dashboard_storage/` | El componente que guarda la personalización en el ESP. |

## 2. Elige un ejemplo

| Ejemplo | Placa |
| --- | --- |
| [`examples/esp32-basic.yaml`](https://github.com/rapejim/ESPHome-Web-UI/blob/main/examples/esp32-basic.yaml) | ESP32 DevKit (ESP32 clásico), framework Arduino, `web_server` versión 2 |
| [`examples/esp32-c6-mini.yaml`](https://github.com/rapejim/ESPHome-Web-UI/blob/main/examples/esp32-c6-mini.yaml) | ESP32-C6 Super Mini, framework ESP-IDF, `web_server` versión 3 con grupos en el YAML |

Si tu placa es otra, usa el que más se parezca y cambia el bloque `esp32:` (`board` y `framework`).

## 3. Cambia Wi-Fi y contraseñas

En el YAML del ejemplo:

1. Sustituye `REPLACE_WITH_WIFI_SSID` y `REPLACE_WITH_WIFI_PASSWORD` por los datos de tu Wi-Fi.
2. Cambia `username` y `password` de `web_server` → `auth`. Son el usuario y la contraseña que pedirá el navegador.
3. Cambia la `password` de `ota`, que protege las actualizaciones por red.
4. Los ejemplos muestran la interfaz en español. Para tenerla en inglés, cambia `js_include` a `ui.min.en.js`. Cada firmware lleva un solo idioma.

> ⚠️ No dejes las contraseñas de ejemplo en un dispositivo real.

## 4. Compila y graba el firmware

Elige la forma en la que usas ESPHome.

### Con el ESPHome Dashboard o el complemento de Home Assistant

El Dashboard solo muestra los YAML que están directamente en su carpeta de configuración (`/config/esphome/` en Home Assistant), así que hay que copiar el proyecto dentro y ajustar las rutas del ejemplo.

1. Copia el proyecto en `/config/esphome/esphome-web-ui/`, por ejemplo con los complementos File editor, Samba o Studio Code Server. Basta con las carpetas `web/dist/` y `components/`:

   ```text
   /config/esphome/
   ├── mi-dispositivo.yaml
   └── esphome-web-ui/
       ├── components/
       │   └── dashboard_storage/
       └── web/
           └── dist/
               ├── ui.min.css
               ├── ui.min.en.js
               └── ui.min.es.js
   ```

2. Copia el ejemplo elegido como `/config/esphome/mi-dispositivo.yaml`.
3. Cambia sus rutas, que son relativas a la carpeta del YAML:

   ```yaml
   external_components:
     - source:
         type: local
         path: esphome-web-ui/components

   web_server:
     # …
     css_include: "esphome-web-ui/web/dist/ui.min.css"
     js_include: "esphome-web-ui/web/dist/ui.min.es.js"
   ```

4. En el Dashboard, abre el dispositivo y pulsa **Install**. La primera vez, conecta la placa por USB al ordenador o al servidor de Home Assistant y elige la opción de USB. Las siguientes veces se actualiza por Wi-Fi.

### Con la línea de comandos

Desde la carpeta raíz del proyecto, con la placa conectada por USB:

```bash
esphome run examples/esp32-basic.yaml
```

Aquí no hay que cambiar rutas: el ejemplo ya apunta a `../components` y `../web/dist/`.

## 5. Abre la interfaz

Cuando el ESP se conecte a la Wi-Fi, busca su dirección IP en el registro de ESPHome (línea `IP Address`) o en tu router, y ábrela en el navegador: `http://192.168.1.50` (con tu IP). Introduce el usuario y la contraseña del paso 3.

Deberías ver algo así:

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/dashboard-laptop-light.png" alt="La interfaz con las entidades de ejemplo" width="720">

## Qué comprobar

- Arriba a la derecha pone **Conectado**.
- La temperatura y la humedad de prueba cambian cada pocos segundos.
- El interruptor, la luz y el ventilador responden al pulsarlos.
- El registro, al pie de la página, recibe los mensajes del dispositivo.
- La barra superior muestra la señal Wi-Fi, el tiempo activo y la temperatura interna, y tiene los botones de reiniciar y modo seguro.

Si algo de esto no ocurre, consulta [[Solución de problemas]].

## Siguientes pasos

- Pon la interfaz en tu propio dispositivo: [[Añadir a un dispositivo existente]].
- Conoce cada parte de la pantalla: [[Recorrido por la interfaz]].
- Cambia nombres, grupos y orden: [[Personalizar el dashboard]].

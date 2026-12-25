🇬🇧 [[English version|Update to a new version]]

# Actualizar a una nueva versión

La interfaz va dentro del firmware. Para actualizarla hay que cambiar sus ficheros en tu ordenador o en Home Assistant y volver a instalar el firmware. Tu personalización se conserva.

## Qué versión tengo

Aparece en el pie de la interfaz. La última publicada está en [Releases](https://github.com/rapejim/ESPHome-Web-UI/releases/latest), y lo que cambia en cada una, en [[Novedades]].

## Pasos

1. **Descarga** el ZIP de la [última versión](https://github.com/rapejim/ESPHome-Web-UI/releases/latest).
2. **Sustituye** la carpeta `esphome-web-ui/` que está junto a tu YAML por la del ZIP. Si has cambiado algún fichero de dentro, como un ejemplo, guarda antes una copia.
3. **Instala** el firmware desde ESPHome, como siempre. Por Wi-Fi basta: no hace falta cable.
4. **Recarga** la página y comprueba la versión del pie. Si sigue la anterior, recarga sin caché: Ctrl+F5 en Windows y Linux, Cmd+Mayús+R en Mac.

Si usas la misma carpeta para varios dispositivos, repite el paso 3 con cada uno.

Si clonaste el repositorio con Git, los pasos 1 y 2 son `git pull`. Ten en cuenta que así usas la versión en desarrollo; para una publicada, ejecuta `git fetch --tags` y `git checkout v1.0.0` con el número que quieras.

## Qué pasa con mi personalización

Los nombres, grupos, orden y tamaños del editor están en la memoria del ESP, aparte del firmware. Se conservan al actualizar, por Wi-Fi o por USB. Solo se pierden si borras toda la memoria flash o pulsas «Restablecer».

## Qué significan los números

En una versión como 1.2.3:

- **1 (mayor):** hay cambios incompatibles. Lee las notas antes de actualizar, porque quizá tengas que tocar el YAML.
- **2 (menor):** funciones nuevas. Puedes actualizar sin cambiar nada.
- **3 (parche):** correcciones.

## Volver a una versión anterior

Descarga su ZIP desde [Releases](https://github.com/rapejim/ESPHome-Web-UI/releases) y sigue los mismos pasos.

🇬🇧 [[English version|Customize the dashboard]]

# Personalizar el dashboard

La interfaz funciona sin configurar nada, pero puedes cambiar nombres, grupos, orden y tamaños desde el navegador, sin tocar el YAML ni volver a compilar. Los cambios se guardan en la memoria del ESP.

## Abrir el editor

Pulsa **Ajustes** en la navegación, o **Configurar dashboard** al final de la página.

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/editor-general.png" alt="Editor con los ajustes generales" width="720">

Todo lo que cambies se ve al momento en el dashboard (vista previa), pero no se guarda hasta que pulses **Guardar cambios**.

## Ajustes generales

- **Nombre del panel** y **Subtítulo:** el título de la cabecera. Si los dejas vacíos, se usa el nombre del dispositivo en ESPHome. El nombre es también el de la app si la instalas.
- **Mostrar entidades nuevas automáticamente:** activado, cualquier entidad que añadas al YAML aparece sola. Desactivado, solo se ven las que marques como visibles; útil si solo quieres unas pocas.
- **Fondo con gráfica en sensores y números:** activa o quita las gráficas de tendencia en todas las tarjetas a la vez.

## Entidades

Despliega **Entidades** para ver una ficha por cada entidad del dispositivo.

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/editor-entities.png" alt="Fichas de entidades en el editor" width="720">

| Ajuste | Qué hace |
| --- | --- |
| **Mostrar** | Muestra u oculta la tarjeta. Ocultarla aquí no la quita de Home Assistant. |
| **Título** | Cambia el nombre que se ve en la tarjeta. Vacío, usa el del YAML. |
| **Subtítulo** | Una línea de texto bajo el nombre. |
| **Tamaño** | Auto, 1×1, 2×1, 2×2 o 2×3 (columnas × filas de la rejilla). |
| **Orden** | Número para ordenar las tarjetas dentro de su grupo: menor, antes. Vacío, se colocan después. |
| **Fondo con gráfica** | En sensores y números, activa o quita la gráfica de esa tarjeta. |
| **Barra superior** | En métricas y botones del dispositivo: Sí, Auto o No para mostrarlos arriba. |
| **Grupo** | El grupo en el que aparece la tarjeta, entre los que admiten su tipo. |

## Grupos

Despliega **Grupos** para organizarlos:

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/editor-groups.png" alt="Sección de grupos del editor" width="720">


- **Crear:** escribe un nombre, marca qué tipos de entidad admite (sensores, luces, interruptores…) y pulsa **Añadir grupo**. Luego asígnale entidades desde sus fichas.
- **Renombrar** y **ordenar:** cambia el nombre o el número de orden de cada grupo.
- **Eliminar:** sus entidades vuelven a su grupo por defecto.
- **Tipos admitidos:** marca o desmarca tipos para decidir qué entidades pueden ir en él.
- **Grupos del YAML:** con la versión 3 del `web_server`, los grupos de `sorting_groups` aparecen aquí con su nombre y su orden ya rellenos. Puedes renombrarlos, reordenarlos y mover cualquier entidad a ellos. Si dejas un campo vacío, vuelve al valor del YAML (ver [[Añadir a un dispositivo existente]]).

## Guardar, descartar y restablecer

- **Guardar cambios** los graba en el ESP. Se conservan al reiniciar, al quitar la corriente y al actualizar el firmware, y son los mismos desde cualquier navegador o móvil.
- **Descartar** (o cerrar el editor sin guardar) vuelve a lo último guardado.
- **Restablecer** borra toda la personalización y vuelve a la configuración de fábrica: la que trae el firmware, con los grupos y el orden del YAML si los tienes. Pide confirmación.

El tema claro u oscuro y la posición del botón de volver arriba no se guardan en el ESP sino en cada navegador.

## Espacio disponible

El ESP reserva 4 KB para la personalización, suficiente para ajustar entre 20 y 40 entidades. El pie del editor muestra el **Espacio usado** en porcentaje; el botón ⓘ indica los bytes exactos. Si llegas al límite, el editor no deja guardar.

Para recuperar espacio:

- Deja en blanco los títulos que coinciden con el nombre del YAML y los campos que no necesitas: solo ocupa lo que cambias.
- Cambia los nombres en el YAML (`name:`) en lugar de en el editor.
- Para ocultar muchas entidades, desactiva «Mostrar entidades nuevas automáticamente» y marca solo las que quieras ver, si son menos.
- Usa `internal: true` en el YAML para las entidades que no quieras ver en ningún sitio.

## Bueno saber

- Lo guardado en el editor siempre tiene prioridad sobre los grupos y el orden del YAML.
- La personalización va unida a cada entidad. Si cambias el `name:` de una entidad en el YAML, pierde sus ajustes y aparece como nueva.
- Solo se borra si pulsas **Restablecer** o si borras por completo la memoria flash del ESP (por ejemplo, con la opción de borrado de un instalador web).
- Sin el componente `dashboard_storage` (placas que no son ESP32 o YAML sin esa línea), el editor funciona en vista previa pero avisa de que no se puede guardar. Ver [[Solución de problemas]].

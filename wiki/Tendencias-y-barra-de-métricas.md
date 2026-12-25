🇬🇧 [[English version|Trends and metrics bar]]

# Tendencias y barra de métricas

Dos ayudas para ver de un vistazo cómo está el dispositivo: la gráfica de fondo de las tarjetas y las métricas de la barra superior.

## Gráficas de tendencia

Las tarjetas de sensores y números dibujan de fondo cómo ha cambiado su valor.

- **Empieza cuando abres la página.** El ESP no guarda historial: la gráfica se forma en tu navegador con los valores que van llegando y se pierde al recargar.
- **Muestra los últimos 60 valores recibidos.** El tiempo que abarcan depende del sensor: si envía uno cada 5 segundos son 5 minutos; si envía uno por minuto, una hora.
- **La escala se ajusta sola** entre el mínimo y el máximo de esos valores. Sirve para ver la forma, no para leer cantidades.

Para guardar historial de verdad, usa Home Assistant: la interfaz y la integración de ESPHome conviven sin problema.

### Quitarlas o ponerlas

En el [[editor|Personalizar el dashboard]]:

- **Todas a la vez:** «Fondo con gráfica en sensores y números», en los ajustes generales.
- **Una sola:** «Fondo con gráfica», en la ficha de la entidad.

## Barra de métricas

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/es/top-bar.png" alt="Barra superior con señal Wi-Fi, tiempo activo, temperatura interna y botones" width="900">

La barra superior reúne el estado del propio dispositivo. Aparecen solos:

- Los sensores de **diagnóstico** de señal Wi-Fi, tiempo activo y temperatura.
- Los **botones** de reinicio y modo seguro, y los que tengan `entity_category: config`. Siempre piden confirmación.

Añade esto a tu YAML para tenerla completa:

```yaml
sensor:
  - platform: wifi_signal
    name: "Señal WiFi"
    update_interval: 60s
  - platform: uptime
    name: "Tiempo activo"
    update_interval: 60s
  - platform: internal_temperature
    name: "Temperatura interna"
    update_interval: 60s

safe_mode:

button:
  - platform: restart
    name: "Reiniciar"
  - platform: safe_mode
    name: "Modo seguro"
```

### Elegir qué aparece

En la ficha de cada sensor o botón del editor, **Barra superior** tiene tres posiciones: **Sí** lo muestra siempre, **Auto** aplica la regla de arriba y **No** lo quita. Sirve, por ejemplo, para subir la temperatura del salón o quitar un botón que no usas. La entidad conserva su tarjeta en el dashboard.

## Problemas habituales

- **La gráfica no aparece.** Hacen falta al menos dos valores. ESPHome solo envía un valor cuando el sensor publica, así que los de intervalo largo tardan en dibujarse.
- **El tiempo activo no sale en la barra.** Usa el sensor `uptime` normal, no el de `type: timestamp`, que es una fecha. También puedes ponerle «Sí» en el editor.
- **La señal Wi-Fi baja de unos -80 dBm.** La conexión será inestable. Ver [[Solución de problemas]].

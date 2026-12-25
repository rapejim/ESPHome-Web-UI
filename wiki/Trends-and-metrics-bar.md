🇪🇸 [[Versión en español|Tendencias y barra de métricas]]

# Trends and metrics bar

Two ways to see how the device is doing at a glance: the chart behind the cards and the metrics in the top bar.

## Trend charts

Sensor and number cards draw in the background how their value has changed.

- **It starts when you open the page.** The ESP keeps no history: the chart is built in your browser from the values that arrive, and is lost when you reload.
- **It shows the last 60 values received.** The time they cover depends on the sensor: one value every 5 seconds makes 5 minutes; one per minute makes an hour.
- **The scale adjusts itself** between the lowest and the highest of those values. It shows the shape, not exact amounts.

To keep real history, use Home Assistant: the interface and the ESPHome integration work side by side.

### Turning them off or on

In the [[editor|Customize the dashboard]]:

- **All at once:** "Chart background on sensors and numbers", in the general settings.
- **Just one:** "Chart background", in the entity's settings.

## Metrics bar

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/top-bar.png" alt="Top bar with Wi-Fi signal, uptime, internal temperature and buttons" width="900">

The top bar gathers the state of the device itself. These appear on their own:

- The **diagnostic** sensors for Wi-Fi signal, uptime and temperature.
- The restart and safe mode **buttons**, and those with `entity_category: config`. They always ask for confirmation.

Add this to your YAML to have them all:

```yaml
sensor:
  - platform: wifi_signal
    name: "WiFi signal"
    update_interval: 60s
  - platform: uptime
    name: "Uptime"
    update_interval: 60s
  - platform: internal_temperature
    name: "Internal temperature"
    update_interval: 60s

safe_mode:

button:
  - platform: restart
    name: "Restart"
  - platform: safe_mode
    name: "Safe mode"
```

### Choosing what appears

In the editor settings of each sensor or button, **Top bar** has three positions: **Yes** always shows it, **Auto** applies the rule above and **No** removes it. Use it, for example, to bring up the living room temperature or to remove a button you do not use. The entity keeps its card on the dashboard.

## Common problems

- **The chart does not appear.** It needs at least two values. ESPHome only sends a value when the sensor publishes, so sensors with a long interval take a while to draw it.
- **The uptime is not in the bar.** Use the normal `uptime` sensor, not the one with `type: timestamp`, which is a date. You can also set it to "Yes" in the editor.
- **The Wi-Fi signal is below about -80 dBm.** The connection will be unstable. See [[Troubleshooting]].

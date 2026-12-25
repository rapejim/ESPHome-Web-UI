🇪🇸 [[Versión en español|Tarjetas por tipo de entidad]]

# Cards by entity type

Every entity on your device is shown on a card that depends on its type. This page explains what each one shows, how to use it and what you can change from the YAML.

Two rules apply to all of them:

- **Only the controls the device advertises appear.** If one is missing, check that entity's YAML.
- **The name, icon and group come from the YAML** (`name`, `icon`, `device_class`, `entity_category`). The title, size and group can also be changed in the [[editor|Customize the dashboard]].

The pictures come from the demo device, whose entity names are in Spanish.

## Sensors and events

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/cards-sensors.png" alt="Temperature, humidity, motion and doorbell cards" width="900">

| Type | What it shows |
| --- | --- |
| `sensor` | The value with its unit and, in the background, its [[trend|Trends and metrics bar]]. Durations in seconds read as days, hours and minutes. |
| `text_sensor` | The text. If it is long, the card takes two columns. |
| `binary_sensor` | "Active" or "Inactive", with the card tinted while it is active. |
| `event` | The last event received since you opened the page, for example `single` on a doorbell. |

They are read-only. In the YAML, `device_class` picks the icon, and on doors, windows and garages the drawing changes when they open.

## Switches, buttons and updates

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/cards-switches.png" alt="Cards of two switches and a firmware update" width="900">

- **Switch (`switch`):** turned on and off from the corner of the card.
- **Button (`button`):** "Press" runs the action straight away. The restart and safe mode buttons, and those in the `config` category, also appear in the top bar, where they ask for confirmation.
- **Update (`update`):** shows the installed and the available version. "Install" asks for confirmation and is only enabled when there is a new version.

## Lights

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/cards-lights.png" alt="Cards of an RGB light that is on and a warm light that is off" width="900">

Depending on what the light supports, the card offers:

- RGB **Color**, and a **White channel** on RGBW strips.
- **Brightness**, as a percentage.
- Color **Temperature** in kelvin: warm on the left, cool on the right.
- **Effect**, with the ones you define in `effects:`.
- **Transition:** how long each change takes, from instant to 10 seconds.

The card takes the color of the light while it is on. A light that can only be turned on and off uses a small card. Moving a control while the light is off turns it on.

## Climate and fans

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/cards-climate.png" alt="Cards of a climate entity in heat mode and a three-speed fan" width="900">

**Climate (`climate`).** At the top, the current temperature, the mode and what the unit is doing. Below, the target temperature (or minimum and maximum, if it works with two) and the drop-downs for mode, fan, swing and preset. The color changes with the mode: heat, cool, auto…

In the YAML, the limits of the slider are those of `visual:` (`min_temperature`, `max_temperature` and `temperature_step`), and the options of each drop-down are the ones the unit supports (on the `template` platform, `supported_modes` and similar).

**Fan (`fan`).** On and off, speed (as many steps as `speed_count`) and oscillation.

## Covers and valves

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/cards-covers.png" alt="Cards of a cover with position and tilt and a valve with position" width="900">

- **Open, Stop and Close** are always there. "Stop" stands out while it moves.
- **Position** and **Tilt** appear if the device knows them (for example, with `has_position: true` on a `template` cover). 0 % is closed and 100 % is open.
- If the cover does not know its real state (`assumed_state: true`), the card says "(assumed state)" and keeps every button enabled.

The `device_class` picks the icon: shutter, garage, door…

## Numbers, options, texts and dates

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/cards-inputs.png" alt="Cards of numbers, a drop-down, a text, a date, a time and a date with time" width="900">

| Type | Control | From the YAML |
| --- | --- | --- |
| `number` | Slider or box | `mode: slider` or `mode: box`; limits with `min_value`, `max_value` and `step` |
| `select` | Drop-down | `options` |
| `text` | Text field | `min_length` and `max_length`; with `mode: password` the value is not shown |
| `date`, `time`, `datetime` | The browser's picker | `type` |

The date and time format of the pickers depends on the language of your browser.

## Locks, alarm and water heater

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/cards-security.png" alt="Alarm, water heater and lock cards" width="900">

- **Lock (`lock`):** "Lock" acts straight away; "Unlock" and "Open" ask for confirmation.
- **Alarm (`alarm_control_panel`):** disarm, or arm at home, away or at night. Type the code before pressing if your panel asks for it; it is cleared after every command.
- **Water heater (`water_heater`):** current temperature, target temperature and mode.

## Other types

ESPHome's `web_server` does not publish some types, such as `media_player` or `siren`, so no web interface can show them. If a type this interface does not know arrives, it appears on a read-only card.

## Available icons

The icons are flashed to the ESP, so the set is limited. With `icon: mdi:name` you can choose any of these:

`alert`, `battery`, `bell`, `calendar`, `clock`, `cloud`, `door`, `door-open`, `fan`, `fire`, `flash`, `garage`, `garage-open`, `gauge`, `heart`, `home`, `leaf`, `lightbulb`, `lock`, `lock-open`, `motion-sensor`, `power`, `power-plug`, `restart`, `shield`, `snowflake`, `target`, `thermometer`, `toggle-switch`, `tune`, `update`, `valve`, `volume-high`, `water`, `weather-night`, `weather-sunny`, `weather-windy`, `wifi`, `window-closed`, `window-open`, `window-shutter`.

With any other, the card uses the icon of its `device_class` or its type.

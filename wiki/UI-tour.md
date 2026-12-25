🇪🇸 [[Versión en español|Recorrido por la interfaz]]

# UI tour

A walk through each part of the screen. The screenshots use the project's demo device.

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/dashboard-desktop-dark.png" alt="The interface on a large monitor, dark theme" width="900">

## Header and top bar

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/top-bar.png" alt="Header with the device name and the top bar" width="900">

- **Device name and subtitle.** By default, the ESPHome name (`friendly_name`); you can change them in the [[editor|Customize the dashboard]].
- **Device metrics:** Wi-Fi signal, uptime, internal temperature… They appear on their own if the YAML has those sensors as diagnostic (see [[Add the UI to an existing device]]).
- **Device buttons:** restart and safe mode. They ask for confirmation first.
- **Interface controls**, together in a capsule and apart from what belongs to the device:
  - **Pencil:** enters the [[edit mode|Customize the dashboard]], to move and rename things right on the dashboard.
  - **Theme:** switches between automatic (follows the system), light and dark. The choice is saved in that browser, not on the ESP.
  - **Connection status:** "Connected" in green while data arrives from the ESP. If the connection drops, it says "Disconnected", the cards are dimmed and cannot be used until it comes back; the interface reconnects on its own.

## Group navigation

Entities are split into groups: "Sensors" (binary sensors included), "Controls", "Configuration" and "Diagnostic" (by their `entity_category`) and "Other entities". Groups you define in the YAML with `web_server` version 3, and those you create in the editor, are added to them.

- On laptops and monitors, groups are in a side bar on the left.
- On phones and tablets, they are tabs that scroll sideways below the header.

"All" shows every group; picking one shows only that group. The same navigation opens the **Log** and the **Settings** (the editor).

## Cards

Each entity is a card with its icon, name, state and controls.

- **Sizes:** the interface picks a size for each type (a sensor is small; a colour light or a climate entity, bigger). You can change it in the editor.
- **Colours by state:** an active card is tinted. A light takes its own colour, climate the colour of its mode (heat, cool…), and fans, covers and binary sensors have their own tone.
- **Background chart:** sensors and numbers draw their recent trend. It is built in the browser from the moment you open the page; the ESP keeps no history.
- **Only the controls that exist:** if the device does not announce a feature (for example, cover tilt), its control is not shown.
- **Sensitive actions:** unlocking or opening a lock, installing an update, restarting or entering safe mode ask for confirmation.

### How you know a command arrived

When you use a control, the card and the control show that the command is on its way. When the ESP answers, they briefly show success or, if it failed, an error. The state on the card is always the one reported by the device itself.

## Device log

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/log-mobile-dark.png" alt="Log open as a bottom sheet on a phone" width="320">

The ESP's messages arrive in real time, just like in the ESPHome log.

- Filter by level: **E** error, **W** warning, **I** info, **D** debug, **V** verbose.
- Show or hide the date and time of each line.
- **Pause** freezes the list (new messages are counted and appear when you resume); **Clear** empties it.
- It keeps at most the last 250 lines.
- On large monitors it is docked on the right; on smaller screens it sits at the bottom of the page, and on phones it opens as a bottom sheet.
- It needs `log: true` in `web_server`.

## Back to top

On long pages a floating button takes you back to the top. You can drag it to the left or right side of the screen, and it remembers where you left it.

## Footer

Shows the version of the interface installed on the ESP. Include it if you [report a bug](https://github.com/rapejim/ESPHome-Web-UI/issues).

## On every screen

| Phone | Tablet | Laptop |
| --- | --- | --- |
| <img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/dashboard-mobile-dark.png" alt="Phone" width="200"> | <img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/dashboard-tablet-light.png" alt="Tablet" width="280"> | <img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/dashboard-laptop-light.png" alt="Laptop" width="400"> |

The interface can also be installed as an app, with its own window and icon: [[Install as an app]].

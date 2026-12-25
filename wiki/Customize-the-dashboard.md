🇪🇸 [[Versión en español|Personalizar el dashboard]]

# Customize the dashboard

The interface works without any setup, but you can change names, groups, order and sizes from the browser, without touching the YAML or recompiling. Changes are saved in the ESP's memory.

There are two ways, and they share the same changes:

- **Edit mode:** move, hide and rename things right on the dashboard.
- **Settings editor:** every option in a form, including creating groups and resetting.

## Edit mode

Click the **pencil** in the top bar. An amber bar appears at the top and, while it is there, cards do not send commands: you can move them without switching anything by accident.

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/edit-mode.png" alt="Dashboard in edit mode, with the amber bar and the edit controls" width="720">

- **Move a card:** drag it by the four-arrow icon, with a finger too. You can take it to another group that accepts its type or, for a sensor or a button, to the top bar.
- **Hide or show a card:** click the eye next to the move icon. Hidden cards are shown dimmed and with a crossed-out eye, so you can bring them back.
- **Card options:** click the move icon, or right-click, to move it without dragging, change its group or size, and add it to or remove it from the top bar.
- **Move a group:** drag it by the three lines before its name, or use the up and down arrow keys.
- **Change a name:** click the pencil next to the name of a card, a group or the device, and confirm with ✔ or discard with ✖. Descriptions are edited the same way if they already exist; to add a new one, use Settings.
- **Restore a name:** if it was changed, an icon next to the pencil brings the original back.

On the amber bar:

- **Undo** reverts the changes one by one, from the last to the first.
- **Discard** reverts them all and leaves. If you changed nothing, the button says **Exit**.
- **Save** writes them to the ESP and leaves.

## Copy the name or the value

Outside the edit mode, right-click a card (or press and hold it on a phone) to copy its name or its value, or to enter the edit mode.

## Open the editor

Click **Settings** in the navigation, or **Configure dashboard** at the bottom of the page.

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/editor-general.png" alt="Editor with the general settings" width="720">

Everything you change shows up at once on the dashboard (preview), but nothing is saved until you click **Save changes**.

## General settings

- **Dashboard name** and **Subtitle:** the header title. Left empty, the device's ESPHome name is used. The name is also the app name if you install it.
- **Show new entities automatically:** when on, any entity you add to the YAML appears on its own. When off, only the ones you mark as visible are shown; handy if you only want a few.
- **Chart background on sensors and numbers:** turns the trend charts on or off on every card at once.

## Entities

Expand **Entities** to see one sheet per entity of the device.

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/editor-entities.png" alt="Entity sheets in the editor" width="720">

| Setting | What it does |
| --- | --- |
| **Show** | Shows or hides the card. Hiding it here does not remove it from Home Assistant. |
| **Title** | Changes the name shown on the card. Empty, it uses the YAML name. |
| **Subtitle** | A line of text below the name. |
| **Size** | Auto, 1×1, 2×1, 2×2 or 2×3 (grid columns × rows). |
| **Order** | A number to sort cards within their group: lower comes first. Empty, they go after. |
| **Chart background** | On sensors and numbers, turns that card's chart on or off. |
| **Top bar** | On device metrics and buttons: Yes, Auto or No to show them at the top. |
| **Group** | The group the card appears in, among those that accept its type. |

## Groups

Expand **Groups** to organise them:

<img src="https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/en/editor-groups.png" alt="Groups section of the editor" width="720">


- **Create:** type a name, tick which entity types it accepts (sensors, lights, switches…) and click **Add group**. Then assign entities to it from their sheets.
- **Rename** and **sort:** change each group's name or order number.
- **Delete:** its entities go back to their default group.
- **Accepted types:** tick or untick types to decide which entities can go in it.
- **Fixed groups:** "Configuration", "Diagnostic" and "Other entities" can be renamed and sorted, but not deleted.
- **YAML groups:** with `web_server` version 3, the groups in `sorting_groups` appear here with their name and order already filled in. You can rename them, reorder them and move any entity to them. Leaving a field empty goes back to the YAML value (see [[Add the UI to an existing device]]).

## Save, discard and reset

- **Save changes** writes them to the ESP. They survive restarts, power cuts and firmware updates, and they are the same from any browser or phone.
- **Discard** (or closing the editor without saving) goes back to what was last saved. In the edit mode, closing the editor discards nothing: you decide in the bar at the top.
- **Reset** removes every customization and goes back to the factory configuration: the one in the firmware, with the YAML groups and order if you have them. It asks for confirmation.

The light or dark theme and the position of the back-to-top button are not saved on the ESP but in each browser.

## Available space

The ESP sets aside 4 KB for customizations, enough to adjust 20 to 40 entities. The editor footer and the bar of the edit mode show the **Space used** as a percentage; the ⓘ button gives the exact bytes. Above the limit, you cannot save.

To free up space:

- Leave titles that match the YAML name, and fields you do not need, empty: only what you change takes space.
- Change names in the YAML (`name:`) instead of in the editor.
- To hide many entities, turn off "Show new entities automatically" and mark only the ones you want to see, if they are fewer.
- Use `internal: true` in the YAML for entities you do not want to see anywhere.

## Good to know

- What you save in the editor always takes priority over the YAML groups and order.
- Customizations are tied to each entity. If you change an entity's `name:` in the YAML, it loses its settings and appears as new.
- They are only erased if you click **Reset** or fully erase the ESP's flash memory (for example, with the erase option of a web installer).
- Without the `dashboard_storage` component (non-ESP32 boards, or a YAML without that line), the editor works as a preview but warns that nothing can be saved. See [[Troubleshooting]].

# Design system

[Español](sistema-diseno.md)

The UI is built from a few tokens and shared primitives. No domain or panel defines its own colours, buttons or sliders: anything new reuses the pieces in this guide. That keeps the UI consistent and the CSS within the ESP budget.

## Tokens (`web/styles/00-tokens.css`)

The only file with literal colours. Dark is the default theme and `[data-theme="light"]` overrides the palette. The app sets `data-theme` from the choice saved in the browser or from the system preference.

| Group | Tokens | Use |
| --- | --- | --- |
| Surfaces | `--bg`, `--sf`, `--sf-2`, `--sf-in`, `--sf-ov`, `--sf-inset`, `--btn` | Page, card, raised surface, fields, overlay panels, nested fields and secondary button |
| Borders | `--bd`, `--bd-2` | Soft border and control border |
| Text | `--fg` … `--fg-5` | From strongest to faintest |
| Accent | `--ac`, `--ac-2`, `--ac-bg`, `--on-ac` | Main action, links, selection |
| States | `--ok`, `--warn`, `--err` (and `-2`, `-bg`, `-bd` variants) | Connection, log levels, destructive actions |
| Tints | `--t-ac`, `--t-light`, `--t-fan`, `--t-cover`, `--t-alert`, `--t-heat`, `--t-cool`, `--t-auto`, `--t-dry` | Colour of an active tile, as `R G B` triplets for `rgb(var(--tint) / alpha)` |
| Radii | `--r-sm`, `--r-md`, `--r-lg`, `--r-xl`, `--r-pill` | Fields, controls, panels, tiles and pills |
| Type | `--font`, `--font-mono` | Text and log |

A test checks WCAG AA text contrast on the surfaces in both themes.

## Primitives (`web/styles/03-controls.css`, `web/src/controls.js`)

| Primitive | Class | Used in |
| --- | --- | --- |
| Button | `.button` + `primary` / `secondary` / `danger` | Tile, log and editor actions; `danger` for destructive ones (reset) |
| Switch | `.toggle` (44 px tall) | Main tile action |
| Small switch | `input[type=checkbox]` inside `.check` or `.editor-field` | Log and editor options |
| Slider | `.slider` / `.range` | Numbers, brightness, position, temperature |
| Drop-down | `.dd` (`option-control.js`) | Options with an icon |
| Three-position switch | `.tri` (`input type=range` from 0 to 2) | Editor “Barra superior”: Sí, Auto, No |
| Chips | `.chip`, `.editor-domain-chip`, `.log-level` | Multiple choice (group domains, log levels) or single choice with `radio` (an entity's group) |
| Edit control | `.edit-grip`, `.edit-eye`, `.edit-handle`, `.inline-tool` | Only in the edit mode, in the amber of its bar (`--warn`) |
| Context menu | `.context-menu` (`context-menu.js`) | Options of a tile or a top bar item, in sections (`menuSection()`) with a heading and a divider |
| Field | `.input`, `.field` | Text, numbers, dates |
| Pill | `.metric`, `.connection`, `.theme-toggle` | Top bar; the interface's own controls are grouped in `.app-actions` |

Touch targets are at least 44 px (narrower for the pencil, restore and the eye, which sit next to a text or another button), focus is visible and animations follow `prefers-reduced-motion`.

## Tiles (`web/src/tile.js`, `web/styles/02-tile.css`)

Anatomy: icon top left, main action top right, big value with a small unit, name, secondary state and a body with controls. Sensors and numbers also draw their trend in the background.

| Size | Columns × rows | Default use |
| --- | --- | --- |
| `1x1` | 1 × 1 | Sensors, switches, buttons |
| `2x1` | 2 × 1 (full row on phones) | Numbers, selects, locks, long texts, dates |
| `2x2` | 2 × 2 | Lights, climate, covers, alarm, water heater |
| `2x3` | 2 × 3 | Available in the editor |

The domain picks the size from its capabilities and the editor can change it per entity.

## Screen profiles

| Profile | Width | Layout |
| --- | --- | --- |
| Phone | < 600 px (test: 390 × 844) | 3 columns, group tabs on top, log as a bottom sheet |
| Tablet | 600–1023 px (test: 820 × 1180) | 4 columns, log as its own view |
| Laptop | 1024–1439 px (test: 1280 × 800) | Navigation side bar |
| Desktop | ≥ 1440 px (test: 1920 × 1080) | Automatic columns and the log docked on the right |

The reference screenshots of the four profiles are regenerated with `npm run test:visual:update`.

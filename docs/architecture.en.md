# Current ESPHome Web UI architecture

[Versión en español](arquitectura.md)

## Purpose and scope

This document describes the implemented architecture. It documents the current code, not a future design. The practical guide for adding a domain is [Adding a new domain](adding-domains.en.md).

## Constraints and decisions

- **Standalone runtime:** assets are served by the ESP32 itself. No CDN, external fonts, frameworks or third-party runtime requests.
- **Board independence:** the same frontend is used on classic ESP32, ESP32-C6 and other boards supported by ESPHome's web server.
- **ESPHome as backend:** reuse `web_server`, HTTP/REST and Server-Sent Events; do not implement a parallel server.
- **Local bundle:** ESPHome receives a single JavaScript file through `js_include` (served as `/0.js`). Source code is organized into modules and bundled during the build.
- **Local CSS:** custom styles are provided through `css_include`.
- **Delegated authentication:** HTTP Digest is configured in ESPHome. The frontend does not store credentials or implement authentication.
- **Identifiers:** use `name_id` and fall back to `id`.
- **No HTTPS:** use the UI on a trusted local network with authentication enabled.

## Implemented layers

### 1. Transport — `web/src/esphome-client.js`

`ESPHomeClient` maintains the `/events` stream through `EventSource`, parses `state`, `log` and `ping` events, manages heartbeat, and publishes connection, protocol errors and messages through listeners. It also exposes a generic HTTP request operation.

It knows nothing about application-specific REST routes, entities, cards or styles.

### 2. Adapter — `web/src/esphome-adapter.js`

`ESPHomeAdapter` encapsulates the REST operations used by the application:

- Read and save `/dashboard-config`, including expected HTTP status handling.
- Retrieve entity capabilities through `detail=all`.
- Deduplicate concurrent requests and cache capabilities per entity.
- Build routes and safely encode command identifiers/parameters.
- Abort pending requests and clear capabilities when closing or removing entities.

Components send commands with `context.command` and must not implement HTTP requests directly.

### 3. Entity registry — `web/src/entity-registry.js`

`ESPHomeEntityRegistry` normalizes SSE events and retains the latest known state for each entity. Each record contains its identifier, domain, name, state, attributes and timestamp. Partial updates merge new attributes with previously known ones.

The registry emits `added`, `updated`, `removed` and `cleared`; the application maps these changes to card lifecycle operations.

### 4. Domain components and registry — `web/src/component-registry.js`

Each supported domain provides `create`, `update` and `dispose`. `ESPHomeComponentRegistry` validates these methods and stores the domain/component mapping. The default implementation includes `sensor`, `text_sensor`, `binary_sensor`, `switch`, `button`, `light`, `fan`, `climate`, `cover`, `number` and `select`. Simple domains (`sensor`, `text_sensor`, `binary_sensor`, `switch`, `button`, `number`, `select` and the generic `*`) are descriptors in `domains.js` rendered by the declarative engine `entity-engine.js`; `light`, `fan`, `climate` and `cover` are composite with their own module. `*` renders domains without a descriptor as a read-only tile.

Without a saved configuration, ESPHome metadata places entities: `entity_category` `config` sends them to "Configuración" (order 30) and `diagnostic` to "Diagnóstico" (order 40), after "Sensores" (10) and "Controles" (20), `sorting_group` to a group of that name and `sorting_weight` sets the order. With `web_server` version 3, ESPHome sends on connection one `sorting_group` SSE event (`{name, sorting_weight}`) per YAML group; `esphome-client.js` emits it as `sortingGroup` and `poc-app.js` keeps the weights. `withSortingGroups()` resolves those groups (`esphomeGroups`): their order is their weight (50 by default) and competes with the interface's own groups; on equal orders `_sortChildren()` sorts by title. The editor shows that weight in the order field. The editor saves its changes in `sortingGroups` (title and order by group name). The NVS configuration always wins.

The context passed by the application to each component includes:

- `command(entityId, action, params)` to send actions.
- `api.executeCommand`, `api.getCapabilities` and `api.loadCapabilities`.
- Helpers to create and update the fallback card.

Components do not open SSE connections, build REST routes or depend on the board. Domains that need additional capabilities declare `loadDetails: true`; the application requests `detail=all` once when creating the card and merges the response into the registry.

#### Shared visual primitives

Shared modules decouple interaction patterns from domains:

- `dom.js`: `h(tag, props, ...children)` builds elements (text always becomes a text node, never HTML) and `svg(paths)` draws `currentColor` icons. No module uses `innerHTML`.
- `icons.js` and `icon-map.js`: SVG icon set (Material Design Icons names, ≤ 6.5 KB with the mapping) and icon choice from the `icon` attribute, `device_class`, state, mode and domain. `tile.js` redraws it only when it changes.
- `tile.js`: common anatomy. `createTile()` builds the head (icon top left, main action top right), the big value with a small unit, the name, the secondary state and the controls body; `setTile()` updates them, marks the tile active (`.on`, `--tint`) and sets its size in `data-size` (`1x1`, `2x1`, `2x2` or `2x3`, overridable per entity in the editor).
- Trend (`setTrend()` in `tile.js`): `sensor` and `number` tiles keep the last 60 samples on the card itself (at most one per second) and draw them as a background SVG sparkline. The samples are freed with the card or when the trend is turned off (global `sparklines` or per entity `spark: false`).
- `device-bar.js`: top bar with device metrics (diagnostic temperature, WiFi signal and uptime sensors) and device buttons (config category or `device_class: restart`), which always ask for confirmation. `isTopEntity()` in `dashboard-config.js` makes the default choice; the editor overrides it with `top`.
- `log-panel.js`: log panel with a one-line summary, level filters (`data-hide` attribute, no lines rebuilt), pause and a 250-line limit, which also applies to lines held while paused.
- `app-meta.js`: metadata to install the interface as an app, built in the browser: manifest as a `data:` URL with the device name, PNG icon drawn on a canvas from the `home` icon, `theme-color` following the theme and Apple tags. See [install-app.en.md](install-app.en.md).
- `to-top.js`: floating "back to top" button, shown after scrolling 600 px down; it can be dragged to the left or right edge and the side is kept in `localStorage`.
- `edit-mode.js`: edit mode of the dashboard and context menu of the tiles (see "Edit mode"). It uses `inline-text.js` (texts edited in place, with a pencil and restore), `context-menu.js` (accessible floating menu) and `clipboard.js` (copying, over HTTP too). `space-used.js` is the indicator of the space used, shared with the editor.
- `controls.js`: button, large toggle (`role="switch"`), slider with value/min/max bubbles, number field and numeric helpers.
- `draft.js`: per-tile timers (`later`) and drafts (`hold`/`pick`) that keep what the user just sent on screen until the device confirms it.
- `option-control.js`: accessible drop-down selector with chips.

Sharing a primitive does not mean sharing domain semantics: each component retains its own actions, capabilities, structure, drafts and update rules.

### 5. Application and lifecycle — `web/src/poc-app.js`

`ESPHomeWebUI` (the `esp-app` custom element) composes the dashboard and connects the layers above. It maintains one card per entity identifier and moves it between groups without recreating it when its configuration changes.

- When a visible entity arrives, it creates a card through the registered component.
- On SSE or capability updates, it calls `update` on the same instance.
- When an entity is hidden or removed, it calls `dispose`, releases capabilities and removes the card.
- When disconnected from the DOM, it removes cards, unsubscribes listeners and closes the adapter; on reconnect, it recreates cards from the retained registry.

**Adaptive layout.** The shell holds a header, navigation (`.nav`), content (groups, feedback and editor), the log and a footer. `01-base.css` places them by width, without JavaScript:

| Width | Navigation | Grid | Log |
| --- | --- | --- | --- |
| < 600 px | scrollable tabs on top | 3 columns; wide tiles take the row | at the end |
| 600–1023 px | scrollable tabs | 4 columns | at the end |
| 1024–1439 px | side bar | 4 columns | at the end |
| ≥ 1440 px | side bar | 150 px `auto-fill` (6–8 columns) | docked on the right |

Navigation is the only layout JS. `_setView()` takes `all`, `g:<group>`, `logs` or `editor`, writes `data-view` on `.shell` and marks groups out of view with `.off`; CSS hides the rest. Collapsed, the log shows its latest message on one line. `#device-actions` is reserved for device actions.

Declarative configuration and the visual editor live in `dashboard-config.js` and `dashboard-editor.js`. Persisted settings are stored in NVS through the `/dashboard-config` endpoint.

### Edit mode — `web/src/edit-mode.js`

Moves, hides, resizes and renames on the dashboard itself. It keeps no configuration of its own: every change is applied with `_previewDashboardConfig()`, the same draft the editor uses, and saved with `_saveDashboardConfig()` in a single write.

- After drawing each tile, group or header, the application calls `decorateTile()`, `decorateGroup()` or `decorateHeader()`, which add or remove the edit controls. The children of the tile are `inert`, so they send no commands.
- Dragging uses pointer events listened to on `document`: moving the element in the DOM would cancel `setPointerCapture`. While it lasts (`dragging`), `_renderEntity()` updates values but does not reposition anything.
- The order is saved only up to the last tile that needs one. Tiles without an order follow the one in which the device sent them.
- "Undo" keeps the draft before each change since the mode was entered. `sync()` detects the changes made in the editor: a run of them counts as one step. Closing the editor does not drop the draft while the mode is on.
- Safari on iOS sends no `contextmenu`: a long press opens the menu. `navigator.clipboard` only exists over HTTPS or on localhost; over HTTP, `execCommand("copy")` is used.

### 6. Presentation — `web/styles/`

Styles are written in `web/styles/*.css` and the build concatenates them by file name into `web/poc.css` (readable, generated) and `web/dist/ui.min.css`. The numeric prefix sets the cascade order: `00-tokens.css` defines the design variables (colors, radii, fonts and tints) for the dark and light themes (`html[data-theme="light"]`); the following files contain base, layout, shared controls and domains; `13-theme-tints.css` applies each domain or state tint to active cards through `--tint`.

No literal colors are written outside `00-tokens.css`. `web/src/theme-control.js` resolves the theme (automatic, light or dark), stores it in `localStorage` and applies it through `data-theme`. Presentation must not introduce external dependencies.

## Bundle and load order

`web/src/` contains ES modules. `scripts/build.js` bundles them with esbuild from `web/src/poc-app.js` into a single scope (IIFE), following the `import` statements, and injects the version from `package.json`. It generates `web/poc.js` (readable, in Spanish) and one minified bundle per language, `web/dist/ui.min.es.js` and `web/dist/ui.min.en.js`. Modules take their texts from `web/src/i18n/index.js` (`import * as T`), which re-exports `es.js`; for each language an esbuild plugin points it at that catalog and writes plain texts in place as literals, so each bundle holds a single language and pays no variable per text. Functions (texts with values), lists and maps are shared. To add a language, copy `en.js` with the same names and add it to `LANGUAGES` in `scripts/build.js` and to `size-budget.json`. Load order follows the dependencies rather than a manual list, and no module publishes anything on `globalThis`: only the `esp-app` and `dashboard-editor` custom elements are registered.

From `web/styles/`, the build also generates `web/poc.css` and `web/dist/ui.min.css`. The `web/dist/` files are the ones the examples embed through `js_include` and `css_include`. `ESPHomeWebUI.Adapter` and `ESPHomeWebUI.createComponentRegistry` are static substitution points used by the integration tests.

Do not edit `web/poc.js`, `web/poc.css` or `web/dist/` directly. Run `npm run build` and verify the result with `npm run build:check`. `npm run size:check` compares the embedded files against `size-budget.json`.

## Tests and validation

- `npm test`: JavaScript unit and integration tests.
- `npm run build`: generate the bundle.
- `npm run build:check`: verify that the bundle and the minified files exactly match their sources.
- `npm run size:check`: check the size budget of the embedded files.
- `npm run dev`: local preview with a simulated ESPHome device (`scripts/dev-server.js`).
- `npm run test:visual`: visual tests on mobile, tablet, laptop and desktop, in light and dark color schemes.
- `node --check web/poc.js`: check bundle syntax.
- CI validates ESPHome configuration and compiles the ESP32 and ESP32-C6 examples.
- Simulated DOM tests verify composition and lifecycle, but do not replace real-browser tests or physical validation when a feature depends on actual ESPHome behavior.

The [Adding a new domain](adding-domains.en.md) guide contains the detailed procedure and checklist.

## Security and limits

- Enable web server authentication and use a trusted network; HTTPS is not provided.
- Never execute received content as HTML. Treat states, names, attributes and logs as untrusted data and render them as text.
- Avoid unnecessary dependencies and buffers: the device has limited memory.
- Domain and capability support depends on what ESPHome advertises for each entity; do not assume every platform in a domain exposes the same features.

## Dashboard configuration and persistence

Declarative configuration is defined in `web/src/dashboard-config.js`. Each entity can be configured by its normalized identifier with visibility, label, description, group and order. Groups define title, domains, layout and order.

The editor allows these settings to be changed in the browser. Custom configuration is stored as JSON through `/dashboard-config`; the body is limited to 4096 bytes (`MAX_CONFIG_SIZE` in the component and `CONFIG_LIMIT` in `dashboard-config.js`, which must match). The endpoint uses ESPHome's HTTP server and authentication/origin middleware. No additional HTTP server or filesystem is added.

The `dashboard_storage` component (ESP32 only) keeps the configuration in its own NVS namespace (`dashboard_ui`, key `config`) with the exact JSON size and does not hold it in RAM:
- `GET` reads the blob from NVS, sends it and frees the memory. While nothing is saved it answers `200` with `{}`.
- `POST` allocates a buffer the size of the body only for the duration of the request, validates it (JSON object and length) and writes it with `nvs_set_blob`. It answers 202 when saved, 204 when unchanged, 400 when invalid and 500 when the write fails.
- The ESP-IDF web server runs `handleBody` and `handleRequest` of one request back to back on its own task, so no state is shared with the main loop.
- If `GET /dashboard-config` answers `404`, or the connection closes without a reply while the event stream is up (after one retry), the firmware lacks the component (left out of the YAML, or the board is not an ESP32). That is what the `web_server` itself does with an unknown path: recent versions or `captive_portal` answer `404`, others close the connection. The UI then opens the editor in preview only, with a notice and “Save changes” and “Reset” disabled. `npm run dev -- --no-storage` simulates this case.
- Save failures show distinct messages: offline, `400` (invalid or over 4 KB), `500` (memory write error) and `404` (component missing).
- The configuration saved by versions up to 0.36.0 (a 768-byte ESPHome preference) is not migrated: the project had not been distributed yet.

Changes to groups that are not in `groups` are saved in `sortingGroups` (title and order): the YAML ones by name and the fixed ones with `#` and their id (`#config`, `#diagnostic`, `#other`).

Entity settings are saved with one-letter keys (`v` visible, `l` title, `d` subtitle, `s` size, `g` group, `o` order, `p` chart background, `t` top bar), which `mergeDashboardConfig` turns into the long names used in memory. `npm run test:native` compiles the component on the host against a simulated NVS and web server (`tests/native/`) and tests reading, saving and limits.

## Out of current scope

- Domain-specific implementation for every ESPHome domain and every platform capability.
- HTTPS and custom authentication.
- Home Assistant as a backend.

# Current ESPHome Web UI frontend architecture

[Versión en español](arquitectura.md)

## Purpose

Describe the architecture already implemented by the PoC and the constraints that must remain in place as it evolves into a reusable library.

## Constraints and decisions

1. **Standalone runtime:** all required assets are served by the ESP32 itself. No CDN, external fonts, frameworks or third-party runtime requests.
2. **Board independence:** the same frontend must work on classic ESP32, ESP32-C6 and other boards supported by ESPHome's web server.
3. **ESPHome as backend:** reuse `web_server` and its HTTP, REST and SSE interfaces; do not implement a parallel server.
4. **Local bundle:** ESPHome accepts one `js_include` file, served as `/0.js`. Source code may be organized into modules, but it will be bundled during development into one local file. No remote imports.
5. **Local styles:** keep custom CSS through `css_include`, without external stylesheets.
6. **Delegated authentication:** HTTP Digest authentication is configured in ESPHome. The frontend will not store credentials or implement its own authentication.
7. **Identifier compatibility:** use `name_id` and fall back to `id`, as in the validated PoC.

## Implemented layers

### 1. ESPHome transport

The only layer responsible for maintaining the event stream and exposing generic HTTP requests:

- Subscribe to `/events` through `EventSource`.
- Parse `state`, `log` and `ping` events.
- Manage reconnection and heartbeat.
- Expose events and a generic HTTP request operation, without knowing application REST resources.

It must not know about cards, controls, text, styling or dashboard-specific routes.

### 2. ESPHome adapter

This layer translates ESPHome's native HTTP/REST API into stable operations for the application:

- Read and save `/dashboard-config`, including `404`, `202` and `204` handling.
- Retrieve entity capabilities through `detail=all`, deduplicate concurrent requests and cache them per entity.
- Build command routes and safely encode entity identifiers and parameters.
- Normalize HTTP results and errors so the application does not handle raw `fetch` responses.
- Abort pending requests and clear capabilities when the connection closes or an entity is removed.

`web/src/esphome-adapter.js` implements `ESPHomeAdapter`. Its `componentApi` exposes `executeCommand`, `getCapabilities` and `loadCapabilities`. Digest authentication remains delegated to ESPHome's web server; no credentials are stored and no server or runtime dependency is added.

### 3. Entity registry and model

Keep the latest known entity state and normalize ESPHome identifiers.

Each entity should be identified by domain and ESPHome identifier, retaining its display name, state and available attributes. The registry notifies components about new entities and updates.

The registry is implemented in `web/src/entity-registry.js`; it normalizes `name_id` with an `id` fallback, retains state and attributes, and notifies subscribers about additions and updates.

### 4. Visual components

Independent components per entity type, sharing an update and lifecycle contract.

Domains with dedicated presentation: `sensor`, `text_sensor` and `binary_sensor` (read-only); `switch`, `button`, `light`, `fan`, `climate`, `number`, `select` and `cover` (controls). Domains not yet supported use a fallback card with basic state and attributes.

Components must not open SSE connections or construct HTTP routes. They receive a shared context with `command` and `api`; the latter exposes `executeCommand`, `getCapabilities` and `loadCapabilities`. The adapter resolves REST operations and retains the retrieved capabilities.

Shared visual controls live in modules independent from entity domains. `web/src/range-control.js` centralizes progress calculation, value presentation and slider visual synchronization; `fan`, `cover`, `climate` and `number` reuse it without sharing capability or command logic. `web/src/option-control.js` renders options as accessible buttons with `aria-pressed` state; `climate` and `select` share it while retaining their own icons, labels and actions. Domain components retain their specific markup and styling, as well as their draft, debounce and update rules.

### 5. Application and presentation

The application composes the header, connection status, entity groups, feedback and log viewer. Theme and responsive design remain in CSS and visual tokens, separate from transport logic. `web/poc.css` keeps one shared slider skin (`.range-slider`) and shared card, option and field styles; domain rules add only the geometry or details they actually need. The 799, 640, 520 and 380 px breakpoints, together with the reduced-motion exception for an active fan, are part of the validated visual contract.

The current PoC remains the reference demo during the transition.

## Configuration

An installation configuration should progressively declare:

- Device title and description.
- Visible entities and ordering.
- Custom labels and descriptions.
- Groups/sections and visual options.

Not every device entity should be assumed visible. Automatic discovery may help, but final selection must be configurable.

## Target code structure

The current structure separates:

- ESPHome client source.
- Entity registry/model.
- Components by domain.
- Application/demo.
- CSS and visual assets.
- Generated bundle consumed by `js_include`.

Generated files must be reproducible from source through a documented command. CI will verify that the bundle is up to date.

## Testing and quality

- Unit tests for the client, event normalization and entity registry.
- Syntax and bundle checks in CI.
- ESPHome validation and compilation for both examples.
- Physical ESP32-C6 Mini testing before considering features that depend on actual web server behavior stable.

## Security and known limits

- Always enable web server authentication and use a trusted network; the PoC does not provide HTTPS.
- Do not import third-party code or execute received content as HTML.
- Treat logs and states as untrusted text.
- Bound browser memory used by logs and histories.
- Account for the ESP32's limited memory when considering entity counts and simultaneous clients.

## Dashboard configuration persistence

Custom dashboard configuration is stored as bounded JSON in ESP32 preferences. The `/dashboard-config` endpoint is registered on ESPHome's shared HTTP server and uses its authentication and origin middleware. Request bodies are limited to 768 bytes; no filesystem or second HTTP server is added. Writes run on ESPHome's main loop and are skipped when the configuration is unchanged.

## Out of immediate scope

- Full support for every ESPHome domain.
- Advanced visual editing (for example, drag-and-drop rearrangement).
- Home Assistant as a backend.
- First stable release and license selection.

## Dashboard configuration

The declarative configuration lives in `web/src/dashboard-config.js` and is bundled locally. Each entity can be configured by its normalized identifier (`name_id`, falling back to `id`) with `visible`, `label`, `description`, `group` and `order`. Groups declare their title, domains, grid type and order. Set `showUnconfiguredEntities: false` to enable explicit selection. The header reads the device name from `title` in ESPHome's initial SSE `ping` event, populated from `friendly_name` or the node name; `deviceName` can override it.

## Current status and next phase

Functional phases 1–14 are implemented, including `text_sensor`. The current audit and consolidation does not add more domains. The next phase should define public API, lifecycle, packaging and compatibility before separating the PoC from a reusable library. The accumulated CSS also deserves an independent visual review, with responsive checks to prevent regressions.

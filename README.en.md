# ESPHome Web UI

A reusable, self-hosted web interface for ESPHome devices.

The project aims to replace the native ESPHome web interface with a custom responsive UI for phones, tablets and desktops, served directly from the ESP32. Runtime assets are hosted on the device itself: no CDN, external fonts, JavaScript frameworks or internet connection are required.

[Versión en español](README.md)

## Goals

- Support common ESPHome entities: sensors, switches, lights, fans, climate and more.
- Adapt to phones, tablets and desktops.
- Keep the UI independent from hardware and entity configuration.
- Use native HTML, CSS and JavaScript with a small runtime footprint.
- Reuse ESPHome's HTTP, REST and Server-Sent Events APIs whenever practical.

## Project status

The proof of concept has been validated on ESP32-C6 Mini hardware. Readings, controls, the log viewer and disconnect/recovery behavior have been tested.

- Phase 1: repository scaffolding and CI.
- Phase 2: ESP32 PoC using ESPHome's built-in web server, local JavaScript and local CSS.
- Phase 3: ESP32-C6 Mini example and functional hardware validation.
- Phase 4: reusable frontend architecture and independent SSE/REST client.
- Phase 5: normalized entity registry.
- Phase 6: generic sensor and binary sensor components, with a visible UI version.
- Phase 7: generic `switch`, `button` and `light` components.
- Phase 8: declarative dashboard configuration and NVS persistence.
- Phase 9: browser-based visual dashboard editor, without rebuilding or reflashing.
- Phase 10: generic fan (`fan`) components.
- Phase 11: generic climate (`climate`) component with controls adapted to each entity's advertised capabilities.
- Phase 12: generic `number` and `select` components, adapting controls to their advertised limits and options.
- Phase 13: generic `cover` component with open, close, stop, position and tilt controls based on advertised capabilities.
- Phase 14: read-only `text_sensor` component, integrated into the readings group.
- Phase 15: `lock` component with detailed states and lock, unlock and open actions.

See the [current architecture](docs/architecture.en.md) for the implemented layers, responsibilities and current decisions.

## Proof of concept

Two board configurations are currently available, both sharing the same frontend:

- Classic ESP32 DevKit: [examples/esp32-basic.yaml](examples/esp32-basic.yaml)
- ESP32-C6 Mini: [examples/esp32-c6-mini.yaml](examples/esp32-c6-mini.yaml)
- Setup and flashing instructions: [examples/README.en.md](examples/README.en.md)
- JavaScript module: [web/poc.js](web/poc.js)
- Stylesheet: [web/poc.css](web/poc.css)

The UI automatically displays `sensor`, `text_sensor`, `binary_sensor`, `switch`, `button`, `light`, `fan`, `climate`, `number`, `select`, `cover` and `lock` entities received from ESPHome. It uses ESPHome's `/events` SSE stream for state updates and log messages, and its REST endpoints to send commands. For climate entities, it requests `detail=all` to discover supported modes, temperature ranges, fan settings, swing modes and presets, showing only controls advertised by the device.

## Dashboard configuration

The dashboard includes a visual editor available from “Configure dashboard”. It can change the device name and subtitle, automatic discovery visibility, entity visibility, labels, descriptions, groups and ordering, create groups with selected domains, rename, reorder and delete them, and reassign their entities. It can also restore factory defaults by saving an empty configuration (`{}`). Changes are saved through `POST /dashboard-config` into ESP32 NVS preferences and survive reboots. The current storage limit is 768 bytes; the editor displays the serialized size before saving. Firmware defaults remain available in `web/src/dashboard-config.js`.

## Versioning

The version is maintained in `package.json` using Semantic Versioning and injected into the UI footer by the build process.

## Development principles

- Do not modify `main` directly; submit changes through pull requests.
- Keep commits small and focused, then batch them before pushing to GitHub.
- Avoid runtime dependencies and external network requests.
- Validate ESPHome configurations and compile firmware in GitHub Actions whenever examples are present.
- Automated checks run on PRs; `workflow_dispatch` is available for manual runs.

## Documentation languages

Spanish is the project's primary language. English documents are maintained in separate files using the `.en.md` suffix, with links between both versions.

## License

To be decided before the first public release.

# Adding a new domain

[Versión en español](adding-domains.md)

This guide describes how to add a domain to the existing UI without introducing connections, REST routes or global state inside the visual component. It reflects the current implementation; if a future change modifies these contracts, update this guide and its tests together.

## Before you start

1. Check whether an existing component or shared visual primitive already covers the behavior. Avoid duplicating extracted controls.
2. Consult ESPHome documentation for the domain: SSE events, the `detail=all` response when applicable, and supported REST actions.
3. Identify which attributes are always present, which are optional, and which capabilities must be queried. Do not assume every platform in a domain exposes the same features.
4. Keep the component independent of the board and specific ESPHome platform.

## Component contract

The `ESPHomeComponentRegistry` requires three methods:

| Method | Responsibility |
| --- | --- |
| `create(entity, context)` | Create and return the card DOM node for the first update |
| `update(instance, entity, context)` | Update the existing card without recreating it |
| `dispose(instance, context)` | Release component-owned resources before the card is removed |

The component must implement the same contract for all three operations. `instance` is the value returned by `create` (normally a DOM element). Subsequent updates reuse that instance.

The application-provided context contains:

- `context.command(entityId, action, params)`: sends an action through the application and adapter.

For domain controls, normally use `context.command`, the entry point used by current components. Do not build URLs, call `fetch`, or open an `EventSource` from a component.

### Additional capabilities

Set `loadDetails: true` only when the component needs to request `detail=all`. The application makes that request once when creating the card and merges the response into the entity registry; subsequent updates arrive through the same `update` method.

The request may fail or return late. The component must tolerate missing, partial or unknown capabilities and keep a valid presentation. Do not start repeated requests from `update`.

## Simple domains: a descriptor

If the domain fits one of the controls of the declarative engine (`web/src/entity-engine.js`), it needs no module of its own: add its descriptor to `DOMAINS` in `web/src/domains.js` and the registry turns it into a tile.

| `control` | UI | REST action |
| --- | --- | --- |
| `readonly` (default) | the tile only | — |
| `toggle` | switch in the head | `turn_on` / `turn_off` |
| `momentary` | button in the head (`label`, default `T.press`, "Press") | `action`, default `press` |
| `range` | slider, or a number box without a range or with `range.box` | `set?<rangeParam>=`, default `value` (clamped to the range) |
| `options` | drop-down | `set?<optionParam>=`, default `option` (advertised options only) |
| `actions` | button row `actions: [[action, label]]`; `confirm` lists the ones that ask for confirmation and `code` adds a code field | `<action>[?code=]` |
| `input` | `input` field: `text`, `date`, `time` or `datetime-local` | `set?value=` in ESPHome format (`HH:MM:SS`, `YYYY-MM-DD HH:MM:SS`) |

`control` can be a list (`["actions", "range"]` in `valve`). `range` accepts `rangeParam` and `rangeLabel`; `options`, `optionParam`, `optionLabel` and `decorate`; `momentary`, `label`, `action` and `confirm`.

```js
my_domain: { kind: "my-domain", control: "toggle", read(e) {
  const active = onOff(e.state);
  return { name: e.name, active, state: active ? "Open" : "Closed", size: "1x1" };
} },
```

`read(entity)` returns what the tile shows (`name`, `value`, `unit`, `state`, `active`, `size`) and the control data: `range: { value, min, max, step, unit, box, format }`, `options` and `selected`, `disabled` (disabled actions) and `primary`, or `input: { value, min, max, pattern, password }`. `range`, `options` and `input` controls (and `details: true`) load `detail=all` and keep drafts safe from SSE updates. Test the descriptor in `tests/domains.test.js`.

## Composite domains: implementation procedure

Domains with several controls (`light`, `fan`, `climate`, `cover`) have their own module, built with the same primitives.

### 1. Create the module

Add `web/src/<domain>-component.js` as an **ES module**:

- Import shared primitives with `import { … } from "./<module>.js"`, only with the names you use (so the bundle can drop unused code and shorten names).
- Export the public functions with `export { … }`. Do not publish anything on `globalThis`.
- Do not use dynamic imports or external runtime dependencies.
- Node tests load the module with `require()` (`web/src/package.json` declares `"type": "module"`).

### 2. Implement presentation, creation and updates

Separate attribute interpretation from DOM manipulation when it improves clarity. Normalize values defensively and build the tile with `createTile()`/`setTile()` (`tile.js`), `h()` (`dom.js`) and the primitives in `controls.js` and `option-control.js`; never use `innerHTML`. Pick the default size (`size` in `setTile`) from the capabilities.

The `create` function should build the structure once, attach listeners and return the card. `update` should update text, state, capabilities and controls without duplicating listeners or unnecessarily replacing elements the user may be editing. Use `later()`, `hold()` and `pick()` from `draft.js` for debouncing and drafts, so SSE updates do not overwrite an in-progress edit.

Actions must use ESPHome-documented REST action names and parameters. Do not send parameters the entity does not support.

### 3. Manage resources

If the component creates timers, intervals, observers or external listeners, release them in `dispose`. The shared `disposeComponentCard` helper cancels the timers created with `later()` and removes the node, but it does not replace cleanup of external resources or component-owned subscriptions.

Do not keep global references to cards or entities. After an entity is removed or `esp-app` disconnects, the component must not continue background work.

### 4. Register the domain

In `web/src/component-registry.js`, import the component functions and add the domain to `DEFAULT_CARDS` as `[create, update, loadDetails]`:

```js
my_domain: [createMyDomainCard, updateMyDomainCard, true],
```

The third item is optional and enables detail loading. Omit it when `detail=all` is not required.

The registry supports a `*` component as fallback for domains without a dedicated implementation. Do not replace or alter this behavior when adding a domain.

### Icons

Every tile shows an SVG icon from `web/src/icons.js` (24×24 paths drawn with `currentColor`; names follow Material Design Icons). `web/src/icon-map.js` picks it, from the most to the least specific: the ESPHome `icon` attribute (`mdi:<name>`) when the drawing is in the set, the `device_class` (with an "open" variant for doors, windows, garages and locks), the climate mode, the domain and finally a generic icon. A new domain only needs an entry in `DOMAINS`.

To add an icon, draw it in `icons.js` and add its name to the mapping (`DOMAINS`, a `device_class` list in `CLASSES`, `OPTIONS` or `ALIASES`). The set and its mapping must stay within 6.5 KB minified; `tests/icons.test.js` checks it in CI.

### 5. Integrate the bundle

There is nothing to change in `scripts/build.js`: esbuild bundles from `web/src/poc-app.js` following the `import` statements, so it is enough for the registry to import the component. The build generates `web/poc.js` and `web/dist/ui.min.{es,en}.js`; do not edit those files by hand. Visible texts (default name, states, control labels) are not written in the module: add them with the same name to `web/src/i18n/es.js` and `en.js` and use them as `T.name`; `tests/i18n.test.js` fails if any is left outside. If styles are needed, add them under `web/styles/` using only the variables from `00-tokens.css` (no literal colors) and keep domain-specific styles narrowly scoped. If the domain has its own color, add a `--t-*` tint to the tokens and assign it in `02-tile.css`.

## Tests

Add tests in `tests/<domain>-component.test.js`:

- Presentation of valid, missing, partial and malformed states/attributes.
- Optional capability detection and fallback when capabilities are unavailable.
- Card creation and repeated updates on the same instance.
- Correct actions, including expected method/action/parameters.
- SSE updates while the user is editing a control, where applicable.
- Cleanup of timers, listeners and other resources in `dispose`.
- API exports as an ES module (loaded with `require()` in tests).
- Integration with the registry and mocked adapter where required.

If behavior affects composition or lifecycle, also extend `tests/dashboard-integration.test.js`. Do not test isolated functions only: cover at least one complete create, update and remove path.

## Simulated device

Add an entity of the new domain to `tests/fixtures/demo-device.js` (and its `detail=all` capabilities if it uses them) to see it with `npm run dev`. Then regenerate the screenshots with `npm run test:visual:update` and review the differences.

## Local verification

From the repository root:

```bash
npm ci
npm test
npm run build
npm run build:check
npm run size:check
node --check web/poc.js
esphome config examples/esp32-basic.yaml
esphome config examples/esp32-c6-mini.yaml
esphome compile examples/esp32-basic.yaml
esphome compile examples/esp32-c6-mini.yaml
```

Run `npm run build` after changing source files or the version and confirm `npm run build:check` reports no differences. CI must validate both examples and compile both firmwares. Review every job and its logs, not just the Actions summary.

Simulated DOM tests do not replace a real-browser check. If behavior depends on events, focus, CSS, SSE or ESPHome server REST behavior, add manual browser and hardware checks before merging the PR.

## Pull request and documentation

- Work on a branch and link the corresponding issue with `Closes #N`.
- Describe affected domains and scenarios, executed tests and any limitation not physically validated.
- Update the Spanish documentation and its English equivalent.
- Do not commit directly to `main`; integration follows review and validation.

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
- `context.api.executeCommand(entityId, action, params)`: adapter command API.
- `context.api.getCapabilities(entityId)`: returns cached capabilities or `null`.
- `context.api.loadCapabilities(entityId)`: requests `detail=all` and deduplicates concurrent requests.
- `context.createFallbackCard(entity)` and `context.updateFallbackCard(card, entity)`: generic-card helpers, if needed.

For domain controls, normally use `context.command`, the entry point used by current components. Do not build URLs, call `fetch`, or open an `EventSource` from a component.

### Additional capabilities

Set `loadDetails: true` only when the component needs to request `detail=all`. The application makes that request once when creating the card and merges the response into the entity registry; subsequent updates arrive through the same `update` method.

The request may fail or return late. The component must tolerate missing, partial or unknown capabilities and keep a valid presentation. Do not start repeated requests from `update`.

## Implementation procedure

### 1. Create the module

Add `web/src/<domain>-component.js`. Follow the existing UMD pattern so it can be used both from Node tests and from the browser bundle:

- Export the public functions through `module.exports` when available.
- Expose the same API on `globalThis` for the browser.
- Do not use dynamic imports or external runtime dependencies.
- Resolve shared primitives from the browser global or through `require` in Node.

### 2. Implement presentation, creation and updates

Separate attribute interpretation from DOM manipulation when it improves clarity. Normalize values defensively and never turn untrusted values into HTML: use `textContent`, DOM properties and attributes.

The `create` function should build the structure once, attach listeners and return the card. `update` should update text, state, capabilities and controls without duplicating listeners or unnecessarily replacing elements the user may be editing. Preserve draft/debounce patterns where needed so SSE updates do not overwrite an in-progress edit.

Actions must use ESPHome-documented REST action names and parameters. Do not send parameters the entity does not support.

### 3. Manage resources

If the component creates timers, intervals, observers or external listeners, release them in `dispose`. The shared `disposeComponentCard` helper cancels card properties whose names contain `timer` and removes the node, but it does not replace cleanup of external resources or component-owned subscriptions.

Do not keep global references to cards or entities. After an entity is removed or `esp-app` disconnects, the component must not continue background work.

### 4. Register the domain

In `web/src/component-registry.js`, add the domain to `createDefaultESPHomeComponentRegistry()`. The local `adapt` helper connects the component functions to the registry contract:

```js
my_domain: adapt(createMyDomainCard, updateMyDomainCard, true),
```

The third argument is optional and enables detail loading. Omit it (or use `false`) when `detail=all` is not required.

The registry supports a `*` component as fallback for domains without a dedicated implementation. Do not replace or alter this behavior when adding a domain.

### 5. Integrate the bundle

In `scripts/build.js`, add the new module to `sourceFiles`. Ordering matters:

- Shared modules must appear before the components that consume them.
- Domain components must appear before `component-registry.js`.
- `component-registry.js` and its dependencies must precede `poc-app.js`.

The source list generates `web/poc.js`; do not edit the bundle manually. If styles are needed, add them under `web/styles/` using only the variables from `00-tokens.css` (no literal colors) and keep domain-specific styles narrowly scoped. If the domain has its own color, add a `--t-*` tint to the tokens and assign it in `13-theme-tints.css`.

## Tests

Add tests in `tests/<domain>-component.test.js`:

- Presentation of valid, missing, partial and malformed states/attributes.
- Optional capability detection and fallback when capabilities are unavailable.
- Card creation and repeated updates on the same instance.
- Correct actions, including expected method/action/parameters.
- SSE updates while the user is editing a control, where applicable.
- Cleanup of timers, listeners and other resources in `dispose`.
- API exports in both Node and the browser global.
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

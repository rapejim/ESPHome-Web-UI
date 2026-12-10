"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { getCoverPresentation, buildCoverCommandParams, updateCoverCard } = require("../web/src/cover-component.js");

test("cover detects real position, tilt and movement capabilities", () => {
  const view = getCoverPresentation({ name: "Persiana", state: "OPEN", attributes: { position: 0.6, tilt: 0.25, current_operation: "OPENING" } });
  assert.equal(view.name, "Persiana");
  assert.equal(view.supportsPosition, true);
  assert.equal(view.supportsTilt, true);
  assert.equal(view.position, 0.6);
  assert.equal(view.tilt, 0.25);
  assert.equal(view.isMoving, true);
  assert.equal(view.status, "Abriendo");
});

test("binary cover uses value only as a state fallback and never as a position capability", () => {
  const open = getCoverPresentation({ attributes: { value: 1, current_operation: "IDLE" } });
  const closed = getCoverPresentation({ attributes: { value: 0, current_operation: "IDLE" } });
  assert.equal(open.state, "OPEN");
  assert.equal(open.supportsPosition, false);
  assert.equal(open.position, null);
  assert.equal(open.status, "Abierta");
  assert.equal(closed.state, "CLOSED");
  assert.equal(closed.status, "Cerrada");
});

test("assumed-state covers do not expose or display estimated continuous position", () => {
  const view = getCoverPresentation({ state: "OPEN", attributes: { position: 0.65, assumed_state: true, current_operation: "IDLE" } });
  assert.equal(view.supportsPosition, false);
  assert.equal(view.position, null);
  assert.equal(view.assumedState, true);
  assert.equal(view.status, "Abierta (estado estimado)");
});

test("assumed-state cover still reports movement and keeps explicit open/close state", () => {
  assert.equal(getCoverPresentation({ state: "CLOSED", attributes: { position: 0.2, assumed_state: true, current_operation: "OPENING" } }).status, "Abriendo");
  assert.equal(getCoverPresentation({ state: "CLOSED", attributes: { assumed_state: true } }).status, "Cerrada (estado estimado)");
});

test("cover reports closing and idle states", () => {
  assert.equal(getCoverPresentation({ attributes: { current_operation: "CLOSING" } }).status, "Cerrando");
  assert.equal(getCoverPresentation({ state: "OPEN", attributes: { current_operation: "IDLE" } }).status, "Abierta");
});

test("cover exposes stop-tilt only when capability is explicitly advertised", () => {
  assert.equal(getCoverPresentation({ attributes: { current_operation: "OPENING" } }).supportsStopTilt, false);
  assert.equal(getCoverPresentation({ attributes: { supports_stop_tilt: false, current_operation: "OPENING" } }).supportsStopTilt, false);
  assert.equal(getCoverPresentation({ attributes: { supports_stop_tilt: true, current_operation: "OPENING" } }).supportsStopTilt, true);
});

test("cover position and tilt commands use normalized 0..1 values", () => {
  const params = buildCoverCommandParams({ position: 0.75, tilt: 0.2 });
  assert.equal(params.get("position"), "0.75");
  assert.equal(params.get("tilt"), "0.2");
});

test("cover command parameters are clamped and omit invalid values", () => {
  const params = buildCoverCommandParams({ position: 1.5, tilt: -0.2 });
  assert.equal(params.get("position"), "1");
  assert.equal(params.get("tilt"), "0");
  assert.equal(buildCoverCommandParams({ position: "invalid", tilt: null }).toString(), "");
});

test("cover component exports its view model as module functions", () => {
  assert.equal(typeof getCoverPresentation, "function");
  assert.equal(typeof buildCoverCommandParams, "function");
});

function createFakeElement(className = "") {
  const listeners = new Map();
  const classes = new Set(className.split(/\\s+/).filter(Boolean));
  return {
    className,
    textContent: "",
    hidden: false,
    disabled: false,
    value: "0",
    min: "0",
    max: "100",
    type: "button",
    style: { setProperty() {} },
    attributes: {},
    addEventListener(name, callback) { listeners.set(name, callback); },
    setAttribute(name, value) { this.attributes[name] = value; },
    removeAttribute(name) { delete this.attributes[name]; },
    classList: {
      toggle(name, force) {
        const enabled = force === undefined ? !classes.has(name) : !!force;
        if (enabled) classes.add(name);
        else classes.delete(name);
        return enabled;
      },
      contains(name) { return classes.has(name); },
    },
  };
}

function createFakeCoverCard() {
  const elements = new Map([
    [".actuator-name", createFakeElement()],
    [".cover-state", createFakeElement()],
    [".cover-position-control", createFakeElement()],
    [".cover-tilt-control", createFakeElement()],
    [".cover-position", createFakeElement()],
    [".cover-tilt", createFakeElement()],
    [".cover-position-value", createFakeElement()],
    [".cover-tilt-value", createFakeElement()],
    [".cover-open", createFakeElement("button secondary")],
    [".cover-close", createFakeElement("button secondary")],
    [".cover-stop", createFakeElement("button primary")],
    [".cover-stop-tilt", createFakeElement("button secondary")],
  ]);
  return {
    classList: { toggle() {} },
    querySelector(selector) { return elements.get(selector); },
    elements,
  };
}

test("DOM update hides assumed position and leaves explicit open/close actions enabled", () => {
  const previousDocument = globalThis.document;
  globalThis.document = { activeElement: null };
  try {
    const card = createFakeCoverCard();
    updateCoverCard(card, { state: "OPEN", attributes: { position: 0.7, assumed_state: true, current_operation: "OPENING" } });
    assert.equal(card.elements.get(".cover-position-control").hidden, true);
    assert.equal(card.elements.get(".cover-state").textContent, "Abriendo");
    assert.equal(card.elements.get(".cover-stop").hidden, false);
    assert.equal(card.elements.get(".cover-open").disabled, false);
    assert.equal(card.elements.get(".cover-close").disabled, false);
    assert.equal(card.elements.get(".cover-stop-tilt").hidden, true);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test("DOM update exposes stop-tilt only for an explicitly advertised capability", () => {
  const previousDocument = globalThis.document;
  globalThis.document = { activeElement: null };
  try {
    const card = createFakeCoverCard();
    updateCoverCard(card, { state: "OPEN", attributes: { tilt: 0.4, supports_stop_tilt: true, current_operation: "OPENING" } });
    assert.equal(card.elements.get(".cover-tilt-control").hidden, false);
    assert.equal(card.elements.get(".cover-stop-tilt").hidden, false);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test("open and close follow the real position and stop is always available", () => {
  const previousDocument = globalThis.document;
  globalThis.document = { activeElement: null };
  try {
    const card = createFakeCoverCard();
    const button = selector => card.elements.get(selector);
    updateCoverCard(card, { state: "OPEN", attributes: { position: 0.5, current_operation: "IDLE" } });
    assert.equal(button(".cover-open").disabled, false, "a half-open cover can still be opened");
    assert.equal(button(".cover-close").disabled, false);
    assert.equal(button(".cover-stop").hidden, false);
    assert.match(button(".cover-stop").className, /\bsecondary\b/);
    assert.equal(button(".cover-stop").disabled, true, "nothing to stop while the cover is idle");

    updateCoverCard(card, { state: "OPEN", attributes: { position: 1, current_operation: "IDLE" } });
    assert.equal(button(".cover-open").disabled, true);
    assert.equal(button(".cover-close").disabled, false);

    updateCoverCard(card, { state: "CLOSED", attributes: { position: 0, current_operation: "IDLE" } });
    assert.equal(button(".cover-open").disabled, false);
    assert.equal(button(".cover-close").disabled, true);

    updateCoverCard(card, { state: "OPEN", attributes: { position: 0.4, current_operation: "CLOSING" } });
    assert.equal(button(".cover-close").disabled, false);
    assert.match(button(".cover-stop").className, /\bprimary\b/, "stop is highlighted while moving");
    assert.equal(button(".cover-stop").disabled, false);

    updateCoverCard(card, { state: "OPEN", attributes: { current_operation: "IDLE" } });
    assert.equal(button(".cover-open").disabled, true, "without position, OPEN means fully open");
    assert.equal(button(".cover-close").disabled, false);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

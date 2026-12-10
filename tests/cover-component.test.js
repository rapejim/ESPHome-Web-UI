"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createCoverCard, getCoverPresentation, buildCoverCommandParams, updateCoverCard } = require("../web/src/cover-component.js");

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

const { setupDom } = require("./fixtures/dom.js");

function coverCard(entity) {
  setupDom();
  const card = createCoverCard({ id: "cover/test", name: "Persiana", ...entity }, () => {});
  const button = (label) => [...card.querySelectorAll("button")].find((node) => node.textContent === label);
  const slider = (label) => card.querySelector(`input[aria-label="${label}"]`).closest(".field");
  return { card, button, slider, state: () => card.querySelector(".tile-state").textContent };
}

test("DOM update hides assumed position and leaves explicit open/close actions enabled", () => {
  const { button, slider, state } = coverCard({ state: "OPEN", attributes: { position: 0.7, assumed_state: true, current_operation: "OPENING" } });
  assert.equal(slider("Posición").hidden, true);
  assert.equal(state(), "Abriendo");
  assert.equal(button("Detener").hidden, false);
  assert.equal(button("Abrir").disabled, false);
  assert.equal(button("Cerrar").disabled, false);
  assert.equal(button("Detener inclinación").hidden, true);
});

test("DOM update exposes stop-tilt only for an explicitly advertised capability", () => {
  const { button, slider } = coverCard({ state: "OPEN", attributes: { tilt: 0.4, supports_stop_tilt: true, current_operation: "OPENING" } });
  assert.equal(slider("Inclinación").hidden, false);
  assert.equal(button("Detener inclinación").hidden, false);
});

test("open and close follow the real position and stop is always available", () => {
  const { card, button } = coverCard({ state: "OPEN", attributes: { position: 0.5, current_operation: "IDLE" } });
  const update = (entity) => updateCoverCard(card, { id: "cover/test", ...entity });
  assert.equal(button("Abrir").disabled, false, "a half-open cover can still be opened");
  assert.equal(button("Cerrar").disabled, false);
  assert.equal(button("Detener").hidden, false);
  assert.match(button("Detener").className, /\bsecondary\b/);
  assert.equal(button("Detener").disabled, true, "nothing to stop while the cover is idle");
  assert.equal(card.dataset.size, "2x2");

  update({ state: "OPEN", attributes: { position: 1, current_operation: "IDLE" } });
  assert.equal(button("Abrir").disabled, true);
  assert.equal(button("Cerrar").disabled, false);

  update({ state: "CLOSED", attributes: { position: 0, current_operation: "IDLE" } });
  assert.equal(button("Abrir").disabled, false);
  assert.equal(button("Cerrar").disabled, true);

  update({ state: "OPEN", attributes: { position: 0.4, current_operation: "CLOSING" } });
  assert.equal(button("Cerrar").disabled, false);
  assert.match(button("Detener").className, /\bprimary\b/, "stop is highlighted while moving");
  assert.equal(button("Detener").disabled, false);

  update({ state: "OPEN", attributes: { current_operation: "IDLE" } });
  assert.equal(button("Abrir").disabled, true, "without position, OPEN means fully open");
  assert.equal(button("Cerrar").disabled, false);
  assert.equal(card.dataset.size, "2x1", "without sliders the cover takes a wide, short tile");
});

test("moving the position slider sends a normalized position after a short debounce", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  setupDom();
  const calls = [];
  const card = createCoverCard({ id: "cover/test", state: "OPEN", attributes: { position: 0.2, current_operation: "IDLE" } }, (...args) => calls.push(args));
  const input = card.querySelector('input[aria-label="Posición"]');
  input.value = "70";
  input.dispatchEvent(new window.Event("change"));
  t.mock.timers.tick(100);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][1], "set");
  assert.equal(calls[0][2].get("position"), "0.7");
  updateCoverCard(card, { id: "cover/test", state: "OPEN", attributes: { position: 0.2, current_operation: "IDLE" } });
  assert.equal(input.value, "70", "the sent position is kept until the device confirms it");
});

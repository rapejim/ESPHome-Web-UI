"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { getCoverPresentation, buildCoverCommandParams } = require("../web/src/cover-component.js");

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

test("cover component exports its view model to the browser global", () => {
  assert.equal(globalThis.getCoverPresentation, getCoverPresentation);
  assert.equal(globalThis.buildCoverCommandParams, buildCoverCommandParams);
});

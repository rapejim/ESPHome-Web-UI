import { h } from "./dom.js";
import { num, button, slider, setSlider } from "./controls.js";
import { later, hold, pick } from "./draft.js";
import { createTile, setTile } from "./tile.js";

const unit = (value) => Math.max(0, Math.min(1, Number(value)));

function getCoverPresentation(entity) {
  const a = entity.attributes || {};
  const assumedState = a.assumed_state === true;
  const position = num(a.position), tilt = num(a.tilt), fallback = num(a.value);
  const state = String(entity.state || a.state || "").toUpperCase() || (fallback !== null ? (fallback > 0 ? "OPEN" : "CLOSED") : "");
  const operation = String(a.current_operation || "IDLE").toUpperCase();
  const supportsPosition = position !== null && !assumedState;
  let status = { OPENING: "Abriendo", CLOSING: "Cerrando" }[operation];
  if (!status) {
    const name = { OPEN: "Abierta", CLOSED: "Cerrada" }[state];
    status = assumedState && name ? name + " (estado estimado)" : supportsPosition ? "Posición: " + Math.round(unit(position) * 100) + " %" : name || "Estado desconocido";
  }
  return {
    name: entity.name || entity.objectId || "Persiana", state, status, operation,
    isMoving: operation === "OPENING" || operation === "CLOSING",
    position: supportsPosition ? unit(position) : null, tilt: tilt !== null ? unit(tilt) : null,
    supportsPosition, supportsTilt: tilt !== null, supportsStopTilt: a.supports_stop_tilt === true, assumedState,
  };
}

function buildCoverCommandParams({ position, tilt } = {}) {
  const params = new URLSearchParams();
  if (num(position) !== null) params.set("position", String(unit(position)));
  if (num(tilt) !== null) params.set("tilt", String(unit(tilt)));
  return params;
}

const percent = (value) => Math.round(value) + " %";

function createCoverCard(entity, onCommand) {
  const card = createTile(entity, "cover-card", { icon: "▤", body: true });
  const command = (action) => () => onCommand(entity.id, action);
  const sendSlider = (key) => (value) => later(card, key, () => {
    hold(card, { [key]: value / 100 });
    onCommand(entity.id, "set", buildCoverCommandParams({ [key]: value / 100 }));
  }, 100);
  const b = card._buttons = {
    open: button("Abrir", command("open")),
    stop: button("Detener", command("stop")),
    close: button("Cerrar", command("close")),
    stopTilt: button("Detener inclinación", command("stop_tilt")),
  };
  const s = card._sliders = { position: slider("Posición", { format: percent, onChange: sendSlider("position") }), tilt: slider("Inclinación", { format: percent, onChange: sendSlider("tilt") }) };
  card._tile.body.append(s.position, s.tilt, h("div", { className: "actions" }, b.open, b.stop, b.close, b.stopTilt));
  card._refresh = () => updateCoverCard(card, card._entity);
  updateCoverCard(card, entity);
  return card;
}

function updateCoverCard(card, entity) {
  const v = getCoverPresentation(entity), b = card._buttons;
  card._entity = entity;
  setTile(card, { name: v.name, state: v.status, active: v.isMoving || (v.position ?? (v.state === "OPEN" ? 1 : 0)) > 0, size: v.supportsPosition || v.supportsTilt ? "2x2" : "2x1" });
  card.classList.toggle("moving", v.isMoving);
  // Open is only pointless when fully open (and close when fully closed); a
  // half-open cover can go both ways. Stop is always offered and stands out
  // while the cover moves.
  const settled = !v.assumedState && !v.isMoving;
  b.open.disabled = settled && (v.supportsPosition ? v.position >= 1 : v.state === "OPEN");
  b.close.disabled = settled && (v.supportsPosition ? v.position <= 0 : v.state === "CLOSED");
  b.stop.disabled = settled;
  b.stop.className = "button " + (v.isMoving ? "primary" : "secondary");
  b.stopTilt.hidden = !(v.supportsStopTilt && v.isMoving);
  card._sliders.position.hidden = !v.supportsPosition;
  card._sliders.tilt.hidden = !v.supportsTilt;
  for (const key of ["position", "tilt"]) {
    const value = pick(card, key, v[key]);
    if (value !== null) setSlider(card._sliders[key], Math.round(value * 100), { min: 0, max: 100, step: 1, force: card._draft && key in card._draft });
  }
}

export { getCoverPresentation, buildCoverCommandParams, createCoverCard, updateCoverCard };

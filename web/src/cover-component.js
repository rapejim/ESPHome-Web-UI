import { paintRangeControl } from "./range-control.js";
import { configureButtonControl } from "./button-control.js";

const finite = value => value !== undefined && value !== null && value !== "" && Number.isFinite(Number(value));
  const clamp = value => Math.max(0, Math.min(1, Number(value)));

  function getCoverPresentation(entity) {
    const attributes = entity.attributes || {};
    const assumedState = attributes.assumed_state === true;
    const rawPosition = finite(attributes.position) ? Number(attributes.position) : null;
    const tilt = finite(attributes.tilt) ? clamp(attributes.tilt) : null;
    const stateValue = String(entity.state || attributes.state || "").toUpperCase();
    const fallbackValue = finite(attributes.value) ? Number(attributes.value) : null;
    const state = stateValue || (fallbackValue !== null ? (fallbackValue > 0 ? "OPEN" : "CLOSED") : "");
    const operation = String(attributes.current_operation || "IDLE").toUpperCase();
    const isMoving = operation === "OPENING" || operation === "CLOSING";
    const supportsPosition = rawPosition !== null && !assumedState;
    const supportsTilt = tilt !== null;
    const supportsStopTilt = attributes.supports_stop_tilt === true;

    let status;
    if (operation === "OPENING") status = "Abriendo";
    else if (operation === "CLOSING") status = "Cerrando";
    else if (assumedState && (state === "OPEN" || state === "CLOSED")) {
      status = state === "OPEN" ? "Abierta (estado estimado)" : "Cerrada (estado estimado)";
    } else if (supportsPosition) {
      status = "Posición: " + Math.round(clamp(rawPosition) * 100) + " %";
    } else if (state === "OPEN") status = "Abierta";
    else if (state === "CLOSED") status = "Cerrada";
    else status = "Estado desconocido";

    return {
      name: entity.name || entity.objectId || "Persiana",
      state,
      status,
      operation,
      isMoving,
      position: supportsPosition ? clamp(rawPosition) : null,
      tilt,
      supportsPosition,
      supportsTilt,
      supportsStopTilt,
      assumedState,
    };
  }

  function buildCoverCommandParams({ position, tilt } = {}) {
    const params = new URLSearchParams();
    if (finite(position)) params.set("position", String(clamp(position)));
    if (finite(tilt)) params.set("tilt", String(clamp(tilt)));
    return params;
  }

  function createCoverCard(entity, onCommand, api) {
    const card = document.createElement("article");
    card.className = "card actuator-card cover-card";
    card.dataset.entityId = entity.id;
    card.innerHTML = '<div class="cover-heading"><div><h3 class="actuator-name"></h3><p class="muted cover-state" aria-live="polite"></p></div><span class="cover-icon" aria-hidden="true">▤</span></div><div class="cover-controls"><label class="cover-position-control"><span class="cover-control-heading"><span>Posición</span><output class="cover-position-value">—</output></span><input class="range-slider cover-position" type="range" min="0" max="100" step="1" value="0" aria-label="Posición de la persiana"></label><label class="cover-tilt-control"><span class="cover-control-heading"><span>Inclinación</span><output class="cover-tilt-value">—</output></span><input class="range-slider cover-tilt" type="range" min="0" max="100" step="1" value="0" aria-label="Inclinación de la persiana"></label></div><div class="actuator-actions cover-actions"><button class="button secondary cover-open" type="button">Abrir</button><button class="button secondary cover-close" type="button">Cerrar</button><button class="button secondary cover-stop" type="button">Detener</button><button class="button secondary cover-stop-tilt" type="button" hidden>Detener inclinación</button></div>';

    const position = card.querySelector(".cover-position");
    const tilt = card.querySelector(".cover-tilt");
    const sendSlider = kind => {
      const input = kind === "position" ? position : tilt;
      if (card._coverTimers?.[kind]) clearTimeout(card._coverTimers[kind]);
      card._coverTimers = card._coverTimers || {};
      card._coverTimers[kind] = setTimeout(() => {
        const value = Number(input.value) / 100;
        const params = buildCoverCommandParams(kind === "position" ? { position: value } : { tilt: value });
        if (!params.toString()) return;
        card._coverDraft = { ...(card._coverDraft || {}), [kind]: value, expiresAt: Date.now() + 3000 };
        if (card._coverDraftTimer) clearTimeout(card._coverDraftTimer);
        card._coverDraftTimer = setTimeout(() => {
          card._coverDraft = null;
          if (card._lastEntity) updateCoverCard(card, card._lastEntity);
        }, 3100);
        onCommand(entity.id, "set", params);
      }, 100);
    };
    const paint = (input, output) => paintRangeControl(input, output, { formatValue: value => Math.round(value) + " %" });

    position.addEventListener("input", () => paint(position, card.querySelector(".cover-position-value")));
    tilt.addEventListener("input", () => paint(tilt, card.querySelector(".cover-tilt-value")));
    position.addEventListener("change", () => sendSlider("position"));
    tilt.addEventListener("change", () => sendSlider("tilt"));
    configureButtonControl(card.querySelector(".cover-open"), { label: "Abrir", variant: "secondary", onClick: () => onCommand(entity.id, "open") });
    configureButtonControl(card.querySelector(".cover-close"), { label: "Cerrar", variant: "secondary", onClick: () => onCommand(entity.id, "close") });
    configureButtonControl(card.querySelector(".cover-stop"), { label: "Detener", variant: "primary", onClick: () => onCommand(entity.id, "stop") });
    configureButtonControl(card.querySelector(".cover-stop-tilt"), { label: "Detener inclinación", variant: "secondary", onClick: () => onCommand(entity.id, "stop_tilt") });
    updateCoverCard(card, entity);
    return card;
  }

  function updateCoverCard(card, entity) {
    card._lastEntity = entity;
    const view = getCoverPresentation(entity);
    card.querySelector(".actuator-name").textContent = view.name;
    card.querySelector(".cover-state").textContent = view.status;
    card.classList.toggle("entity-active", view.isMoving);
    card.classList.toggle("cover-assumed", view.assumedState);

    const positionControl = card.querySelector(".cover-position-control");
    const tiltControl = card.querySelector(".cover-tilt-control");
    positionControl.hidden = !view.supportsPosition;
    tiltControl.hidden = !view.supportsTilt;
    card.classList.toggle("has-extra-controls", view.supportsPosition || view.supportsTilt);

    const settled = !view.assumedState && !view.isMoving;
    const fullyOpen = view.supportsPosition ? view.position >= 1 : view.state === "OPEN";
    const fullyClosed = view.supportsPosition ? view.position <= 0 : view.state === "CLOSED";
    configureButtonControl(card.querySelector(".cover-stop"), { hidden: false, disabled: settled, variant: view.isMoving ? "primary" : "secondary" });
    configureButtonControl(card.querySelector(".cover-stop-tilt"), { hidden: !(view.supportsStopTilt && view.isMoving), variant: "secondary" });
    configureButtonControl(card.querySelector(".cover-open"), { disabled: settled && fullyOpen, variant: "secondary" });
    configureButtonControl(card.querySelector(".cover-close"), { disabled: settled && fullyClosed, variant: "secondary" });

    let draft = card._coverDraft;
    if (draft && Date.now() >= draft.expiresAt) {
      card._coverDraft = null;
      draft = null;
    }
    if (draft && ((draft.position === undefined || view.position === draft.position) && (draft.tilt === undefined || view.tilt === draft.tilt))) {
      card._coverDraft = null;
      if (card._coverDraftTimer) clearTimeout(card._coverDraftTimer);
      draft = null;
    }

    if (view.supportsPosition) {
      const value = draft?.position ?? view.position ?? 0;
      const input = card.querySelector(".cover-position");
      if (document.activeElement !== input || draft) input.value = String(Math.round(value * 100));
      paintRange(input, card.querySelector(".cover-position-value"));
    }
    if (view.supportsTilt) {
      const value = draft?.tilt ?? view.tilt ?? 0;
      const input = card.querySelector(".cover-tilt");
      if (document.activeElement !== input || draft) input.value = String(Math.round(value * 100));
      paintRange(input, card.querySelector(".cover-tilt-value"));
    }
  }

  function paintRange(input, output) {
    paintRangeControl(input, output, { formatValue: value => Math.round(value) + " %" });
  }

  export { getCoverPresentation, buildCoverCommandParams, createCoverCard, updateCoverCard };

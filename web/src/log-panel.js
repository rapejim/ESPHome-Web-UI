import { h } from "./dom.js";

// Device log panel: one-line summary with the latest message, level filters,
// pause and a bounded number of lines (also while paused). Levels are hidden
// by CSS through data-hide on the list, so filtering rebuilds nothing.
const LIMIT = 250;
const LEVELS = [["E", "Error"], ["W", "Aviso"], ["I", "Info"], ["D", "Depuración"], ["V", "Detalle"]];
const stamp = (now) => now.toLocaleString("es-ES", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });

function createLogPanel({ open = false } = {}) {
  let paused = false, pending = [];
  const hidden = new Set();
  const logs = h("div", { id: "device-logs", className: "device-logs", role: "log", "aria-live": "off", "aria-relevant": "additions" },
    h("p", { className: "logs-empty" }, "Los mensajes del dispositivo aparecerán aquí."));
  const last = h("span", { className: "log-last" }), count = h("span", { id: "log-count", className: "log-count" }, "0");
  const status = h("span", { id: "log-status", className: "logs-status" }, "Esperando mensajes…");
  const timestamps = h("input", { type: "checkbox", checked: true, onchange: () => logs.classList.toggle("timestamps-hidden", !timestamps.checked) });
  const show = (lines) => {
    const nearBottom = logs.scrollHeight - logs.scrollTop - logs.clientHeight < 48;
    logs.querySelector(".logs-empty")?.remove();
    logs.append(...lines);
    while (logs.children.length > LIMIT) logs.firstElementChild.remove();
    count.textContent = String(logs.children.length);
    if (nearBottom) logs.scrollTop = logs.scrollHeight;
  };
  const pause = h("button", { type: "button", className: "button secondary", "aria-pressed": "false", onclick() {
    paused = !paused;
    pause.setAttribute("aria-pressed", String(paused));
    pause.textContent = paused ? "Reanudar" : "Pausar";
    if (!paused) { show(pending); pending = []; status.textContent = "Recibiendo mensajes en tiempo real"; }
    else status.textContent = "En pausa";
  } }, "Pausar");
  const clear = h("button", { type: "button", className: "button secondary", onclick() {
    logs.replaceChildren();
    pending = [];
    last.textContent = "";
    count.textContent = "0";
    status.textContent = "Registro limpiado";
  } }, "Limpiar");
  const filters = LEVELS.map(([level, label]) => h("button", { type: "button", className: "log-level", "aria-pressed": "true", title: label, "data-level": level, onclick(event) {
    const on = hidden.has(level);
    hidden[on ? "delete" : "add"](level);
    event.currentTarget.setAttribute("aria-pressed", String(on));
    logs.dataset.hide = [...hidden].join("");
  } }, level));
  const panel = h("details", { className: "logs-panel", open },
    h("summary", null, h("span", null, "Registro"), last, count),
    h("div", { className: "logs-toolbar" },
      status,
      h("div", { className: "logs-actions" },
        h("div", { className: "log-levels", role: "group", "aria-label": "Niveles" }, filters),
        h("label", { className: "check" }, timestamps, " Fecha y hora"), pause, clear)),
    logs);

  function append(message, now = new Date()) {
    const text = String(message).replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, "");
    const line = h("div", { className: "log-line" },
      h("time", { className: "log-timestamp", dateTime: now.toISOString() }, stamp(now)),
      h("span", { className: "log-message" }, text));
    const level = text.match(/\[([EWIDV])\]/)?.[1];
    if (level) line.dataset.level = level;
    last.textContent = text;
    if (paused) {
      if (pending.push(line) > LIMIT) pending.shift();
      status.textContent = `En pausa · ${pending.length} pendientes`;
      return;
    }
    show([line]);
    status.textContent = "Recibiendo mensajes en tiempo real";
  }
  return { panel, append };
}

export { createLogPanel, LIMIT };

import { h } from "./dom.js";
import { icon } from "./icons.js";
import { iconFor } from "./icon-map.js";

// Common anatomy of every entity tile:
//   head   icon (top left, chosen by icon-map.js) and the main action (top right)
//   value  big value with a small unit (optional)
//   name   entity name and a secondary state line
//   body   detail controls (optional)
// data-size (1x1, 2x1, 2x2, 2x3) is chosen by the domain from its capabilities
// and can be overridden per entity in the dashboard editor.
function createTile(entity, kind, { value = false, body = false } = {}) {
  const t = {
    icon: h("span", { className: "tile-icon", "aria-hidden": "true" }),
    name: h("h3", { className: "tile-name" }),
    state: h("p", { className: "tile-state" }),
  };
  t.head = h("div", { className: "tile-head" }, t.icon);
  const card = h("article", { className: "card tile " + kind, "data-entity-id": entity.id }, t.head);
  if (value) card.append(t.value = h("p", { className: "tile-value" }, t.num = h("strong"), t.unit = h("small")));
  card.append(t.name, t.state);
  if (body) card.append(t.body = h("div", { className: "tile-body" }));
  card._tile = t;
  setIcon(card, entity);
  return card;
}

// Redraws the icon only when the entity now maps to another one (a door that
// opens, a climate that changes mode…).
function setIcon(card, entity) {
  const t = card._tile, name = iconFor(entity);
  if (t && t.iconName !== name) t.icon.replaceChildren(icon(t.iconName = name));
}

const text = (value) => value == null ? "" : String(value);

// Update the shared parts. `active` true/false tints the tile and shows the
// "on" cue; null leaves it neutral.
function setTile(card, { name, state, value, unit, active, size }) {
  const t = card._tile;
  if (name !== undefined) t.name.textContent = text(name);
  if (state !== undefined) { t.state.textContent = text(state); t.state.hidden = !t.state.textContent; }
  if (value !== undefined && t.num) t.num.textContent = text(value) || "—";
  if (unit !== undefined && t.unit) { t.unit.textContent = text(unit); t.unit.hidden = !t.unit.textContent; }
  if (active !== undefined) { card.classList.toggle("on", active === true); card.dataset.state = active === true ? "on" : active === false ? "off" : "unknown"; }
  if (size) card.dataset.size = size;
}

// Trend of a numeric value drawn behind the tile: a ring of TREND samples kept
// on the card (freed with it). Values that arrive within the same second only
// replace the last sample, so a tile is redrawn at most once per second.
// n === false removes the trend and its samples.
const TREND = 60;
function setTrend(card, n, now = Date.now()) {
  const t = card._tile;
  if (n === false) { t.spark?.remove(); t.spark = t.trend = null; return; }
  if (typeof n !== "number" || !Number.isFinite(n)) return;
  const s = t.trend || (t.trend = { v: [], at: -1e9 });
  // abs(): a clock set back must not freeze the trend.
  if (Math.abs(now - s.at) < 1000) { s.v[s.v.length - 1] = n; return; }
  s.at = now;
  if (s.v.push(n) > TREND) s.v.shift();
  if (s.v.length < 2) return;
  if (!t.spark) {
    const ns = "http://www.w3.org/2000/svg", spark = t.spark = document.createElementNS(ns, "svg");
    for (const [key, value] of [["class", "spark"], ["viewBox", `0 0 ${TREND - 1} 20`], ["preserveAspectRatio", "none"], ["aria-hidden", "true"]]) spark.setAttribute(key, value);
    spark.append(t.line = document.createElementNS(ns, "polyline"));
    card.prepend(spark);
  }
  const min = Math.min(...s.v), span = Math.max(...s.v) - min || 1, x0 = TREND - s.v.length;
  t.line.setAttribute("points", s.v.map((v, i) => `${x0 + i},${(19 - (v - min) / span * 18).toFixed(1)}`).join(" "));
}

export { createTile, setTile, setIcon, setTrend, TREND };

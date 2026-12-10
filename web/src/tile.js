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

export { createTile, setTile, setIcon };

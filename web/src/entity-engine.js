import { h } from "./dom.js";
import { num, clamp, formatNumber, button, toggle, setToggle, slider, setSlider, numberInput, setNumberInput } from "./controls.js";
import { dropdown } from "./option-control.js";
import { hold, pick } from "./draft.js";
import { createTile, setTile } from "./tile.js";

// Declarative entity engine: a domain is described by a descriptor and
// rendered with the shared tile and controls (see domains.js).
//   kind     tile class (`<kind>-card`)
//   value    the tile shows a big value
//   control  readonly (default) | toggle | momentary | range | options
//   action   REST action of a momentary control (default "press")
//   label    text of a momentary control (default "Pulsar")
//   read(entity) -> view: name, value, unit, state, active, size, and for
//            range {value, min, max, step, unit, box} or options {options, selected}
// Interactions become commands: toggle -> turn_on/turn_off, momentary ->
// action, range -> set?value=, options -> set?option=.

// Range value: clamped to the advertised range; null when not a number.
function rangeValue(value, min, max) {
  const n = num(value);
  return n === null ? null : clamp(n, num(min) ?? n, num(max) ?? n);
}
const rangeParams = (value, r = {}) => {
  const n = rangeValue(value, r.min, r.max), p = new URLSearchParams();
  if (n !== null) p.set("value", String(n));
  return p;
};
const optionParams = (option, options = []) => {
  const p = new URLSearchParams();
  if (typeof option === "string" && options.includes(option)) p.set("option", option);
  return p;
};

const BUILD = {
  toggle(card, entity, send) {
    card._tile.head.append(card._toggle = toggle(entity.name, () => send(card._view.active ? "turn_off" : "turn_on")));
  },
  momentary(card, entity, send, d) {
    card._tile.head.append(button(d.label || "Pulsar", () => send(d.action || "press"), "primary"));
  },
  range(card, entity, send) {
    const set = (value) => {
      const params = rangeParams(value, card._view.range);
      if (!params.has("value")) return;
      hold(card, { value: Number(params.get("value")) });
      send("set", params);
    };
    card._slider = slider("Valor", { onChange: set });
    card._input = numberInput("Valor", () => set(card._input.value));
    card._box = h("label", { className: "field row" }, h("span", null, "Valor"), card._input);
    card._tile.body.append(card._slider, card._box);
  },
  options(card, entity, send) {
    card._dropdown = dropdown("Opción");
    card._choose = (option) => {
      const params = optionParams(option, card._view.options);
      if (!params.has("option")) return;
      hold(card, { option });
      send("set", params);
    };
    card._tile.body.append(card._dropdown.field);
  },
};

const UPDATE = {
  toggle(card, v) {
    setToggle(card._toggle, v.active);
    card._toggle.setAttribute("aria-label", v.name);
  },
  range(card, { range: r }) {
    const value = pick(card, "value", r.value, (a, b) => Math.abs(a - b) < 1e-6);
    const hasRange = r.min !== null && r.max !== null && r.max > r.min, box = r.box || !hasRange;
    card._slider.hidden = box || value === null;
    card._box.hidden = !box;
    if (box) setNumberInput(card._input, value, { min: hasRange ? r.min : null, max: hasRange ? r.max : null, step: r.step });
    else setSlider(card._slider, rangeValue(value, r.min, r.max), { min: r.min, max: r.max, step: r.step, format: (n) => formatNumber(n, r.step, r.unit), force: card._draft && "value" in card._draft });
  },
  options(card, v) {
    card._dropdown.update(v.options, pick(card, "option", v.selected), card._choose);
    card.hidden = !v.options.length;
  },
};

function createEntityCard(d) {
  const control = d.control || "readonly";
  function update(card, entity) {
    const v = card._view = d.read(entity);
    card._entity = entity;
    setTile(card, v);
    UPDATE[control]?.(card, v);
  }
  function create(entity, command) {
    const card = createTile(entity, d.kind + "-card", { value: d.value, body: control === "range" || control === "options" });
    BUILD[control]?.(card, entity, (action, params) => command(entity.id, action, params), d);
    card._refresh = () => update(card, card._entity);
    update(card, entity);
    return card;
  }
  return [create, update];
}

export { createEntityCard, rangeValue, rangeParams, optionParams };

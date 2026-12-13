import { h } from "./dom.js";
import { num, clamp, focused, formatNumber, button, toggle, setToggle, slider, setSlider, numberInput, setNumberInput } from "./controls.js";
import { dropdown } from "./option-control.js";
import { hold, pick } from "./draft.js";
import { createTile, setTile, setTrend } from "./tile.js";
import * as T from "./i18n/index.js";

// Declarative entity engine: a domain is described by a descriptor and
// rendered with the shared tile and controls (see domains.js).
//   kind     tile class (`<kind>-card`)
//   value    the tile shows a big value
//   control  one control or a list of them:
//            readonly (default) | toggle | momentary | range | options | actions | input
//   details  load detail=all (always for range, options and input)
//   read(entity) -> view: name, value, unit, state, active, size, trend (a
//            number drawn as a sparkline, see tile.js) and the data
//            of each control (see below)
// Controls and the commands they send:
//   toggle     head switch; view.active                -> turn_on / turn_off
//   momentary  head button d.label; view.disabled       -> d.action (press)
//   range      slider or number box; view.range {value, min, max, step, unit,
//              box, format}                             -> set?<d.rangeParam|value>=
//   options    drop-down; view.options, view.selected   -> set?<d.optionParam|option>=
//   actions    buttons d.actions [[action, label]]; view.disabled [actions],
//              view.primary; d.confirm [actions]; d.code adds a code field
//                                                       -> <action>[?code=]
//   input      d.input text|date|time|datetime-local; view.input {value,
//              min, max, pattern}                       -> set?value=
const ask = (label, name) => typeof confirm !== "function" || confirm(T.confirmAction(label, name));

// Range value: clamped to the advertised range; null when not a number.
function rangeValue(value, min, max) {
  const n = num(value);
  return n === null ? null : clamp(n, num(min) ?? n, num(max) ?? n);
}
const rangeParams = (value, r = {}, key = "value") => {
  const n = rangeValue(value, r.min, r.max), p = new URLSearchParams();
  if (n !== null) p.set(key, String(n));
  return p;
};
const optionParams = (option, options = [], key = "option") => {
  const p = new URLSearchParams();
  if (typeof option === "string" && options.includes(option)) p.set(key, option);
  return p;
};
// Value of a date/time input in ESPHome format: seconds are always sent and
// date-times use a space.
const inputValue = (type, value) => type === "date" || type === "text" ? value : (value.length === 5 || value.length === 16 ? value + ":00" : value).replace("T", " ");

const BUILD = {
  toggle(card, d, send) {
    card._tile.head.append(card._toggle = toggle(card._entity.name, () => send(card._view.active ? "turn_off" : "turn_on")));
  },
  momentary(card, d, send) {
    card._tile.head.append(card._button = button(d.label || T.press, () => (!d.confirm || ask(d.label, card._view.name)) && send(d.action || "press"), "primary"));
  },
  range(card, d, send) {
    const set = (value) => {
      const params = rangeParams(value, card._view.range, d.rangeParam);
      if (!params.size) return;
      hold(card, { value: Number([...params.values()][0]) });
      send("set", params);
    };
    card._slider = slider(d.rangeLabel || T.value, { onChange: set });
    card._input = numberInput(T.value, () => set(card._input.value));
    card._box = h("label", { className: "field row" }, h("span", null, T.value), card._input);
    card._tile.body.append(card._slider, card._box);
  },
  options(card, d, send) {
    card._dropdown = dropdown(d.optionLabel || T.option, d.decorate);
    card._choose = (option) => {
      const params = optionParams(option, card._view.options, d.optionParam);
      if (!params.size) return;
      hold(card, { option });
      send("set", params);
    };
    card._tile.body.append(card._dropdown.field);
  },
  actions(card, d, send) {
    const code = d.code && h("input", { className: "input", type: "password", inputMode: "numeric", autocomplete: "off" });
    card._actions = d.actions.map(([action, label]) => button(label, () => {
      if (d.confirm?.includes(action) && !ask(label, card._view.name)) return;
      const params = new URLSearchParams();
      if (code?.value) { params.set("code", code.value); code.value = ""; }
      send(action, params);
    }));
    if (code) card._tile.body.append(h("label", { className: "field row" }, h("span", null, T.code), code));
    card._tile.body.append(h("div", { className: "actions" }, card._actions));
  },
  input(card, d, send) {
    const type = d.input, input = card._field = h("input", { className: "input", type, step: type === "date" ? null : 1, "aria-label": card._entity.name, onchange() {
      if (!input.value || input.checkValidity?.() === false) return input.reportValidity?.();
      const value = inputValue(type, input.value);
      hold(card, { input: value });
      send("set", new URLSearchParams({ value }));
    } });
    card._tile.body.append(input);
  },
};

const UPDATE = {
  toggle(card, v) {
    setToggle(card._toggle, v.active);
    card._toggle.setAttribute("aria-label", v.name);
  },
  momentary(card, v) {
    card._button.disabled = !!v.disabled;
  },
  range(card, { range: r }) {
    const value = pick(card, "value", r.value, (a, b) => Math.abs(a - b) < 1e-6);
    const hasRange = r.min !== null && r.max !== null && r.max > r.min, box = r.box || !hasRange;
    card._slider.hidden = box || value === null;
    card._box.hidden = !box;
    if (box) setNumberInput(card._input, value, { min: hasRange ? r.min : null, max: hasRange ? r.max : null, step: r.step });
    else setSlider(card._slider, rangeValue(value, r.min, r.max), { min: r.min, max: r.max, step: r.step, format: r.format || ((n) => formatNumber(n, r.step, r.unit)), force: card._draft && "value" in card._draft });
  },
  options(card, v) {
    card._dropdown.update(v.options, pick(card, "option", v.selected), card._choose);
    card._dropdown.field.hidden = !v.options.length;
  },
  actions(card, v, d) {
    card._actions.forEach((el, i) => {
      const action = d.actions[i][0];
      el.disabled = !!v.disabled?.includes(action);
      el.className = "button " + (v.primary === action ? "primary" : "secondary");
    });
  },
  input(card, { input: i }) {
    const field = card._field;
    if (i.max) field.maxLength = i.max;
    if (i.min) field.minLength = i.min;
    if (i.pattern) field.pattern = i.pattern;
    if (i.password) field.type = "password";
    if (!focused(field)) field.value = String(pick(card, "input", i.value) ?? "").replace(" ", "T");
  },
};

const controlsOf = (d) => [].concat(d.control || []);
const BODY = ["range", "options", "actions", "input"];

function createEntityCard(d) {
  const controls = controlsOf(d);
  function update(card, entity) {
    const v = card._view = d.read(entity);
    card._entity = entity;
    setTile(card, v);
    // Numeric tiles keep a trend unless the dashboard turned it off.
    if ("trend" in v) setTrend(card, entity.spark !== false && v.trend);
    for (const control of controls) UPDATE[control]?.(card, v, d);
    // A tile whose only control has nothing to offer is hidden (a select
    // without options).
    if (controls.length === 1 && controls[0] === "options") card.hidden = !v.options.length;
  }
  function create(entity, command) {
    const card = createTile(entity, d.kind + "-card", { value: d.value, body: controls.some((c) => BODY.includes(c)) });
    card._entity = entity;
    for (const control of controls) BUILD[control]?.(card, d, (action, params) => command(entity.id, action, params));
    card._refresh = () => update(card, card._entity);
    update(card, entity);
    return card;
  }
  return [create, update];
}

// Whether a descriptor needs the detail=all capabilities.
const needsDetails = (d) => !!d.details || controlsOf(d).some((c) => c === "range" || c === "options" || c === "input");

export { createEntityCard, needsDetails, rangeValue, rangeParams, optionParams, inputValue };

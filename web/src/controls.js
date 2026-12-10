import { h } from "./dom.js";

// Shared UI primitives. Every domain builds its controls from these pieces,
// so buttons, toggles, sliders and fields look and behave the same.

const num = (value) => value != null && value !== "NA" && String(value).trim() !== "" && Number.isFinite(Number(value)) ? Number(value) : null;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const focused = (el) => typeof document !== "undefined" && document.activeElement === el;

function formatNumber(value, step = 1, unit = "") {
  const number = num(value);
  if (number === null) return "—";
  const decimals = Math.min(6, (String(num(step) ?? 1).split(".")[1] || "").length);
  return number.toFixed(decimals) + (unit ? " " + unit : "");
}

const button = (label, onclick, variant = "secondary") => h("button", { type: "button", className: "button " + variant, onclick }, label);

// Large on/off switch. The tile decides what a click does.
const toggle = (label, onclick) => h("button", { type: "button", className: "toggle", role: "switch", "aria-checked": "false", "aria-label": label, onclick });
const setToggle = (el, on) => el.setAttribute("aria-checked", String(!!on));

// Labelled row with a toggle at the end (e.g. fan oscillation).
function toggleRow(label, onclick) {
  const control = toggle(label, onclick);
  return [h("div", { className: "field row" }, h("span", null, label), control), control];
}

// Range slider with the current value in a bubble and min/max underneath.
function slider(label, { format = String, onInput, onChange, className = "" } = {}) {
  const input = h("input", { type: "range", className: "range", "aria-label": label });
  const parts = { input, out: h("output"), lo: h("span"), hi: h("span"), format };
  const field = h("label", { className: "field slider " + className },
    h("span", { className: "field-head" }, label, parts.out), input,
    h("span", { className: "field-scale" }, parts.lo, parts.hi));
  field._slider = parts;
  input.addEventListener("input", () => { paintSlider(field); onInput?.(Number(input.value)); });
  if (onChange) input.addEventListener("change", () => onChange(Number(input.value)));
  return field;
}

function paintSlider(field) {
  const { input, out, lo, hi, format } = field._slider;
  const min = Number(input.min), max = Number(input.max), value = Number(input.value);
  input.style.setProperty("--p", (max > min ? (value - min) / (max - min) * 100 : 100) + "%");
  out.textContent = format(value);
  lo.textContent = format(min);
  hi.textContent = format(max);
}

// Update range and value. A slider being dragged keeps its value unless `force`.
function setSlider(field, value, { min, max, step, format, force } = {}) {
  const parts = field._slider, input = parts.input;
  if (format) parts.format = format;
  if (min != null) input.min = min;
  if (max != null) input.max = max;
  if (step != null) input.step = step;
  if (value != null && (force || !focused(input))) input.value = value;
  paintSlider(field);
}

const sliderValue = (field) => Number(field._slider.input.value);

// Numeric box; the value is kept while the user is typing.
const numberInput = (label, onchange) => h("input", { type: "number", className: "input", "aria-label": label, onchange });
function setNumberInput(input, value, { min, max, step } = {}) {
  input.min = min ?? "";
  input.max = max ?? "";
  input.step = step ?? 1;
  if (!focused(input)) input.value = value ?? "";
}

export { num, clamp, focused, formatNumber, button, toggle, setToggle, toggleRow, slider, setSlider, sliderValue, numberInput, setNumberInput };

import { h } from "./dom.js";
import { icon } from "./icons.js";
import * as T from "./i18n/index.js";

// Drop-down selector: a toggle shows the current choice and opens a group of
// chips. Opening one closes the others of the same tile. `decorate(value)`
// returns the content (text and icon) of a chip and of the current choice.
let sequence = 0;

function dropdown(title, decorate = (value) => [value]) {
  const current = h("span", { className: "dd-current" });
  const list = h("div", { className: "chips", role: "group", id: "dd" + ++sequence, hidden: true, onkeydown });
  const toggle = h("button", { type: "button", className: "dd-toggle", "aria-haspopup": "true", "aria-controls": list.id, "aria-expanded": "false", onclick: () => isOpen() ? close() : open(), onkeydown: onToggleKey },
    h("span", { className: "dd-title" }, title), current, h("span", { className: "dd-chevron" }, icon("chevron-down")));
  const field = h("div", { className: "field dd" }, toggle, list);
  let selected = null, signature = "", onSelect = null;

  const isOpen = () => toggle.getAttribute("aria-expanded") === "true";
  const chips = () => [...list.children];
  function close(restoreFocus) {
    toggle.setAttribute("aria-expanded", "false");
    list.hidden = true;
    field.classList.remove("open");
    if (restoreFocus) toggle.focus();
  }
  function open(focusSelected) {
    for (const other of field.parentElement?.querySelectorAll(".dd.open") || []) other._close?.();
    toggle.setAttribute("aria-expanded", "true");
    list.hidden = false;
    field.classList.add("open");
    const items = chips();
    (focusSelected && items.find((chip) => chip.dataset.value === selected) || items[0])?.focus();
  }
  function onToggleKey(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); open(true); }
    else if (event.key === "Escape" && isOpen()) { event.preventDefault(); close(); }
  }
  function onkeydown(event) {
    const items = chips(), index = items.indexOf(document.activeElement), last = items.length - 1;
    const next = { ArrowDown: index < last ? index + 1 : 0, ArrowUp: index > 0 ? index - 1 : last, Home: 0, End: last }[event.key];
    if (event.key === "Escape") { event.preventDefault(); close(true); }
    else if (event.key === "Tab") close();
    else if (next !== undefined && items.length) { event.preventDefault(); items[next].focus(); }
  }
  function choose(value) {
    selected = value;
    mark();
    close(true);
    onSelect?.(value);
  }
  function mark() {
    for (const chip of list.children) chip.setAttribute("aria-pressed", String(chip.dataset.value === selected));
    current.replaceChildren(...(selected ? decorate(selected) : [T.choose]));
  }
  // Rebuild the chips only when the list of options changes.
  function update(values, value, handler) {
    const options = Array.isArray(values) ? [...new Set(values.filter((item) => typeof item === "string"))] : [];
    selected = value;
    onSelect = handler;
    if (JSON.stringify(options) !== signature) {
      signature = JSON.stringify(options);
      list.replaceChildren(...options.map((option) => h("button", { type: "button", className: "chip", "data-value": option, onclick: () => choose(option) }, decorate(option))));
    }
    mark();
    field.hidden = !options.length;
    if (!options.length) close();
  }
  field._close = close;
  return { field, update, open, close, isOpen };
}

export { dropdown };

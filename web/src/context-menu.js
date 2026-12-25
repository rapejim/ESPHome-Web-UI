// Floating menu of a tile or top bar item, used by the edit mode and by the
// copy menu (edit-mode.js). One menu at a time; the arrows, Home and End move
// through it and Escape or a press elsewhere closes it.
import { h } from "./dom.js";

// `checked` makes the item a choice of a set (group, size).
const menuItem = (label, run, checked) => h("button", {
  type: "button", role: checked === undefined ? "menuitem" : "menuitemradio",
  "aria-checked": checked === undefined ? null : String(checked), onclick: run,
}, label);

// Set of related options, separated from the others and with its own heading.
// `row` puts them side by side.
const menuSection = (title, items, row) => h("div", { role: "group", "aria-label": title, className: row ? "row" : null },
  title ? h("small", { "aria-hidden": "true" }, title) : [], [items].flat(2));

function createContextMenu(root) {
  let menu = null, origin = null;
  const close = (focus) => {
    if (!menu) return;
    menu.remove();
    menu = null;
    if (focus && origin?.isConnected) origin.focus();
  };
  const onKey = (event) => {
    const items = [...menu.querySelectorAll("button")], index = items.indexOf(document.activeElement);
    const to = { ArrowDown: index + 1, ArrowRight: index + 1, ArrowUp: index - 1, ArrowLeft: index - 1, Home: 0, End: items.length - 1 }[event.key];
    if (event.key === "Escape" || event.key === "Tab") close(true);
    else if (to === undefined) return;
    else items[(to + items.length) % items.length].focus();
    event.preventDefault();
  };
  return {
    close,
    contains: (node) => !!menu?.contains(node),
    // Opens at (x, y), kept inside the window; `from` gets the focus back.
    open(title, x, y, from, items) {
      close();
      origin = from;
      menu = h("div", { className: "context-menu", role: "menu", "aria-label": title, onkeydown: onKey }, h("strong", { "aria-hidden": "true" }, title), items.flat());
      root.append(menu);
      menu.style.left = Math.max(8, Math.min(x, innerWidth - menu.offsetWidth - 8)) + "px";
      menu.style.top = Math.max(8, Math.min(y, innerHeight - menu.offsetHeight - 8)) + "px";
      menu.querySelector("button").focus({ preventScroll: true });
    },
  };
}

export { createContextMenu, menuItem, menuSection };

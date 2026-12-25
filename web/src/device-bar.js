import { h } from "./dom.js";
import { icon } from "./icons.js";
import { iconFor } from "./icon-map.js";
import { DOMAINS } from "./domains.js";
import * as T from "./i18n/index.js";

// Top bar items mirroring device entities (see isTopEntity in
// dashboard-config.js): sensors become compact metrics and buttons become icon
// buttons that always ask for confirmation (restart, safe mode…).
const ask = (name) => typeof confirm !== "function" || confirm(T.confirmPress(name));

function createDeviceBar(root, send) {
  const items = new Map();
  return {
    set(entity, name) {
      let el = items.get(entity.id);
      if (!el) {
        const value = entity.domain !== "button" && h("span");
        el = value
          ? h("span", { className: "metric" }, icon(iconFor(entity)), value)
          : h("button", { type: "button", className: "metric", onclick: () => ask(el.title) && send(entity.id, "press") }, icon(iconFor(entity)));
        el._value = value;
        el.dataset.barId = entity.id;
        items.set(entity.id, el);
        root.append(el);
      }
      el.title = name;
      el.setAttribute("aria-label", name);
      if (el._value) {
        const v = DOMAINS.sensor.read(entity);
        el._value.textContent = `${v.value} ${v.unit}`.trim();
      }
    },
    remove(id) { items.get(id)?.remove(); items.delete(id); },
    clear() { for (const id of [...items.keys()]) this.remove(id); },
  };
}

export { createDeviceBar };

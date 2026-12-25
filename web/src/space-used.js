// Space the configuration takes on the device, as a percentage, shown by the
// editor and by the bar of the edit mode. The info button toggles a tooltip
// with the bytes, which closes when it loses focus or on a tap elsewhere.
import { CONFIG_LIMIT } from "./dashboard-config.js";
import { h } from "./dom.js";
import * as T from "./i18n/index.js";

// `id` names the tooltip. set(bytes) updates it and says whether they fit.
function createSpaceUsed(className, id) {
  // The short text is for the bar on a phone (07-edit-mode.css).
  const full = h("span", { className: "space-full" }), short = h("span", { className: "space-short" });
  const tip = h("span", { className: "tip", id, role: "tooltip", hidden: true });
  const outside = (event) => { if (!info.contains(event.target)) show(false); };
  const show = (open) => {
    tip.hidden = !open;
    info.setAttribute("aria-expanded", open);
    document[(open ? "add" : "remove") + "EventListener"]("pointerdown", outside);
  };
  const info = h("button", {
    type: "button", className: "info", "aria-label": T.bytesUsed, "aria-expanded": "false", "aria-describedby": id,
    onclick: () => show(tip.hidden), onblur: () => show(false), onkeydown: (event) => { if (event.key === "Escape") show(false); },
  }, "i");
  const element = h("span", { className }, full, short, h("span", { className: "info-wrap" }, info, tip));
  return {
    element,
    set(bytes) {
      const percent = Math.ceil(bytes * 100 / CONFIG_LIMIT), fits = bytes <= CONFIG_LIMIT;
      full.textContent = T.spaceUsed(percent);
      short.textContent = T.spaceShort(percent);
      tip.textContent = `${bytes} / ${CONFIG_LIMIT} bytes`;
      element.classList.toggle("over-limit", !fits);
      return fits;
    },
  };
}

export { createSpaceUsed };

// Floating "back to top" button. It shows once the page has scrolled down and
// can be dragged to the left or right edge of the screen, a side that is
// remembered between visits. A drag never counts as a click.
import { h } from "./dom.js";
import { icon } from "./icons.js";
import * as T from "./i18n/index.js";

const TO_TOP_KEY = "esphome-web-ui.to-top";
const SHOW_AFTER = 600;

function createToTop(storage) {
  let startX = null, moved = false;
  const stop = () => { startX = null; button.style.translate = ""; };
  const button = h("button", {
    className: "to-top", type: "button", "aria-label": T.toTop, hidden: true,
    onclick: () => { if (!moved) scrollTo(0, 0); moved = false; },
    onpointerdown: (event) => { startX = event.clientX; moved = false; button.setPointerCapture?.(event.pointerId); },
    onpointermove: (event) => {
      if (startX == null) return;
      const dx = event.clientX - startX;
      if (Math.abs(dx) > 8) moved = true;
      if (moved) button.style.translate = dx + "px";
    },
    onpointerup: (event) => {
      if (startX != null && moved) {
        const side = event.clientX < innerWidth / 2 ? "left" : "right";
        button.dataset.side = side;
        try { storage?.setItem(TO_TOP_KEY, side); } catch {}
      }
      stop();
    },
    onpointercancel: () => { moved = false; stop(); },
  }, icon("chevron-down"));
  try { button.dataset.side = storage?.getItem(TO_TOP_KEY) === "left" ? "left" : "right"; } catch { button.dataset.side = "right"; }
  const onScroll = () => { button.hidden = scrollY < SHOW_AFTER; };
  return {
    button,
    bind: () => globalThis.addEventListener?.("scroll", onScroll, { passive: true }),
    dispose: () => globalThis.removeEventListener?.("scroll", onScroll),
  };
}

export { TO_TOP_KEY, SHOW_AFTER, createToTop };

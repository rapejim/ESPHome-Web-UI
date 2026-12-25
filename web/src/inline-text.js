// Texts edited in place in the edit mode: names of tiles and groups, device
// title and descriptions. The element is wrapped with a pencil and, when its
// text is not the default one, a button that restores it. The buttons live
// next to the element, never inside, because every state update rewrites it.
import { h } from "./dom.js";
import { icon } from "./icons.js";
import * as T from "./i18n/index.js";

const tool = (className, name, label, onclick) => h("button", { type: "button", className, title: label, "aria-label": label, onclick }, icon(name));
const relabel = (button, label) => { button.title = label; button.setAttribute("aria-label", label); };

// onChange() runs when a text starts or stops being edited.
function createInlineTexts(onChange) {
  // The text being edited: { form, close }.
  let open = null;

  function edit(wrap) {
    open?.close();
    const { value, max, label, optional } = wrap._text;
    const close = () => { open = null; form.remove(); wrap.classList.remove("editing"); onChange(); };
    const cancel = () => { close(); wrap._pencil.focus(); };
    const input = h("input", { type: "text", className: "input", maxLength: String(max), value, "aria-label": label });
    const form = h("form", {
      className: "inline-form",
      onsubmit: (event) => {
        event.preventDefault();
        const text = input.value.trim(), { save } = wrap._text;
        cancel();
        // An empty text only makes sense for a description: it removes it.
        if (text !== value && (text || optional)) save(text);
      },
      onkeydown: (event) => { if (event.key === "Escape") { event.stopPropagation(); cancel(); } },
    }, input,
    h("button", { type: "submit", className: "inline-ok", title: T.confirmText, "aria-label": T.confirmText }, icon("check")),
    tool("inline-no", "close", T.cancelText, cancel));
    open = { form, close };
    wrap.classList.add("editing");
    wrap.append(form);
    input.focus();
    input.select();
    onChange();
  }

  return {
    // Whether a text is waiting to be confirmed or discarded; one that left the page with its
    // tile no longer counts.
    get editing() {
      if (open && !open.form.isConnected) open = null;
      return !!open;
    },
    close: () => open?.close(),
    // text: { value, base (default text, if any), max, label, optional, save(text) }
    // or null to take the buttons away.
    set(element, text) {
      let wrap = element.closest(".inline-text");
      if (!text) { wrap?.replaceWith(element); return; }
      if (!wrap) {
        wrap = h("div", { className: "inline-text" });
        element.replaceWith(wrap);
        wrap._pencil = tool("inline-tool", "pencil", "", () => edit(wrap));
        wrap._restore = tool("inline-tool", "restore", "", () => { const { base, save } = wrap._text; wrap._pencil.focus(); save(base); });
        wrap.append(element, wrap._pencil, wrap._restore);
      }
      wrap._text = text;
      relabel(wrap._pencil, T.editText(text.label));
      relabel(wrap._restore, T.restoreText(text.base || ""));
      wrap._restore.hidden = !text.base || text.value === text.base;
    },
  };
}

export { createInlineTexts };

// Copies text to the clipboard; resolves to whether it worked. The clipboard
// API only exists over HTTPS (or localhost) and devices are usually opened over
// plain HTTP, where a hidden field and execCommand are the only way.
import { h } from "./dom.js";

async function copyText(text) {
  if (globalThis.isSecureContext && globalThis.navigator?.clipboard) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* try the field */ }
  }
  const field = h("textarea", { className: "copy-field", value: text, readOnly: true }), focused = document.activeElement;
  document.body.append(field);
  field.select();
  let copied = false;
  try { copied = document.execCommand("copy"); } catch { /* not available */ }
  field.remove();
  focused?.focus();
  return copied;
}

export { copyText };

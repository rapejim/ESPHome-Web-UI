"use strict";
// Lightweight real DOM (linkedom) for component tests. Call setupDom() before
// creating elements; it installs document, HTMLElement and customElements.
const { parseHTML } = require("linkedom");

function setupDom() {
  const { window, document } = parseHTML("<!doctype html><html><head></head><body></body></html>");
  // linkedom has no focus management: track the focused element by hand.
  let active = null;
  Object.defineProperty(document, "activeElement", { get: () => active, configurable: true });
  window.HTMLElement.prototype.focus = function focus() { active = this; };
  window.HTMLElement.prototype.blur = function blur() { if (active === this) active = null; };
  globalThis.window = window;
  globalThis.document = document;
  globalThis.HTMLElement ??= window.HTMLElement;
  globalThis.customElements ??= window.customElements;
  return document;
}

// Simulate a user event on an element.
function fire(element, type, init = {}) {
  const event = new globalThis.window.Event(type, { bubbles: true });
  Object.assign(event, init);
  element.dispatchEvent(event);
  return event;
}

module.exports = { setupDom, fire };

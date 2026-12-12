"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { setupDom, fire } = require("./fixtures/dom.js");
const { createToTop, TO_TOP_KEY, SHOW_AFTER } = require("../web/src/to-top.js");

const memory = (initial = {}) => ({ data: { ...initial }, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = v; } });
const pointer = (button, type, clientX) => fire(button, type, { clientX, pointerId: 1 });

test("the button appears after scrolling down and scrolls back to the top", () => {
  setupDom();
  let scrolled = null, onScroll = null;
  globalThis.scrollTo = (x, y) => { scrolled = [x, y]; };
  globalThis.addEventListener = (type, fn) => { if (type === "scroll") onScroll = fn; };
  const toTop = createToTop(memory());
  toTop.bind();
  assert.equal(toTop.button.hidden, true);
  assert.equal(toTop.button.getAttribute("aria-label"), "Volver arriba");
  globalThis.scrollY = SHOW_AFTER + 1; onScroll();
  assert.equal(toTop.button.hidden, false);
  toTop.button.click();
  assert.deepEqual(scrolled, [0, 0]);
  globalThis.scrollY = 0; onScroll();
  assert.equal(toTop.button.hidden, true);
  delete globalThis.addEventListener;
});

test("dragging moves the button to the other side, remembers it and is not a click", () => {
  setupDom();
  let scrolled = false;
  globalThis.scrollTo = () => { scrolled = true; };
  globalThis.innerWidth = 400;
  const storage = memory();
  const { button } = createToTop(storage);
  assert.equal(button.dataset.side, "right");
  pointer(button, "pointerdown", 370);
  pointer(button, "pointermove", 200);
  assert.equal(button.style.translate, "-170px");
  pointer(button, "pointerup", 40);
  button.click();
  assert.equal(scrolled, false);
  assert.equal(button.dataset.side, "left");
  assert.equal(storage.data[TO_TOP_KEY], "left");
  assert.equal(button.style.translate, "");
  // A tiny movement is still a tap.
  pointer(button, "pointerdown", 30);
  pointer(button, "pointermove", 34);
  pointer(button, "pointerup", 34);
  button.click();
  assert.equal(scrolled, true);
  assert.equal(createToTop(storage).button.dataset.side, "left");
});

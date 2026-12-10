"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createThemeController, readThemeChoice, resolveTheme, THEME_STORAGE_KEY } = require("../web/src/theme-control.js");

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return { getItem: (key) => (data.has(key) ? data.get(key) : null), setItem: (key, value) => data.set(key, String(value)), removeItem: (key) => data.delete(key), data };
}

function fakeMedia(matches) {
  const listeners = new Set();
  return { matches, addEventListener: (type, fn) => listeners.add(fn), removeEventListener: (type, fn) => listeners.delete(fn), fire(next) { this.matches = next; for (const fn of listeners) fn(); }, listeners };
}

const { setupDom } = require("./fixtures/dom.js");

function fakeButton() {
  const button = setupDom().createElement("button");
  const listeners = new Set();
  button.addEventListener = (type, fn) => listeners.add(fn);
  button.removeEventListener = (type, fn) => listeners.delete(fn);
  button.click = () => { for (const fn of listeners) fn(); };
  button.listeners = listeners;
  return button;
}

test("theme resolves from the system preference in auto mode", () => {
  assert.equal(resolveTheme("auto", true), "light");
  assert.equal(resolveTheme("auto", false), "dark");
  assert.equal(resolveTheme("dark", true), "dark");
  assert.equal(readThemeChoice(memoryStorage({ [THEME_STORAGE_KEY]: "bogus" })), "auto");
  assert.equal(readThemeChoice({ getItem() { throw new Error("blocked"); } }), "auto");
});

test("theme controller follows system changes and cycles the saved choice", () => {
  const target = { dataset: {} };
  const storage = memoryStorage();
  const media = fakeMedia(false);
  const button = fakeButton();
  const controller = createThemeController({ target, button, storage, media });
  assert.equal(target.dataset.theme, "dark");
  assert.equal(button.querySelector("svg").getAttribute("aria-hidden"), "true");
  assert.equal(button.querySelector(".theme-label").textContent, "Auto");
  media.fire(true);
  assert.equal(target.dataset.theme, "light");

  button.click();
  assert.equal(controller.choice, "light");
  assert.equal(storage.data.get(THEME_STORAGE_KEY), "light");
  button.click();
  assert.equal(target.dataset.theme, "dark");
  assert.equal(button.textContent, "Oscuro");
  media.fire(true);
  assert.equal(target.dataset.theme, "dark", "an explicit choice ignores the system preference");
  button.click();
  assert.equal(controller.choice, "auto");
  assert.equal(storage.data.has(THEME_STORAGE_KEY), false);
  assert.match(button.getAttribute("aria-label"), /Tema automático/);

  controller.dispose();
  assert.equal(media.listeners.size, 0);
  assert.equal(button.listeners.size, 0);
});

test("a saved theme is restored on start", () => {
  const target = { dataset: {} };
  createThemeController({ target, storage: memoryStorage({ [THEME_STORAGE_KEY]: "light" }), media: fakeMedia(false) });
  assert.equal(target.dataset.theme, "light");
});

"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { setupDom } = require("./fixtures/dom.js");

const document = setupDom();
// linkedom's <select> has a read-only value: select the matching option instead.
const select = Object.getPrototypeOf(document.createElement("select"));
Object.defineProperty(select, "value", {
  configurable: true,
  get() { return this.querySelector("option[selected]")?.value ?? this.querySelector("option")?.value ?? ""; },
  set(value) { for (const option of this.querySelectorAll("option")) option.toggleAttribute("selected", option.value === value); },
});
const { DashboardEditor } = require("../web/src/dashboard-editor.js");
const { DASHBOARD_CONFIG } = require("../web/src/dashboard-config.js");

const entities = [{ id: "sensor/Consumo", name: "Consumo", domain: "sensor" }];

function editor(storage) {
  const element = new DashboardEditor();
  document.body.append(element);
  element.setData(DASHBOARD_CONFIG, entities, async () => {}, () => {}, false, storage);
  const button = (text) => [...element.querySelectorAll("button")].find((item) => item.textContent === text);
  return { element, save: button("Guardar cambios"), reset: button("Restablecer") };
}

test("with dashboard_storage the editor saves and shows no notice", () => {
  const { element, save, reset } = editor(true);
  assert.equal(element.querySelector(".editor-warning"), null);
  assert.ok(element.querySelector(".editor-help"));
  assert.equal(save.disabled, false);
  assert.equal(reset.disabled, false);
});

test("without dashboard_storage the editor warns and cannot save or reset", () => {
  const { element, save, reset } = editor(false);
  const notice = element.querySelector(".editor-warning");
  assert.ok(notice, "the notice is shown");
  assert.match(notice.textContent, /no tiene el componente dashboard_storage/);
  assert.match(notice.textContent, /dashboard_storage:.*solo ESP32/);
  assert.match(notice.querySelector("a").getAttribute("href"), /\/wiki/);
  assert.equal(element.querySelector(".editor-help"), null);
  assert.equal(save.disabled, true);
  assert.equal(reset.disabled, true);
});

test("editing without dashboard_storage still previews but keeps saving off", () => {
  const previews = [];
  const element = new DashboardEditor();
  document.body.append(element);
  element.setData(DASHBOARD_CONFIG, entities, async () => {}, (config) => previews.push(config), false, false);
  const name = element.querySelector(".editor-field input[type=text]");
  name.value = "Casa";
  name.dispatchEvent(new globalThis.window.Event("input", { bubbles: true }));
  assert.equal(previews.at(-1).deviceName, "Casa");
  const save = [...element.querySelectorAll("button")].find((item) => item.textContent === "Guardar cambios");
  const discard = [...element.querySelectorAll("button")].find((item) => item.textContent === "Descartar");
  assert.equal(save.disabled, true);
  assert.equal(discard.disabled, false);
});

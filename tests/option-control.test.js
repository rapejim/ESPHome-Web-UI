"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { setupDom, fire } = require("./fixtures/dom.js");

function dropdownIn(document) {
  const { dropdown } = require("../web/src/option-control.js");
  const control = dropdown("Modo");
  document.body.append(control.field);
  return control;
}

test("chips are created once and expose the selected value accessibly", () => {
  const document = setupDom();
  const control = dropdownIn(document);
  control.update(["OFF", "HEAT"], "HEAT");
  const chips = () => [...control.field.querySelectorAll(".chip")];
  assert.equal(chips().length, 2);
  assert.deepEqual(chips().map((chip) => chip.getAttribute("aria-pressed")), ["false", "true"]);
  assert.equal(control.field.querySelector(".dd-current").textContent, "HEAT");
  const original = chips()[0];
  control.update(["OFF", "HEAT"], "OFF");
  assert.equal(chips()[0], original, "the same options keep their nodes");
  assert.equal(original.getAttribute("aria-pressed"), "true");
  control.update([], null);
  assert.equal(control.field.hidden, true, "a selector without options is hidden");
});

test("selection uses the latest handler, closes the list and restores focus", () => {
  const document = setupDom();
  const control = dropdownIn(document);
  let chosen = null;
  control.update(["A", "B"], "A", (value) => { chosen = "old:" + value; });
  control.update(["A", "B"], "A", (value) => { chosen = "new:" + value; });
  const toggle = control.field.querySelector(".dd-toggle");
  const list = control.field.querySelector(".chips");
  toggle.click();
  assert.equal(toggle.getAttribute("aria-expanded"), "true");
  assert.equal(list.hidden, false);
  list.children[1].click();
  assert.equal(chosen, "new:B");
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(list.hidden, true);
  assert.equal(document.activeElement, toggle);
  assert.equal(control.field.querySelector(".dd-current").textContent, "B");
});

test("keyboard: arrows open and move, Escape and Tab close", () => {
  const document = setupDom();
  const control = dropdownIn(document);
  control.update(["one", "two", "three"], "two");
  const toggle = control.field.querySelector(".dd-toggle");
  const list = control.field.querySelector(".chips");
  fire(toggle, "keydown", { key: "ArrowDown" });
  assert.equal(control.isOpen(), true);
  assert.equal(document.activeElement, list.children[1], "opens on the selected option");
  fire(list, "keydown", { key: "ArrowDown" });
  assert.equal(document.activeElement, list.children[2]);
  fire(list, "keydown", { key: "ArrowDown" });
  assert.equal(document.activeElement, list.children[0], "wraps around");
  fire(list, "keydown", { key: "End" });
  assert.equal(document.activeElement, list.children[2]);
  fire(list, "keydown", { key: "Escape" });
  assert.equal(control.isOpen(), false);
  assert.equal(document.activeElement, toggle);
  control.open();
  fire(list, "keydown", { key: "Tab" });
  assert.equal(control.isOpen(), false);
});

test("opening a selector closes the other selectors of the same tile", () => {
  const document = setupDom();
  const first = dropdownIn(document), second = dropdownIn(document);
  first.update(["a"], "a");
  second.update(["b"], "b");
  first.open();
  second.open();
  assert.equal(first.isOpen(), false);
  assert.equal(second.isOpen(), true);
});

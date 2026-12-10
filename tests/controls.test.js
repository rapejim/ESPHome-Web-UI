"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { setupDom } = require("./fixtures/dom.js");
const c = require("../web/src/controls.js");

test("numbers distinguish unavailable, empty and invalid values from zero", () => {
  assert.equal(c.num(0), 0);
  assert.equal(c.num("2.5"), 2.5);
  for (const value of [null, undefined, "", "  ", "NA", "abc", NaN, Infinity]) assert.equal(c.num(value), null);
  assert.equal(c.clamp(12, 0, 10), 10);
});

test("numbers are formatted with the precision of the step and the unit", () => {
  assert.equal(c.formatNumber(2, 0.5, "°C"), "2.0 °C");
  assert.equal(c.formatNumber(2, 1), "2");
  assert.equal(c.formatNumber(1.23456, 0.01), "1.23");
  assert.equal(c.formatNumber(null), "—");
});

test("buttons and toggles are accessible buttons", () => {
  setupDom();
  let clicks = 0;
  const button = c.button("Abrir", () => clicks++, "primary");
  assert.equal(button.type, "button");
  assert.equal(button.className, "button primary");
  button.click();
  const toggle = c.toggle("Luz", () => clicks++);
  assert.equal(toggle.getAttribute("role"), "switch");
  assert.equal(toggle.getAttribute("aria-checked"), "false");
  c.setToggle(toggle, true);
  assert.equal(toggle.getAttribute("aria-checked"), "true");
  toggle.click();
  assert.equal(clicks, 2);
  const [row, control] = c.toggleRow("Oscilación", () => {});
  assert.equal(row.textContent, "Oscilación");
  assert.equal(row.lastChild, control);
});

test("slider shows value and min/max bubbles and paints its progress", () => {
  const document = setupDom();
  const changes = [];
  const field = c.slider("Brillo", { format: (v) => v + " %", onChange: (v) => changes.push(v) });
  const input = field.querySelector("input");
  assert.equal(input.type, "range");
  assert.equal(input.getAttribute("aria-label"), "Brillo");
  c.setSlider(field, 25, { min: 0, max: 100, step: 5 });
  assert.equal(field.querySelector("output").textContent, "25 %");
  assert.deepEqual([...field.querySelectorAll(".field-scale span")].map((s) => s.textContent), ["0 %", "100 %"]);
  assert.equal(input.style.getPropertyValue("--p"), "25%");
  input.focus();
  c.setSlider(field, 80);
  assert.equal(String(input.value), "25", "a slider in use keeps the user's value");
  c.setSlider(field, 80, { force: true });
  assert.equal(c.sliderValue(field), 80);
  input.dispatchEvent(new window.Event("change"));
  assert.deepEqual(changes, [80]);
  document.activeElement.blur();
});

test("number box keeps what the user types", () => {
  setupDom();
  const input = c.numberInput("Valor", () => {});
  c.setNumberInput(input, 4, { step: 0.5 });
  assert.equal(String(input.value), "4");
  input.focus();
  c.setNumberInput(input, 9);
  assert.equal(String(input.value), "4");
});

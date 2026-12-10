"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const css = fs.readFileSync(path.join(__dirname, "../web/poc.css"), "utf8");

function count(selector) {
  return css.split(selector).length - 1;
}

test("all domain range controls use the shared slider skin", () => {
  assert.match(css, /\.range-slider::-webkit-slider-runnable-track/);
  assert.match(css, /\.range-slider::-moz-range-thumb/);
  assert.doesNotMatch(css, /\.fan-speed::-(?:webkit|moz)-/);
  assert.doesNotMatch(css, /\.climate-temperature::-(?:webkit|moz)-/);
});

test("fan animation has one canonical keyframe definition", () => {
  assert.equal(count("@keyframes fan-spin"), 1);
  assert.match(css, /\.fan-icon\.fan-running svg\s*\{[^}]*animation:\s*fan-spin 0\.85s linear infinite/s);
});

test("climate card and editor group layout are not redefined by legacy blocks", () => {
  assert.equal(count(".climate-card {"), 2);
  assert.equal(count(".editor-groups{"), 1);
  assert.match(css, /\.editor-groups\s*\{\s*display:\s*grid/s);
});

test("select options keep one shared visibility and layout definition", () => {
  assert.equal(count(".select-options[hidden]"), 0, "the global [hidden] rule covers every component");
  assert.match(css, /\[hidden\]\s*\{\s*display:\s*none !important/);
  assert.equal(count(".select-option{"), 0);
  assert.equal(count(".select-option {"), 1);
  assert.match(css, /\.select-options\s*\{[^}]*max-height:\s*240px/s);
});

test("domain-specific labels and spacing retain their effective presentation", () => {
  assert.match(css, /\.fan-settings\s*\{[^}]*margin-bottom:\s*14px/s);
  assert.match(css, /\.fan-speed-control\s*\{[^}]*color:\s*var\(--fg-3\);[^}]*font-size:\s*\.8rem/s);
  assert.match(css, /\.climate-current\s*\{[^}]*white-space:\s*nowrap/s);
  assert.match(css, /\.select-current-value\s*\{[^}]*text-overflow:\s*ellipsis;[^}]*white-space:\s*nowrap/s);
});

test("responsive and reduced-motion safeguards remain present", () => {
  assert.match(css, /@media \(max-width: 799px\)/);
  assert.match(css, /@media \(max-width: 520px\)/);
  assert.match(css, /@media \(max-width: 380px\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /animation: fan-spin 0\.85s linear infinite !important/);
});

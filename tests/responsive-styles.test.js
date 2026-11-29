"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const css = fs.readFileSync(path.join(__dirname, "../web/poc.css"), "utf8");

test("fan card and speed slider use the available grid width", () => {
  assert.match(css, /\.fan-card\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/s);
  assert.match(css, /\.fan-speed-control\s*\{[^}]*grid-template-columns:\s*76px\s+minmax\(0,\s*1fr\)/s);
  assert.match(css, /\.fan-speed-control \.fan-speed\s*\{[^}]*width:\s*100%/s);
});

test("log toolbar wraps at narrow viewport widths", () => {
  assert.match(css, /\.logs-toolbar\s*\{[^}]*flex-wrap:\s*wrap/s);
  assert.match(css, /@media\s*\(max-width:\s*380px\)/);
  assert.match(css, /\.logs-actions\s*\{[^}]*width:\s*100%/s);
});

test("very narrow layouts collapse sensor and climate grids", () => {
  assert.match(css, /@media\s*\(max-width:\s*380px\)\s*\{[^}]*\.sensor-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/s);
  assert.match(css, /\.climate-controls,\s*\.climate-target,\s*\.select-options\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/s);
});

test("reduced-motion preference disables continuous animations", () => {
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /animation-duration:\s*0\.01ms/);
});

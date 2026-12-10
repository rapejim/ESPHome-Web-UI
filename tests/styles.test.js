"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const css = fs.readFileSync(path.join(__dirname, "../web/poc.css"), "utf8");
const count = (text) => css.split(text).length - 1;

test("primitives are styled once and shared by every domain", () => {
  for (const selector of [".button {", ".toggle {", ".range::-webkit-slider-thumb", ".range::-moz-range-thumb", ".chip {", ".dd-toggle {", ".field {", ".tile {"]) {
    assert.equal(count("\n" + selector), 1, selector);
  }
  assert.doesNotMatch(css, /\.(?:fan|cover|climate|light|number|select)-[\w-]+::-(?:webkit|moz)-/, "no per-domain slider skins");
  assert.doesNotMatch(css, /\.(?:light|cover|fan|climate)-(?:on|off|open|close|stop)\b/, "no per-domain buttons");
});

test("tiles take a size and a tint", () => {
  assert.match(css, /\.grid\s*\{[^}]*grid-auto-flow:\s*dense/);
  assert.match(css, /\.tile\[data-size\^="2"\]\s*\{\s*grid-column:\s*span 2/);
  assert.match(css, /\.tile\.on\s*\{[^}]*rgb\(var\(--tint\)/);
});

test("touch targets are at least 44 px", () => {
  for (const rule of [/\.button\s*\{[^}]*min-height:\s*44px/, /\.toggle\s*\{[^}]*height:\s*44px/, /\.chip\s*\{[^}]*min-height:\s*44px/, /\.dd-toggle\s*\{[^}]*min-height:\s*44px/]) assert.match(css, rule);
});

test("focus is visible and motion can be reduced", () => {
  assert.match(css, /:is\(button, input, select, summary\):focus-visible\s*\{[^}]*outline/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[^{]*\{[^}]*animation-duration:\s*\.01ms/);
  assert.equal(count("@keyframes spin"), 1);
});

test("tile sizes span columns and rows of a shared row height", () => {
  assert.match(css, /\.grid\s*\{[^}]*grid-auto-rows:\s*minmax\(140px, auto\)/);
  assert.match(css, /\.tile\[data-size\$="2"\]\s*\{\s*grid-row:\s*span 2/);
  assert.match(css, /\.tile\[data-size\$="3"\]\s*\{\s*grid-row:\s*span 3/);
});

test("the layout adapts per form factor with grid areas and no horizontal overflow", () => {
  assert.match(css, /\.grid\s*\{[^}]*grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/, "three columns on phones");
  for (const width of [600, 1024, 1440]) assert.match(css, new RegExp(`@media \\(min-width: ${width}px\\)`), `${width} px breakpoint`);
  assert.match(css, /\.shell > \.logs-section\s*\{\s*grid-area:\s*1 \/ 3/, "log docked on the right on desktop");
  assert.match(css, /env\(safe-area-inset-top\)/);
  assert.match(css, /min-width:\s*320px/);
});

test("controls use an accent that stays visible with near-white tints", () => {
  assert.match(css, /--accent:\s*color-mix\(in srgb, rgb\(var\(--tint\)\) 72%, var\(--tint-ink\)\)/);
  assert.match(css, /\.toggle\[aria-checked="true"\]::before\s*\{[^}]*background:\s*var\(--accent\)/);
  assert.doesNotMatch(css, /\.range[^{]*\{[^}]*rgb\(var\(--tint\)\)/, "sliders use --accent");
});

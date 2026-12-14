"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { checkBudget, formatReport, measureAssets } = require("../scripts/size.js");
const { LANGUAGES } = require("../scripts/build.js");

const root = path.join(__dirname, "..");

function loadGlobals(file) {
  const defined = new Map();
  class HTMLElement {}
  const context = {
    HTMLElement,
    customElements: { get: (name) => defined.get(name), define: (name, ctor) => defined.set(name, ctor) },
    console,
  };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
  const names = Object.keys(context).filter((name) => !["HTMLElement", "customElements", "console", "globalThis"].includes(name));
  return { names: names.sort(), elements: [...defined.keys()].sort() };
}

test("bundles run in their own scope and only register the custom elements", () => {
  const readable = loadGlobals("web/poc.js");
  assert.deepEqual(readable.names, [], "no module leaks into the global scope");
  for (const lang of LANGUAGES) {
    const minified = loadGlobals(`web/dist/ui.min.${lang}.js`);
    assert.deepEqual(minified.names, []);
    assert.deepEqual(minified.elements, ["dashboard-editor", "esp-app"]);
    assert.deepEqual(minified.elements, readable.elements);
  }
});

test("minified bundles keep the application version", () => {
  const version = require("../package.json").version;
  for (const lang of LANGUAGES) {
    assert.match(fs.readFileSync(path.join(root, `web/dist/ui.min.${lang}.js`), "utf8"), new RegExp(`v${version.replaceAll(".", "\\.")}`));
  }
});

test("ESPHome examples embed the minified frontend in one language", () => {
  for (const example of ["esp32-basic.yaml", "esp32-c6-mini.yaml"]) {
    const yaml = fs.readFileSync(path.join(root, "examples", example), "utf8");
    assert.match(yaml, /js_include:\s*"\.\.\/web\/dist\/ui\.min\.(es|en)\.js"/);
    assert.match(yaml, /css_include:\s*"\.\.\/web\/dist\/ui\.min\.css"/);
  }
});

test("size budget reports files over the limit", () => {
  const failures = checkBudget([
    { file: "a.js", raw: 120, gzip: 40, budget: { raw: 100, gzip: 50 } },
    { file: "b.css", raw: 10, gzip: 5, budget: { raw: 100, gzip: 50 } },
    { file: "c.js", raw: null, gzip: null, budget: { raw: 100, gzip: 50 } },
    { file: "d.js", raw: 999, gzip: 999, budget: null },
  ]);
  assert.equal(failures.length, 2);
  assert.match(failures[0], /a\.js raw size 120 B exceeds the budget of 100 B by 20 B/);
  assert.match(failures[1], /c\.js is missing/);
});

test("current frontend files are within the size budget", () => {
  const measurements = measureAssets(root);
  assert.deepEqual(checkBudget(measurements), []);
  for (const lang of LANGUAGES) {
    assert.match(formatReport(measurements), new RegExp(`web/dist/ui\\.min\\.${lang}\\.js`));
  }
});

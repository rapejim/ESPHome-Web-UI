"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { setupDom } = require("./fixtures/dom.js");
const { h, svg } = require("../web/src/dom.js");

test("h() builds elements with properties, attributes, listeners and children", () => {
  setupDom();
  let clicks = 0;
  const node = h("button", { className: "button primary", type: "button", "aria-label": "Pulsar", "data-value": "x", role: "switch", onclick: () => clicks++ }, "Uno", null, false, ["Dos", h("span", null, "Tres")]);
  assert.equal(node.className, "button primary");
  assert.equal(node.getAttribute("aria-label"), "Pulsar");
  assert.equal(node.dataset.value, "x");
  assert.equal(node.getAttribute("role"), "switch");
  assert.equal(node.textContent, "UnoDosTres");
  node.click();
  assert.equal(clicks, 1);
});

test("h() never interprets text as HTML", () => {
  setupDom();
  const node = h("p", null, '<img src=x onerror="alert(1)">');
  assert.equal(node.children.length, 0);
  assert.equal(node.textContent, '<img src=x onerror="alert(1)">');
});

test("svg() draws stroked paths and filled paths marked with *", () => {
  setupDom();
  const icon = svg(["M0 0h1", "*M1 1h1"], 32);
  assert.equal(icon.getAttribute("viewBox"), "0 0 32 32");
  assert.equal(icon.getAttribute("aria-hidden"), "true");
  const paths = [...icon.querySelectorAll("path")];
  assert.deepEqual(paths.map((p) => p.getAttribute("d")), ["M0 0h1", "M1 1h1"]);
  assert.equal(paths[1].getAttribute("class"), "fill");
});

test("no module builds its structure with innerHTML", () => {
  const dir = path.join(__dirname, "../web/src");
  for (const file of fs.readdirSync(dir).filter((name) => name.endsWith(".js"))) {
    assert.doesNotMatch(fs.readFileSync(path.join(dir, file), "utf8"), /innerHTML|insertAdjacentHTML|outerHTML/, file);
  }
});

"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { setupDom } = require("./fixtures/dom.js");
const { createLogPanel, LIMIT } = require("../web/src/log-panel.js");

const mount = () => {
  setupDom();
  const log = createLogPanel();
  const $ = (selector) => log.panel.querySelector(selector);
  const lines = () => log.panel.querySelectorAll(".log-line");
  const button = (text) => [...log.panel.querySelectorAll("button")].find((b) => b.textContent === text);
  return { log, $, lines, button };
};

test("lines keep their level, strip colour codes and the summary shows the latest", () => {
  const { log, $, lines } = mount();
  log.append("\u001b[0;33m[W][wifi:120]: Signal strength is weak\u001b[0m", new Date("2026-01-15T10:30:00Z"));
  assert.equal(lines().length, 1);
  assert.equal(lines()[0].dataset.level, "W");
  assert.equal($(".log-message").textContent, "[W][wifi:120]: Signal strength is weak");
  assert.equal($(".log-last").textContent, "[W][wifi:120]: Signal strength is weak");
  assert.equal($("#log-count").textContent, "1");
  assert.equal($(".logs-empty"), null);
});

test("level filters hide lines through CSS without rebuilding them", () => {
  const { log, $, lines } = mount();
  log.append("[D][sensor]: a");
  log.append("[E][api]: b");
  const debug = $('.log-level[data-level="D"]');
  debug.click();
  assert.equal(debug.getAttribute("aria-pressed"), "false");
  assert.equal($("#device-logs").dataset.hide, "D");
  $('.log-level[data-level="V"]').click();
  assert.equal($("#device-logs").dataset.hide, "DV");
  debug.click();
  assert.equal($("#device-logs").dataset.hide, "V");
  assert.equal(lines().length, 2);
});

test("pause holds new lines, bounded, and resume shows them", () => {
  const { log, $, lines, button } = mount();
  log.append("[I][app]: before");
  button("Pausar").click();
  for (let i = 0; i < LIMIT + 10; i++) log.append(`[D][x]: ${i}`);
  assert.equal(lines().length, 1, "nothing is drawn while paused");
  assert.match($("#log-status").textContent, new RegExp(`${LIMIT} pendientes`));
  assert.equal($(".log-last").textContent, `[D][x]: ${LIMIT + 9}`, "the summary still follows the device");
  button("Reanudar").click();
  assert.equal(lines().length, LIMIT);
  assert.equal(lines()[LIMIT - 1].textContent.endsWith(`${LIMIT + 9}`), true);
  assert.equal($("#log-count").textContent, String(LIMIT));
});

test("clearing also drops paused lines", () => {
  const { log, lines, button } = mount();
  button("Pausar").click();
  log.append("[I][app]: x");
  button("Limpiar").click();
  button("Reanudar").click();
  assert.equal(lines().length, 0);
});

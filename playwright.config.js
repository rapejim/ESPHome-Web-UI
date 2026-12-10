"use strict";
// Visual regression tests: the UI is rendered against the simulated device of
// scripts/dev-server.js in the four reference form factors. Reference
// screenshots live in tests/visual/__screenshots__ and are platform-agnostic,
// so CI and local runs must use the same Chromium build and the Inter font.
const { defineConfig } = require("@playwright/test");

const port = Number(process.env.VISUAL_PORT) || 4173;

module.exports = defineConfig({
  testDir: "tests/visual",
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  outputDir: "test-results/visual",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never", outputFolder: "test-results/visual-report" }]] : "list",
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.01, threshold: 0.2, animations: "disabled", caret: "hide", scale: "css" },
  },
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    locale: "es-ES",
    timezoneId: "Europe/Madrid",
    trace: "off",
  },
  projects: [
    { name: "mobile", use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: "tablet", use: { viewport: { width: 820, height: 1180 }, hasTouch: true } },
    { name: "laptop", use: { viewport: { width: 1280, height: 800 } } },
    { name: "desktop", use: { viewport: { width: 1920, height: 1080 } } },
  ],
  webServer: {
    command: `node scripts/dev-server.js --frozen --port ${port}`,
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 15000,
  },
});

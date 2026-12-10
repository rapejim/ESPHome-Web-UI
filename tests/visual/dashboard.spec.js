"use strict";
const { test, expect } = require("@playwright/test");

// Fixed instant so log timestamps are stable in the screenshots.
const FIXED_TIME = new Date("2026-01-15T10:30:00+01:00");
const ENTITY_COUNT = require("../fixtures/demo-device.js").createDemoDevice().state.size;

async function openDashboard(page, colorScheme) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    // A device without saved dashboard configuration answers 404, as the ESP does.
    if (message.type() === "error" && !/status of 404/.test(message.text())) errors.push(message.text());
  });
  await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
  await page.clock.setFixedTime(FIXED_TIME);
  await page.goto("/");
  await expect(page.locator("#connection-status")).toHaveClass(/online/);
  await expect(page.locator("#dashboard-sections [data-entity-id], #dashboard-sections .card")).not.toHaveCount(0);
  await expect(page.locator("#log-count")).toHaveText("3");
  return errors;
}

for (const colorScheme of ["dark", "light"]) {
  test(`dashboard renders every demo entity (${colorScheme})`, async ({ page }, testInfo) => {
    const errors = await openDashboard(page, colorScheme);
    for (const name of ["Temperatura salón", "Luz RGB", "Climatización", "Persiana salón", "Modo", "Cerradura"]) {
      await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "no horizontal scroll").toBeLessThanOrEqual(0);
    await expect(page).toHaveScreenshot(`${testInfo.project.name}-${colorScheme}.png`, { fullPage: true });
    expect(errors).toEqual([]);
  });
}

test("commands sent from the UI reach the simulated device", async ({ page }) => {
  await openDashboard(page, "dark");
  const card = page.locator('[data-entity-id="switch/Relé riego"]');
  await expect(card.locator(".actuator-state")).toHaveText("Apagado");
  await card.getByRole("button", { name: "Encender" }).click();
  await expect(card.locator(".actuator-state")).toHaveText("Encendido");
  await expect(page.locator("#log-count")).toHaveText("4");
});

test("demo fixture covers every entity", async ({ page }) => {
  await openDashboard(page, "dark");
  const rendered = await page.locator("#dashboard-sections article").count();
  expect(rendered).toBeGreaterThanOrEqual(ENTITY_COUNT);
});

test("theme follows the system and can be chosen manually", async ({ page }) => {
  await openDashboard(page, "light");
  const html = page.locator("html");
  const toggle = page.locator("#theme-toggle");
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(toggle).toHaveText("Auto");
  await toggle.click();
  await toggle.click();
  await expect(toggle).toHaveText("Oscuro");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("#theme-toggle")).toHaveText("Oscuro");
  await expect(html).toHaveAttribute("data-theme", "dark");
});

test("a cover without position support never shows the position slider", async ({ page }) => {
  await openDashboard(page, "dark");
  const garage = page.locator('[data-entity-id="cover/Puerta garaje"]');
  await expect(garage.locator(".cover-position-control")).toBeHidden();
  await garage.getByRole("button", { name: "Abrir" }).click();
  await expect(garage.locator(".cover-state")).toHaveText("Abierta");
  await expect(garage.locator(".cover-position-control")).toBeHidden();
});

test("climate action follows the mode and is translated", async ({ page }) => {
  await openDashboard(page, "dark");
  const climate = page.locator('[data-entity-id="climate/Climatización"]');
  await expect(climate.locator(".climate-status")).toHaveText("Calor · Calentando");
});

"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test, expect, chromium } = require("@playwright/test");

// Fixed instant so log timestamps are stable in the screenshots.
const FIXED_TIME = new Date("2026-01-15T10:30:00+01:00");
const ENTITY_COUNT = require("../fixtures/demo-device.js").createDemoDevice().state.size;

async function openDashboard(page, colorScheme, url = "/") {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
  await page.clock.setFixedTime(FIXED_TIME);
  await page.goto(url);
  await expect(page.locator("#connection-status")).toHaveClass(/online/);
  await expect(page.locator("#dashboard-sections .tile")).not.toHaveCount(0);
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
  await expect(card.locator(".tile-state")).toHaveText("Apagado");
  await card.getByRole("switch").click();
  await expect(card.locator(".tile-state")).toHaveText("Encendido");
  await expect(card.getByRole("switch")).toHaveAttribute("aria-checked", "true");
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

test("the page can be installed as an app named after the device", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "laptop", "Installability does not depend on the screen.");
  const errors = await openDashboard(page, "dark");
  await expect(page.locator("#device-title")).toHaveText("Dispositivo demo");
  const manifest = await page.evaluate(() => {
    const href = document.querySelector('link[rel="manifest"]').href;
    return JSON.parse(decodeURIComponent(href.slice(href.indexOf(",") + 1)));
  });
  expect(manifest).toMatchObject({ name: "Dispositivo demo", start_url: "/", display: "standalone" });
  expect(manifest.icons[0]).toMatchObject({ sizes: "512x512", type: "image/png" });
  // Chromium itself checks the manifest and icon; localhost counts as secure.
  // The headless shell of the other tests does not check installability, so
  // this uses full Chromium with a regular (not incognito) profile.
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "esphome-web-ui-"));
  const browser = await chromium.launchPersistentContext(profile, { channel: "chromium" });
  try {
    const app = await browser.newPage();
    await app.goto(testInfo.project.use.baseURL);
    await expect(app.locator("#device-title")).toHaveText("Dispositivo demo");
    const cdp = await browser.newCDPSession(app);
    await expect.poll(async () => (await cdp.send("Page.getInstallabilityErrors")).installabilityErrors.map((e) => e.errorId)).toEqual([]);
  } finally {
    await browser.close();
    fs.rmSync(profile, { recursive: true, force: true });
  }
  // theme-color follows the theme.
  const themeColor = () => page.locator('meta[name="theme-color"]').getAttribute("content");
  const dark = await themeColor();
  await page.locator("#theme-toggle").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await themeColor()).not.toBe(dark);
  expect(errors).toEqual([]);
});

test("a cover without position support never shows the position slider", async ({ page }) => {
  await openDashboard(page, "dark");
  const garage = page.locator('[data-entity-id="cover/Puerta garaje"]');
  const position = garage.getByRole("slider", { name: "Posición", includeHidden: true });
  await expect(position).toBeHidden();
  await garage.getByRole("button", { name: "Abrir" }).click();
  await expect(garage.locator(".tile-state")).toHaveText("Abierta");
  await expect(position).toBeHidden();
});

test("climate action follows the mode and is translated", async ({ page }) => {
  await openDashboard(page, "dark");
  const climate = page.locator('[data-entity-id="climate/Climatización"]');
  await expect(climate.locator(".tile-state")).toHaveText("Calor · Calentando");
});

test("tile controls send commands: drop-down, slider and light toggle", async ({ page }) => {
  await openDashboard(page, "dark");
  const select = page.locator('[data-entity-id="select/Modo"]');
  await select.getByRole("button", { name: /Opción/ }).click();
  await select.getByRole("button", { name: "Eco" }).click();
  await expect(select.locator(".dd-current")).toHaveText("Eco");
  await expect(page.locator("#log-count")).toHaveText("4");
  // The tile stays visible and keeps every option after the device answers.
  await expect(select).toBeVisible();
  await select.getByRole("button", { name: /Opción/ }).click();
  await expect(select.locator(".chip")).toHaveCount(4);

  const number = page.locator('[data-entity-id="number/Brillo pantalla"]');
  const slider = number.getByRole("slider", { name: "Valor" });
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await expect(number.locator("output")).toHaveText("65 %");
  await expect(page.locator("#log-count")).toHaveText("5");

  const light = page.locator('[data-entity-id="light/Luz cálida"]');
  await light.getByRole("switch").click();
  await expect(light).toHaveClass(/\bon\b/);
  await expect(light.locator(".tile-state")).toHaveText("Encendida");
});

test("an entity tile size can be changed in the editor", async ({ page }) => {
  await openDashboard(page, "dark");
  const sensor = page.locator('[data-entity-id="sensor/Consumo"]');
  await expect(sensor).toHaveAttribute("data-size", "1x1");
  await page.getByText("Configurar dashboard").click();
  await page.getByText("Entidades", { exact: true }).click();
  const row = page.locator(".editor-entity", { hasText: "sensor/Consumo" });
  const height = (await sensor.boundingBox()).height;
  await row.getByLabel("Tamaño").selectOption("2x2");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(sensor).toHaveAttribute("data-size", "2x2");
  const box = await sensor.boundingBox();
  expect(box.height, "a 2x2 tile spans two rows").toBeGreaterThan(1.5 * height);
  await expect(sensor.locator(".tile-value strong")).toHaveText("905");
});

test("group navigation filters the dashboard with keyboard and touch", async ({ page }, testInfo) => {
  await openDashboard(page, "dark");
  const nav = page.getByRole("navigation", { name: "Secciones" });
  const section = (title) => page.locator("#dashboard-sections .section", { has: page.getByRole("heading", { name: title }) });
  const tap = (locator) => testInfo.project.use.hasTouch ? locator.tap() : locator.click();
  await tap(nav.getByRole("button", { name: "Controles" }));
  await expect(nav.getByRole("button", { name: "Controles" })).toHaveAttribute("aria-current", "page");
  await expect(section("Controles")).toBeVisible();
  await expect(section("Estado ambiental")).toBeHidden();
  await nav.getByRole("button", { name: "Todo" }).focus();
  await page.keyboard.press("Enter");
  await expect(section("Estado ambiental")).toBeVisible();
  await nav.getByRole("button", { name: "Configuración", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".dashboard-editor")).toHaveAttribute("open", "");
  await expect(page.locator("#dashboard-sections")).toBeHidden();
  const logs = nav.getByRole("button", { name: "Registro" });
  // From 1440 px the log is docked and always visible.
  if (await logs.isVisible()) {
    await tap(logs);
    await expect(page.locator(".logs-panel")).toHaveAttribute("open", "");
  }
  await expect(page.locator(".logs-panel summary")).toContainText("Signal strength is weak");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("numeric tiles draw a trend as their value changes", async ({ page }) => {
  await openDashboard(page, "dark");
  const number = page.locator('[data-entity-id="number/Brillo pantalla"]');
  const slider = number.getByRole("slider", { name: "Valor" });
  await expect(number.locator(".spark")).toHaveCount(0);
  for (let i = 1; i <= 3; i++) {
    await page.clock.setFixedTime(FIXED_TIME.getTime() + i * 2000);
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(number.locator("output")).toHaveText(`${60 + i * 5} %`);
    // The device sends the new state before its log line: once the log
    // arrives, the sample was taken at this second and the clock can move on.
    await expect(page.locator("#log-count")).toHaveText(String(3 + i));
  }
  await expect(number.locator(".spark polyline")).toHaveAttribute("points", /^(\S+ ){2,}\S+$/);
});

test("the top bar shows device metrics and confirms a restart", async ({ page }) => {
  await openDashboard(page, "dark");
  const bar = page.locator("#device-actions");
  await expect(bar.getByLabel("Señal WiFi")).toHaveText("-61 dBm");
  await expect(bar.getByLabel("Tiempo activo")).toHaveText("3d 4h");
  await expect(bar.getByLabel("Temperatura interna")).toHaveText("41.2 °C");
  const dialogs = [];
  page.on("dialog", (dialog) => { dialogs.push(dialog.message()); dialog.dismiss(); });
  await bar.getByRole("button", { name: "Reiniciar" }).click();
  expect(dialogs).toEqual(["¿Reiniciar?"]);
  await expect(page.locator("#log-count")).toHaveText("3");
});

test("the editor previews changes live, discards them and has a balanced footer", async ({ page }, testInfo) => {
  await openDashboard(page, "dark");
  await page.getByText("Configurar dashboard").click();
  await page.getByText("Entidades", { exact: true }).click();
  const sensor = page.locator('[data-entity-id="sensor/Consumo"]');
  const row = page.locator(".editor-entity", { hasText: "sensor/Consumo" });
  await row.getByPlaceholder("Título", { exact: true }).fill("Energía");
  await expect(sensor.locator(".tile-name")).toHaveText("Energía");
  const footer = page.locator(".editor-footer");
  await expect(footer.getByText(/^Espacio usado: \d+ %$/)).toBeVisible();
  // The info button opens the bytes tooltip, closes it again and on a tap elsewhere.
  const info = footer.getByRole("button", { name: "Bytes ocupados" });
  const tip = footer.getByRole("tooltip");
  await expect(tip).toBeHidden();
  await info.click();
  await expect(tip).toHaveText(/^\d+ \/ 4096 bytes$/);
  await expect(info).toHaveAttribute("aria-expanded", "true");
  // The tooltip sits above the footer, so the capture starts 40 px higher.
  const box = await footer.boundingBox();
  await expect(page).toHaveScreenshot(`editor-footer-${testInfo.project.name}.png`, { clip: { x: box.x, y: box.y - 40, width: box.width, height: box.height + 40 } });
  await info.click();
  await expect(tip).toBeHidden();
  await info.click();
  await page.locator("#device-title").click();
  await expect(tip).toBeHidden();
  await footer.getByRole("button", { name: "Descartar" }).click();
  await expect(sensor.locator(".tile-name")).toHaveText("Consumo");
  await expect(footer.getByRole("button", { name: "Descartar" })).toBeDisabled();
  // The WiFi signal is diagnostic: its group is the one ESPHome metadata gives.
  const wifi = page.locator(".editor-entity", { hasText: "sensor/Señal WiFi" });
  await expect(wifi.getByRole("radiogroup", { name: "Grupo" }).getByRole("radio", { name: "Sistema" })).toBeChecked();
  // Group chips: choosing another one moves the tile in the preview.
  await wifi.getByText("Estado ambiental", { exact: true }).click();
  await expect(page.locator('#dashboard-sections .section[data-group-id="readings"] [data-entity-id="sensor/Señal WiFi"]')).toHaveCount(1);
  // Top bar: three-position switch, Sí on the left and No on the right.
  const top = wifi.getByRole("slider", { name: "Barra superior" });
  await expect(top).toHaveAttribute("aria-valuetext", "Auto");
  await top.focus();
  await page.keyboard.press("ArrowRight");
  await expect(top).toHaveAttribute("aria-valuetext", "No");
  await expect(page.locator("#device-actions").getByLabel("Señal WiFi")).toHaveCount(0);
  await page.keyboard.press("Home");
  await expect(top).toHaveAttribute("aria-valuetext", "Sí");
  await expect(page.locator("#device-actions").getByLabel("Señal WiFi")).toHaveCount(1);
});

// ESPHome's web_server answers the unknown path with 404 (recent versions or
// captive_portal) or closes the connection without a reply.
for (const answer of ["404", "closed"]) {
  test(`without dashboard_storage the editor previews changes but cannot save (${answer})`, async ({ page }, testInfo) => {
    const calls = [];
    await page.route("**/dashboard-config", (route) => {
      calls.push(route.request().method());
      return answer === "404" ? route.fulfill({ status: 404, body: "" }) : route.abort("connectionclosed");
    });
    const errors = await openDashboard(page, "dark");
    await page.getByText("Configurar dashboard").click();
    const notice = page.getByRole("note");
    await expect(notice).toContainText("Este dispositivo no tiene el componente dashboard_storage.");
    await expect(notice.getByRole("link", { name: "Cómo añadirlo" })).toHaveAttribute("href", /\/wiki/);
    const footer = page.locator(".editor-footer");
    await expect(footer.getByRole("button", { name: "Guardar cambios" })).toBeDisabled();
    await expect(footer.getByRole("button", { name: "Restablecer" })).toBeDisabled();
    await page.locator(".editor-field", { hasText: "Nombre del panel" }).locator("input").fill("Casa");
    await expect(page.locator("#device-title")).toHaveText("Casa");
    await expect(footer.getByRole("button", { name: "Guardar cambios" })).toBeDisabled();
    if (answer === "404") await expect(notice).toHaveScreenshot(`storage-missing-${testInfo.project.name}.png`);
    // The read and, after a closed connection, its one retry; never a save.
    expect(calls).toEqual(answer === "404" ? ["GET"] : ["GET", "GET"]);
    // Only the browser's own lines for the failed request; nothing from the UI.
    expect(errors.filter((text) => !/status of 404|ERR_CONNECTION_CLOSED|ERR_EMPTY_RESPONSE/.test(text))).toEqual([]);
    await expect(page.locator("#feedback")).toHaveText("");
  });
}

test("the log filters by level, pauses and opens as a bottom sheet on phones", async ({ page }, testInfo) => {
  await openDashboard(page, "dark");
  const nav = page.getByRole("navigation", { name: "Secciones" });
  const logs = nav.getByRole("button", { name: "Registro" });
  if (await logs.isVisible()) await logs.click();
  const panel = page.locator(".logs-panel");
  await expect(panel).toHaveAttribute("open", "");
  const warning = panel.locator('.log-line[data-level="W"]');
  await expect(warning).toBeVisible();
  await panel.getByRole("button", { name: "W", exact: true }).click();
  await expect(warning).toBeHidden();
  await panel.getByRole("button", { name: "Pausar" }).click();
  await expect(panel.locator("#log-status")).toHaveText("En pausa");
  if (testInfo.project.name === "mobile") {
    const box = await page.locator(".logs-section").boundingBox();
    expect(Math.round(box.y + box.height), "docked to the bottom of the screen").toBe(page.viewportSize().height);
    await expect(page.locator("#dashboard-sections")).toBeVisible();
    await expect(page).toHaveScreenshot("log-sheet-mobile.png");
  }
});

test("a floating button goes back to the top and can be dragged to the other side", async ({ page }, testInfo) => {
  await openDashboard(page, "dark");
  await page.getByText("Configurar dashboard").click();
  await page.getByText("Entidades", { exact: true }).click();
  const toTop = page.getByRole("button", { name: "Volver arriba" });
  await page.evaluate(() => scrollTo(0, 0));
  await expect(toTop).toBeHidden();
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(toTop).toBeVisible();
  await expect(toTop).toHaveAttribute("data-side", "right");
  if (testInfo.project.name === "mobile") await expect(page).toHaveScreenshot("to-top-mobile.png");
  // Dragging it past the middle of the screen moves it to the left edge.
  const box = await toTop.boundingBox();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(box.x - 100, y, { steps: 4 });
  await page.mouse.move(40, y, { steps: 4 });
  await page.mouse.up();
  await expect(toTop).toHaveAttribute("data-side", "left");
  expect(await page.evaluate(() => scrollY), "a drag does not scroll").toBeGreaterThan(600);
  expect((await toTop.boundingBox()).x).toBeLessThan(page.viewportSize().width / 2);
  await toTop.click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(toTop).toBeHidden();
  await page.reload();
  await expect(page.locator("#connection-status")).toHaveClass(/online/);
  await expect(page.locator(".to-top")).toHaveAttribute("data-side", "left");
});

// English bundle (ui.min.en.js), served by the simulator for /?lang=en. Entity
// names come from the device, so they stay as the demo YAML writes them.
test.describe("English interface", () => {
  test.use({ locale: "en-US" });

  test("the interface, dates and confirmations are in English", async ({ page }, testInfo) => {
    const errors = await openDashboard(page, "dark", "/?lang=en");
    expect(await page.evaluate(() => document.documentElement.lang)).toBe("en");
    await expect(page.locator("#connection-status")).toHaveText("Connected");
    await expect(page.locator("#device-subtitle")).not.toHaveText("Panel de control independiente");
    await expect(page.locator(".logs-panel .log-timestamp").first()).toHaveText("01/15/2026, 10:30:00");
    await expect(page.locator('[data-entity-id="switch/Relé riego"] .tile-state')).toHaveText("Off");
    await expect(page.locator('[data-entity-id="climate/Climatización"] .dd-title').first()).toHaveText("Mode");
    await expect(page.locator(".section h2").first()).toHaveText("Environment");
    if (["mobile", "laptop"].includes(testInfo.project.name)) {
      await expect(page).toHaveScreenshot(`${testInfo.project.name}-en.png`, { fullPage: true });
    }
    await page.getByText("Configure dashboard").click();
    await page.getByText("Entities", { exact: true }).click();
    const footer = page.locator(".editor-footer");
    await expect(footer.getByText(/^Space used: \d+ %$/)).toBeVisible();
    await expect(footer.getByRole("button", { name: "Save changes" })).toBeVisible();
    const wifi = page.locator(".editor-entity", { hasText: "sensor/Señal WiFi" });
    await expect(wifi.getByRole("radiogroup", { name: "Group" }).getByRole("radio", { name: "System" })).toBeChecked();
    await expect(wifi.getByRole("slider", { name: "Top bar" })).toHaveAttribute("aria-valuetext", "Auto");
    const dialogs = [];
    page.on("dialog", (dialog) => { dialogs.push(dialog.message()); dialog.dismiss(); });
    await page.locator("#device-actions").getByRole("button", { name: "Reiniciar" }).click();
    expect(dialogs).toEqual(["Reiniciar?"]);
    expect(errors).toEqual([]);
  });
});

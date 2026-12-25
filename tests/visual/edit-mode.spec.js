"use strict";
const { test, expect } = require("@playwright/test");

const FIXED_TIME = new Date("2026-01-15T10:30:00+01:00");

async function openDashboard(page, { colorScheme = "dark", url = "/", config = null } = {}) {
  const log = { errors: [], commands: [], saves: [] };
  page.on("pageerror", (error) => log.errors.push(error.message));
  page.on("request", (request) => {
    if (request.method() !== "POST") return;
    if (request.url().endsWith("/dashboard-config")) log.saves.push(JSON.parse(request.postData()));
    else log.commands.push(request.url());
  });
  await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
  await page.clock.setFixedTime(FIXED_TIME);
  await page.goto(url);
  await expect(page.locator("#log-count")).toHaveText("3");
  if (config) {
    await page.evaluate((body) => fetch("/dashboard-config", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }), config);
    await page.reload();
    await expect(page.locator("#log-count")).toHaveText("3");
    log.saves.length = 0;
  }
  return log;
}
const tile = (page, id) => page.locator(`.tile[data-entity-id="${id}"]`);
const group = (page, id) => page.locator(`.section[data-group-id="${id}"]`);
const bar = (page) => page.getByRole("region", { name: "Modo edición" });
const barButton = (page, name) => bar(page).getByRole("button", { name, exact: true });
async function enter(page) {
  await page.locator(".topbar").getByRole("button", { name: "Editar panel" }).click();
  await expect(bar(page)).toBeVisible();
  // With reduced motion every style change takes a .01 ms transition: the
  // layout is final once they end.
  await expect.poll(() => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve(document.getAnimations().filter((item) => item instanceof CSSTransition).length))))).toBe(0);
}
const order = (page, id) => group(page, id).locator(".tile").evaluateAll((list) => list.map((item) => item.dataset.entityId));
const groups = (page) => page.locator("#dashboard-sections h2").allTextContents();
const center = async (locator) => { const box = await locator.boundingBox(); return [box.x + box.width / 2, box.y + box.height / 2]; };

async function rename(scope, text, how = "✔") {
  await scope.locator(".inline-tool").first().click();
  await scope.locator(".inline-form input").fill(text);
  if (how === "✔") await scope.getByRole("button", { name: "Confirmar" }).click();
  else if (how === "✖") await scope.getByRole("button", { name: "Descartar texto" }).click();
  else await scope.locator(".inline-form input").press(how);
}

async function mouseDrag(page, from, to) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(from[0] + 8, from[1] + 8, { steps: 2 });
  await page.mouse.move(...to, { steps: 8 });
}

for (const colorScheme of ["dark", "light"]) {
  test(`edit mode shows its bar and controls (${colorScheme})`, async ({ page }, testInfo) => {
    const log = await openDashboard(page, { colorScheme, config: { deviceName: "Casa", entities: { "sensor/Consumo": { l: "Energía", d: "Contador" }, "sensor/Humedad salón": { v: false } } } });
    await expect(tile(page, "sensor/Humedad salón")).toHaveCount(0);
    await enter(page);
    // Hidden tiles come back dimmed.
    await expect(tile(page, "sensor/Humedad salón")).toHaveClass(/edit-hidden/);
    await rename(group(page, "readings").locator(".section-head"), "Ambiente");
    await tile(page, "text_sensor/Estado").locator(".inline-tool").first().click();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "no horizontal scroll").toBeLessThanOrEqual(0);
    await page.evaluate(() => scrollTo(0, 0));
    await page.mouse.move(0, 0);
    await expect(page).toHaveScreenshot(`edit-mode-${testInfo.project.name}-${colorScheme}.png`);
    expect(log.errors).toEqual([]);
  });
}

for (const colorScheme of ["dark", "light"]) {
  test(`the tile menu separates its sections (${colorScheme})`, async ({ page }, testInfo) => {
    await openDashboard(page, { colorScheme, config: { groups: [
      { id: "readings", title: "Sensores", domains: ["sensor", "binary_sensor", "text_sensor", "event"], order: 10 },
      { id: "energia", title: "Energía", domains: ["sensor"], order: 15 },
    ] } });
    await enter(page);
    await tile(page, "sensor/Consumo").locator(".edit-grip").click();
    for (const name of ["Grupo", "Tamaño"]) await expect(page.getByRole("menu").getByRole("group", { name })).toBeVisible();
    await expect(page.getByRole("menu")).toHaveScreenshot(`edit-menu-${testInfo.project.name}-${colorScheme}.png`);
  });
}

test("a tile is dragged, undone, saved in one write and kept after a reload", async ({ page }) => {
  const log = await openDashboard(page);
  const before = await order(page, "controls");
  await enter(page);
  await expect(barButton(page, "Guardar")).toBeDisabled();
  await expect(barButton(page, "Deshacer")).toBeDisabled();
  // Space used, with the bytes in a tooltip.
  await expect(bar(page).getByText(/^(Espacio usado|Usado): 1 %$/).filter({ visible: true })).toHaveCount(1);
  await barButton(page, "Bytes ocupados").click();
  await expect(bar(page).getByRole("tooltip")).toHaveText(/^\d+ \/ 4096 bytes$/);
  await expect(bar(page).getByRole("tooltip")).toBeInViewport({ ratio: 1 });
  await barButton(page, "Bytes ocupados").press("Escape");
  await expect(bar(page).getByRole("tooltip")).toBeHidden();
  await expect(barButton(page, "Salir")).toBeEnabled();
  await group(page, "controls").scrollIntoViewIfNeeded();
  const drag = async () => {
    const grip = tile(page, before[1]).locator(".edit-grip");
    await grip.evaluate((node) => node.scrollIntoView({ block: "center" }));
    await mouseDrag(page, await center(grip), await center(tile(page, before[0]).locator(".tile-icon")));
    // A state that arrives meanwhile does not move anything.
    const during = await order(page, "controls");
    await page.evaluate(() => fetch("/number/Brillo%20pantalla/set?value=70", { method: "POST" }));
    await expect(tile(page, "number/Brillo pantalla").locator("output")).toHaveText("70 %");
    expect(await order(page, "controls")).toEqual(during);
    await page.mouse.up();
  };
  await drag();
  const moved = [before[1], before[0], ...before.slice(2)];
  expect(await order(page, "controls")).toEqual(moved);
  await expect(page.locator(".edit-ghost, .context-menu")).toHaveCount(0);
  await barButton(page, "Deshacer").click();
  expect(await order(page, "controls")).toEqual(before);
  await expect(barButton(page, "Deshacer")).toBeDisabled();
  await expect(barButton(page, "Guardar")).toBeDisabled();
  await drag();
  expect(log.saves).toEqual([]);
  await barButton(page, "Guardar").click();
  await expect(bar(page)).toBeHidden();
  await expect(page.locator(".edit-grip, .edit-handle, .inline-text")).toHaveCount(0);
  expect(log.saves).toEqual([{ entities: { [before[1]]: { o: 1 } } }]);
  await page.reload();
  await expect(tile(page, before[0])).toBeVisible();
  expect(await order(page, "controls")).toEqual(moved);
  expect(log.errors).toEqual([]);
});

test("Escape cancels a drag and a tile only enters groups of its type", async ({ page }) => {
  const log = await openDashboard(page);
  await enter(page);
  const before = await order(page, "readings"), controls = await order(page, "controls");
  const grip = tile(page, before[2]).locator(".edit-grip");
  await mouseDrag(page, await center(grip), await center(tile(page, before[0])));
  expect(await order(page, "readings")).not.toEqual(before);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  expect(await order(page, "readings")).toEqual(before);
  await expect(barButton(page, "Guardar")).toBeDisabled();
  await group(page, "controls").evaluate((node) => node.scrollIntoView({ block: "center" }));
  const last = tile(page, before.at(-1)).locator(".edit-grip");
  await last.evaluate((node) => node.scrollIntoView({ block: "center" }));
  await mouseDrag(page, await center(last), await center(tile(page, controls[0]).locator(".tile-icon")));
  await page.mouse.up();
  expect(await order(page, "controls")).toEqual(controls);
  expect(log.errors).toEqual([]);
});

test("tiles and groups can be dragged by touch", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.hasTouch, "Needs a touch screen.");
  const log = await openDashboard(page);
  await enter(page);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y]) => ({ x, y })) });
  const touchDrag = async (from, to) => {
    await touch("touchStart", [from]);
    for (let i = 1; i <= 8; i++) await touch("touchMove", [[from[0] + (to[0] - from[0]) * i / 8, from[1] + (to[1] - from[1]) * i / 8]]);
    await touch("touchEnd", []);
  };
  const before = await order(page, "readings");
  await touchDrag(await center(tile(page, before[1]).locator(".edit-grip")), await center(tile(page, before[0]).locator(".tile-icon")));
  await expect.poll(() => order(page, "readings")).toEqual([before[1], before[0], ...before.slice(2)]);
  const handle = group(page, "controls").locator(".edit-handle");
  await handle.evaluate((node) => node.scrollIntoView({ block: "center" }));
  const from = await center(handle);
  await touch("touchStart", [from]);
  await touch("touchMove", [[from[0], from[1] - 10]]);
  await expect(page.locator(".edit-group-ghost")).toBeVisible();
  const box = await group(page, "readings").boundingBox();
  for (let i = 1; i <= 6; i++) await touch("touchMove", [[from[0], from[1] - 10 + (box.y + 4 - from[1] + 10) * i / 6]]);
  await touch("touchEnd", []);
  await expect.poll(async () => (await groups(page)).slice(0, 2)).toEqual(["Controles", "Sensores"]);
  expect(log.commands).toEqual([]);
  expect(log.errors).toEqual([]);
});

test("names are edited in place, restored and kept through updates", async ({ page }) => {
  const log = await openDashboard(page, { config: { entities: { "sensor/Consumo": { d: "Contador" } } } });
  await enter(page);
  const sensors = group(page, "readings").locator(".section-head"), name = tile(page, "sensor/Consumo").locator(".inline-text").nth(0), description = tile(page, "sensor/Consumo").locator(".inline-text").nth(1);
  const restore = (scope) => scope.getByRole("button", { name: /^Restaurar/ });
  await rename(sensors, "Nada", "✖");
  await rename(sensors, "Nada", "Escape");
  await expect(sensors.locator("h2")).toHaveText("Sensores");
  await expect(barButton(page, "Guardar")).toBeDisabled();
  await rename(sensors, "Ambiente");
  await rename(name, "Energía", "Enter");
  await rename(description, "Cuadro");
  await rename(page.locator(".topbar .inline-text").nth(0), "Casa");
  await rename(page.locator(".topbar .inline-text").nth(1), "Planta baja");
  await rename(group(page, "diagnostic").locator(".section-head"), "Sistema");
  await expect(page.getByRole("navigation").getByRole("button", { name: "Sistema" })).toBeAttached();
  await expect(restore(tile(page, "sensor/Temperatura salón"))).toBeHidden();
  // A half-edited name blocks saving and survives a state update.
  const number = tile(page, "number/Brillo pantalla");
  await number.locator(".inline-tool").first().click();
  await number.locator(".inline-form input").fill("Panta");
  await page.evaluate(() => fetch("/number/Brillo%20pantalla/set?value=75", { method: "POST" }));
  await expect(number.locator("output")).toHaveText("75 %");
  await expect(number.locator(".inline-form input")).toHaveValue("Panta");
  await expect(barButton(page, "Guardar")).toBeDisabled();
  await number.getByRole("button", { name: "Descartar texto" }).click();
  // Restore, which can be undone too.
  await restore(name).click();
  await expect(name.locator("h3")).toHaveText("Consumo");
  await expect(restore(name)).toBeHidden();
  await barButton(page, "Deshacer").click();
  await expect(name.locator("h3")).toHaveText("Energía");
  await barButton(page, "Guardar").click();
  await expect(bar(page)).toBeHidden();
  expect(log.saves).toEqual([{
    deviceName: "Casa", subtitle: "Planta baja",
    groups: [{ id: "readings", title: "Ambiente" }, { id: "controls" }],
    entities: { "sensor/Consumo": { l: "Energía", d: "Cuadro" } },
    sortingGroups: { "#diagnostic": { title: "Sistema" } },
  }]);
  await page.reload();
  await expect(page.locator("#device-title")).toHaveText("Casa");
  expect(await groups(page)).toEqual(["Ambiente", "Controles", "Configuración", "Sistema"]);
  await expect(tile(page, "sensor/Consumo").locator(".tile-state")).toHaveText("Cuadro");
  expect(log.errors).toEqual([]);
});

test("the tile menu does everything with the keyboard and no command is sent", async ({ page }) => {
  const log = await openDashboard(page);
  await enter(page);
  const before = await order(page, "readings");
  const grip = tile(page, before[1]).locator(".edit-grip"), menu = page.getByRole("menu");
  await grip.focus();
  await page.keyboard.press("Enter");
  await expect(menu.getByRole("menuitem", { name: "Mover antes" })).toBeFocused();
  await page.keyboard.press("Enter");
  expect((await order(page, "readings")).slice(0, 2)).toEqual([before[1], before[0]]);
  await expect(menu).toHaveCount(0);
  await expect(grip).toBeFocused();
  const choose = async (id, name) => { await tile(page, id).locator(".edit-grip").click(); await menu.getByText(name, { exact: true }).click(); };
  await choose("sensor/Consumo", "2×1");
  await expect(tile(page, "sensor/Consumo")).toHaveAttribute("data-size", "2x1");
  await choose("sensor/Consumo", "Poner en la barra superior");
  await expect(page.locator('[data-bar-id="sensor/Consumo"]')).toBeVisible();
  await choose("sensor/Consumo", "Ocultar");
  await expect(tile(page, "sensor/Consumo")).toHaveClass(/edit-hidden/);
  // The eye next to the grip does the same.
  await tile(page, "sensor/Consumo").getByRole("button", { name: "Mostrar Consumo" }).click();
  await expect(tile(page, "sensor/Consumo")).not.toHaveClass(/edit-hidden/);
  await tile(page, "sensor/Consumo").getByRole("button", { name: "Ocultar Consumo" }).click();
  await expect(tile(page, "sensor/Consumo")).toHaveClass(/edit-hidden/);
  // Top bar items open the menu instead of acting.
  await page.locator('[data-bar-id="button/Reiniciar"]').click();
  await menu.getByText("Quitar de la barra superior").click();
  await expect(page.locator('[data-bar-id="button/Reiniciar"]')).toHaveCount(0);
  await tile(page, "switch/Enchufe").getByRole("switch", { includeHidden: true }).click({ force: true });
  expect(log.commands).toEqual([]);
  await barButton(page, "Descartar").click();
  await expect(bar(page)).toBeHidden();
  expect(await order(page, "readings")).toEqual(before);
  await expect(page.locator('[data-bar-id="button/Reiniciar"]')).toBeVisible();
  expect(log.saves).toEqual([]);
  expect(log.errors).toEqual([]);
});

test("groups are dragged with the mouse, moved with the arrows and show in the editor", async ({ page }) => {
  const log = await openDashboard(page, { url: "/" });
  await enter(page);
  const handle = group(page, "diagnostic").locator(".edit-handle");
  await handle.evaluate((node) => node.scrollIntoView({ block: "center" }));
  const from = await center(handle);
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(from[0], from[1] - 10, { steps: 2 });
  const box = await group(page, "controls").boundingBox();
  await page.mouse.move(from[0], box.y + 4, { steps: 8 });
  await page.mouse.up();
  expect(await groups(page)).toEqual(["Sensores", "Diagnóstico", "Controles", "Configuración"]);
  await handle.focus();
  await page.keyboard.press("ArrowDown");
  expect(await groups(page)).toEqual(["Sensores", "Controles", "Diagnóstico", "Configuración"]);
  await expect(handle).toBeFocused();
  // The editor shares the draft, and its changes show in the edit mode.
  await page.getByText("Configurar dashboard").click();
  await page.locator(".dashboard-editor").getByText("Grupos", { exact: true }).click();
  await expect(page.getByLabel("Orden de Diagnóstico")).toHaveValue("30");
  await page.locator(".editor-group", { has: page.getByLabel("Orden de Diagnóstico") }).getByLabel("Nombre").fill("Sistema");
  await expect(group(page, "diagnostic").locator("h2")).toHaveText("Sistema");
  await barButton(page, "Guardar").click();
  await expect(bar(page)).toBeHidden();
  await page.reload();
  await expect.poll(() => groups(page)).toEqual(["Sensores", "Controles", "Sistema", "Configuración"]);
  expect(log.errors).toEqual([]);
});

test("undo goes back one change at a time", async ({ page }) => {
  const log = await openDashboard(page);
  const undo = barButton(page, "Deshacer"), title = page.locator(".topbar h1");
  const heading = group(page, "readings").locator("h2"), name = tile(page, "sensor/Consumo").locator(".tile-name");
  await enter(page);
  await rename(group(page, "readings").locator(".section-head"), "Ambiente");
  // Several letters in the editor are one step.
  await page.getByText("Configurar dashboard").click();
  await page.getByLabel("Nombre del panel").fill("");
  await page.getByLabel("Nombre del panel").pressSequentially("Casa");
  await expect(title).toHaveText("Casa");
  await rename(tile(page, "sensor/Consumo"), "Energía");
  await rename(group(page, "readings").locator(".section-head"), "Clima");
  await expect(heading).toHaveText("Clima");
  // An entity update is not a change.
  await page.evaluate(() => fetch("/number/Brillo%20pantalla/set?value=70", { method: "POST" }));
  await expect(tile(page, "number/Brillo pantalla").locator("output")).toHaveText("70 %");
  await undo.click();
  await expect(heading).toHaveText("Ambiente");
  await expect(name).toHaveText("Energía");
  await undo.click();
  await expect(name).toHaveText("Consumo");
  await expect(title).toHaveText("Casa");
  await undo.click();
  await expect(title).toHaveText("Dispositivo demo");
  await expect(heading).toHaveText("Ambiente");
  await undo.click();
  await expect(heading).toHaveText("Sensores");
  await expect(undo).toBeDisabled();
  await expect(barButton(page, "Guardar")).toBeDisabled();
  await expect(barButton(page, "Salir")).toBeEnabled();
  expect(log.saves).toEqual([]);
  expect(log.errors).toEqual([]);
});

test("closing the editor keeps the changes of the edit mode", async ({ page }) => {
  const log = await openDashboard(page);
  const summary = page.getByText("Configurar dashboard"), editor = page.locator("details.dashboard-editor");
  const toggleEditor = async (open) => {
    await summary.click();
    await expect(editor).toHaveJSProperty("open", open);
    // The toggle event arrives after the click.
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 50)));
  };
  await enter(page);
  await rename(group(page, "readings").locator(".section-head"), "Ambiente");
  await toggleEditor(true);
  await toggleEditor(false);
  await expect(group(page, "readings").locator("h2")).toHaveText("Ambiente");
  await expect(barButton(page, "Deshacer")).toBeEnabled();
  // Changes made in the editor belong to the same draft.
  await toggleEditor(true);
  await page.getByLabel("Nombre del panel").fill("Casa");
  await toggleEditor(false);
  await expect(page.locator(".topbar h1")).toHaveText("Casa");
  await expect(group(page, "readings").locator("h2")).toHaveText("Ambiente");
  await barButton(page, "Descartar").click();
  await expect(page.locator(".topbar h1")).toHaveText("Dispositivo demo");
  await expect(group(page, "readings").locator("h2")).toHaveText("Sensores");
  // Outside the mode, closing the editor still drops its preview.
  await toggleEditor(true);
  await page.getByLabel("Nombre del panel").fill("Casa");
  await expect(page.locator(".topbar h1")).toHaveText("Casa");
  await toggleEditor(false);
  await expect(page.locator(".topbar h1")).toHaveText("Dispositivo demo");
  expect(log.saves).toEqual([]);
  expect(log.errors).toEqual([]);
});

test("outside the edit mode the menu copies the name and value of a tile", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const log = await openDashboard(page);
  const menu = page.getByRole("menu"), copied = () => page.evaluate(() => navigator.clipboard.readText());
  await tile(page, "sensor/Temperatura salón").click({ button: "right" });
  await expect(menu.locator("strong")).toHaveText("Temperatura salón");
  await menu.getByText("Copiar valor: 22.4 °C").click();
  await expect(menu.getByText("✓ Copiado")).toBeVisible();
  expect(await copied()).toBe("22.4 °C");
  // Over plain HTTP there is no clipboard API.
  await page.evaluate(() => Object.defineProperty(globalThis, "isSecureContext", { value: false, configurable: true }));
  await tile(page, "sensor/Temperatura salón").click({ button: "right" });
  await menu.getByText("Copiar nombre").click();
  await expect(menu.getByText("✓ Copiado")).toBeVisible();
  expect(await copied()).toBe("Temperatura salón");
  // Buttons have no value; text fields keep the browser's menu.
  await tile(page, "button/Reiniciar").click({ button: "right", position: { x: 12, y: 12 } });
  await expect(menu.getByRole("menuitem")).toHaveText(["Copiar nombre", "Editar panel"]);
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await tile(page, "text/Mensaje pantalla").locator("input").click({ button: "right" });
  await expect(menu).toHaveCount(0);
  await page.locator('[data-bar-id="sensor/Señal WiFi"]').click({ button: "right" });
  await expect(menu.getByText("Copiar valor: -61 dBm")).toBeVisible();
  await menu.getByText("Editar panel").click();
  await expect(bar(page)).toBeVisible();
  expect(log.commands).toEqual([]);
  expect(log.errors).toEqual([]);
});

test("a long press opens the menu and does not switch anything", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.hasTouch, "Needs a touch screen.");
  const log = await openDashboard(page);
  // Safari on iOS sends no contextmenu event.
  await page.evaluate(() => document.addEventListener("contextmenu", (event) => { event.stopImmediatePropagation(); event.preventDefault(); }, true));
  const toggle = tile(page, "switch/Relé riego").getByRole("switch");
  await toggle.evaluate((node) => node.scrollIntoView({ block: "center" }));
  const [x, y] = await center(toggle);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await expect(page.getByRole("menu").locator("strong")).toHaveText("Relé riego");
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.getByRole("menu")).toBeVisible();
  expect(log.commands).toEqual([]);
  // A tap still works.
  await page.keyboard.press("Escape");
  await toggle.tap();
  await expect(tile(page, "switch/Relé riego").locator(".tile-state")).toHaveText("Encendido");
  expect(log.errors).toEqual([]);
});

test("changes that do not fit in the device cannot be saved", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "laptop", "Does not depend on the screen.");
  const entities = {};
  for (let i = 0; i < 55; i++) entities[`sensor/Una entidad que ya no existe ${i}`] = { l: "x".repeat(20) };
  const log = await openDashboard(page, { config: { entities } });
  await enter(page);
  const head = group(page, "readings").locator(".section-head");
  await rename(head, "Ambiente");
  for (const [index, name] of (await order(page, "controls")).entries()) {
    if (await barButton(page, "Guardar").isDisabled()) break;
    await rename(tile(page, name).locator(".inline-text").first(), `Nombre bastante largo ${index}`);
  }
  await expect(barButton(page, "Guardar")).toBeDisabled();
  await expect(bar(page).getByRole("status")).toHaveText(/Demasiados cambios: \d+ de 4096 bytes/);
  await expect(bar(page).getByText(/^Espacio usado: 10[1-9] %$/)).toBeVisible();
  await barButton(page, "Deshacer").click();
  await expect(barButton(page, "Guardar")).toBeEnabled();
  expect(log.errors).toEqual([]);
});

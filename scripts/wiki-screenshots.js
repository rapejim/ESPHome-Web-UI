"use strict";
// Takes the screenshots used by the Wiki pages in wiki/ from the simulated
// device of scripts/dev-server.js, so they can be regenerated after a visual
// change. Needs the same Chromium and Inter font as the visual tests.
//
//   node scripts/wiki-screenshots.js            # writes wiki/images/es/
//   node scripts/wiki-screenshots.js --lang en  # writes wiki/images/en/
const path = require("node:path");
const { spawn } = require("node:child_process");
const { chromium } = require("@playwright/test");

const root = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const lang = args.includes("--lang") ? args[args.indexOf("--lang") + 1] : "es";
const outDir = path.join(root, "wiki", "images", lang);
// Interface texts the script clicks on, per language.
const TEXT = { es: { groups: "Grupos", entities: "Entidades", log: "Registro" }, en: { groups: "Groups", entities: "Entities", log: "Log" } }[lang];
// Cards of the "Cards by entity type" page: one picture per section.
const CARDS = {
  "cards-sensors.png": ["Temperatura salón", "Humedad salón", "Movimiento", "Timbre"],
  "cards-switches.png": ["Enchufe", "Relé riego", "Firmware"],
  "cards-lights.png": ["Luz RGB", "Luz cálida"],
  "cards-climate.png": ["Climatización", "Ventilador techo"],
  "cards-covers.png": ["Persiana salón", "Válvula riego"],
  "cards-inputs.png": ["Brillo pantalla", "Modo", "Consigna humedad", "Mensaje pantalla", "Fecha riego", "Hora despertador", "Próximo riego"],
  "cards-security.png": ["Alarma", "Termo", "Cerradura"],
};
const FIXED_TIME = new Date("2026-01-15T10:30:00+01:00");

function startServer(port, extra = []) {
  // The simulator serves the Spanish UI by default.
  const language = lang === "es" ? [] : ["--lang", lang];
  // web_server version 3, the one the Wiki recommends: YAML groups and order.
  const server = spawn(process.execPath, ["scripts/dev-server.js", "--frozen", "--v3", "--port", String(port), ...language, ...extra], { cwd: root, stdio: "ignore" });
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const poll = () => fetch(`http://127.0.0.1:${port}/`).then(() => resolve(server), () => {
      if (Date.now() - started > 15000) reject(new Error("dev server did not start"));
      else setTimeout(poll, 200);
    });
    poll();
  });
}

async function open(browser, port, { width, height, scale = 1, scheme = "light", touch = false }) {
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: scale, hasTouch: touch,
    locale: lang === "es" ? "es-ES" : "en-GB", timezoneId: "Europe/Madrid",
    colorScheme: scheme, reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(FIXED_TIME);
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.locator("#connection-status.online").waitFor();
  await page.locator("#dashboard-sections .tile").first().waitFor();
  // The floating "back to top" button would cover the editor buttons.
  await page.addStyleTag({ content: ".to-top{display:none!important}" });
  await page.waitForTimeout(300);
  return page;
}

const shot = (target, name, options = {}) => target.screenshot({ path: path.join(outDir, name), animations: "disabled", caret: "hide", ...options });

// Box of an element in page coordinates, cut to a maximum height.
async function pageBox(page, selector, maxHeight) {
  return page.locator(selector).evaluate((element, max) => {
    const r = element.getBoundingClientRect();
    return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: Math.min(r.height, max) };
  }, maxHeight);
}

async function openEditor(page) {
  await page.locator(".dashboard-editor > summary").click();
  await page.locator(".dashboard-editor[open]").waitFor();
  await page.waitForTimeout(200);
}

// Leaves only the given cards on the page, in one grid and in that order.
async function showCards(page, names) {
  await page.evaluate((wanted) => {
    const sections = document.querySelector("#dashboard-sections");
    const tiles = [...document.querySelectorAll(".tile")];
    const grid = Object.assign(document.createElement("div"), { className: "grid" });
    grid.append(...wanted.map((name) => {
      const tile = tiles.find((item) => item.querySelector(".tile-name").textContent === name);
      if (!tile) throw new Error(`No card named ${name}`);
      return tile;
    }));
    for (const child of sections.children) child.style.display = "none";
    grid.style.padding = "12px";
    sections.append(grid);
  }, names);
}

async function main() {
  const browser = await chromium.launch();
  let server = await startServer(4180);
  try {
    let page = await open(browser, 4180, { width: 1280, height: 800 });
    await shot(page, "dashboard-laptop-light.png");
    await shot(page, "top-bar.png", { clip: { x: 200, y: 0, width: 1080, height: 140 } });
    // Edit mode, with the first group being renamed.
    await page.locator(".topbar-actions [aria-pressed]").click();
    await page.locator(".section-head .inline-tool").first().click();
    await page.waitForTimeout(200);
    await shot(page, "edit-mode.png");
    await page.locator(".edit-bar > button:enabled").first().click();
    await openEditor(page);
    const editor = page.locator(".dashboard-editor");
    await editor.scrollIntoViewIfNeeded();
    await shot(editor, "editor-general.png");
    await page.getByText(TEXT.groups, { exact: true }).click();
    await page.waitForTimeout(200);
    await shot(page, "editor-groups.png", { fullPage: true, clip: await pageBox(page, ".dashboard-editor .editor-subsection[open]", 620) });
    await page.getByText(TEXT.groups, { exact: true }).click();
    await page.getByText(TEXT.entities, { exact: true }).click();
    await page.waitForTimeout(200);
    await shot(page, "editor-entities.png", { fullPage: true, clip: await pageBox(page, ".dashboard-editor", 760) });
    await page.context().close();

    for (const [name, entities] of Object.entries(CARDS)) {
      page = await open(browser, 4180, { width: 1280, height: 1000 });
      await showCards(page, entities);
      await shot(page.locator("#dashboard-sections > .grid").last(), name);
      await page.context().close();
    }

    page = await open(browser, 4180, { width: 1920, height: 1080, scheme: "dark" });
    await shot(page, "dashboard-desktop-dark.png");
    await page.context().close();

    page = await open(browser, 4180, { width: 820, height: 1180 });
    await shot(page, "dashboard-tablet-light.png");
    await page.context().close();

    page = await open(browser, 4180, { width: 390, height: 844, scale: 2, scheme: "dark", touch: true });
    await shot(page, "dashboard-mobile-dark.png");
    await page.getByRole("navigation").getByRole("button", { name: TEXT.log }).tap();
    await page.waitForTimeout(400);
    await shot(page, "log-mobile-dark.png");
    await page.context().close();
  } finally {
    server.kill();
  }

  server = await startServer(4181, ["--no-storage"]);
  try {
    const page = await open(browser, 4181, { width: 1280, height: 800 });
    await openEditor(page);
    await shot(page, "storage-missing.png", { fullPage: true, clip: await pageBox(page, ".dashboard-editor", 360) });
    await page.context().close();
  } finally {
    server.kill();
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

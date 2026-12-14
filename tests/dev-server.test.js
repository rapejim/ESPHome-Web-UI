"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createDevServer, applyCommand, coverMotionTarget, stepCover } = require("../scripts/dev-server.js");
const { createDemoDevice } = require("./fixtures/demo-device.js");

async function withServer(run, options = {}) {
  const server = createDevServer({ frozen: true, ...options });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await run(base);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

async function session(base) {
  const page = await fetch(`${base}/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /<esp-app><\/esp-app>/);
  const cookie = page.headers.get("set-cookie").split(";")[0];
  return (path, options = {}) => fetch(`${base}${path}`, { ...options, headers: { ...options.headers, cookie } });
}

test("dev server serves the embedded assets like ESPHome", async () => {
  await withServer(async (base) => {
    const request = await session(base);
    const js = await request("/0.js");
    assert.equal(js.status, 200);
    assert.match(js.headers.get("content-type"), /javascript/);
    assert.match((await request("/0.css")).headers.get("content-type"), /css/);
  });
});

test("dev server serves the bundle of the language asked for", async () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const bundle = (lang) => fs.readFileSync(path.join(__dirname, "..", `web/dist/ui.min.${lang}.js`), "utf8");
  await withServer(async (base) => {
    const request = await session(base);
    assert.match(await (await request("/")).text(), /src="\/0\.js\?lang=en"/);
    assert.equal(await (await request("/0.js?lang=en")).text(), bundle("en"));
    assert.equal(await (await request("/0.js?lang=es")).text(), bundle("es"));
    // An unknown language falls back to the server's.
    assert.equal(await (await request("/0.js?lang=xx")).text(), bundle("en"));
  }, { lang: "en" });
  assert.throws(() => createDevServer({ lang: "xx" }), /Unknown language/);
});

test("readable mode bundles web/src in the language of the page", async () => {
  await withServer(async (base) => {
    const request = await session(base);
    const js = await (await request("/0.js?lang=en")).text();
    assert.match(js, /"My device"/);
    assert.doesNotMatch(js, /"Mi dispositivo"/);
  }, { readable: true });
});

test("dev server answers capabilities and applies commands", async () => {
  await withServer(async (base) => {
    const request = await session(base);
    const detail = await (await request("/climate/Climatizaci%C3%B3n?detail=all")).json();
    assert.ok(detail.modes.includes("COOL"));
    assert.equal((await request("/switch/Rel%C3%A9%20riego/turn_on", { method: "POST" })).status, 200);
    assert.equal((await (await request("/switch/Rel%C3%A9%20riego")).json()).state, "ON");
    assert.equal((await request("/missing/entity")).status, 404);
  });
});

test("dev server keeps one simulated device per browser session", async () => {
  await withServer(async (base) => {
    const first = await session(base);
    const second = await session(base);
    await first("/switch/Enchufe/turn_off", { method: "POST" });
    assert.equal((await (await first("/switch/Enchufe")).json()).state, "OFF");
    assert.equal((await (await second("/switch/Enchufe")).json()).state, "ON");
  });
});

test("dev server stores the dashboard configuration in memory", async () => {
  await withServer(async (base) => {
    const request = await session(base);
    const empty = await request("/dashboard-config");
    assert.equal(empty.status, 200);
    assert.deepEqual(await empty.json(), {});
    assert.equal((await request("/dashboard-config", { method: "POST", body: '{"title":"Demo"}' })).status, 202);
    assert.equal((await request("/dashboard-config", { method: "POST", body: '{"title":"Demo"}' })).status, 204);
    assert.deepEqual(await (await request("/dashboard-config")).json(), { title: "Demo" });
  });
});

test("dev server can simulate a firmware without dashboard_storage", async () => {
  await withServer(async (base) => {
    const request = await session(base);
    // Like ESPHome's web_server: the connection closes without a reply.
    await assert.rejects(request("/dashboard-config"), TypeError);
    await assert.rejects(request("/dashboard-config", { method: "POST", body: "{}" }), TypeError);
  }, { storage: false });
});

test("dev server answers like ESPHome: events have no detail endpoint", async () => {
  await withServer(async (base) => {
    const request = await session(base);
    assert.equal((await request("/event/Timbre?detail=all")).status, 404);
    assert.equal((await request("/select/Modo?detail=all")).status, 200);
  });
});

test("choosing a select option keeps its list of options", () => {
  const { state } = createDemoDevice();
  const select = state.get("select/Modo");
  applyCommand(select, "set", new URLSearchParams("option=Eco"));
  assert.equal(select.value, "Eco");
  assert.equal(select.state, "Eco");
  assert.deepEqual(select.option, ["Auto", "Eco", "Turbo", "Noche"]);
});

test("simulated commands update entity state", () => {
  const { state } = createDemoDevice();
  const light = state.get("light/Luz RGB");
  applyCommand(light, "turn_on", new URLSearchParams("brightness=50&r=1&g=2&b=3"));
  assert.equal(light.brightness, 50);
  assert.deepEqual(light.color, { r: 1, g: 2, b: 3 });
  const cover = state.get("cover/Persiana salón");
  applyCommand(cover, "set", new URLSearchParams("position=0"));
  assert.equal(cover.state, "CLOSED");
  const select = state.get("select/Modo");
  applyCommand(select, "set", new URLSearchParams("option=Eco"));
  assert.equal(select.state, "Eco");
  assert.match(applyCommand(state.get("button/Reiniciar"), "press", new URLSearchParams()), /pressed/);
  const garage = state.get("cover/Puerta garaje");
  applyCommand(garage, "open", new URLSearchParams());
  assert.equal(garage.state, "OPEN");
  assert.equal(garage.value, 1);
  assert.equal("position" in garage, false, "covers without position support never gain one");
  const climate = state.get("climate/Climatización");
  applyCommand(climate, "set", new URLSearchParams("mode=COOL"));
  assert.equal(climate.action, "COOLING");
});

test("simulated covers move step by step and report the operation", () => {
  const { state } = createDemoDevice();
  const cover = state.get("cover/Persiana salón");
  const target = coverMotionTarget("open", new URLSearchParams());
  assert.equal(target, 1);
  assert.equal(coverMotionTarget("set", new URLSearchParams("position=0.25")), 0.25);
  assert.equal(coverMotionTarget("set", new URLSearchParams("tilt=0.5")), null);
  assert.equal(coverMotionTarget("stop", new URLSearchParams()), null);
  const motion = { target, current: cover.position };
  assert.equal(stepCover(cover, motion), false);
  assert.equal(cover.current_operation, "OPENING");
  assert.equal(cover.position, 0.7);
  let steps = 1;
  do steps += 1; while (!stepCover(cover, motion));
  assert.equal(steps, 4, "0.6 → 1 takes four steps of 10 %");
  assert.equal(cover.position, 1);
  assert.equal(cover.state, "OPEN");
  assert.equal(cover.current_operation, "IDLE");

  const garage = state.get("cover/Puerta garaje");
  const garageMotion = { target: 1, current: 0 };
  stepCover(garage, garageMotion);
  assert.equal(garage.current_operation, "OPENING");
  assert.equal(garage.state, "CLOSED", "covers without position keep their state while moving");
  while (!stepCover(garage, garageMotion));
  assert.equal(garage.state, "OPEN");
  assert.equal("position" in garage, false);
});

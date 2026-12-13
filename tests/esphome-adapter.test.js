"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { ESPHomeAdapter, ESPHomeRequestError, storageErrorMessage } = require("../web/src/esphome-adapter.js");

function response(status, value = null, contentType = "") {
  return { status, ok: status >= 200 && status < 300, json: async () => value, headers: new Map([["Content-Type", contentType]]) };
}

function makeAdapter(fetchImpl) {
  const requests = [];
  const adapter = new ESPHomeAdapter({
    clientOptions: {
      EventSourceClass: class {
        constructor(url) { this.url = url; this.listeners = new Map(); this.closed = false; }
        addEventListener(type, callback) { this.listeners.set(type, callback); }
        close() { this.closed = true; }
      },
      fetchImpl: async (url, options) => {
        requests.push({ url, options });
        return fetchImpl(url, options);
      },
      setIntervalFn: () => 1,
      clearIntervalFn: () => {},
    },
  });
  return { adapter, requests };
}

test("reads the saved dashboard configuration", async () => {
  const { adapter, requests } = makeAdapter(async () => response(200, { deviceName: "Casa" }, "application/json"));
  assert.deepEqual(await adapter.getDashboardConfig(), { available: true, config: { deviceName: "Casa" } });
  assert.equal(requests[0].url, "/dashboard-config");
});

test("an empty object means storage available with nothing saved", async () => {
  const { adapter } = makeAdapter(async () => response(200, {}, "application/json"));
  assert.deepEqual(await adapter.getDashboardConfig(), { available: true, config: null });
});

test("a JSON 404 from firmwares before 0.39.0 still means storage available", async () => {
  const { adapter } = makeAdapter(async () => response(404, {}, "application/json"));
  assert.deepEqual(await adapter.getDashboardConfig(), { available: true, config: null });
});

test("the web server's own 404 means the dashboard_storage component is missing", async () => {
  for (const type of ["", "text/html", "text/plain"]) {
    const { adapter } = makeAdapter(async () => response(404, null, type));
    assert.deepEqual(await adapter.getDashboardConfig(), { available: false, config: null });
  }
  // A response without headers (old fetch polyfills) counts as missing too.
  const { adapter } = makeAdapter(async () => ({ status: 404, ok: false }));
  assert.deepEqual(await adapter.getDashboardConfig(), { available: false, config: null });
});

test("other read errors are not taken for a missing component", async () => {
  const { adapter } = makeAdapter(async () => response(500));
  await assert.rejects(adapter.getDashboardConfig(), (error) => error instanceof ESPHomeRequestError && error.status === 500);
});

test("storage errors get distinct plain-language messages", async () => {
  const messageFor = async (status) => {
    const { adapter } = makeAdapter(async () => response(status));
    return storageErrorMessage(await adapter.saveDashboardConfig({}).catch((error) => error));
  };
  assert.match(await messageFor(404), /componente dashboard_storage/);
  assert.match(await messageFor(400), /mayor de 4 KB/);
  assert.match(await messageFor(500), /escribirla en su memoria/);
  assert.match(await messageFor(503), /HTTP 503/);
  const offline = makeAdapter(async () => { throw new TypeError("Failed to fetch"); });
  assert.match(storageErrorMessage(await offline.adapter.saveDashboardConfig({}).catch((error) => error)), /Sin conexión/);
  const messages = await Promise.all([404, 400, 500].map(messageFor));
  assert.equal(new Set(messages).size, 3);
});

test("rejects malformed dashboard configuration responses", async () => {
  const { adapter } = makeAdapter(async () => response(200, []));
  await assert.rejects(adapter.getDashboardConfig(), /JSON no válida/);
});

test("saves dashboard configuration and normalizes accepted statuses", async () => {
  const { adapter, requests } = makeAdapter(async () => response(202));
  assert.deepEqual(await adapter.saveDashboardConfig({ deviceName: "Casa" }), { status: 202, changed: true });
  assert.equal(requests[0].url, "/dashboard-config");
  assert.equal(requests[0].options.method, "POST");
  assert.equal(requests[0].options.headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(requests[0].options.body), { deviceName: "Casa" });
  const unchanged = makeAdapter(async () => response(204));
  assert.deepEqual(await unchanged.adapter.saveDashboardConfig({}), { status: 204, changed: false });
});

test("loads and caches entity capabilities through the adapter", async () => {
  const detail = { name_id: "climate/Sala", modes: ["OFF", "HEAT"], target_temperature: 20 };
  const { adapter, requests } = makeAdapter(async () => response(200, detail));
  assert.deepEqual(await adapter.loadEntityCapabilities("climate/Sala"), detail);
  assert.deepEqual(adapter.getCapabilities("climate/Sala"), detail);
  assert.deepEqual(await adapter.loadEntityCapabilities("climate/Sala"), detail);
  assert.equal(requests.length, 1, "cached capabilities should avoid another REST request");
  assert.equal(requests[0].url, "/climate/Sala?detail=all");
  assert.equal(requests[0].options.method, "GET");
  assert.equal(requests[0].options.cache, "no-store");
});

test("encodes entity path segments and deduplicates concurrent capability requests", async () => {
  let resolveResponse;
  const { adapter, requests } = makeAdapter(() => new Promise((resolve) => { resolveResponse = resolve; }));
  const first = adapter.loadEntityCapabilities("climate/Sala principal");
  const second = adapter.loadEntityCapabilities("climate/Sala principal");
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, "/climate/Sala%20principal?detail=all");
  resolveResponse(response(200, { name_id: "climate/Sala principal" }));
  await Promise.all([first, second]);
});

test("forgetting an entity prevents a late response from repopulating capabilities", async () => {
  let resolveResponse;
  const { adapter } = makeAdapter(() => new Promise((resolve) => { resolveResponse = resolve; }));
  const pending = adapter.loadEntityCapabilities("sensor/demo");
  adapter.forgetEntity("sensor/demo");
  resolveResponse(response(200, { name_id: "sensor/demo", modes: ["A"] }));
  await pending;
  assert.equal(adapter.getCapabilities("sensor/demo"), null);
});

test("executes commands with encoded entity paths and query parameters", async () => {
  const { adapter, requests } = makeAdapter(async () => response(200));
  assert.deepEqual(await adapter.executeEntityCommand("light/Luz RGB demo", "turn_on", new URLSearchParams({ r: "255" })), { status: 200, accepted: true });
  assert.equal(requests[0].url, "/light/Luz%20RGB%20demo/turn_on?r=255");
  assert.equal(requests[0].options.method, "POST");
});

test("reports HTTP errors with operation and status metadata", async () => {
  const { adapter } = makeAdapter(async () => response(500));
  await assert.rejects(adapter.executeEntityCommand("switch/demo", "turn_on"), (error) => {
    assert.ok(error instanceof ESPHomeRequestError);
    assert.equal(error.status, 500);
    assert.equal(error.operation, "Enviar orden a entidad");
    return true;
  });
});

test("rejects invalid entity identifiers and actions before issuing requests", async () => {
  const { adapter, requests } = makeAdapter(async () => response(200));
  await assert.rejects(adapter.executeEntityCommand("invalid", "turn_on"), /identificador/);
  await assert.rejects(adapter.executeEntityCommand("switch/demo", ""), /acción/);
  assert.equal(requests.length, 0);
});

test("close aborts outstanding requests and closes the event stream", async () => {
  let stream;
  let signal;
  const adapter = new ESPHomeAdapter({
    clientOptions: {
      EventSourceClass: class {
        constructor() { stream = this; }
        addEventListener() {}
        close() { this.closed = true; }
      },
      fetchImpl: (url, options) => new Promise((resolve, reject) => {
        signal = options.signal;
        signal.addEventListener("abort", () => reject(Object.assign(new Error("Aborted"), { name: "AbortError" })));
      }),
      setIntervalFn: () => 1,
      clearIntervalFn: () => {},
    },
  });
  adapter.connect();
  const pending = adapter.getDashboardConfig();
  adapter.close();
  assert.equal(signal.aborted, true);
  assert.equal(stream.closed, true);
  await assert.rejects(pending, { name: "AbortError" });
});

test("caches the capabilities loaded with detail=all", async () => {
  const detail = { name_id: "fan/demo", speed_count: 3 };
  const { adapter } = makeAdapter(async () => response(200, detail));
  await adapter.loadEntityCapabilities("fan/demo");
  assert.deepEqual(adapter.getCapabilities("fan/demo"), detail);
});


test("forwards SSE events and can reconnect after a complete close", () => {
  const streams = [];
  class Stream {
    constructor(url) { this.url = url; this.listeners = new Map(); this.closed = false; streams.push(this); }
    addEventListener(type, callback) { this.listeners.set(type, callback); }
    emit(type, data = "") { this.listeners.get(type)?.({ data }); }
    close() { this.closed = true; }
  }
  const adapter = new ESPHomeAdapter({
    clientOptions: {
      EventSourceClass: Stream,
      fetchImpl: async () => response(200, {}),
      setIntervalFn: () => 1,
      clearIntervalFn: () => {},
    },
  });
  const states = [];
  adapter.on("state", (state) => states.push(state));
  adapter.connect();
  streams[0].emit("state", '{"id":"sensor/first","state":"1"}');
  adapter.close();
  assert.equal(streams[0].closed, true);
  adapter.connect();
  streams[1].emit("state", '{"id":"sensor/second","state":"2"}');
  assert.equal(states.length, 2);
  assert.equal(states[1].id, "sensor/second");
  adapter.close();
});

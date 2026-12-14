#!/usr/bin/env node
"use strict";
// Local development server that imitates an ESPHome web_server (version 2, or
// version 3 with sorting groups and weights when started with --v3):
// it serves the page, the embedded /0.js and /0.css, the /events SSE stream,
// the REST entity endpoints and /dashboard-config. Nothing here is shipped to
// the device.
//
//   npm run dev                  # minified files from web/dist, live updates
//   npm run dev -- --lang en     # interface in English (default: es)
//   npm run dev -- --readable    # readable bundle built from web/src on each load, and web/poc.css
//   npm run dev -- --frozen      # no periodic updates (used by visual tests)
//   npm run dev -- --no-storage  # firmware without the dashboard_storage component
//   npm run dev -- --v3          # web_server version 3: sorting_groups and sorting_weight
//   npm run dev -- --port 9000
//
// The page also takes the language as a query parameter (/?lang=en), so one
// server can show both languages side by side.
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { createDemoDevice } = require("../tests/fixtures/demo-device.js");
const { LANGUAGES, bundleJs } = require("./build.js");

const root = path.resolve(__dirname, "..");
// Like ESPHome's page, without a language: the bundle sets <html lang>.
const page = (lang) => `<!DOCTYPE html><html><head><meta charset="UTF-8"><link rel="icon" href="data:,"><link rel="stylesheet" href="/0.css"><script type="module" src="/0.js?lang=${lang}"></script></head><body><esp-app></esp-app></body></html>`;

const MAX_SESSIONS = 50;
const numericKeys = new Set(["brightness", "r", "g", "b", "white_value", "color_temp", "speed_level", "position", "tilt", "value", "target_temperature", "target_temperature_low", "target_temperature_high", "target_humidity"]);
const CLIMATE_ACTIONS = { OFF: "OFF", HEAT: "HEATING", COOL: "COOLING", DRY: "DRYING", FAN_ONLY: "FAN" };
const ON_STATES = { turn_on: "ON", turn_off: "OFF", lock: "LOCKED", unlock: "UNLOCKED", open: "OPEN", close: "CLOSED" };

function applyCommand(entity, action, params) {
  const domain = entity.name_id.split("/")[0];
  const values = {};
  for (const [key, raw] of params) values[key] = numericKeys.has(key) && raw !== "" && Number.isFinite(Number(raw)) ? Number(raw) : raw;
  if (action === "toggle") action = entity.state === "ON" ? "turn_off" : "turn_on";
  if (action === "press") return `[I][button]: '${entity.name}' pressed`;
  if (ON_STATES[action]) {
    entity.state = ON_STATES[action];
    if (domain === "switch" || domain === "fan") entity.value = entity.state === "ON";
    if (domain === "cover") {
      // Covers without position support only report `value`, as ESPHome does.
      entity.value = action === "open" ? 1 : 0;
      if ("position" in entity) entity.position = entity.value;
    }
  }
  if (domain === "light" && ["r", "g", "b"].some((key) => key in values)) {
    entity.color = { ...entity.color, ...Object.fromEntries(["r", "g", "b"].filter((key) => key in values).map((key) => [key, values[key]])) };
    for (const key of ["r", "g", "b"]) delete values[key];
  }
  delete values.code;
  if (domain === "fan" && "oscillation" in values) values.oscillation = values.oscillation === "ON" || values.oscillation === "true";
  // A select's `option` parameter is the chosen value; the entity's `option`
  // list of choices must not be overwritten (ESPHome never sends it in states).
  if (domain === "select" && "option" in values) { values.value = values.option; delete values.option; }
  Object.assign(entity, values);
  if (domain === "cover" && "position" in values) {
    entity.value = values.position;
    entity.state = values.position > 0 ? "OPEN" : "CLOSED";
  }
  if (domain === "climate" && values.mode) {
    entity.state = values.mode;
    // The simulated device reacts to the new mode like a real thermostat would.
    entity.action = CLIMATE_ACTIONS[values.mode] || "IDLE";
  }
  if (["number", "select", "text", "date", "time", "datetime"].includes(domain) && ("value" in values || "option" in values)) {
    entity.value = values.option ?? values.value;
    entity.state = String(entity.value);
  }
  if (domain === "valve") {
    if (action === "open" || action === "close") entity.position = entity.value = action === "open" ? 1 : 0;
    entity.state = entity.position > 0 ? "OPEN" : "CLOSED";
  }
  if (domain === "alarm_control_panel") entity.state = action === "disarm" ? "DISARMED" : action.replace("arm_", "ARMED_").toUpperCase();
  if (domain === "update" && action === "install") entity.state = "NO UPDATE";
  if (domain === "water_heater" && values.mode) entity.state = values.mode;
  return `[D][${domain}]: '${entity.name}' ${action} ${params.toString()}`.trim();
}

// Live (non-frozen) servers move covers gradually, like a real motor, so the
// UI can show OPENING/CLOSING and the Stop button. Returns the target position
// (0..1) for a movement command, or null when the command is not a movement.
const COVER_STEP = 0.1;
function coverMotionTarget(action, params) {
  if (action === "open") return 1;
  if (action === "close") return 0;
  const position = Number(params.get("position"));
  return action === "set" && params.has("position") && Number.isFinite(position) ? Math.max(0, Math.min(1, position)) : null;
}

// Advances one movement step. `motion` keeps the progress of covers without
// position support, which only report their final state. Returns true when done.
function stepCover(entity, motion) {
  const current = "position" in entity ? entity.position : motion.current;
  const next = motion.target > current ? Math.min(motion.target, current + COVER_STEP) : Math.max(motion.target, current - COVER_STEP);
  const rounded = Math.round(next * 100) / 100;
  const done = rounded === motion.target;
  motion.current = rounded;
  entity.current_operation = done ? "IDLE" : motion.target > current ? "OPENING" : "CLOSING";
  if ("position" in entity) entity.position = entity.value = rounded;
  if ("position" in entity || done) {
    if (!("position" in entity)) entity.value = rounded > 0 ? 1 : 0;
    entity.state = rounded > 0 ? "OPEN" : "CLOSED";
  }
  return done;
}

// Every browser context gets its own simulated device (keyed by a cookie), so
// parallel tests and several open browsers do not interfere with each other.
function createSession(v3) {
  return { demo: createDemoDevice({ v3 }), clients: new Set(), dashboardConfig: null, motions: new Map() };
}

function createDevServer({ readable = false, frozen = false, storage = true, v3 = false, lang: defaultLang = LANGUAGES[0] } = {}) {
  if (!LANGUAGES.includes(defaultLang)) throw new Error(`Unknown language "${defaultLang}" (available: ${LANGUAGES.join(", ")}).`);
  const sessions = new Map();
  let sessionCounter = 0;
  // Readable mode bundles web/src on every load, so source changes show up
  // without running the build.
  const script = (lang) => readable ? bundleJs(lang, false) : fs.readFileSync(path.join(root, `web/dist/ui.min.${lang}.js`));
  const stylesheet = () => fs.readFileSync(path.join(root, readable ? "web/poc.css" : "web/dist/ui.min.css"));

  const send = (res, event, data) => res.write(`event: ${event}\ndata: ${typeof data === "string" ? data : JSON.stringify(data)}\n\n`);
  const broadcast = (session, event, data) => { for (const res of session.clients) send(res, event, data); };

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    const pathname = decodeURIComponent(url.pathname);
    let sid = /(?:^|;\s*)demo-session=(\w+)/.exec(req.headers.cookie || "")?.[1];
    const headers = {};
    if (!sid || !sessions.has(sid)) {
      sid = `s${++sessionCounter}`;
      sessions.set(sid, createSession(v3));
      // Keep memory bounded when the server runs for a long time.
      if (sessions.size > MAX_SESSIONS) {
        const [oldest, stale] = sessions.entries().next().value;
        for (const res of stale.clients) res.end();
        sessions.delete(oldest);
      }
      headers["Set-Cookie"] = `demo-session=${sid}; Path=/; SameSite=Strict`;
    }
    const session = sessions.get(sid);
    const { demo } = session;
    const lang = LANGUAGES.includes(url.searchParams.get("lang")) ? url.searchParams.get("lang") : defaultLang;
    if (req.method === "GET" && pathname === "/") {
      res.writeHead(200, { ...headers, "Content-Type": "text/html; charset=utf-8" });
      return res.end(page(lang));
    }
    if (req.method === "GET" && (pathname === "/0.js" || pathname === "/0.css")) {
      const js = pathname === "/0.js";
      Promise.resolve(js ? script(lang) : stylesheet()).then((body) => {
        res.writeHead(200, { "Content-Type": js ? "text/javascript; charset=utf-8" : "text/css; charset=utf-8", "Cache-Control": "no-store" });
        res.end(body);
      }, (error) => {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(String(error?.message || error));
      });
      return;
    }
    if (req.method === "GET" && pathname === "/events") {
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
      session.clients.add(res);
      req.on("close", () => session.clients.delete(res));
      send(res, "ping", demo.device);
      // Version 3 sends the YAML's sorting groups right after the config.
      for (const group of demo.sortingGroups) send(res, "sorting_group", group);
      // On connection ESPHome lists every entity with its full detail.
      for (const entity of demo.state.values()) send(res, "state", { ...entity, ...demo.details[entity.name_id] });
      for (const line of demo.logs) send(res, "log", line);
      return;
    }
    // Without the component, ESPHome's web_server (without captive_portal)
    // closes the connection on this unknown path without replying.
    if (!storage && pathname === "/dashboard-config") return req.socket.destroy();
    if (pathname === "/dashboard-config") {
      if (req.method === "GET") {
        // Like dashboard_storage: an empty object while nothing is saved.
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(session.dashboardConfig || "{}");
      }
      if (req.method === "POST") {
        let body = "";
        req.on("data", (chunk) => { body += chunk; });
        req.on("end", () => {
          const changed = body !== session.dashboardConfig;
          session.dashboardConfig = body;
          res.writeHead(changed ? 202 : 204);
          res.end();
        });
        return;
      }
    }
    const parts = pathname.split("/").filter(Boolean);
    const id = parts.length >= 2 ? `${parts[0]}/${parts[1]}` : "";
    const entity = demo.state.get(id);
    // Like ESPHome, which accepts GET /event/… but has no handler for it.
    if (entity && req.method === "GET" && parts.length === 2 && parts[0] !== "event") {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ...entity, ...(url.searchParams.get("detail") === "all" ? demo.details[id] : {}) }));
    }
    if (entity && req.method === "POST" && parts.length === 3) {
      const target = !frozen && parts[0] === "cover" ? coverMotionTarget(parts[2], url.searchParams) : null;
      if (parts[0] === "cover" && (target !== null || parts[2] === "stop") && session.motions.has(id)) {
        session.motions.delete(id);
        entity.current_operation = "IDLE";
      }
      let log;
      if (target !== null) {
        session.motions.set(id, { target, current: "position" in entity ? entity.position : entity.value || 0 });
        log = `[D][cover]: '${entity.name}' moving to ${Math.round(target * 100)}%`;
      } else log = applyCommand(entity, parts[2], url.searchParams);
      broadcast(session, "state", entity);
      broadcast(session, "log", log);
      res.writeHead(200);
      return res.end();
    }
    res.writeHead(404);
    res.end();
  });

  const timers = [setInterval(() => { for (const session of sessions.values()) broadcast(session, "ping", session.demo.device); }, 10000)];
  if (!frozen) {
    timers.push(setInterval(() => {
      for (const session of sessions.values()) {
        for (const [id, motion] of session.motions) {
          const entity = session.demo.state.get(id);
          if (stepCover(entity, motion)) session.motions.delete(id);
          broadcast(session, "state", entity);
        }
      }
    }, 400));
    // Sensors that change over time, so tiles draw their trend: temperature
    // and humidity wander, energy only grows.
    const DRIFT = [
      ["sensor/Temperatura salón", "°C", () => Math.round((21 + Math.random() * 3) * 10) / 10],
      ["sensor/Humedad salón", "%", () => Math.round(45 + Math.random() * 10)],
      ["sensor/Consumo", "Wh", (value) => value + Math.round(Math.random() * 4)],
    ];
    timers.push(setInterval(() => {
      for (const session of sessions.values()) {
        for (const [id, unit, next] of DRIFT) {
          const sensor = session.demo.state.get(id);
          sensor.value = next(sensor.value);
          sensor.state = `${sensor.value} ${unit}`;
          broadcast(session, "state", sensor);
          broadcast(session, "log", `[D][sensor]: '${sensor.name}': Sending state ${sensor.state}`);
        }
      }
    }, 5000));
  }
  server.on("close", () => { for (const timer of timers) clearInterval(timer); });
  for (const timer of timers) timer.unref();
  return server;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const option = (name) => { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : undefined; };
  const port = Number(option("--port")) || Number(process.env.PORT) || 8080;
  const server = createDevServer({ readable: args.includes("--readable"), frozen: args.includes("--frozen"), storage: !args.includes("--no-storage"), v3: args.includes("--v3"), lang: option("--lang") });
  server.listen(port, "127.0.0.1", () => console.log(`ESPHome Web UI dev server: http://localhost:${port}/`));
}

module.exports = { createDevServer, applyCommand, coverMotionTarget, stepCover };

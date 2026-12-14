#!/usr/bin/env node
"use strict";
// Reports the size of the frontend files embedded in the firmware and checks
// them against size-budget.json. ESPHome compresses js_include/css_include
// with gzip at build time and serves them with Content-Encoding: gzip, so the
// gzip size (level 9, as ESPHome uses) is what the flash and the network pay
// for. The raw size bounds what the browser parses.
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const root = path.resolve(__dirname, "..");
const budgetFile = "size-budget.json";
const reportedFiles = ["web/poc.js", "web/poc.css", "web/dist/ui.min.es.js", "web/dist/ui.min.en.js", "web/dist/ui.min.css"];

function loadBudget(base = root) {
  return JSON.parse(fs.readFileSync(path.join(base, budgetFile), "utf8"));
}

function measureAssets(base = root, files = reportedFiles) {
  const budget = loadBudget(base).files;
  return files.map((file) => {
    const absolute = path.join(base, file);
    const content = fs.existsSync(absolute) ? fs.readFileSync(absolute) : null;
    return {
      file,
      raw: content ? content.length : null,
      gzip: content ? zlib.gzipSync(content, { level: 9 }).length : null,
      budget: budget[file] || null,
    };
  });
}

function checkBudget(measurements) {
  const failures = [];
  for (const entry of measurements) {
    if (!entry.budget) continue;
    if (entry.raw === null) {
      failures.push(`${entry.file} is missing; run npm run build.`);
      continue;
    }
    for (const kind of ["raw", "gzip"]) {
      const limit = entry.budget[kind];
      if (typeof limit === "number" && entry[kind] > limit) {
        failures.push(`${entry.file} ${kind} size ${entry[kind]} B exceeds the budget of ${limit} B by ${entry[kind] - limit} B.`);
      }
    }
  }
  return failures;
}

const kb = (bytes) => (bytes === null ? "—" : `${(bytes / 1024).toFixed(1)} KB`);

function formatReport(measurements) {
  const rows = measurements.map((entry) => {
    const limit = entry.budget ? `${kb(entry.budget.raw)} / ${kb(entry.budget.gzip)}` : "—";
    return `| \`${entry.file}\` | ${kb(entry.raw)} | ${kb(entry.gzip)} | ${limit} |`;
  });
  return ["| File | Raw | gzip (flash) | Budget (raw / gzip) |", "| --- | ---: | ---: | ---: |", ...rows].join("\n");
}

if (require.main === module) {
  const measurements = measureAssets();
  const report = formatReport(measurements);
  console.log(report);
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Frontend size\n\n${report}\n`);
  }
  if (process.argv.includes("--check")) {
    const failures = checkBudget(measurements);
    if (failures.length) {
      for (const failure of failures) console.error(`::error::${failure}`);
      process.exit(1);
    }
    console.log("Frontend size is within budget.");
  }
}

module.exports = { measureAssets, checkBudget, formatReport, loadBudget };

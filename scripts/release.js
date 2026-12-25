#!/usr/bin/env node
"use strict";
// Prepares a release in build/: the installation ZIP and the release notes,
// taken from the CHANGELOG section of the version in package.json.
//
//   node scripts/release.js               # try it locally or in a PR
//   node scripts/release.js --tag v1.2.3  # also checks that the tag matches
//
// A tag may carry a pre-release suffix (v1.2.3-rc.1) to test the publication.
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
// Everything the ZIP contains, inside one esphome-web-ui/ folder and with the
// layout of the repository, so the relative paths of the examples still work.
const CONTENT = ["LICENSE", "components/dashboard_storage", "examples", "web/dist"];

// Throws unless the tag is v<version>, with an optional pre-release suffix.
function checkTag(tag, version) {
  if (tag !== `v${version}` && !(tag.startsWith(`v${version}-`) && /^-[0-9A-Za-z.-]+$/.test(tag.slice(version.length + 1)))) {
    throw new Error(`Tag ${tag} does not match version ${version} of package.json`);
  }
}

// Body of the "## [version]" section of the changelog.
function releaseNotes(changelog, version) {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex((line) => line.startsWith(`## [${version}]`));
  if (start < 0) throw new Error(`CHANGELOG.md has no section for ${version}`);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## "));
  const notes = (end < 0 ? rest : rest.slice(0, end)).join("\n").trim();
  if (!notes) throw new Error(`The CHANGELOG.md section for ${version} is empty`);
  return notes + "\n";
}

function main(args) {
  const { version } = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const tag = args[0] === "--tag" ? args[1] : `v${version}`;
  checkTag(String(tag), version);
  const notes = releaseNotes(fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8"), version);
  const zip = `build/esphome-web-ui-${tag}.zip`;
  fs.mkdirSync(path.join(root, "build"), { recursive: true });
  // git archive takes only committed files, never local builds or secrets.
  execFileSync("git", ["archive", "--format=zip", "--prefix=esphome-web-ui/", `--output=${zip}`, "HEAD", ...CONTENT], { cwd: root, stdio: "inherit" });
  fs.writeFileSync(path.join(root, "build/release-notes.md"), notes);
  console.log(`${zip}\nbuild/release-notes.md`);
}

if (require.main === module) main(process.argv.slice(2));

module.exports = { checkTag, releaseNotes, CONTENT };

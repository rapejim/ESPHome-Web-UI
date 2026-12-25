"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { checkTag, releaseNotes, CONTENT } = require("../scripts/release.js");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("the tag must match the version, with an optional pre-release suffix", () => {
  checkTag("v1.2.3", "1.2.3");
  checkTag("v1.2.3-rc.1", "1.2.3");
  checkTag("v1.2.3-beta.1", "1.2.3-beta.1");
  for (const tag of ["1.2.3", "v1.2.4", "v1.2.30", "v1.2.3-", "v1.2.3-a b", "undefined"]) {
    assert.throws(() => checkTag(tag, "1.2.3"), /does not match/, tag);
  }
});

test("the notes are the changelog section of the version", () => {
  const changelog = "# Log\n\n## [1.1.0] - 2026-02-01\n\nNew.\n\n### Fixed\n\n- A\n\n## [1.0.0] - 2026-01-01\n\nFirst.\n";
  assert.equal(releaseNotes(changelog, "1.1.0"), "New.\n\n### Fixed\n\n- A\n");
  assert.equal(releaseNotes(changelog, "1.0.0"), "First.\n");
  assert.throws(() => releaseNotes(changelog, "2.0.0"), /no section/);
  assert.throws(() => releaseNotes("## [1.0.0]\n\n## [0.9.0]\nx", "1.0.0"), /empty/);
});

test("the changelog starts with the current version, with notes and a link", () => {
  const { version } = JSON.parse(read("package.json"));
  const changelog = read("CHANGELOG.md");
  assert.ok(releaseNotes(changelog, version));
  assert.equal(changelog.match(/^## \[(.+?)\]/m)[1], version);
  const link = `[${version}]: https://github.com/rapejim/ESPHome-Web-UI/releases/tag/v${version}`;
  assert.ok(changelog.split(/\r?\n/).includes(link), `CHANGELOG.md must include "${link}"`);
});

test("the ZIP includes every local file the examples use", () => {
  const packed = (file) => CONTENT.some((entry) => file === entry || file.startsWith(entry + "/"));
  for (const example of ["examples/esp32-basic.yaml", "examples/esp32-c6-mini.yaml"]) {
    assert.ok(packed(example));
    for (const [, file] of read(example).matchAll(/(?:css|js)_include: "([^"]+)"/g)) {
      const local = path.posix.join("examples", file);
      assert.ok(packed(local) && fs.existsSync(path.join(root, local)), local);
    }
  }
  assert.ok(packed("components/dashboard_storage/__init__.py"));
});

"use strict";
// Checks the links of the README, docs/ and examples/: relative links and
// images point to files and headings that exist, links to the Wiki point to
// pages of wiki/, and the README has the same sections in both languages.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const REPO = "https://github.com/rapejim/ESPHome-Web-UI/";
const markdown = (dir) => fs.readdirSync(path.join(ROOT, dir)).filter((name) => name.endsWith(".md")).map((name) => path.join(dir, name));
const files = [...markdown("."), ...markdown("docs"), ...markdown("examples")];
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");
const withoutCode = (text) => text.replace(/^ *```[\s\S]*?^ *```/gm, "");
const slug = (heading) => heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
const headings = (file) => [...withoutCode(read(file)).matchAll(/^#+ (.+)$/gm)].map(([, heading]) => slug(heading));

// Path in this repository a link points to, or null for external links.
function target(file, link) {
  if (link.startsWith(REPO + "wiki")) {
    const [page, anchor] = link.slice((REPO + "wiki").length).replace(/^\//, "").split("#");
    return [path.join("wiki", (page || "Home") + ".md"), anchor];
  }
  if (link.startsWith(REPO + "blob/main/")) return link.slice((REPO + "blob/main/").length).split("#");
  if (/^[a-z]+:/.test(link)) return null;
  const [name, anchor] = link.split("#");
  return [name ? path.join(path.dirname(file), name) : file, anchor];
}

for (const file of files) {
  test(`${file}: links point to existing files and headings`, () => {
    const text = withoutCode(read(file));
    const links = [...text.matchAll(/\]\(([^)\s]+)\)/g), ...text.matchAll(/(?:src|href)="([^"]+)"/g)].map(([, link]) => decodeURI(link));
    for (const link of links) {
      const found = target(file, link);
      if (!found) continue;
      const [name, anchor] = found;
      assert.ok(fs.existsSync(path.join(ROOT, name)), `missing ${name}`);
      if (anchor) assert.ok(headings(name).includes(anchor), `missing heading #${anchor} in ${name}`);
    }
  });
}

test("the README has the same sections in both languages", () => {
  const emojis = (file) => [...read(file).matchAll(/^## (\S+)/gm)].map(([, emoji]) => emoji);
  assert.ok(emojis("README.md").length > 0);
  assert.deepEqual(emojis("README.md"), emojis("README.en.md"));
});

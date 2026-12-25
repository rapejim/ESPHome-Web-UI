"use strict";
// Checks the Wiki sources in wiki/: links between pages and to images point to
// files that exist, every page links to its translation, and the sidebar lists
// every page in both languages.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const WIKI = path.join(__dirname, "..", "wiki");
const IMAGE_URL = "https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/";
const PAGE_URL = "https://github.com/rapejim/ESPHome-Web-UI/wiki/";

const files = fs.readdirSync(WIKI).filter((name) => name.endsWith(".md") && name !== "README.md");
const pages = files.filter((name) => !name.startsWith("_"));
const read = (name) => fs.readFileSync(path.join(WIKI, name), "utf8");
// [[Title]] or [[Text|Title]] -> file name of the target page.
const wikiLinks = (text) => [...text.matchAll(/\[\[([^\]]+)\]\]/g)].map(([, inner]) => inner.split("|").pop().trim().replace(/ /g, "-") + ".md");
const slug = (heading) => heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");

test("wiki has the fifteen pages in both languages", () => {
  assert.equal(pages.length, 30);
  assert.ok(files.includes("_Sidebar.md") && files.includes("_Footer.md"));
});

for (const name of files) {
  test(`${name}: links point to existing pages, headings and images`, () => {
    const text = read(name);
    for (const target of wikiLinks(text)) assert.ok(files.includes(target), `missing page ${target}`);
    for (const [, url] of text.matchAll(/(https:\/\/github\.com\/rapejim\/ESPHome-Web-UI\/wiki\/[^)\s"]+)/g)) {
      const [page, anchor] = decodeURI(url.slice(PAGE_URL.length)).split("#");
      assert.ok(files.includes(page + ".md"), `missing page ${page}`);
      if (anchor) {
        const headings = [...read(page + ".md").matchAll(/^#+ (.+)$/gm)].map(([, h]) => slug(h));
        assert.ok(headings.includes(anchor), `missing heading #${anchor} in ${page}`);
      }
    }
    for (const [, file] of text.matchAll(/https:\/\/raw\.githubusercontent\.com\/wiki\/rapejim\/ESPHome-Web-UI\/([^)\s"]+)/g)) {
      assert.ok(fs.existsSync(path.join(WIKI, file)), `missing image ${file} (${IMAGE_URL}${file})`);
    }
  });
}

for (const name of pages) {
  test(`${name} links to its translation on the first line, and back`, () => {
    const [first] = read(name).split("\n");
    const [target] = wikiLinks(first);
    assert.ok(target && target !== name, "first line links to the other language");
    assert.ok(files.includes(target));
    assert.deepEqual(wikiLinks(read(target).split("\n")[0]), [name], `${target} links back`);
  });
}

test("the sidebar lists every page", () => {
  const listed = wikiLinks(read("_Sidebar.md"));
  assert.deepEqual([...listed].sort(), [...pages].sort());
});

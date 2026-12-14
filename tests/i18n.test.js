"use strict";
// Interface languages: every catalog has the same texts, no interface text is
// left in the code outside the catalogs and each bundle carries only its own
// language.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { LANGUAGES } = require("../scripts/build.js");

const root = path.join(__dirname, "..");
const src = path.join(root, "web/src");
const catalogs = Object.fromEntries(LANGUAGES.map((lang) => [lang, require(`../web/src/i18n/${lang}.js`)]));
const shape = (value) => typeof value === "function" ? `function/${value.length}`
  : Array.isArray(value) ? `array/${value.length}`
  : value && typeof value === "object" ? `object/${Object.keys(value).sort().join(",")}`
  : typeof value;

// Literal texts of a catalog entry; functions are called with a marker so the
// fixed parts of their template remain.
const MARK = "\u0000";
function texts(value) {
  if (typeof value === "function") return value(...Array(value.length).fill(MARK)).split(MARK);
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object") return Object.values(value);
  return [value];
}

// String and template literals of a module, without comments. Regular
// expressions in the sources hold no quotes, so a small scanner is enough.
function literals(code) {
  const found = [];
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (c === "/" && code[i + 1] === "/") i = code.indexOf("\n", i) < 0 ? code.length : code.indexOf("\n", i);
    else if (c === "/" && code[i + 1] === "*") i = code.indexOf("*/", i) + 1;
    else if (c === '"' || c === "'" || c === "`") {
      let j = i + 1, text = "";
      while (j < code.length && code[j] !== c) {
        if (code[j] === "\\") { text += code[j] + code[j + 1]; j += 2; continue; }
        // ${…} in templates: the expression is code, not text.
        if (c === "`" && code[j] === "$" && code[j + 1] === "{") {
          let depth = 1;
          j += 2;
          while (depth && j < code.length) { if (code[j] === "{") depth++; else if (code[j] === "}") depth--; j++; }
          text += MARK;
          continue;
        }
        text += code[j++];
      }
      found.push(...text.split(MARK));
      i = j;
    }
  }
  return found;
}

const modules = fs.readdirSync(src).filter((file) => file.endsWith(".js"));

test("every language has the same texts as Spanish", () => {
  const reference = catalogs[LANGUAGES[0]];
  for (const lang of LANGUAGES.slice(1)) {
    const catalog = catalogs[lang];
    assert.deepEqual(Object.keys(catalog).sort(), Object.keys(reference).sort(), `${lang}.js exports the same names as es.js`);
    for (const key of Object.keys(reference)) assert.equal(shape(catalog[key]), shape(reference[key]), `${lang}.js: ${key}`);
    for (const [key, value] of Object.entries(catalog)) {
      for (const text of texts(value)) assert.equal(typeof text, "string", `${lang}.js: ${key}`);
    }
  }
  for (const [lang, catalog] of Object.entries(catalogs)) assert.equal(catalog.LANG, lang);
});

test("interface texts live in the catalogs, not in the code", () => {
  // Not interface text: key names, values of the protocol and the brand.
  const allowed = new Set(["Escape", "Tab", "Home", "End", "None", "True", "False", "ESPHome Web UI ·"]);
  // Separators and symbols (" · ", "×") have no letters.
  const looksLikeText = (text) => /[a-zà-ÿ]/i.test(text) && /[À-ÿ¿¡…·]/.test(text) || /^[A-Z][a-z]+(\s+\S+)+$/.test(text.trim()) || /^[A-Z][a-z]{2,}$/.test(text.trim());
  const found = [];
  for (const file of modules) {
    for (const text of literals(fs.readFileSync(path.join(src, file), "utf8"))) {
      if (looksLikeText(text) && !allowed.has(text.trim())) found.push(`${file}: ${JSON.stringify(text)}`);
    }
  }
  assert.deepEqual(found, [], "move these texts to web/src/i18n/");
});

test("each bundle carries only the texts of its language", () => {
  const code = modules.map((file) => fs.readFileSync(path.join(src, file), "utf8")).join("\n");
  for (const lang of LANGUAGES) {
    const bundle = fs.readFileSync(path.join(root, `web/dist/ui.min.${lang}.js`), "utf8");
    const own = new Set(Object.values(catalogs[lang]).flatMap(texts));
    for (const other of LANGUAGES.filter((item) => item !== lang)) {
      for (const [key, value] of Object.entries(catalogs[other])) {
        if (key === "LANG" || key === "LOCALE") continue;
        for (const text of texts(value)) {
          // Texts shared by both languages ("Auto", "Info") or that are also
          // code (an event key such as "Home") prove nothing.
          if (text.trim().length < 3 || own.has(text) || code.includes(JSON.stringify(text))) continue;
          if (typeof value === "function") assert.ok(!bundle.includes(text), `ui.min.${lang}.js contains ${other}.js ${key}: ${JSON.stringify(text)}`);
          else assert.ok(!bundle.includes(JSON.stringify(text)), `ui.min.${lang}.js contains ${other}.js ${key}: ${JSON.stringify(text)}`);
        }
      }
    }
    assert.match(bundle, new RegExp(JSON.stringify(catalogs[lang].defaultTitle)));
  }
});

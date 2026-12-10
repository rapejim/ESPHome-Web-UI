"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const stylesDir = path.join(__dirname, "../web/styles");
const tokensFile = "00-tokens.css";
const styleFiles = fs.readdirSync(stylesDir).filter((file) => file.endsWith(".css")).sort();
const tokens = fs.readFileSync(path.join(stylesDir, tokensFile), "utf8");
const COLOR_LITERAL = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\((?!\s*var\()|(?<![-\w])(?:white|black)(?![-\w])/gi;

function block(selector) {
  const start = tokens.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `missing ${selector}`);
  const body = tokens.slice(start, tokens.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]));
}

function parseColor(value) {
  let match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (match) {
    const hex = match[1].length === 3 ? [...match[1]].map((c) => c + c).join("") : match[1];
    return { rgb: [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)), alpha: 1 };
  }
  match = /^rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\s*\)$/.exec(value);
  assert.ok(match, `unsupported color ${value}`);
  return { rgb: match.slice(1, 4).map(Number), alpha: match[4] === undefined ? 1 : Number(match[4]) };
}

function over(top, bottom) {
  return top.rgb.map((channel, index) => channel * top.alpha + bottom[index] * (1 - top.alpha));
}

function luminance(rgb) {
  const [r, g, b] = rgb.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const themes = {
  dark: block(":root"),
  light: { ...block(":root"), ...block(':root[data-theme="light"]') },
};

test("colors are only written literally in the design tokens", () => {
  for (const file of styleFiles.filter((name) => name !== tokensFile)) {
    const css = fs.readFileSync(path.join(stylesDir, file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    assert.deepEqual(css.match(COLOR_LITERAL) || [], [], `${file} must use color tokens`);
  }
});

test("every token used by the stylesheets is defined for both themes", () => {
  const css = styleFiles.map((file) => fs.readFileSync(path.join(stylesDir, file), "utf8")).join("\n");
  const used = new Set([...css.matchAll(/var\(--([\w-]+)/g)].map((match) => match[1]));
  const local = new Set(["tint", "range-progress", "range-track"]);
  for (const name of used) {
    if (local.has(name)) continue;
    assert.ok(name in themes.dark, `--${name} is not defined`);
  }
  for (const name of Object.keys(block(':root[data-theme="light"]'))) assert.ok(name in themes.dark, `--${name} only exists in the light theme`);
});

for (const [name, theme] of Object.entries(themes)) {
  test(`${name} theme meets WCAG AA contrast for text and controls`, () => {
    const color = (token) => parseColor(theme[token]);
    const page = color("bg").rgb;
    const surfaces = {
      bg: page,
      sf: over(color("sf"), page),
      "sf-2": over(color("sf-2"), page),
      "sf-ov": over(color("sf-ov"), page),
      "sf-in": over(color("sf-in"), page),
    };
    for (const text of ["fg", "fg-2", "fg-3", "fg-4", "fg-5"]) {
      for (const [surface, rgb] of Object.entries(surfaces)) {
        const ratio = contrast(color(text).rgb, rgb);
        assert.ok(ratio >= 4.5, `--${text} on --${surface}: ${ratio.toFixed(2)} < 4.5`);
      }
    }
    const pairs = [["on-ac", over(color("ac"), page), 4.5], ["on-err", over(color("err-bg"), page), 4.5], ["fg", over(color("btn"), page), 4.5], ["warn-2", surfaces["sf-ov"], 4.5], ["err-2", surfaces["sf-ov"], 4.5], ["ac", surfaces.sf, 3], ["ok", surfaces.sf, 3]];
    for (const [text, background, minimum] of pairs) {
      const ratio = contrast(color(text).rgb, background);
      assert.ok(ratio >= minimum, `--${text}: ${ratio.toFixed(2)} < ${minimum}`);
    }
  });
}

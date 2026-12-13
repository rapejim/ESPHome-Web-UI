// Metadata to install the interface as an app, built in the browser: ESPHome
// serves a fixed index page over plain HTTP, so nothing is added to the
// firmware. The manifest is a data: URL (start_url resolves against the page),
// the icon is the "home" icon drawn as a PNG on a canvas (iOS needs PNG) and
// theme-color follows the --bg token of the current theme.
import { ICONS } from "./icons.js";
import { LANG } from "./i18n/index.js";

const SIZE = 512;
let iconUrl;

// <meta name=…> or <link rel=…> in <head>, created on first use.
function headElement(tag, key, value) {
  return document.head.querySelector(`${tag}[${key}="${value}"]`) || document.head.appendChild(Object.assign(document.createElement(tag), { [key]: value }));
}

function drawIcon(color) {
  const canvas = document.createElement("canvas");
  const g = canvas.getContext?.("2d");
  if (!g || typeof Path2D !== "function") return "";
  canvas.width = canvas.height = SIZE;
  g.fillStyle = color;
  g.fillRect(0, 0, SIZE, SIZE);
  // The 24×24 icon, centred at 60 % of the square (safe zone of maskable icons).
  const scale = SIZE * 0.6 / 24;
  g.setTransform(scale, 0, 0, scale, SIZE * 0.2, SIZE * 0.2);
  g.strokeStyle = "#fff";
  g.lineWidth = 2;
  g.lineCap = g.lineJoin = "round";
  g.stroke(new Path2D(ICONS.home));
  return canvas.toDataURL("image/png");
}

function updateAppMeta(name) {
  const token = (key, fallback) => globalThis.getComputedStyle?.(document.documentElement).getPropertyValue(key).trim() || fallback;
  const background = token("--bg", "#0f172a");
  iconUrl ??= drawIcon(token("--ac", "#2563eb"));
  headElement("meta", "name", "theme-color").content = background;
  headElement("meta", "name", "mobile-web-app-capable").content = "yes";
  headElement("meta", "name", "apple-mobile-web-app-capable").content = "yes";
  headElement("meta", "name", "apple-mobile-web-app-title").content = name;
  if (iconUrl) headElement("link", "rel", "apple-touch-icon").href = iconUrl;
  const icons = iconUrl ? [{ src: iconUrl, sizes: `${SIZE}x${SIZE}`, type: "image/png", purpose: "any maskable" }] : [];
  headElement("link", "rel", "manifest").href = "data:application/manifest+json," + encodeURIComponent(JSON.stringify({
    name, short_name: name, lang: LANG, start_url: "/", scope: "/", display: "standalone", background_color: background, theme_color: background, icons,
  }));
}

export { updateAppMeta };

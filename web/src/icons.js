// Icon set: 24×24 path data drawn with currentColor (see svg() in dom.js).
// Paths are separated by "|"; a leading "*" fills the path instead of
// stroking it. Names follow Material Design Icons, so the `icon: mdi:<name>`
// of an ESPHome entity selects the same drawing when it is in the set.
// Adding an icon: draw it here and map it in icon-map.js.
import { svg } from "./dom.js";

const circle = (x, r) => `M${x - r} 12a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0-${2 * r} 0`;
const SPEAKER = "M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6";
const GARAGE = "M3 21V9l9-6 9 6v12M7 21v-9h10v9";
const ARROWS_V = "M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4";
const ARROWS_H = "M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4";
const EYE = "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" + circle(12, 3);
const DOOR = "M3 21h18M6 21V3h12v18";
const WINDOW = "M4 3h16v18H4z";
const LOCK = "M5 11h14v10H5zM8 11V7a4 4 0 0 1";
const BARS = ["M6 20v-3", "M12 20v-8", "M18 20V7"];

const ICONS = {
  "alert": "M12 3 2 20h20zM12 10v4M12 17h.01",
  "arrow-all": "M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3",
  "arrow-left-right": ARROWS_H,
  "arrow-up-down": ARROWS_V,
  "autorenew": "M20 12a8 8 0 0 1-14.5 4.6M4 12a8 8 0 0 1 14.5-4.6M19 3v5h-5M5 21v-5h5",
  "battery": "M10 2h4M7 4h10v17H7z|*M9 12h6v7H9z",
  "bell": "M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
  "calendar": "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
  "check": "M5 12.5l4.5 4.5L19 7",
  "chevron-down": "M6 9l6 6 6-6",
  "circle-double": circle(12, 9) + "|*" + circle(12, 4),
  "clock": circle(12, 9) + "M12 7v5l3 2",
  "close": "M6 6l12 12M18 6 6 18",
  "cloud": "M7 19a4 4 0 0 1-.6-8A6 6 0 0 1 18 10.5a4.3 4.3 0 0 1-.5 8.5z",
  "dots-horizontal": "*" + circle(5, 1.6) + circle(12, 1.6) + circle(19, 1.6),
  "door": DOOR + "M14 12h.01",
  "door-open": DOOR + "M6 3l7 3v15M11 13h.01",
  "form-textbox": "M3 7h18v10H3zM7 10v4",
  "fan": "M12 12c-.75-6 5.25-9 8.25-5.25 2.25 3-.75 6.75-5.25 6M12 12c6-.75 9 5.25 5.25 8.25-3 2.25-6.75-.75-6-5.25M12 12c.75 6-5.25 9-8.25 5.25-2.25-3 .75-6.75 5.25-6M12 12c-6 .75-9-5.25-5.25-8.25 3-2.25 6.75.75 6 5.25",
  "fan-speed-1": BARS[0],
  "fan-speed-2": BARS[0] + BARS[1],
  "fan-speed-3": BARS.join(""),
  "fire": "M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-5 1-8",
  "flash": "M13 2 4 14h7l-1 8 9-12h-7z",
  "format-list-bulleted": "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  "garage": GARAGE + "M7 15h10M7 18h10",
  "garage-open": GARAGE + "M7 15h10",
  "gauge": "M4 17a8 8 0 1 1 16 0M12 17l4-5",
  "gesture-tap": "M9 14V6a2 2 0 0 1 4 0v5l4.4.9a2 2 0 0 1 1.6 2.3L18 21h-8l-4-5a1.6 1.6 0 0 1 2.5-2z",
  "heart": "M12 20s-8-4.6-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.4 12 20 12 20",
  "home": "M3 11l9-8 9 8M5 9.5V21h14V9.5M10 21v-6h4v6",
  "leaf": "M5 19C5 10 10 5 20 4c-1 10-6 15-15 15M5 19l8-8",
  "lightbulb": "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.4.3.6.8.6 1.2v1h6v-1c0-.4.2-.9.6-1.2A6 6 0 0 0 12 3",
  "lock": LOCK + " 8 0v4",
  "lock-open": LOCK + " 7.7-1.5",
  "menu": "M4 7h16M4 12h16M4 17h16",
  "minus": "M5 12h14",
  "motion-sensor": "M12 4.5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M13 8l-2 7 3 2 1 4M11 15l-3 6M8 11l3-3 4 1 2 3",
  "eye": EYE,
  "eye-off": EYE + "|M4 3l16 18",
  "pencil": "M4 20l1-4.5L16.5 4 20 7.5 8.5 19zM14 6.5l3.5 3.5",
  "plus-minus": "M12 3v8M8 7h8M8 18h8",
  "power": "M12 3v8M6.3 6.3a8 8 0 1 0 11.4 0",
  "power-plug": "M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4",
  "restart": "M4 12a8 8 0 1 0 2.3-5.7L4 8.5M4 3.5v5h5",
  "restore": "M4 12a8 8 0 1 0 2.3-5.7L4 8.5M4 3.5v5h5M12 8v4.5l3 1.5",
  "shield": "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z",
  "snowflake": "M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2",
  "target": circle(12, 9) + circle(12, 4) + "M12 12h.01",
  "text": "M5 6h14M5 11h14M5 16h9",
  "theme-light-dark": circle(12, 8.5) + "|*M12 3.5a8.5 8.5 0 0 1 0 17z",
  "thermometer": "M10 13.5V5a2 2 0 0 1 4 0v8.5a4 4 0 1 1-4 0M12 9v8",
  "toggle-switch": "M7 7h10a5 5 0 0 1 0 10H7A5 5 0 0 1 7 7|*" + circle(16.5, 2.5),
  "tune": "M4 7h10M18 7h2M16 5v4M4 17h2M10 17h10M8 15v4",
  "undo": "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",
  "update": "M12 3v12M7 10l5 5 5-5M5 21h14",
  "valve": "M3 8v8l9-4zM21 8v8l-9-4zM12 12V5M9 4h6",
  "volume-high": SPEAKER + "M19 6a8 8 0 0 1 0 12",
  "volume-low": SPEAKER,
  "weather-night": "M20 14.5A8.5 8.5 0 1 1 9.5 4a6.6 6.6 0 0 0 10.5 10.5z",
  "weather-sunny": circle(12, 4) + "M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6",
  "water": "M12 3c-3 4-6 7.5-6 11a6 6 0 0 0 12 0c0-3.5-3-7-6-11",
  "weather-windy": "M3 8h10a3 3 0 1 0-3-3M3 16h13a3 3 0 1 1-3 3M3 12h17",
  "wifi": "M2 8.5a14 14 0 0 1 20 0M5 12a9 9 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01",
  "window-closed": WINDOW + "M12 3v18M4 12h16",
  "window-open": WINDOW + "M4 3l6 3v15M20 3l-6 3v15",
  "window-shutter": "M3 4h18M5 4v16M19 4v16M5 8h14M5 12h14M5 16h14",
};

// SVG element of a named icon.
const icon = (name) => svg(ICONS[name]);

export { ICONS, icon };

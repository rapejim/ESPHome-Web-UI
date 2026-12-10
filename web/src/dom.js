// Minimal DOM builder. Text children become text nodes, never HTML, so values
// received from the device can be passed straight in. Props: `on<event>` adds a
// listener, names with a dash (aria-*, data-*) and `role` become attributes and
// anything else is assigned as a property (className, type, value, hidden…).
// Children are appended before props so a <select> can take its value.
function h(tag, props, ...children) {
  const el = document.createElement(tag);
  el.append(...children.flat().filter((child) => child != null && child !== false));
  for (const key in props) {
    const value = props[key];
    if (value == null) continue;
    if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
    else if (key.includes("-") || key === "role") el.setAttribute(key, value);
    else el[key] = value;
  }
  return el;
}

// Inline SVG icon from path data: paths separated by "|", stroked with
// currentColor; a leading "*" fills the path instead (see icons.js).
function svg(paths) {
  const ns = "http://www.w3.org/2000/svg", icon = document.createElementNS(ns, "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  for (const d of paths.split("|")) {
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", d.replace("*", ""));
    if (d[0] === "*") path.setAttribute("class", "fill");
    icon.append(path);
  }
  return icon;
}

export { h, svg };

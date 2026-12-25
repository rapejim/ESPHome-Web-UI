// Edit mode of the dashboard: tiles and groups are moved, hidden, resized and
// renamed on the page itself. While it is on, tiles do not send commands and a
// bar on top offers undo (step by step), discard and save. Every change goes
// through the preview of the application, the same draft the editor uses, so
// nothing reaches the device until it is saved.
//
// Outside the mode, the context menu of a tile copies its name or value.
import { CONFIG_LIMIT, DASHBOARD_CONFIG, FIXED_GROUPS, SIZES, configBytes, getDashboardEntityConfig, serializeDashboardConfig } from "./dashboard-config.js";
import { copyText } from "./clipboard.js";
import { createContextMenu, menuItem, menuSection } from "./context-menu.js";
import { h } from "./dom.js";
import { icon } from "./icons.js";
import { createInlineTexts } from "./inline-text.js";
import { createSpaceUsed } from "./space-used.js";
import * as T from "./i18n/index.js";

// Domains with a top bar version (device-bar.js).
const TOP_DOMAINS = ["sensor", "text_sensor", "button"];
const DRAG_FROM = 6; // px before a press becomes a drag
const LONG_PRESS = 500; // ms
const NO_ORDER = 1000; // order of an entity without one

// app: { shell, sections, bar, getEntity(id), getEntities(), getConfig(),
// getDraft() (as last previewed, saved or loaded), getSavedConfig(), canSave(), preview(config | null), refresh(), save(config),
// onEnter() }
function createEditMode(app) {
  const { shell, sections, bar } = app;
  let active = false, saving = false, own = false;
  // Drafts before each change since the mode was entered, oldest first; the
  // draft shown; and whether the last step is of the editor, where each letter
  // is a change: a run of them is a single step.
  let steps = [], shown = null, typing = false;
  // Tile or group being dragged, and whether its release must not be a click.
  let drag = null, dropped = false;
  const menu = createContextMenu(shell);
  const texts = createInlineTexts(() => refresh());

  // ---- Bar and changes ----
  const space = createSpaceUsed("edit-space", "edit-space-tip");
  const status = h("span", { className: "edit-status", role: "status" });
  const undoButton = h("button", { type: "button", title: T.undo, "aria-label": T.undo, onclick: () => { typing = false; commit(steps.pop()); refresh(); } }, icon("undo"), h("span", null, T.undo));
  const discardButton = h("button", { type: "button", onclick: () => leave() });
  const saveButton = h("button", { type: "button", onclick: () => save() }, T.saveShort);
  const toolbar = h("div", { className: "edit-bar", role: "region", "aria-label": T.editMode, hidden: true },
    icon("pencil"), h("div", { className: "edit-title" }, h("strong", null, T.editMode), space.element), status, undoButton, discardButton, saveButton);
  const button = h("button", { type: "button", className: "metric", title: T.editDashboard, "aria-label": T.editDashboard, "aria-pressed": "false", onclick: () => active ? leave() : toggle(true) }, icon("pencil"));

  const serialize = (config) => serializeDashboardConfig(config, app.getEntities());

  function refresh(message) {
    if (!active) return;
    const draft = serialize(app.getConfig()), bytes = configBytes(draft), busy = texts.editing || saving;
    const dirty = JSON.stringify(draft) !== JSON.stringify(serialize(app.getSavedConfig()));
    const fits = space.set(bytes), problem = !app.canSave() ? T.noStorageShort : !fits ? T.overLimit(bytes, CONFIG_LIMIT) : "";
    status.textContent = message || problem;
    undoButton.disabled = !steps.length || busy;
    saveButton.disabled = !dirty || !!problem || busy;
    discardButton.disabled = saving;
    discardButton.textContent = dirty ? T.discard : T.exit;
  }

  // Shows a serialized configuration as the draft.
  function commit(draft) {
    own = true;
    try { app.preview(draft); } finally { own = false; shown = app.getDraft(); }
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function change(config) {
    const before = serialize(app.getConfig()), draft = serialize(config);
    if (!same(before, draft)) { steps.push(before); typing = false; }
    commit(draft);
    refresh();
  }
  // The draft may have changed in the editor: that is one more step to undo.
  function track() {
    const draft = app.getDraft();
    if (draft === shown) return;
    const before = serialize(shown);
    shown = draft;
    if (same(before, serialize(draft))) return;
    // Discarded in the editor, or loaded from the device.
    if (draft === app.getSavedConfig()) { steps = []; typing = false; return; }
    if (!typing) steps.push(before);
    typing = true;
  }
  function changeEntities(patches) {
    const config = app.getConfig(), entities = { ...config.entities };
    for (const [id, patch] of Object.entries(patches)) entities[id] = { ...entities[id], ...patch };
    change({ ...config, entities });
  }
  // The interface's groups are kept in `groups`; the ones of the YAML and the
  // fixed ones ("#config"…) in `sortingGroups`.
  function changeGroups(patches) {
    const config = app.getConfig(), sortingGroups = { ...config.sortingGroups };
    const groups = config.groups.map((group) => ({ ...group, ...patches[group.id] }));
    for (const [id, patch] of Object.entries(patches)) {
      if (config.groups.some((group) => group.id === id)) continue;
      const key = id.startsWith("sg:") ? id.slice(3) : "#" + id;
      sortingGroups[key] = { ...sortingGroups[key], ...patch };
    }
    change({ ...config, groups, sortingGroups });
  }

  async function save() {
    saving = true;
    refresh(T.saving);
    let error = null;
    try { await app.save(serialize(app.getConfig())); } catch (reason) { error = reason; }
    saving = false;
    if (error) refresh(error.message || T.saveFailed);
    else toggle(false);
  }
  function leave() { toggle(false); app.preview(null); }

  function toggle(on) {
    if (active === on) return;
    cancelDrag();
    menu.close();
    texts.close();
    active = on;
    steps = [];
    typing = false;
    shown = app.getDraft();
    if (on) app.onEnter();
    shell.toggleAttribute("data-editing", on);
    button.setAttribute("aria-pressed", String(on));
    toolbar.hidden = !on;
    // Draws the dashboard again with or without the edit controls.
    app.refresh();
    refresh();
  }

  // ---- Tiles ----
  const idOf = (card) => card.dataset.entityId;
  const cardOf = (id) => [...sections.querySelectorAll(".tile")].find((card) => idOf(card) === id);
  const cardsIn = (grid) => [...grid.children].filter((card) => idOf(card));
  const groupOf = (grid) => grid.parentElement.dataset.groupId;
  const viewOf = (id) => getDashboardEntityConfig(app.getEntity(id), app.getConfig());
  const canGoTop = (id) => TOP_DOMAINS.includes(app.getEntity(id)?.domain);
  // Groups an entity can be moved to: the ones of its domain and the YAML's.
  const groupsFor = (id) => {
    const { groups, esphomeGroups = [] } = app.getConfig(), { domain } = app.getEntity(id);
    return [...groups.filter((group) => group.domains.includes(domain)), ...esphomeGroups];
  };
  // Saves the order on screen, only up to the last tile that needs one: each
  // ordered entity takes about 30 of the bytes available.
  function applyOrder(card, patch) {
    const grid = card.parentElement, ids = cardsIn(grid).map(idOf), id = idOf(card), patches = {};
    let last = ids.indexOf(id);
    ids.forEach((item, index) => { if (viewOf(item).order !== NO_ORDER) last = Math.max(last, index); });
    for (let index = 0; index <= last; index++) patches[ids[index]] = { order: index + 1 };
    patches[id] = { ...patches[id], ...patch };
    changeEntities(patches);
  }

  const toggleVisible = (id) => changeEntities({ [id]: { visible: !viewOf(id).visible } });
  function openTileMenu(id, x, y, from) {
    const view = viewOf(id), card = cardOf(id), groups = groupsFor(id);
    // The tile may have moved: its grip takes the focus back afterwards.
    const item = (label, run, checked) => menuItem(label, () => { run(); menu.close(true); }, checked);
    const move = (step) => {
      const cards = cardsIn(card.parentElement), to = cards[cards.indexOf(card) + step];
      if (!to) return;
      to[step < 0 ? "before" : "after"](card);
      applyOrder(card);
    };
    menu.open(view.label, x, y, from, [
      menuSection(null, [
        card ? [item(T.moveBefore, () => move(-1)), item(T.moveAfter, () => move(1))] : [],
        canGoTop(id) ? item(view.top ? T.topRemove : T.topAdd, () => changeEntities({ [id]: { top: !view.top } })) : [],
        item(view.visible ? T.hide : T.show, () => toggleVisible(id)),
      ]),
      groups.length > 1 ? menuSection(T.group, groups.map((group) => item(group.title, () => changeEntities({ [id]: { group: group.id } }), group.id === view.group.id))) : [],
      menuSection(T.size, ["", ...SIZES].map((size) => item(size.replace("x", "×") || T.auto, () => changeEntities({ [id]: { size } }), size === (view.size || ""))), true),
    ]);
  }

  // Name and value as the tile (or the top bar) shows them.
  function openCopyMenu(id, x, y) {
    const { domain, state, attributes = {} } = app.getEntity(id), { label } = viewOf(id), tile = cardOf(id)?._tile;
    const shown = tile?.num?.textContent;
    const value = domain === "button" ? ""
      : !tile ? barItem(id)?.textContent
      : shown && shown !== "—" ? `${shown} ${tile.unit.textContent}`.trim()
      : tile.state.textContent || [state, attributes.unit_of_measurement].filter((part) => part != null).join(" ");
    const copy = (name, text) => menuItem(name, async (event) => {
      const item = event.currentTarget;
      item.textContent = await copyText(text) ? T.copied : T.copyFailed;
      setTimeout(() => { if (menu.contains(item)) menu.close(true); }, 900);
    });
    menu.open(label, x, y, document.activeElement, [
      menuSection(null, [copy(T.copyName, label), value ? copy(T.copyValue(value), value) : []]),
      menuSection(null, menuItem(T.editDashboard, () => toggle(true))),
    ]);
  }

  // Called after every drawing of a tile: adds or removes its edit controls.
  function decorateTile(card, entity) {
    const tile = card._tile;
    if (!tile) return;
    let tools = card.querySelector(":scope > .edit-tools");
    if (!active) {
      if (!tools) return;
      tools.remove();
      texts.set(tile.name, null);
      texts.set(tile.state, null);
      for (const child of card.children) child.inert = false;
      return;
    }
    const { id } = entity, view = viewOf(id);
    if (!tools) {
      const eye = h("button", { type: "button", className: "edit-eye", onclick: () => toggleVisible(id) });
      const grip = h("button", {
        type: "button", className: "edit-grip", "aria-haspopup": "menu",
        onpointerdown: (event) => startDrag(event, card, tileDrag),
        onclick: () => { if (dropped) return; const box = grip.getBoundingClientRect(); openTileMenu(id, box.left, box.bottom, grip); },
      }, icon("arrow-all"));
      card.append(tools = h("div", { className: "edit-tools" }, eye, grip));
    }
    const [eye, grip] = tools.children;
    eye.title = (view.visible ? T.hideTile : T.showTile)(view.label);
    eye.setAttribute("aria-label", eye.title);
    eye.replaceChildren(icon(view.visible ? "eye" : "eye-off"));
    grip.title = T.moveTile(view.label);
    grip.setAttribute("aria-label", grip.title);
    card.classList.toggle("edit-hidden", !view.visible);
    texts.set(tile.name, { value: view.label, base: entity.name, max: 32, label: view.label, save: (label) => changeEntities({ [id]: { label } }) });
    // Only where the tile shows the description.
    texts.set(tile.state, view.description && tile.state.textContent === view.description
      ? { value: view.description, optional: true, max: 40, label: T.subtitle, save: (description) => changeEntities({ [id]: { description } }) } : null);
    // The controls of the tile must not send commands.
    for (const child of card.children) child.inert = child !== tools && !child.classList.contains("inline-text");
  }

  // ---- Groups and device header ----
  function decorateGroup(section, id, title) {
    const head = section.firstElementChild, handle = head.querySelector(".edit-handle"), heading = head.querySelector("h2");
    if (!active) { if (handle) { handle.remove(); texts.set(heading, null); } return; }
    // Groups created in the editor have no default title.
    const base = id.startsWith("sg:") ? id.slice(3) : [...FIXED_GROUPS, ...DASHBOARD_CONFIG.groups].find((group) => group.id === id)?.title;
    texts.set(heading, { value: title, base, max: 24, label: title, save: (text) => changeGroups({ [id]: { title: text } }) });
    const grip = handle || h("button", { type: "button", className: "edit-handle", onpointerdown: (event) => startDrag(event, section, groupDrag), onkeydown: moveGroupByKey }, icon("menu"));
    if (!handle) head.prepend(grip);
    grip.title = T.moveGroup(title);
    grip.setAttribute("aria-label", grip.title);
  }
  const applyGroupOrder = () => changeGroups(Object.fromEntries([...sections.children].map((section, index) => [section.dataset.groupId, { order: (index + 1) * 10 }])));
  function moveGroupByKey(event) {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key], handle = event.currentTarget, section = handle.closest(".section"), list = [...sections.children];
    if (!step) return;
    event.preventDefault();
    const to = list[list.indexOf(section) + step];
    if (!to) return;
    to[step < 0 ? "before" : "after"](section);
    applyGroupOrder();
    handle.focus();
  }

  // info: title and comment of the YAML. A missing subtitle is added in the editor.
  function decorateHeader(title, subtitle, info) {
    const { subtitle: custom } = app.getConfig();
    texts.set(title, active ? { value: title.textContent, base: info.title || T.defaultTitle, max: 48, label: title.textContent, save: (text) => change({ ...app.getConfig(), deviceName: text === info.title ? "" : text }) } : null);
    texts.set(subtitle, active && (custom || info.comment) ? { value: subtitle.textContent, base: info.comment, optional: true, max: 64, label: T.subtitle, save: (text) => change({ ...app.getConfig(), subtitle: text === info.comment ? "" : text }) } : null);
  }

  // ---- Dragging ----
  // Pointer events work with mouse, touch and pen; HTML drag and drop does not
  // work by touch. The listeners are on the document because moving the element
  // in the page would release a pointer capture.
  function startDrag(event, element, kind) {
    if (event.button || drag || saving) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    drag = { kind, element, pointer: event.pointerId, x: event.clientX, y: event.clientY, parent: element.parentElement, next: element.nextSibling, moved: false };
  }
  // Copy of the element that follows the pointer.
  function addGhost(source, className) {
    const box = source.getBoundingClientRect();
    drag.ghost = source.cloneNode(true);
    drag.ghost.classList.add("edit-ghost", ...className);
    drag.ghost.inert = true;
    drag.ghost.style.width = box.width + "px";
    drag.left = box.left - drag.x;
    drag.top = box.top - drag.y;
    shell.append(drag.ghost);
    drag.element.classList.add("edit-from");
  }
  function onMove(event) {
    if (!drag || event.pointerId !== drag.pointer) return;
    if (!drag.element.isConnected) { endDrag(); return; }
    const { clientX: x, clientY: y } = event;
    if (!drag.moved) {
      if (Math.hypot(x - drag.x, y - drag.y) < DRAG_FROM) return;
      menu.close();
      drag.kind.start(y);
      drag.moved = true;
      drag.frame = requestAnimationFrame(autoScroll);
    }
    drag.pointerX = x;
    drag.pointerY = y;
    drag.ghost.style.translate = `${drag.left + x}px ${drag.top + y}px`;
    drag.kind.move(x, y);
  }
  function onUp(event) {
    if (!drag || event.pointerId !== drag.pointer) return;
    const { kind, element, moved, parent, next, toBar } = drag, connected = element.isConnected;
    const changed = element.parentElement !== parent || element.nextSibling !== next;
    endDrag();
    if (!moved || !connected) return;
    // The click that follows the release is not a click on the grip.
    dropped = true;
    setTimeout(() => { dropped = false; });
    if (toBar && changed) parent.insertBefore(element, next?.parentElement === parent ? next : null);
    if (changed || toBar) kind.drop(element, parent, toBar);
    app.refresh();
  }
  function cancelDrag() {
    if (!drag) return;
    const { element, parent, next, moved } = drag;
    if (moved && element.isConnected) parent.insertBefore(element, next?.parentElement === parent ? next : null);
    endDrag();
    if (moved) app.refresh();
  }
  function endDrag() {
    if (drag.frame) cancelAnimationFrame(drag.frame);
    drag.ghost?.remove();
    drag.element.classList.remove("edit-from");
    shell.removeAttribute("data-sorting");
    bar.parentElement?.classList.remove("edit-drop");
    drag = null;
  }
  function autoScroll() {
    if (!drag) return;
    const top = toolbar.offsetHeight + 60, bottom = innerHeight - 70, y = drag.pointerY;
    const by = y < top ? y - top : y > bottom ? y - bottom : 0;
    if (by) scrollBy({ top: by / 5, behavior: "instant" });
    drag.frame = requestAnimationFrame(autoScroll);
  }

  const tileDrag = {
    start() {
      addGhost(drag.element, []);
      drag.groups = groupsFor(idOf(drag.element)).map((group) => group.id);
    },
    move(x, y) {
      const { element, parent } = drag, over = document.elementFromPoint(x, y);
      drag.toBar = !!over?.closest(".topbar") && canGoTop(idOf(element)) && !viewOf(idOf(element)).top;
      bar.parentElement.classList.toggle("edit-drop", drag.toBar);
      const target = over?.closest(".tile"), grid = target?.parentElement || over?.closest(".section")?.querySelector(".grid");
      if (!grid || target === element || !sections.contains(grid)) return;
      if (grid !== parent && !drag.groups.includes(groupOf(grid))) return;
      if (!target) { if (element.parentElement !== grid) grid.append(element); return; }
      const cards = cardsIn(grid), box = target.getBoundingClientRect();
      const after = element.parentElement === grid ? cards.indexOf(element) < cards.indexOf(target) : x > box.left + box.width / 2;
      target[after ? "after" : "before"](element);
    },
    drop(card, parent, toBar) {
      if (toBar) changeEntities({ [idOf(card)]: { top: true } });
      else applyOrder(card, card.parentElement === parent ? null : { group: groupOf(card.parentElement) });
    },
  };
  const groupDrag = {
    start(y) {
      // Only the headings are left, so that the groups fit on the screen, and
      // the page is scrolled to keep this one under the pointer.
      shell.toggleAttribute("data-sorting", true);
      const head = drag.element.firstElementChild, box = head.getBoundingClientRect();
      scrollBy({ top: box.top + box.height / 2 - y, behavior: "instant" });
      addGhost(head, ["edit-group-ghost"]);
      drag.top = -box.height / 2;
    },
    move(x, y) {
      const { element } = drag;
      const before = [...sections.children].find((section) => { const box = section.getBoundingClientRect(); return section !== element && y < box.top + box.height / 2; }) || null;
      if (before !== element.nextSibling) sections.insertBefore(element, before);
    },
    drop(section) {
      applyGroupOrder();
      section.scrollIntoView({ block: "center", behavior: "instant" });
    },
  };

  // ---- Menus: right click, menu key and long press ----
  const barItem = (id) => [...bar.children].find((item) => item.dataset.barId === id);
  const targetOf = (node) => node.closest(".tile")?.dataset.entityId || node.closest("[data-bar-id]")?.dataset.barId;
  // Text fields keep the browser's own menu, to paste.
  const hasOwnMenu = (node) => !!node.closest("input:not([type=range]), textarea, select, .context-menu, .edit-ghost");
  function openMenuAt(node, x, y) {
    const id = targetOf(node);
    if (!id || !app.getEntity(id)) return false;
    if (active) openTileMenu(id, x, y, node.closest(".tile")?.querySelector(".edit-grip") || node.closest("[data-bar-id]"));
    else openCopyMenu(id, x, y);
    return true;
  }
  // Safari on iOS has no contextmenu event: a long press opens the menu there.
  let press = null, pressed = 0;
  const endPress = () => { clearTimeout(press?.timer); press = null; };
  const onContext = (event) => {
    if (hasOwnMenu(event.target)) return;
    endPress();
    // Android sends the event too: the long press may have opened the menu.
    if (Date.now() - pressed < LONG_PRESS || openMenuAt(event.target, event.clientX, event.clientY)) event.preventDefault();
  };
  const onPress = (event) => {
    endPress();
    const { target, clientX: x, clientY: y } = event;
    if (active || event.pointerType !== "touch" || hasOwnMenu(target) || target.closest("input") || !targetOf(target)) return;
    press = { x, y, timer: setTimeout(() => { press = null; if (openMenuAt(target, x, y + 12)) pressed = Date.now(); }, LONG_PRESS) };
  };
  const onPressMove = (event) => { if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) endPress(); };
  // Lifting the finger after a long press must not switch anything.
  const onClickCapture = (event) => {
    if (pressed && !menu.contains(event.target)) { pressed = 0; event.preventDefault(); event.stopPropagation(); return; }
    // Top bar items open their menu instead of acting.
    const item = active && event.target.closest("[data-bar-id]");
    if (!item) return;
    event.stopPropagation();
    const box = item.getBoundingClientRect();
    openTileMenu(item.dataset.barId, box.left, box.bottom, item);
  };
  shell.addEventListener("contextmenu", onContext);
  shell.addEventListener("pointerdown", onPress);
  shell.addEventListener("click", onClickCapture, true);

  const documentEvents = {
    pointermove: (event) => { onPressMove(event); onMove(event); },
    pointerup: (event) => { endPress(); onUp(event); },
    pointercancel: () => { endPress(); cancelDrag(); },
    pointerdown: (event) => { pressed = 0; if (!menu.contains(event.target)) menu.close(); },
    keydown: (event) => { if (event.key === "Escape") cancelDrag(); },
  };

  return {
    button, toolbar, decorateTile, decorateGroup, decorateHeader,
    get active() { return active; },
    // Tiles and groups must stay where they are while one is dragged.
    get dragging() { return !!drag?.moved; },
    // The configuration, the entities or the storage changed elsewhere.
    sync() { if (own || saving || !active) return; track(); refresh(); },
    bind() { for (const type in documentEvents) document.addEventListener(type, documentEvents[type]); },
    dispose() { endPress(); cancelDrag(); menu.close(); for (const type in documentEvents) document.removeEventListener(type, documentEvents[type]); },
  };
}

export { createEditMode };

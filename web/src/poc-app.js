import { createDefaultESPHomeComponentRegistry } from "./component-registry.js";
import { DASHBOARD_CONFIG, getDashboardEntityConfig, mergeDashboardConfig, withSortingGroups } from "./dashboard-config.js";
import "./dashboard-editor.js";
import { ESPHomeEntityRegistry } from "./entity-registry.js";
import { ESPHomeAdapter, storageErrorMessage } from "./esphome-adapter.js";
import { createDeviceBar } from "./device-bar.js";
import { createEditMode } from "./edit-mode.js";
import { createLogPanel } from "./log-panel.js";
import { createThemeController } from "./theme-control.js";
import { h } from "./dom.js";
import { createToTop } from "./to-top.js";
import { updateAppMeta } from "./app-meta.js";
import * as T from "./i18n/index.js";

const storage = () => { try { return globalThis.localStorage || null; } catch { return null; } };

class ESPHomeWebUI extends HTMLElement {
  // Collaborators are static so tests can replace them without a browser.
  static Adapter = ESPHomeAdapter;
  static createComponentRegistry = createDefaultESPHomeComponentRegistry;

  connectedCallback() {
    // Ensure mobile browsers use the device-width layout viewport.
    let viewport = document.querySelector('meta[name="viewport"]');
    if (!viewport) {
      viewport = document.createElement("meta");
      viewport.name = "viewport";
      document.head.append(viewport);
    }
    viewport.content = "width=device-width, initial-scale=1, viewport-fit=cover";
    // ESPHome's page declares no language: it is the one of this bundle.
    document.documentElement.lang = T.LANG;

    if (this.dataset.initialized === "true") {
      this._bindTheme();
      if (!this._adapter) this._connectClient();
      return;
    }
    this.dataset.initialized = "true";

    const sections = h("div", { id: "dashboard-sections", inert: true });
    const log = this._log = createLogPanel({ open: typeof matchMedia === "function" && matchMedia("(min-width: 1440px)").matches });
    const view = (id, text) => h("button", { type: "button", "data-view": id, onclick: () => this._setView(id) }, text);
    // Layout: header, group navigation, content, log and footer are grid areas
    // of .shell placed per form factor by CSS (01-base.css).
    const deviceActions = h("div", { id: "device-actions" });
    this._bar = createDeviceBar(deviceActions, (entityId, action) => this._sendEntity(entityId, action));
    this.replaceChildren(this._shell = h("div", { className: "shell", "data-view": "all" },
      h("header", { className: "topbar" },
        h("div", null,
          h("p", { className: "eyebrow" }, T.eyebrow),
          this._title = h("h1", { id: "device-title" }, T.defaultTitle),
          this._subtitle = h("p", { id: "device-subtitle", className: "subtitle" }, T.defaultSubtitle)),
        h("div", { className: "topbar-actions" },
          // Device metrics and buttons (device-bar.js).
          deviceActions,
          // The interface's own: edit mode, theme and connection.
          h("div", { className: "app-actions", role: "group", "aria-label": T.appActions },
            this._themeButton = h("button", { id: "theme-toggle", className: "theme-toggle", type: "button" }),
            this._status = h("div", { id: "connection-status", className: "connection offline" }, h("span", { className: "connection-dot" }), h("span", null, T.connecting))))),
      this._nav = h("nav", { className: "nav", "aria-label": T.sections },
        view("all", T.navAll), this._navGroups = h("div", { className: "nav-groups" }), view("logs", T.navLogs), view("editor", T.navEditor)),
      h("main", { className: "content" },
        sections,
        this._feedback = h("p", { id: "feedback", className: "feedback", role: "status", "aria-live": "polite" }),
        this._editor = h("dashboard-editor")),
      h("section", { className: "logs-section", "aria-label": T.deviceLog },
        // Docked and open from the start on wide screens.
        log.panel),
      h("footer", null, "ESPHome Web UI · ", h("span", { id: "app-version" }, "v__APP_VERSION__"), " · " + T.noExternalServices),
      // Floating "back to top" button, shown once the page has scrolled.
      (this._toTop = createToTop(storage())).button));
    this._edit = createEditMode({
      shell: this._shell, sections, bar: deviceActions,
      getEntity: (id) => this._registry.get(id),
      getEntities: () => this._registry.getAll(),
      getConfig: () => this._config(),
      getDraft: () => this._dashboardConfig,
      getSavedConfig: () => this._savedConfig,
      canSave: () => this._storageAvailable,
      preview: (config) => { this._previewDashboardConfig(config); if (config) this._renderEditor(); },
      refresh: () => this._applyDashboardConfig(),
      save: (config) => this._saveDashboardConfig(config),
      // The log and the editor hide the tiles.
      onEnter: () => { if (["logs", "editor"].includes(this._view)) this._setView("all"); },
    });
    this._themeButton.before(this._edit.button);
    this.prepend(this._edit.toolbar);
    this._setView("all");
    this._sections = sections;
    this._entityCards = new Map();
    this._componentRegistry = this.constructor.createComponentRegistry();
    this._groupContainers = new Map();
    // Saved configuration and the one shown, which differs while the editor
    // previews unsaved changes.
    this._savedConfig = this._dashboardConfig = DASHBOARD_CONFIG;
    // False once the firmware turns out to have no dashboard_storage component.
    this._storageAvailable = true;
    this._deviceInfo = {};
    // ESPHome sorting groups (web_server version 3): name -> weight.
    this._sortingGroups = new Map();
    this._registry = new ESPHomeEntityRegistry();
    this._unsubscribeRegistry = this._registry.subscribe(({ type, entity }) => {
      if (type === "added" || type === "updated") {
        // A group named only by an entity (its event was lost) still counts.
        const group = entity.attributes?.sorting_group;
        if (typeof group === "string" && group.trim() && !this._sortingGroups.has(group.trim())) this._setSortingGroup(group.trim());
        this._renderEntity(entity);
        if (type === "added") this._renderEditor();
      } else if (type === "removed") {
        this._bar.remove(entity.id);
        this._disposeEntityCard(entity.id);
        this._renderEditor();
      } else if (type === "cleared") {
        this._bar.clear();
        this._disposeAllEntityCards();
        this._renderEditor();
      }
    });
    this.addEventListener("click",event=>{this._lastTrigger={el:event.target?.closest?.("button,[role=switch],input,select")||null,at:Date.now()};},true);
    this._bindTheme();
    this._connectClient();
  }

  disconnectedCallback() {
    this._toTop.dispose();
    this._edit.dispose();
    this._disconnectClient();
    this._theme?.dispose();
    this._theme = null;
  }

  _bindTheme() {
    this._toTop.bind();
    this._edit.bind();
    if (this._theme) return;
    this._theme = createThemeController({
      target: document.documentElement,
      button: this._themeButton,
      storage: storage(),
      media: typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: light)") : null,
      // The installed app's title bar follows the theme.
      onChange: () => updateAppMeta(this._title.textContent),
    });
  }

  _connectClient() {
    if (this._adapter) return;
    this._adapter = new this.constructor.Adapter();
    this._adapterUnsubscribers = [
      this._adapter.on("connection", ({ connected, label }) => this._setConnection(connected, label)),
      this._adapter.on("state", (data) => this._registry.update(data)),
      this._adapter.on("deviceConfig", (config) => {
        // ESPHome may emit partial ping payloads: keep the last non-empty value.
        for (const key of ["title", "comment"]) if (typeof config?.[key] === "string" && config[key].trim()) this._deviceInfo[key] = config[key].trim();
        this._renderDeviceHeader();
      }),
      this._adapter.on("sortingGroup", ({ name, sorting_weight: weight }) => this._setSortingGroup(name.trim(), Number.isFinite(Number(weight)) ? Number(weight) : undefined)),
      this._adapter.on("log", (message) => this._log.append(message)),
      this._adapter.on("protocolError", () => this._showFeedback(T.protocolError)),
    ];
    // Recreate existing cards with the new adapter API after a DOM reconnect.
    for (const entity of this._registry.getAll()) this._renderEntity(entity);
    this._loadDashboardConfig();
    this._adapter.connect();
  }

  _disconnectClient() {
    if (!this._adapter) return;
    this._disposeAllEntityCards();
    for (const unsubscribe of this._adapterUnsubscribers || []) unsubscribe();
    this._adapterUnsubscribers = [];
    this._adapter.close();
    this._adapter = null;
    this._setConnection(false, T.disconnected);
  }

  // ESPHome's web_server answers an unknown path with 404 only in recent
  // versions or with captive_portal; otherwise it closes the connection
  // without a reply, which fetch reports as a network error (TypeError). So a
  // read that fails like that while the event stream is up also means that
  // dashboard_storage is missing. One retry rules out a passing network error;
  // before the stream connects, the retry waits for it.
  async _loadDashboardConfig(retry = true) {
    try {
      const { available, config } = await this._adapter.getDashboardConfig();
      if (!available) this._setStorageMissing();
      if (!config) return;
      this._savedConfig = this._dashboardConfig = mergeDashboardConfig(DASHBOARD_CONFIG, config);
      this._applyDashboardConfig();
      this._renderEditor();
    } catch (error) {
      // Otherwise the default dashboard is shown; a save reports the cause.
      if (error?.name !== "TypeError" || !this._adapter) return;
      if (!this._online) this._configRetry = retry;
      else if (retry) this._loadDashboardConfig(false);
      else this._setStorageMissing();
    }
  }

  // The editor still previews changes, but warns and does not offer to save.
  _setStorageMissing() {
    if (!this._storageAvailable) return;
    this._storageAvailable = false;
    this._renderEditor();
  }

  // Configuration shown with its ESPHome groups resolved; rebuilt when the
  // configuration or the known groups change.
  _config() {
    if (this._resolved?.source !== this._dashboardConfig) this._resolved = { source: this._dashboardConfig, config: withSortingGroups(this._dashboardConfig, this._sortingGroups) };
    return this._resolved.config;
  }

  _setSortingGroup(name, weight) {
    if (this._sortingGroups.has(name) && (weight === undefined || this._sortingGroups.get(name) === weight)) return;
    this._sortingGroups.set(name, weight);
    this._resolved = null;
    this._applyDashboardConfig();
    this._renderEditor();
  }

  _renderEditor() {
    this._edit?.sync();
    if (!this._editor) return;
    this._editor.setData(this._config(), this._registry.getAll(), (config) => this._saveDashboardConfig(config),
      (config) => this._previewDashboardConfig(config), this._dashboardConfig !== this._savedConfig, this._storageAvailable);
  }

  _applyDashboardConfig() {
    this._renderDeviceHeader();
    for (const entity of this._registry.getAll()) this._renderEntity(entity);
    this._removeEmptyGroups();
  }

  // Live preview from the editor; null goes back to the saved configuration.
  _previewDashboardConfig(config) {
    this._dashboardConfig = config ? mergeDashboardConfig(DASHBOARD_CONFIG, config) : this._savedConfig;
    this._applyDashboardConfig();
    if (config) this._edit?.sync();
    else this._renderEditor();
  }

  async _saveDashboardConfig(config) {
    // The editor blocks saving above CONFIG_LIMIT and the ESP rejects it too.
    let result;
    try {
      result = await this._adapter.saveDashboardConfig(config);
    } catch (error) {
      if (error?.name === "AbortError") throw error;
      if (error?.status === 404) this._setStorageMissing();
      throw new Error(storageErrorMessage(error));
    }
    this._savedConfig = this._dashboardConfig = mergeDashboardConfig(DASHBOARD_CONFIG, config);
    this._applyDashboardConfig();
    this._renderEditor();
    this._showFeedback(result.changed ? T.configSaved : T.configUnchanged);
  }

  _renderDeviceHeader() {
    const info = this._deviceInfo, config = this._config();
    this._title.textContent = config.deviceName.trim() || info.title || T.defaultTitle;
    this._subtitle.textContent = config.subtitle.trim() || info.comment || T.defaultSubtitle;
    updateAppMeta(this._title.textContent);
    this._edit?.decorateHeader(this._title, this._subtitle, info);
  }

  _renderEntity(entity) {
    // Tiles without an order keep the one in which the device sent them, also
    // after undoing a move or hiding and showing them.
    this._arrival ??= new Map();
    if (!this._arrival.has(entity.id)) this._arrival.set(entity.id, this._arrival.size);
    const presentation = getDashboardEntityConfig(entity, this._config());
    // The top bar mirrors the entity whether or not its tile is visible.
    if (presentation.top) this._bar.set(entity, presentation.label || entity.name);
    else this._bar.remove(entity.id);
    let record = this._entityCards.get(entity.id);
    // The edit mode shows hidden tiles too, dimmed, to bring them back.
    if (!presentation.visible && !this._edit?.active) {
      this._disposeEntityCard(entity.id);
      return;
    }
    const displayEntity = { ...entity, name: presentation.label || entity.name, description: presentation.description, spark: presentation.spark };
    const component = this._componentRegistry.get(entity.domain) || this._componentRegistry.get("*");
    if (!component) return;
    if (record && record.component !== component) {
      this._disposeEntityCard(entity.id);
      record = null;
    }
    const grid = this._getGroupContainer(presentation.group).grid;
    const context = { command: (entityId, action, params) => this._sendEntity(entityId, action, params) };
    let card;
    const previousParent = record?.instance.parentElement || null;
    if (!record) {
      card = component.create(displayEntity, context);
      if (!card) return;
      this._entityCards.set(entity.id, { instance: card, component, context });
    } else {
      card = record.instance;
      component.update(card, displayEntity, context);
    }
    // A size chosen in the editor wins over the domain default.
    if (presentation.size) card.dataset.size = presentation.size;
    this._edit?.decorateTile(card, entity);
    // The layout waits until the tile or group being dragged is dropped.
    if (this._edit?.dragging) return;
    if (card.parentElement !== grid) grid.append(card);
    card.dataset.order = String(presentation.order);
    card._arrival = this._arrival.get(entity.id);
    this._sortChildren(grid);
    if (previousParent && previousParent !== grid) this._removeEmptyGroups();
    // Capabilities are loaded once when the card is created. Registry updates
    // (including the detail response itself) must not trigger another load.
    if (!record && component.loadDetails) this._loadEntityDetails(entity);
  }

  _disposeEntityCard(entityId) {
    const record = this._entityCards.get(entityId);
    if (!record) return;
    this._entityCards.delete(entityId);
    this._adapter?.forgetEntity(entityId);
    try {
      record.component.dispose(record.instance, record.context);
    } finally {
      record.instance.remove();
    }
    this._removeEmptyGroups();
  }

  _disposeAllEntityCards() {
    for (const entityId of [...this._entityCards.keys()]) this._disposeEntityCard(entityId);
  }

  async _loadEntityDetails(entity) {
    try {
      const detail = await this._adapter.loadEntityCapabilities(entity.id);
      // A late detail response must not resurrect an entity removed meanwhile.
      if (this._registry.get(entity.id)) this._registry.update(detail);
    } catch (error) {
      if (this._registry.get(entity.id) && error.name !== "AbortError") {
        this._showFeedback(T.detailsError(entity.name, error.message));
      }
    }
  }

  _removeEmptyGroups() {
    for (const [id, group] of this._groupContainers) {
      if (!group.grid.children.length) {
        group.section.remove();
        group.tab.remove();
        this._groupContainers.delete(id);
        if (this._view === "g:" + id) this._setView("all");
      }
    }
  }

  // Every group is a section with a title and one tile grid.
  _getGroupContainer({ id, title, order }) {
    let group = this._groupContainers.get(id);
    if (!group) {
      group = { title: h("h2", null), grid: h("div", { className: "grid" }) };
      group.section = h("section", { className: "section", "data-group-id": id }, h("div", { className: "section-head" }, group.title), group.grid);
      group.tab = h("button", { type: "button", "data-view": "g:" + id, onclick: () => this._setView("g:" + id) });
      this._groupContainers.set(id, group);
      this._sections.append(group.section);
      this._navGroups?.append(group.tab);
      this._setView(this._view);
    }
    group.title.textContent = group.tab.textContent = title;
    group.section.dataset.order = group.tab.dataset.order = String(order);
    group.section.dataset.title = group.tab.dataset.title = title;
    this._edit?.decorateGroup(group.section, id, title);
    if (this._edit?.dragging) return group;
    this._sortChildren(this._sections);
    if (this._navGroups) this._sortChildren(this._navGroups);
    return group;
  }

  // Do not detach/reappend nodes that are already in place: doing so on every
  // SSE update can reset the browser's scroll anchoring on long dashboards.
  // Groups with the same order sort by title and tiles by arrival.
  _sortChildren(parent) {
    [...parent.children].sort((a, b) => a.dataset.order - b.dataset.order || (a.dataset.title || "").localeCompare(b.dataset.title || "", T.LANG) || a._arrival - b._arrival || 0).forEach((child, index) => {
      const current = parent.children[index];
      if (current !== child) parent.insertBefore(child, current || null);
    });
  }

  async _sendEntity(entityId, action, params = new URLSearchParams()) {
    const card = this._entityCards.get(entityId)?.instance || null;
    const recent = this._lastTrigger && Date.now() - this._lastTrigger.at < 1500 ? this._lastTrigger.el : null;
    const trigger = card && recent && card.contains(recent) ? recent : null;
    this._lastTrigger = null;
    this._markCommand(card, trigger, "pending");
    this._showFeedback(T.sending);
    try {
      await this._adapter.executeEntityCommand(entityId, action, params);
      this._markCommand(card, trigger, "ok");
      this._showFeedback(T.sent);
    } catch (error) {
      this._markCommand(card, trigger, "error");
      this._showFeedback(T.sendError(error.message));
    }
  }

  // Visual command feedback on the card and on the control that triggered it:
  // pending while the request is in flight, then ok/error for a short moment.
  _markCommand(card, trigger, state) {
    for (const el of [card, trigger]) {
      if (!el) continue;
      clearTimeout(el._commandTimer);
      el.dataset.command = state;
      if (state === "pending") el.setAttribute("aria-busy", "true");
      else {
        el.removeAttribute("aria-busy");
        el._commandTimer = setTimeout(() => { delete el.dataset.command; }, state === "error" ? 2400 : 1200);
      }
    }
  }

  // Navigation: "all", "g:<group id>", "logs" or "editor". Only the visibility
  // changes; data-view on .shell lets the CSS hide what is not in view.
  _setView(view = "all") {
    this._view = view;
    const group = view.startsWith("g:");
    if (this._shell) this._shell.dataset.view = group ? "group" : view;
    for (const [id, item] of this._groupContainers || []) item.section.classList.toggle("off", group && "g:" + id !== view);
    for (const button of this._nav?.querySelectorAll("button") || []) {
      if (button.dataset.view === view) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
    if (view === "logs") this._log.panel.open = true;
    if (view === "editor") { const details = this._editor.querySelector("details"); if (details) details.open = true; }
  }

  // Without connection the tiles cannot be used: they are dimmed and inert.
  _setConnection(connected, label) {
    this._online = connected;
    if (connected && this._configRetry) { this._configRetry = false; this._loadDashboardConfig(false); }
    this._status.className = "connection " + (connected ? "online" : "offline");
    this._status.lastElementChild.textContent = label;
    if (this._sections) this._sections.inert = !connected;
  }

  _showFeedback(message) {
    this._feedback.textContent = message;
  }
}

if (typeof customElements !== "undefined" && !customElements.get("esp-app")) customElements.define("esp-app", ESPHomeWebUI);

export { ESPHomeWebUI };

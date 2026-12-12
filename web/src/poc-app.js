import { createDefaultESPHomeComponentRegistry } from "./component-registry.js";
import { DASHBOARD_CONFIG, getDashboardEntityConfig, mergeDashboardConfig } from "./dashboard-config.js";
import "./dashboard-editor.js";
import { ESPHomeEntityRegistry } from "./entity-registry.js";
import { ESPHomeAdapter } from "./esphome-adapter.js";
import { createDeviceBar } from "./device-bar.js";
import { createThemeController } from "./theme-control.js";
import { h } from "./dom.js";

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

    if (this.dataset.initialized === "true") {
      this._bindTheme();
      if (!this._adapter) this._connectClient();
      return;
    }
    this.dataset.initialized = "true";

    const sections = h("div", { id: "dashboard-sections", inert: true });
    const logs = h("div", { id: "device-logs", className: "device-logs", role: "log", "aria-live": "off", "aria-relevant": "additions" },
      h("p", { className: "logs-empty" }, "Los mensajes del dispositivo aparecerán aquí."));
    const clear = h("button", { type: "button", className: "button secondary", onclick: () => {
      logs.replaceChildren();
      this._logLast.textContent = "";
      this._logCount.textContent = "0";
      this._logStatus.textContent = "Registro limpiado";
    } }, "Limpiar");
    const timestamps = h("input", { type: "checkbox", checked: true, onchange: () => logs.classList.toggle("timestamps-hidden", !timestamps.checked) });
    const view = (id, text) => h("button", { type: "button", "data-view": id, onclick: () => this._setView(id) }, text);
    // Layout: header, group navigation, content, log and footer are grid areas
    // of .shell placed per form factor by CSS (01-base.css).
    const deviceActions = h("div", { id: "device-actions" });
    this._bar = createDeviceBar(deviceActions, (entityId, action) => this._sendEntity(entityId, action));
    this.replaceChildren(this._shell = h("div", { className: "shell", "data-view": "all" },
      h("header", { className: "topbar" },
        h("div", null,
          h("p", { className: "eyebrow" }, "ESPHOME · LOCAL CONTROL"),
          this._title = h("h1", { id: "device-title" }, "Mi dispositivo"),
          this._subtitle = h("p", { id: "device-subtitle", className: "subtitle" }, "Panel de control independiente")),
        h("div", { className: "topbar-actions" },
          // Device metrics and buttons (device-bar.js).
          deviceActions,
          this._themeButton = h("button", { id: "theme-toggle", className: "theme-toggle", type: "button" }),
          this._status = h("div", { id: "connection-status", className: "connection offline" }, h("span", { className: "connection-dot" }), h("span", null, "Conectando…")))),
      this._nav = h("nav", { className: "nav", "aria-label": "Secciones" },
        view("all", "Todo"), this._navGroups = h("div", { className: "nav-groups" }), view("logs", "Registro"), view("editor", "Configuración")),
      h("main", { className: "content" },
        sections,
        this._feedback = h("p", { id: "feedback", className: "feedback", role: "status", "aria-live": "polite" }),
        this._editor = h("dashboard-editor")),
      h("section", { className: "logs-section", "aria-label": "Registro del dispositivo" },
        // Docked and open from the start on wide screens.
        this._logsPanel = h("details", { className: "logs-panel", open: typeof matchMedia === "function" && matchMedia("(min-width: 1440px)").matches },
          h("summary", null, h("span", null, "Registro"), this._logLast = h("span", { className: "log-last" }), this._logCount = h("span", { id: "log-count", className: "log-count" }, "0")),
          h("div", { className: "logs-toolbar" },
            this._logStatus = h("span", { id: "log-status", className: "logs-status" }, "Esperando mensajes…"),
            h("div", { className: "logs-actions" }, h("label", { className: "check" }, timestamps, " Fecha y hora"), clear)),
          logs)),
      h("footer", null, "ESPHome Web UI · ", h("span", { id: "app-version" }, "v__APP_VERSION__"), " · Sin servicios externos")));
    this._setView("all");
    this._sections = sections;
    this._logs = logs;
    this._entityCards = new Map();
    this._componentRegistry = this.constructor.createComponentRegistry();
    this._groupContainers = new Map();
    this._dashboardConfig = DASHBOARD_CONFIG;
    this._deviceInfo = {};
    this._registry = new ESPHomeEntityRegistry();
    this._unsubscribeRegistry = this._registry.subscribe(({ type, entity }) => {
      if (type === "added" || type === "updated") {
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
    this._disconnectClient();
    this._theme?.dispose();
    this._theme = null;
  }

  _bindTheme() {
    if (this._theme) return;
    let storage = null;
    try { storage = globalThis.localStorage || null; } catch { storage = null; }
    this._theme = createThemeController({
      target: document.documentElement,
      button: this._themeButton,
      storage,
      media: typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: light)") : null,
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
      this._adapter.on("log", (message) => this._appendLog(message)),
      this._adapter.on("protocolError", () => this._showFeedback("No se ha podido interpretar una actualización.")),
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
    this._setConnection(false, "Desconectado");
  }

  async _loadDashboardConfig() {
    try {
      const saved = await this._adapter.getDashboardConfig();
      if (saved === null) return;
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) return;
      this._dashboardConfig = mergeDashboardConfig(DASHBOARD_CONFIG, saved);
      this._renderDeviceHeader();
      for (const entity of this._registry.getAll()) this._renderEntity(entity);
      this._renderEditor();
      this._removeEmptyGroups();
    } catch (error) {
      // La ausencia de configuración persistida no impide cargar el dashboard predeterminado.
    }
  }

  _renderEditor() {
    if (!this._editor) return;
    this._editor.setData(this._dashboardConfig, this._registry.getAll(), (config) => this._saveDashboardConfig(config));
  }

  async _saveDashboardConfig(config) {
    if (new TextEncoder().encode(JSON.stringify(config)).length > 768) throw new Error("La configuración supera el límite de 768 bytes.");
    const result = await this._adapter.saveDashboardConfig(config);
    this._dashboardConfig = mergeDashboardConfig(DASHBOARD_CONFIG, config);
    this._renderDeviceHeader();
    for (const entity of this._registry.getAll()) this._renderEntity(entity);
    this._removeEmptyGroups();
    this._renderEditor();
    this._showFeedback(result.changed ? "Configuración guardada." : "La configuración ya estaba guardada.");
  }

  _renderDeviceHeader() {
    const info = this._deviceInfo, config = this._dashboardConfig;
    this._title.textContent = config.deviceName.trim() || info.title || "Mi dispositivo";
    this._subtitle.textContent = config.subtitle.trim() || info.comment || "Panel de control independiente";
  }

  _appendLog(message) {
    const logs = this._logs, wasNearBottom = logs.scrollHeight - logs.scrollTop - logs.clientHeight < 48;
    logs.querySelector(".logs-empty")?.remove();
    const text = String(message).replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, "");
    const now = new Date();
    const line = h("div", { className: "log-line" },
      h("time", { className: "log-timestamp", dateTime: now.toISOString() }, now.toLocaleString("es-ES", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })),
      h("span", { className: "log-message" }, text));
    const level = text.match(/\[([EWIDV])\]/)?.[1];
    if (level) line.dataset.level = level;
    logs.append(line);
    while (logs.children.length > 250) logs.firstElementChild.remove();
    this._logCount.textContent = String(logs.children.length);
    this._logLast.textContent = text;
    this._logStatus.textContent = "Recibiendo mensajes en tiempo real";
    if (wasNearBottom) logs.scrollTop = logs.scrollHeight;
  }

  _renderEntity(entity) {
    const presentation = getDashboardEntityConfig(entity, this._dashboardConfig);
    // The top bar mirrors the entity whether or not its tile is visible.
    if (presentation.top) this._bar.set(entity, presentation.label || entity.name);
    else this._bar.remove(entity.id);
    let record = this._entityCards.get(entity.id);
    if (!presentation.visible) {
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
    if (card.parentElement !== grid) grid.append(card);
    card.dataset.order = String(presentation.order);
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
        this._showFeedback(`No se pudieron cargar las capacidades de ${entity.name}: ${error.message}`);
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
      group.section = h("section", { className: "section", "data-group-id": id }, group.title, group.grid);
      group.tab = h("button", { type: "button", "data-view": "g:" + id, onclick: () => this._setView("g:" + id) });
      this._groupContainers.set(id, group);
      this._sections.append(group.section);
      this._navGroups?.append(group.tab);
      this._setView(this._view);
    }
    group.title.textContent = group.tab.textContent = title;
    group.section.dataset.order = group.tab.dataset.order = String(order);
    this._sortChildren(this._sections);
    if (this._navGroups) this._sortChildren(this._navGroups);
    return group;
  }

  // Do not detach/reappend nodes that are already in place: doing so on every
  // SSE update can reset the browser's scroll anchoring on long dashboards.
  _sortChildren(parent) {
    [...parent.children].sort((a, b) => a.dataset.order - b.dataset.order).forEach((child, index) => {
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
    this._showFeedback("Enviando orden…");
    try {
      await this._adapter.executeEntityCommand(entityId, action, params);
      this._markCommand(card, trigger, "ok");
      this._showFeedback("Orden enviada correctamente.");
    } catch (error) {
      this._markCommand(card, trigger, "error");
      this._showFeedback(`No se ha podido enviar la orden: ${error.message}`);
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
    if (view === "logs") this._logsPanel.open = true;
    if (view === "editor") { const details = this._editor.querySelector("details"); if (details) details.open = true; }
  }

  // Without connection the tiles cannot be used: they are dimmed and inert.
  _setConnection(connected, label) {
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

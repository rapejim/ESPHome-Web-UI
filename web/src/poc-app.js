import { createDefaultESPHomeComponentRegistry } from "./component-registry.js";
import { DASHBOARD_CONFIG, getDashboardEntityConfig, mergeDashboardConfig } from "./dashboard-config.js";
import "./dashboard-editor.js";
import { ESPHomeEntityRegistry } from "./entity-registry.js";
import { ESPHomeAdapter } from "./esphome-adapter.js";
import { createThemeController } from "./theme-control.js";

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

    this.innerHTML = `
      <main class="shell">
        <header class="topbar">
          <div>
            <p class="eyebrow">ESPHOME · LOCAL CONTROL</p>
            <h1 id="device-title">Mi dispositivo</h1>
            <p id="device-subtitle" class="subtitle">Panel de control independiente</p>
          </div>
          <div class="topbar-actions">
            <button id="theme-toggle" class="theme-toggle" type="button"></button>
            <div id="connection-status" class="connection offline">
              <span class="connection-dot"></span>
              <span>Conectando…</span>
            </div>
          </div>
        </header>

        <div id="dashboard-sections"></div>
        <p id="feedback" class="feedback" role="status" aria-live="polite"></p>

        <section class="logs-section" aria-label="Registro del dispositivo">
          <details class="logs-panel">
            <summary><span>Registro del dispositivo</span><span id="log-count" class="log-count">0</span></summary>
            <div class="logs-toolbar">
              <span id="log-status" class="logs-status">Esperando mensajes…</span>
              <div class="logs-actions">
                <label class="logs-timestamp-toggle"><input id="logs-show-timestamps" type="checkbox" checked> Fecha y hora</label>
                <button id="logs-clear" class="button secondary" type="button">Limpiar</button>
              </div>
            </div>
            <div id="device-logs" class="device-logs" role="log" aria-live="off" aria-relevant="additions">
              <p class="logs-empty">Los mensajes del dispositivo aparecerán aquí.</p>
            </div>
          </details>
        </section>
        <dashboard-editor></dashboard-editor>
        <footer>ESPHome Web UI · <span id="app-version">v__APP_VERSION__</span> · Sin servicios externos</footer>
      </main>
    `;

    this._editor = this.querySelector("dashboard-editor");
    this._status = this.querySelector("#connection-status");
    this._feedback = this.querySelector("#feedback");
    this._logs = this.querySelector("#device-logs");
    this._logCount = this.querySelector("#log-count");
    this._logStatus = this.querySelector("#log-status");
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
        this._disposeEntityCard(entity.id);
        this._renderEditor();
      } else if (type === "cleared") {
        this._disposeAllEntityCards();
        this._renderEditor();
      }
    });
    this.addEventListener("click",event=>{this._lastTrigger={el:event.target?.closest?.("button,[role=switch],input,select")||null,at:Date.now()};},true);
    this._bindControls();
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
      button: this.querySelector("#theme-toggle"),
      storage,
      media: typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: light)") : null,
    });
  }

  _bindControls() {
    this.querySelector("#logs-show-timestamps").addEventListener("change", (event) => {
      this._logs.classList.toggle("timestamps-hidden", !event.currentTarget.checked);
    });
    this.querySelector("#logs-clear").addEventListener("click", () => {
      this._logs.replaceChildren();
      this._logCount.textContent = "0";
      this._logStatus.textContent = "Registro limpiado";
    });
  }

  _connectClient() {
    if (this._adapter) return;
    this._adapter = new this.constructor.Adapter();
    this._adapterUnsubscribers = [
      this._adapter.on("connection", ({ connected, label }) => this._setConnection(connected, label)),
      this._adapter.on("state", (data) => this._registry.update(data)),
      this._adapter.on("deviceConfig", (config) => {
        // ESPHome may emit partial ping payloads. Keep the last non-empty
        // metadata value instead of replacing it with a missing/empty field.
        if (typeof config?.title === "string" && config.title.trim()) {
          this._deviceInfo.title = config.title.trim();
        }
        if (typeof config?.comment === "string" && config.comment.trim()) {
          this._deviceInfo.comment = config.comment.trim();
        }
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
      for (const [id, group] of this._groupContainers) {
        if (group.grid.children.length === 0) {
          group.section.remove();
          this._groupContainers.delete(id);
        }
      }
    } catch (error) {
      // La ausencia de configuración persistida no impide cargar el dashboard predeterminado.
    }
  }

  _renderEditor() {
    if (!this._editor) return;
    this._editor.setData(this._dashboardConfig, this._registry.getAll(), (config) => this._saveDashboardConfig(config));
  }

  async _saveDashboardConfig(config) {
    const body = JSON.stringify(config);
    const bytes = new TextEncoder().encode(body).length;
    if (bytes > 768) throw new Error("La configuración supera el límite de 768 bytes.");
    const result = await this._adapter.saveDashboardConfig(config);
    this._dashboardConfig = mergeDashboardConfig(DASHBOARD_CONFIG, config);
    this._renderDeviceHeader();
    for (const entity of this._registry.getAll()) this._renderEntity(entity);
    this._removeEmptyGroups();
    this._renderEditor();
    this._showFeedback(result.changed ? "Configuración guardada." : "La configuración ya estaba guardada.");
  }

  _renderDeviceHeader() {
    const configuredName = this._dashboardConfig.deviceName.trim();
    const deviceName = configuredName || (typeof this._deviceInfo.title === "string" ? this._deviceInfo.title.trim() : "");
    this.querySelector("#device-title").textContent = deviceName || "Mi dispositivo";
    const subtitle = this._dashboardConfig.subtitle.trim() ||
      (typeof this._deviceInfo.comment === "string" ? this._deviceInfo.comment.trim() : "") ||
      "Panel de control independiente";
    this.querySelector("#device-subtitle").textContent = subtitle;
  }

  _appendLog(message) {
    const wasNearBottom = this._logs.scrollHeight - this._logs.scrollTop - this._logs.clientHeight < 48;
    const empty = this._logs.querySelector(".logs-empty");
    if (empty) empty.remove();
    const cleanMessage = String(message).replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, "");
    const line = document.createElement("div");
    line.className = "log-line";
    const receivedAt = new Date();
    const timestamp = document.createElement("time");
    timestamp.className = "log-timestamp";
    timestamp.dateTime = receivedAt.toISOString();
    timestamp.textContent = receivedAt.toLocaleString("es-ES", {
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
    });
    const text = document.createElement("span");
    text.className = "log-message";
    text.textContent = cleanMessage;
    line.append(timestamp, text);
    const level = cleanMessage.match(/\[([EWIDV])\]/)?.[1] || "";
    if (level) line.dataset.level = level;
    this._logs.append(line);
    while (this._logs.children.length > 250) this._logs.firstElementChild.remove();
    this._logCount.textContent = String(this._logs.children.length);
    this._logStatus.textContent = "Recibiendo mensajes en tiempo real";
    if (wasNearBottom) this._logs.scrollTop = this._logs.scrollHeight;
  }

  _renderEntity(entity) {
    const presentation = getDashboardEntityConfig(entity, this._dashboardConfig);
    let record = this._entityCards.get(entity.id);
    if (!presentation.visible) {
      this._disposeEntityCard(entity.id);
      return;
    }
    const displayEntity = { ...entity, name: presentation.label || entity.name, description: presentation.description };
    const component = this._componentRegistry.get(entity.domain) || this._componentRegistry.get("*");
    if (!component) return;
    if (record && record.component !== component) {
      this._disposeEntityCard(entity.id);
      record = null;
    }
    const group = this._getGroupContainer(presentation.group);
    const context = {
      api: this._adapter.componentApi,
      command: (entityId, action, params) => this._sendEntity(entityId, action, params),
      createFallbackCard: (fallbackEntity) => this._createFallbackCard(fallbackEntity),
      updateFallbackCard: (card, fallbackEntity) => this._updateFallbackCard(card, fallbackEntity),
    };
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
    if (card.parentElement !== group.grid) group.grid.append(card);
    card.dataset.order = String(presentation.order);
    this._sortGroupCards(group.grid);
    if (previousParent && previousParent !== group.grid) this._removeEmptyGroups();
    // Capabilities are loaded once when the card is created. Registry updates
    // (including the detail response itself) must not trigger another load.
    if (!record && component.loadDetails) this._loadEntityDetails(entity, entity.domain);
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
    this._removeEmptyGroups();
  }

  _createFallbackCard(entity) {
    const card = document.createElement("article");
    card.className = "card generic-entity-card";
    const heading = document.createElement("div");
    heading.className = "generic-entity-heading";
    const name = document.createElement("strong");
    name.className = "generic-entity-name";
    const domain = document.createElement("span");
    domain.className = "generic-entity-domain";
    heading.append(name, domain);
    const value = document.createElement("div");
    value.className = "generic-entity-value";
    const description = document.createElement("p");
    description.className = "generic-entity-description";
    card.append(heading, value, description);
    card._parts = { name, domain, value, description };
    this._updateFallbackCard(card, entity);
    return card;
  }

  _updateFallbackCard(card, entity) {
    const parts = card._parts;
    const rawState = entity.state ?? entity.attributes?.state ?? entity.attributes?.value;
    const state = rawState === null || rawState === undefined || rawState === "" ? "—" : String(rawState);
    const unit = entity.attributes?.unit_of_measurement || entity.attributes?.unit || entity.attributes?.uom || "";
    parts.name.textContent = entity.name || entity.id;
    parts.domain.textContent = entity.domain;
    parts.value.textContent = unit ? state + " " + unit : state;
    parts.description.textContent = entity.description || "";
    parts.description.hidden = !entity.description;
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
      if (group.grid.children.length === 0) {
        group.section.remove();
        this._groupContainers.delete(id);
      }
    }
  }

  _getGroupContainer(groupConfig) {
    let container=this._groupContainers.get(groupConfig.id);
    if(container) {
      container.section.dataset.order=String(groupConfig.order);
      container.section.querySelector("h2").textContent=groupConfig.title;
      container.grid.className=groupConfig.layout==="sensors"?"sensor-grid":"actuators-grid";
      this._sortDashboardGroups();
      return container;
    }
    const section=document.createElement("section");
    section.className="section dashboard-group";
    section.dataset.groupId=groupConfig.id;
    section.dataset.order=String(groupConfig.order);
    const heading=document.createElement("div");
    heading.className="section-heading";
    const title=document.createElement("h2");
    title.textContent=groupConfig.title;
    heading.append(title);
    const grid=document.createElement("div");
    grid.className=groupConfig.layout==="sensors"?"sensor-grid":"actuators-grid";
    section.append(heading,grid);
    this.querySelector("#dashboard-sections").append(section);
    container={section,grid};
    this._groupContainers.set(groupConfig.id,container);
    this._sortDashboardGroups();
    return container;
  }

  _sortGroupCards(grid) {
    const ordered=[...grid.children].sort((a,b)=>Number(a.dataset.order||0)-Number(b.dataset.order||0));
    // Do not detach/reappend cards on every SSE update: doing so can reset
    // the browser's scroll anchoring on long, mobile dashboards.
    ordered.forEach((card,index)=>{const current=grid.children[index];if(current!==card)grid.insertBefore(card,current||null);});
  }

  _sortDashboardGroups() {
    const root=this.querySelector("#dashboard-sections");
    const ordered=[...root.children].sort((a,b)=>Number(a.dataset.order||0)-Number(b.dataset.order||0));
    ordered.forEach((section,index)=>{const current=root.children[index];if(current!==section)root.insertBefore(section,current||null);});
  }

  async _sendEntity(entityId,action,params=new URLSearchParams()) {
    const card=this._entityCards.get(entityId)?.instance||null;
    const recent=this._lastTrigger&&Date.now()-this._lastTrigger.at<1500?this._lastTrigger.el:null;
    const trigger=card&&recent&&card.contains(recent)?recent:null;
    this._lastTrigger=null;
    this._markCommand(card,trigger,"pending");
    this._showFeedback("Enviando orden…");
    try {
      await this._adapter.executeEntityCommand(entityId, action, params);
      this._markCommand(card,trigger,"ok");
      this._showFeedback("Orden enviada correctamente.");
    } catch (error) {
      this._markCommand(card,trigger,"error");
      this._showFeedback(`No se ha podido enviar la orden: ${error.message}`);
    }
  }

  // Visual command feedback on the card and on the control that triggered it:
  // pending while the request is in flight, then ok/error for a short moment.
  _markCommand(card,trigger,state) {
    for(const el of [card,trigger]){
      if(!el)continue;
      clearTimeout(el._commandTimer);
      el.dataset.command=state;
      if(state==="pending")el.setAttribute("aria-busy","true");else el.removeAttribute("aria-busy");
      if(state!=="pending")el._commandTimer=setTimeout(()=>{delete el.dataset.command;},state==="error"?2400:1200);
    }
  }

  _setConnection(connected,label) {
    this._status.classList.toggle("online",connected);
    this._status.classList.toggle("offline",!connected);
    this._status.lastElementChild.textContent=label;
  }

  _showFeedback(message) {
    this._feedback.textContent=message;
    this._feedback.dataset.updatedAt=String(Date.now());
  }
}

if(typeof customElements!=="undefined"&&!customElements.get("esp-app"))customElements.define("esp-app",ESPHomeWebUI);

export { ESPHomeWebUI };

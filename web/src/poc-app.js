class ESPHomeWebUI extends HTMLElement {
  connectedCallback() {
    // Ensure mobile browsers use the device-width layout viewport.
    let viewport = document.querySelector('meta[name="viewport"]');
    if (!viewport) {
      viewport = document.createElement("meta");
      viewport.name = "viewport";
      document.head.append(viewport);
    }
    viewport.content = "width=device-width, initial-scale=1, viewport-fit=cover";

    if (this.dataset.initialized === "true") return;
    this.dataset.initialized = "true";

    this.innerHTML = `
      <main class="shell">
        <header class="topbar">
          <div>
            <p class="eyebrow">ESPHOME · LOCAL CONTROL</p>
            <h1 id="device-title">Mi dispositivo</h1>
            <p id="device-subtitle" class="subtitle">Panel de control independiente</p>
          </div>
          <div id="connection-status" class="connection offline">
            <span class="connection-dot"></span>
            <span>Conectando…</span>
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
    this._sensorCards = new Map();
    this._textSensorCards = new Map();
    this._binarySensorCards = new Map();
    this._actuatorCards = new Map();
    this._fanCards = new Map();
    this._climateCards = new Map();
    this._numberCards = new Map();
    this._selectCards = new Map();
    this._coverCards = new Map();
    this._lockCards = new Map();
    this._fallbackCards = new Map();
    this._detailRequests = new Set();
    this._groupContainers = new Map();
    this._dashboardConfig = DASHBOARD_CONFIG;
    this._deviceInfo = {};
    this._registry = new ESPHomeEntityRegistry();
    this._registry.subscribe(({ type, entity }) => {
      if (type === "added" || type === "updated") { this._renderEntity(entity); if (type === "added") this._renderEditor(); }
    });
    this._bindControls();
    this._connectClient();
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
    this._client = new ESPHomeClient();
    this._client.on("connection", ({ connected, label }) => this._setConnection(connected, label));
    this._client.on("state", (data) => this._registry.update(data));
    this._client.on("deviceConfig", (config) => {
      // ESPHome may emit partial ping payloads. Keep the last non-empty
      // metadata value instead of replacing it with a missing/empty field.
      if (typeof config?.title === "string" && config.title.trim()) {
        this._deviceInfo.title = config.title.trim();
      }
      if (typeof config?.comment === "string" && config.comment.trim()) {
        this._deviceInfo.comment = config.comment.trim();
      }
      this._renderDeviceHeader();
    });
    this._client.on("log", (message) => this._appendLog(message));
    this._client.on("protocolError", () => this._showFeedback("No se ha podido interpretar una actualización."));
    this._loadDashboardConfig();
    this._client.connect();
  }

  async _loadDashboardConfig() {
    try {
      const response = await this._client.fetchImpl("/dashboard-config", {method:"GET",cache:"no-store"});
      if (response.status === 404) return;
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const saved = await response.json();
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
    const response = await this._client.fetchImpl("/dashboard-config", {
      method: "POST", headers: { "Content-Type": "application/json" }, body
    });
    if (response.status !== 202 && response.status !== 204) throw new Error("Error HTTP " + response.status);
    this._dashboardConfig = mergeDashboardConfig(DASHBOARD_CONFIG, config);
    this._renderDeviceHeader();
    for (const entity of this._registry.getAll()) this._renderEntity(entity);
    this._removeEmptyGroups();
    this._renderEditor();
    this._showFeedback(response.status === 202 ? "Configuración guardada." : "La configuración ya estaba guardada.");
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
    const existing = this._sensorCards.get(entity.id) || this._textSensorCards.get(entity.id) || this._binarySensorCards.get(entity.id) || this._actuatorCards.get(entity.id) || this._fanCards.get(entity.id) || this._climateCards.get(entity.id) || this._numberCards.get(entity.id) || this._selectCards.get(entity.id) || this._coverCards.get(entity.id) || this._lockCards.get(entity.id) || this._fallbackCards.get(entity.id);
    if (!presentation.visible) {
      existing?.remove();
      this._sensorCards.delete(entity.id);
      this._textSensorCards.delete(entity.id);
      this._binarySensorCards.delete(entity.id);
      this._actuatorCards.delete(entity.id);
      this._fanCards.delete(entity.id);
      this._climateCards.delete(entity.id);
      this._numberCards.delete(entity.id);
      this._selectCards.delete(entity.id);
      this._coverCards.delete(entity.id);
      this._lockCards.delete(entity.id);
      this._fallbackCards.delete(entity.id);
      return;
    }
    const displayEntity = {...entity,name:presentation.label||entity.name,description:presentation.description};
    const group = this._getGroupContainer(presentation.group);
    if (entity.domain === "sensor") {
      this._upsertDashboardCard(displayEntity,this._sensorCards,group.grid,createSensorCard,updateSensorCard,presentation.order);
    } else if (entity.domain === "text_sensor") {
      this._upsertDashboardCard(displayEntity,this._textSensorCards,group.grid,createTextSensorCard,updateTextSensorCard,presentation.order);
    } else if (entity.domain === "binary_sensor") {
      this._upsertDashboardCard(displayEntity,this._binarySensorCards,group.grid,createBinarySensorCard,updateBinarySensorCard,presentation.order);
    } else if (entity.domain === "lock") {
      const onCommand=(entityId,action,params)=>this._sendEntity(entityId,action,params);
      let card=this._lockCards.get(entity.id);
      if(!card){card=createLockCard(displayEntity,onCommand);this._lockCards.set(entity.id,card);group.grid.append(card);}
      else{updateLockCard(card,displayEntity);if(card.parentElement!==group.grid)group.grid.append(card);}
      card.dataset.order=String(presentation.order);this._sortGroupCards(group.grid);
    } else if (entity.domain === "fan") {
      const onCommand=(entityId,action,params)=>this._sendEntity(entityId,action,params);
      let card=this._fanCards.get(entity.id);
      if(!card){card=createFanCard(displayEntity,onCommand);this._fanCards.set(entity.id,card);group.grid.append(card);}
      else{updateFanCard(card,displayEntity);if(card.parentElement!==group.grid)group.grid.append(card);}
      card.dataset.order=String(presentation.order);this._sortGroupCards(group.grid);
    } else if (entity.domain === "cover") {
      const onCommand=(entityId,action,params)=>this._sendEntity(entityId,action,params);
      let card=this._coverCards.get(entity.id);
      if(!card){card=createCoverCard(displayEntity,onCommand);this._coverCards.set(entity.id,card);group.grid.append(card);}
      else{updateCoverCard(card,displayEntity);if(card.parentElement!==group.grid)group.grid.append(card);}
      card.dataset.order=String(presentation.order);this._sortGroupCards(group.grid);
      this._loadEntityDetails(entity,"cover");
    } else if (entity.domain === "number") {
      const onCommand=(entityId,action,params)=>this._sendEntity(entityId,action,params);
      let card=this._numberCards.get(entity.id);
      if(!card){card=createNumberCard(displayEntity,onCommand);this._numberCards.set(entity.id,card);group.grid.append(card);}
      else{updateNumberCard(card,displayEntity);if(card.parentElement!==group.grid)group.grid.append(card);}
      card.dataset.order=String(presentation.order);this._sortGroupCards(group.grid);
      this._loadEntityDetails(entity,"number");
    } else if (entity.domain === "select") {
      const onCommand=(entityId,action,params)=>this._sendEntity(entityId,action,params);
      let card=this._selectCards.get(entity.id);
      if(!card){card=createSelectCard(displayEntity,onCommand);this._selectCards.set(entity.id,card);group.grid.append(card);}
      else{updateSelectCard(card,displayEntity);if(card.parentElement!==group.grid)group.grid.append(card);}
      card.dataset.order=String(presentation.order);this._sortGroupCards(group.grid);
      this._loadEntityDetails(entity,"select");
    } else if (["switch","button","light","climate"].includes(entity.domain)) {
      const onCommand=(entityId,action,params)=>this._sendEntity(entityId,action,params);
      const cards=entity.domain==="climate"?this._climateCards:this._actuatorCards;
      let card=cards.get(entity.id);
      if(!card){
        if(entity.domain==="switch")card=createSwitchCard(displayEntity,onCommand);
        else if(entity.domain==="button")card=createButtonCard(displayEntity,onCommand);
        else if(entity.domain==="light")card=createLightCard(displayEntity,onCommand);
        else if(entity.domain==="climate")card=createClimateCard(displayEntity,onCommand);
        if(!card)return;
        cards.set(entity.id,card);
        group.grid.append(card);
      }else{
        if(entity.domain==="switch")updateSwitchCard(card,displayEntity);
        else if(entity.domain==="button")updateButtonCard(card,displayEntity);
        else if(entity.domain==="light")updateLightCard(card,displayEntity);
        else if(entity.domain==="climate")updateClimateCard(card,displayEntity);
        if(card.parentElement!==group.grid)group.grid.append(card);
      }
      card.dataset.order=String(presentation.order);
      this._sortGroupCards(group.grid);
      if(entity.domain==="climate")this._loadEntityDetails(entity,"climate");
    } else {
      this._upsertFallbackCard(displayEntity,group.grid,presentation.order);
    }
  }

  _upsertFallbackCard(entity,grid,order) {
    let card=this._fallbackCards.get(entity.id);
    if(!card){
      card=document.createElement("article");
      card.className="card generic-entity-card";
      const heading=document.createElement("div");heading.className="generic-entity-heading";
      const name=document.createElement("strong");name.className="generic-entity-name";
      const domain=document.createElement("span");domain.className="generic-entity-domain";
      heading.append(name,domain);
      const value=document.createElement("div");value.className="generic-entity-value";
      const description=document.createElement("p");description.className="generic-entity-description";
      card.append(heading,value,description);card._parts={name,domain,value,description};
      this._fallbackCards.set(entity.id,card);grid.append(card);
    } else if(card.parentElement!==grid) grid.append(card);
    const parts=card._parts;
    const rawState=entity.state??entity.attributes?.state??entity.attributes?.value;
    const state=rawState===null||rawState===undefined||rawState===""?"—":String(rawState);
    const unit=entity.attributes?.unit_of_measurement||entity.attributes?.unit||entity.attributes?.uom||"";
    parts.name.textContent=entity.name||entity.id;
    parts.domain.textContent=entity.domain;
    parts.value.textContent=unit?state+" "+unit:state;
    parts.description.textContent=entity.description||"";
    parts.description.hidden=!entity.description;
    card.dataset.order=String(order);this._sortGroupCards(grid);
  }

  async _loadEntityDetails(entity,domain) {
    const key=entity.id;
    if(this._detailRequests.has(key))return;
    this._detailRequests.add(key);
    const path=entity.id.split("/").map(segment=>encodeURIComponent(segment)).join("/");
    try{
      const response=await this._client.fetchImpl(`/${path}?detail=all`,{method:"GET",cache:"no-store"});
      if(!response.ok)throw new Error(`HTTP ${response.status}`);
      const detail=await response.json();
      this._registry.update(detail);
    }catch(error){
      this._detailRequests.delete(key);
      this._showFeedback(`No se pudieron cargar las capacidades de ${entity.name}: ${error.message}`);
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

  _upsertDashboardCard(entity,cards,grid,createCard,updateCard,order) {
    let card=cards.get(entity.id);
    if(!card){card=createCard(entity);cards.set(entity.id,card);grid.append(card);}
    else{updateCard(card,entity);if(card.parentElement!==grid)grid.append(card);}
    card.dataset.order=String(order);
    this._sortGroupCards(grid);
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
    this._showFeedback("Enviando orden…");
    try{await this._client.command(entityId,action,params);this._showFeedback("Orden enviada correctamente.");}
    catch(error){this._showFeedback(`No se ha podido enviar la orden: ${error.message}`);}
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

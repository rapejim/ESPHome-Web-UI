import { ESPHomeClient } from "./esphome-client.js";

class ESPHomeRequestError extends Error {
    constructor(operation, status) {
      super(`${operation}: HTTP ${status}`);
      this.name = "ESPHomeRequestError";
      this.operation = operation;
      this.status = status;
    }
  }

  // Plain-language reason for a failed save or reset of the dashboard
  // configuration, so a missing component, a lost connection and an error of
  // the device itself read differently.
  function storageErrorMessage(error) {
    const status = error?.status;
    return status === 404 ? "Falta el componente dashboard_storage: no se puede guardar."
      : status === 400 ? "Configuración no válida o mayor de 4 KB."
      : status === 500 ? "El dispositivo no pudo escribirla en su memoria."
      : status ? `Error del dispositivo (HTTP ${status}).`
      : "Sin conexión con el dispositivo.";
  }

  function entityPath(entityId) {
    if (typeof entityId !== "string" || !entityId.includes("/") || entityId.split("/").some((part) => !part)) {
      throw new TypeError("El identificador de entidad no es válido.");
    }
    return entityId.split("/").map((part) => encodeURIComponent(part)).join("/");
  }

  class ESPHomeAdapter {
    constructor(options = {}) {
      this.client = options.client || new ESPHomeClient(options.clientOptions);
      this.capabilities = new Map();
      this.capabilityRequests = new Map();
      this.entityGenerations = new Map();
      this.controllers = new Set();
      this.closed = false;
    }

    on(type, callback) { return this.client.on(type, callback); }
    connect() { this.closed = false; this.client.connect(); }

    close() {
      if (this.closed) return;
      this.closed = true;
      for (const controller of this.controllers) controller.abort();
      this.controllers.clear();
      this.capabilities.clear();
      this.capabilityRequests.clear();
      this.entityGenerations.clear();
      this.client.close();
    }

    forgetEntity(id) {
      this.capabilities.delete(id);
      this.entityGenerations.set(id, (this.entityGenerations.get(id) || 0) + 1);
      this.capabilityRequests.delete(id);
    }

    getCapabilities(id) { return this.capabilities.get(id) || null; }

    async _request(path, options = {}) {
      if (this.closed) throw new Error("El adaptador ESPHome está desconectado.");
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      if (controller) this.controllers.add(controller);
      try {
        return await this.client.request(path, { ...options, ...(controller ? { signal: controller.signal } : {}) });
      } finally {
        if (controller) this.controllers.delete(controller);
      }
    }

    async _readJson(response, operation) {
      if (!response.ok) throw new ESPHomeRequestError(operation, response.status);
      try {
        const value = await response.json();
        if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("JSON no válido");
        return value;
      } catch (error) {
        const wrapped = new Error(`${operation}: respuesta JSON no válida.`);
        wrapped.cause = error;
        throw wrapped;
      }
    }

    // Resolves to { available, config }. `available` is false when the
    // firmware has no dashboard_storage component; `config` is null when
    // nothing has been saved yet. The component answers 200 {} in that case,
    // and firmwares before 0.39.0 a JSON 404, while the web server's own 404
    // for an unknown path carries no JSON.
    async getDashboardConfig() {
      const response = await this._request("/dashboard-config", { method: "GET", cache: "no-store" });
      if (response.status === 404) {
        const type = response.headers?.get?.("Content-Type") || "";
        return { available: type.includes("application/json"), config: null };
      }
      const config = await this._readJson(response, "Leer configuración del dashboard");
      return { available: true, config: Object.keys(config).length ? config : null };
    }

    async saveDashboardConfig(config) {
      const response = await this._request("/dashboard-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (response.status !== 202 && response.status !== 204) {
        throw new ESPHomeRequestError("Guardar configuración del dashboard", response.status);
      }
      return { status: response.status, changed: response.status === 202 };
    }

    async loadEntityCapabilities(entityId) {
      if (this.capabilities.has(entityId)) return this.capabilities.get(entityId);
      if (this.capabilityRequests.has(entityId)) return this.capabilityRequests.get(entityId);
      const generation = this.entityGenerations.get(entityId) || 0;
      const request = this._request(`/${entityPath(entityId)}?detail=all`, { method: "GET", cache: "no-store" })
        .then((response) => this._readJson(response, "Leer capacidades de entidad"))
        .then((detail) => {
          if (!this.closed && (this.entityGenerations.get(entityId) || 0) === generation) {
            this.capabilities.set(entityId, detail);
          }
          return detail;
        })
        .finally(() => {
          if (this.capabilityRequests.get(entityId) === request) this.capabilityRequests.delete(entityId);
        });
      this.capabilityRequests.set(entityId, request);
      return request;
    }

    async executeEntityCommand(entityId, action, params = new URLSearchParams()) {
      if (typeof action !== "string" || !action || action.includes("/")) {
        throw new TypeError("La acción de la entidad no es válida.");
      }
      const query = params instanceof URLSearchParams ? params.toString() : new URLSearchParams(params || {}).toString();
      const path = `/${entityPath(entityId)}/${encodeURIComponent(action)}${query ? `?${query}` : ""}`;
      const response = await this._request(path, { method: "POST" });
      if (!response.ok) throw new ESPHomeRequestError("Enviar orden a entidad", response.status);
      return { status: response.status, accepted: true };
    }
  }

  export { ESPHomeAdapter, ESPHomeRequestError, storageErrorMessage };

import * as T from "./i18n/index.js";

class ESPHomeClient {
    constructor(options = {}) {
      this.EventSourceClass = options.EventSourceClass || globalThis.EventSource;
      this.fetchImpl = options.fetchImpl || globalThis.fetch.bind(globalThis);
      this.now = options.now || Date.now;
      this.setIntervalFn = options.setIntervalFn || globalThis.setInterval.bind(globalThis);
      this.clearIntervalFn = options.clearIntervalFn || globalThis.clearInterval.bind(globalThis);
      this.heartbeatTimeout = options.heartbeatTimeout ?? 25000;
      this.heartbeatInterval = options.heartbeatInterval ?? 5000;
      this.listeners = new Map();
      this.events = null;
      this.heartbeatTimer = null;
      this.lastPingAt = 0;
      this.connection = { connected: false, label: T.connecting };
    }

    on(type, callback) {
      if (!this.listeners.has(type)) this.listeners.set(type, new Set());
      this.listeners.get(type).add(callback);
      return () => this.off(type, callback);
    }

    off(type, callback) {
      this.listeners.get(type)?.delete(callback);
    }

    _emit(type, detail) {
      for (const callback of this.listeners.get(type) || []) callback(detail);
    }

    connect() {
      if (this.events || !this.EventSourceClass) return;
      this.events = new this.EventSourceClass("/events");
      this.lastPingAt = this.now();

      this.heartbeatTimer = this.setIntervalFn(() => {
        if (this.now() - this.lastPingAt > this.heartbeatTimeout) {
          this._setConnection(false, T.noCommunication);
        }
      }, this.heartbeatInterval);

      this.events.addEventListener("open", () => {
        this.lastPingAt = this.now();
        this._setConnection(true, T.connected);
      });

      this.events.addEventListener("state", (event) => {
        let data;
        try {
          data = JSON.parse(event.data);
        } catch (error) {
          this._emit("protocolError", error);
          return;
        }
        // Keep consumer/rendering exceptions out of the protocol parse handler.
        this._emit("state", data);
      });

      this.events.addEventListener("log", (event) => this._emit("log", event.data));

      // web_server version 3 sends each of the YAML's sorting_groups on
      // connection: { name, sorting_weight }.
      this.events.addEventListener("sorting_group", (event) => {
        let group;
        try {
          group = JSON.parse(event.data);
        } catch (error) {
          this._emit("protocolError", error);
          return;
        }
        if (typeof group?.name === "string" && group.name.trim()) this._emit("sortingGroup", group);
      });

      this.events.addEventListener("ping", (event) => {
        this.lastPingAt = this.now();
        if (event.data) {
          try {
            const config = JSON.parse(event.data);
            if (config && typeof config === "object") this._emit("deviceConfig", config);
          } catch (error) {
            this._emit("protocolError", error);
          }
        }
        this._setConnection(true, T.connected);
      });

      this.events.addEventListener("error", () => {
        this._setConnection(false, T.reconnecting);
      });
    }

    async request(path, options = {}) {
      if (!this.fetchImpl) throw new Error(T.noFetch);
      return this.fetchImpl(path, options);
    }

    close() {
      if (this.heartbeatTimer !== null) {
        this.clearIntervalFn(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      if (this.events) {
        this.events.close();
        this.events = null;
      }
      this._setConnection(false, T.disconnected);
    }

    _setConnection(connected, label) {
      if (
        this.connection.connected === connected &&
        this.connection.label === label
      ) return;
      this.connection = { connected, label };
      this._emit("connection", this.connection);
    }
  }

  export { ESPHomeClient };

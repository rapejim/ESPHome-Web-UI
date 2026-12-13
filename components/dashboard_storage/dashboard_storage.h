#pragma once

#include "esphome/core/component.h"
#include "esphome/components/web_server_base/web_server_base.h"

#include <cstddef>
#include <cstdint>
#include <memory>

namespace esphome::dashboard_storage {

// Stores the dashboard configuration (JSON, up to MAX_CONFIG_SIZE bytes) in its
// own NVS namespace. Nothing is kept in RAM between requests: GET reads the
// blob from NVS and POST buffers the body only while the request lasts. The
// ESP-IDF web server runs handleBody() and handleRequest() of one request in
// a row on its own task, so no state is shared with the main loop.
class DashboardStorage : public Component, public AsyncWebHandler {
 public:
  void setup() override;
  void dump_config() override;
  float get_setup_priority() const override;

  bool canHandle(AsyncWebServerRequest *request) const override;
  void handleRequest(AsyncWebServerRequest *request) override;
  void handleBody(AsyncWebServerRequest *request, uint8_t *data, size_t len, size_t index,
                  size_t total) override;

  // Keep in sync with CONFIG_LIMIT in web/src/dashboard-config.js.
  static constexpr size_t MAX_CONFIG_SIZE = 4096;

 protected:
  void handle_get_(AsyncWebServerRequest *request);
  void handle_post_(AsyncWebServerRequest *request);
  std::unique_ptr<char[]> read_config_(size_t &length) const;
  static std::unique_ptr<char[]> read_legacy_config_(size_t &length);

  uint32_t nvs_handle_{0};
  // Body of the POST being received; freed when the request is answered.
  std::unique_ptr<char[]> body_;
  AsyncWebServerRequest *body_request_{nullptr};
  size_t body_length_{0};
  bool body_invalid_{false};
};

}  // namespace esphome::dashboard_storage

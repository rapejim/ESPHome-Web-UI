#include "dashboard_storage.h"

#include "esphome/core/log.h"

#include <nvs.h>

#include <array>
#include <cstring>
#include <new>

namespace esphome::dashboard_storage {

static const char *const TAG = "dashboard_storage";
static constexpr const char *NVS_NAMESPACE = "dashboard_ui";
static constexpr const char *NVS_KEY = "config";

// Versions up to 0.36.0 saved the configuration through ESPHome preferences:
// a fixed-size struct in the "esphome" NVS namespace under the decimal value
// of the preference key. It is still read until the first save, which erases it.
namespace legacy {
static constexpr size_t MAX_SIZE = 768;
static constexpr const char *NVS_NAMESPACE = "esphome";
static constexpr const char *NVS_KEY = "3562748449";  // Preference key 0xD45B3A21 in decimal.
static constexpr uint32_t MAGIC = 0x45535549;

struct StoredConfig {
  uint32_t magic;
  uint16_t length;
  uint32_t checksum;
  char json[MAX_SIZE + 1];
};
// ESPHome saved sizeof(StoredConfig) bytes; the NVS blob must match exactly.
static_assert(sizeof(StoredConfig) == 784, "legacy dashboard configuration layout changed");

static uint32_t calculate_checksum(const char *data, size_t length) {
  uint32_t checksum = 2166136261UL;
  for (size_t i = 0; i < length; i++) {
    checksum = (checksum ^ static_cast<uint8_t>(data[i])) * 16777619UL;
  }
  return checksum;
}
}  // namespace legacy

static bool is_json_object(const char *data, size_t length) {
  return length >= 2 && data[0] == '{' && data[length - 1] == '}';
}

void DashboardStorage::setup() {
  if (web_server_base::global_web_server_base == nullptr) {
    ESP_LOGE(TAG, "Web server is not available");
    this->mark_failed();
    return;
  }
  // ESPHome has already initialised NVS for its own preferences.
  const esp_err_t err = nvs_open(NVS_NAMESPACE, NVS_READWRITE, &this->nvs_handle_);
  if (err != ESP_OK) {
    ESP_LOGE(TAG, "Could not open NVS: %s", esp_err_to_name(err));
    this->mark_failed();
    return;
  }

  // Register on the shared HTTP server; its middleware enforces configured authentication.
  web_server_base::global_web_server_base->add_handler(this);
}

float DashboardStorage::get_setup_priority() const {
  // Register on the shared server; this component runs just after web_server setup.
  return setup_priority::WIFI - 2.0f;
}

bool DashboardStorage::canHandle(AsyncWebServerRequest *request) const {
  std::array<char, AsyncWebServerRequest::URL_BUF_SIZE> url{};
  const auto path = request->url_to(url);
  return path == "/dashboard-config" &&
         (request->method() == HTTP_GET || request->method() == HTTP_POST);
}

std::unique_ptr<char[]> DashboardStorage::read_config_(size_t &length) const {
  size_t size = 0;
  if (nvs_get_blob(this->nvs_handle_, NVS_KEY, nullptr, &size) != ESP_OK || size == 0 || size > MAX_CONFIG_SIZE) {
    return nullptr;
  }
  std::unique_ptr<char[]> json(new (std::nothrow) char[size + 1]);
  if (!json || nvs_get_blob(this->nvs_handle_, NVS_KEY, json.get(), &size) != ESP_OK) return nullptr;
  json[size] = '\0';
  length = size;
  return json;
}

std::unique_ptr<char[]> DashboardStorage::read_legacy_config_(size_t &length) {
  nvs_handle_t handle;
  if (nvs_open(legacy::NVS_NAMESPACE, NVS_READONLY, &handle) != ESP_OK) return nullptr;
  std::unique_ptr<legacy::StoredConfig> stored(new (std::nothrow) legacy::StoredConfig);
  size_t size = sizeof(legacy::StoredConfig);
  const bool loaded = stored && nvs_get_blob(handle, legacy::NVS_KEY, nullptr, &size) == ESP_OK &&
                      size == sizeof(legacy::StoredConfig) &&
                      nvs_get_blob(handle, legacy::NVS_KEY, stored.get(), &size) == ESP_OK;
  nvs_close(handle);
  if (!loaded || stored->magic != legacy::MAGIC || stored->length == 0 || stored->length > legacy::MAX_SIZE ||
      stored->json[stored->length] != '\0' ||
      legacy::calculate_checksum(stored->json, stored->length) != stored->checksum) {
    return nullptr;
  }
  std::unique_ptr<char[]> json(new (std::nothrow) char[stored->length + 1]);
  if (!json) return nullptr;
  std::memcpy(json.get(), stored->json, stored->length + 1);
  length = stored->length;
  return json;
}

void DashboardStorage::handleBody(AsyncWebServerRequest *request, uint8_t *data, size_t len,
                                  size_t index, size_t total) {
  if (index == 0) {
    // A body left over from an interrupted request is dropped here.
    this->body_request_ = request;
    this->body_length_ = 0;
    this->body_.reset();
    this->body_invalid_ = total == 0 || total > MAX_CONFIG_SIZE;
    if (!this->body_invalid_) {
      this->body_.reset(new (std::nothrow) char[total]);
      this->body_invalid_ = !this->body_;
    }
  }
  if (this->body_request_ != request || this->body_invalid_) return;
  if (index != this->body_length_ || len > total - this->body_length_) {
    this->body_invalid_ = true;
    return;
  }
  std::memcpy(this->body_.get() + this->body_length_, data, len);
  this->body_length_ += len;
}

void DashboardStorage::handleRequest(AsyncWebServerRequest *request) {
  if (request->method() == HTTP_GET) {
    this->handle_get_(request);
  } else {
    this->handle_post_(request);
  }
}

void DashboardStorage::handle_get_(AsyncWebServerRequest *request) {
  size_t length = 0;
  auto json = this->read_config_(length);
  if (!json) json = read_legacy_config_(length);
  if (!json) {
    request->send(404, "application/json", "{}");
    return;
  }
  request->send(200, "application/json", json.get());
}

void DashboardStorage::handle_post_(AsyncWebServerRequest *request) {
  // Take the body so it is freed when this request is answered.
  auto body = std::move(this->body_);
  const size_t length = this->body_length_;
  const bool valid = !this->body_invalid_ && this->body_request_ == request && body &&
                     request->contentLength() == length && is_json_object(body.get(), length);
  this->body_request_ = nullptr;
  this->body_length_ = 0;
  if (!valid) {
    request->send(400, "application/json", R"({"error":"invalid or oversized configuration"})");
    return;
  }

  size_t stored_length = 0;
  auto stored = this->read_config_(stored_length);
  if (stored && stored_length == length && std::memcmp(stored.get(), body.get(), length) == 0) {
    request->send(204);
    return;
  }
  stored.reset();

  esp_err_t err = nvs_set_blob(this->nvs_handle_, NVS_KEY, body.get(), length);
  if (err == ESP_OK) err = nvs_commit(this->nvs_handle_);
  if (err != ESP_OK) {
    ESP_LOGE(TAG, "Could not save the configuration: %s", esp_err_to_name(err));
    request->send(500, "application/json", R"({"error":"could not save configuration"})");
    return;
  }
  ESP_LOGD(TAG, "Configuration saved (%u bytes)", static_cast<unsigned>(length));

  // The new key replaces the configuration saved by older versions.
  nvs_handle_t handle;
  if (nvs_open(legacy::NVS_NAMESPACE, NVS_READWRITE, &handle) == ESP_OK) {
    if (nvs_erase_key(handle, legacy::NVS_KEY) == ESP_OK) nvs_commit(handle);
    nvs_close(handle);
  }

  // The ESP-IDF web server maps unknown status codes to HTTP 500.
  // 202 is not in its built-in status table, so send this status explicitly.
  static constexpr char ACCEPTED_BODY[] = R"({"status":"accepted"})";
  httpd_resp_set_status(*request, "202 Accepted");
  httpd_resp_set_type(*request, "application/json");
  httpd_resp_send(*request, ACCEPTED_BODY, sizeof(ACCEPTED_BODY) - 1);
}

void DashboardStorage::dump_config() {
  ESP_LOGCONFIG(TAG, "Dashboard configuration storage (NVS, max %u bytes)", static_cast<unsigned>(MAX_CONFIG_SIZE));
}

}  // namespace esphome::dashboard_storage

#pragma once
// Host stub of the ESP-IDF NVS API: an in-memory map of namespace/key blobs.
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <map>
#include <string>
#include <vector>

using esp_err_t = int;
using nvs_handle_t = uint32_t;
enum nvs_open_mode_t { NVS_READONLY, NVS_READWRITE };
static constexpr esp_err_t ESP_OK = 0;
static constexpr esp_err_t ESP_FAIL = -1;
static constexpr esp_err_t ESP_ERR_NVS_NOT_FOUND = 0x1102;
static constexpr esp_err_t ESP_ERR_NVS_INVALID_LENGTH = 0x110c;

namespace nvs_stub {
inline std::map<std::string, std::vector<uint8_t>> blobs;  // "namespace/key"
inline std::vector<std::string> handles;                    // index + 1 is the handle
inline int open_handles = 0;
inline bool fail_writes = false;
inline std::string name(nvs_handle_t h, const char *key) { return handles.at(h - 1) + "/" + key; }
}  // namespace nvs_stub

inline const char *esp_err_to_name(esp_err_t) { return "error"; }
inline esp_err_t nvs_open(const char *ns, nvs_open_mode_t, nvs_handle_t *handle) {
  nvs_stub::handles.emplace_back(ns);
  nvs_stub::open_handles++;
  *handle = nvs_stub::handles.size();
  return ESP_OK;
}
inline void nvs_close(nvs_handle_t) { nvs_stub::open_handles--; }
inline esp_err_t nvs_get_blob(nvs_handle_t h, const char *key, void *out, size_t *length) {
  auto it = nvs_stub::blobs.find(nvs_stub::name(h, key));
  if (it == nvs_stub::blobs.end()) return ESP_ERR_NVS_NOT_FOUND;
  if (out == nullptr) {
    *length = it->second.size();
    return ESP_OK;
  }
  if (*length < it->second.size()) return ESP_ERR_NVS_INVALID_LENGTH;
  std::memcpy(out, it->second.data(), it->second.size());
  *length = it->second.size();
  return ESP_OK;
}
inline esp_err_t nvs_set_blob(nvs_handle_t h, const char *key, const void *data, size_t length) {
  if (nvs_stub::fail_writes) return ESP_FAIL;
  auto *bytes = static_cast<const uint8_t *>(data);
  nvs_stub::blobs[nvs_stub::name(h, key)] = std::vector<uint8_t>(bytes, bytes + length);
  return ESP_OK;
}
inline esp_err_t nvs_erase_key(nvs_handle_t h, const char *key) {
  return nvs_stub::blobs.erase(nvs_stub::name(h, key)) ? ESP_OK : ESP_ERR_NVS_NOT_FOUND;
}
inline esp_err_t nvs_commit(nvs_handle_t) { return ESP_OK; }

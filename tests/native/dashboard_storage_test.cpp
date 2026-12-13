// Host test of components/dashboard_storage against the stubs in stubs/:
// in-memory NVS and a fake web server request. Run with npm run test:native.
#include "../../components/dashboard_storage/dashboard_storage.cpp"

#include <cstdio>
#include <cstdlib>
#include <string>

using esphome::dashboard_storage::DashboardStorage;

static int failures = 0;
#define CHECK(condition)                                               \
  do {                                                                 \
    if (!(condition)) {                                                \
      std::printf("FAIL %s:%d: %s\n", __FILE__, __LINE__, #condition); \
      failures++;                                                      \
    }                                                                  \
  } while (0)

static httpd_req_t get(DashboardStorage &storage) {
  AsyncWebServerRequest request(HTTP_GET, "/dashboard-config");
  CHECK(storage.canHandle(&request));
  storage.handleRequest(&request);
  return request.response();
}

// Sends the body in chunks of `chunk` bytes, as the web server does.
static httpd_req_t post(DashboardStorage &storage, const std::string &body, size_t chunk = 1024) {
  AsyncWebServerRequest request(HTTP_POST, "/dashboard-config", body.size());
  CHECK(storage.canHandle(&request));
  std::string data = body;
  for (size_t index = 0; index < data.size(); index += chunk) {
    const size_t len = std::min(chunk, data.size() - index);
    storage.handleBody(&request, reinterpret_cast<uint8_t *>(&data[index]), len, index, data.size());
  }
  storage.handleRequest(&request);
  return request.response();
}

static std::string config_of_size(size_t size) {
  std::string json = "{\"deviceName\":\"";
  json += std::string(size - json.size() - 2, 'x');
  return json + "\"}";
}

static void reset() {
  nvs_stub::blobs.clear();
  nvs_stub::handles.clear();
  nvs_stub::open_handles = 0;
  nvs_stub::fail_writes = false;
}

static DashboardStorage make() {
  static esphome::web_server_base::WebServerBase server;
  esphome::web_server_base::global_web_server_base = &server;
  DashboardStorage storage;
  storage.setup();
  CHECK(!storage.failed);
  CHECK(server.handler == &storage);
  return storage;
}

int main() {
  // Only GET and POST on /dashboard-config.
  {
    reset();
    auto storage = make();
    AsyncWebServerRequest other(HTTP_GET, "/dashboard");
    CHECK(!storage.canHandle(&other));
  }
  // Nothing saved yet: an empty object, not a 404 (which means "component missing").
  {
    reset();
    auto storage = make();
    const auto response = get(storage);
    CHECK(response.status == 200);
    CHECK(response.body == "{}");
  }
  // A 4 KB configuration is saved, survives a restart and is read again.
  {
    reset();
    const auto json = config_of_size(DashboardStorage::MAX_CONFIG_SIZE);
    {
      auto storage = make();
      CHECK(post(storage, json, 1000).status == 202);
      CHECK(post(storage, json).status == 204);  // unchanged
    }
    auto restarted = make();
    const auto response = get(restarted);
    CHECK(response.status == 200);
    CHECK(response.body == json);
  }
  // Oversized, empty, non-object or truncated bodies are rejected and keep the saved one.
  {
    reset();
    auto storage = make();
    CHECK(post(storage, "{\"a\":1}").status == 202);
    CHECK(post(storage, config_of_size(DashboardStorage::MAX_CONFIG_SIZE + 1)).status == 400);
    CHECK(post(storage, "").status == 400);
    CHECK(post(storage, "[1,2]").status == 400);
    AsyncWebServerRequest truncated(HTTP_POST, "/dashboard-config", 20);
    std::string part = "{\"a\":2";
    storage.handleBody(&truncated, reinterpret_cast<uint8_t *>(part.data()), part.size(), 0, 20);
    storage.handleRequest(&truncated);
    CHECK(truncated.response().status == 400);
    // A request without a body (e.g. a form) is not taken for the previous one.
    AsyncWebServerRequest no_body(HTTP_POST, "/dashboard-config", 7);
    storage.handleRequest(&no_body);
    CHECK(no_body.response().status == 400);
    CHECK(get(storage).body == "{\"a\":1}");
  }
  // A failed NVS write answers 500 and keeps the saved configuration.
  {
    reset();
    auto storage = make();
    CHECK(post(storage, "{\"a\":1}").status == 202);
    nvs_stub::fail_writes = true;
    CHECK(post(storage, "{\"a\":2}").status == 500);
    CHECK(get(storage).body == "{\"a\":1}");
  }
  // Only the component's own NVS handle is opened.
  {
    reset();
    auto storage = make();
    CHECK(post(storage, "{\"a\":1}").status == 202);
    CHECK(get(storage).status == 200);
    CHECK(nvs_stub::open_handles == 1);
  }
  if (failures == 0) std::printf("dashboard_storage: all checks passed\n");
  return failures == 0 ? EXIT_SUCCESS : EXIT_FAILURE;
}

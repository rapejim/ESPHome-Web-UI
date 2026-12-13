#pragma once
// Host stub of the ESP-IDF web server API used by dashboard_storage. A request
// records the response it was given.
#include <array>
#include <cstddef>
#include <cstdint>
#include <span>
#include <string>
#include <string_view>

enum http_method { HTTP_GET, HTTP_POST };

struct httpd_req_t {
  int status{0};
  std::string type, body;
};
inline int httpd_resp_set_status(httpd_req_t *r, const char *status) { r->status = std::stoi(status); return 0; }
inline int httpd_resp_set_type(httpd_req_t *r, const char *type) { r->type = type; return 0; }
inline int httpd_resp_send(httpd_req_t *r, const char *body, size_t length) { r->body.assign(body, length); return 0; }

class AsyncWebServerRequest {
 public:
  static constexpr size_t URL_BUF_SIZE = 64;
  AsyncWebServerRequest(http_method method, std::string url, size_t content_length = 0)
      : method_(method), url_(std::move(url)), content_length_(content_length) {}
  std::string_view url_to(std::span<char, URL_BUF_SIZE>) const { return this->url_; }
  http_method method() const { return this->method_; }
  size_t contentLength() const { return this->content_length_; }
  void send(int code, const char *type = nullptr, const char *content = nullptr) {
    this->req_.status = code;
    this->req_.type = type ? type : "";
    this->req_.body = content ? content : "";
  }
  operator httpd_req_t *() { return &this->req_; }
  const httpd_req_t &response() const { return this->req_; }

 private:
  http_method method_;
  std::string url_;
  size_t content_length_;
  httpd_req_t req_;
};

class AsyncWebHandler {
 public:
  virtual ~AsyncWebHandler() = default;
  virtual bool canHandle(AsyncWebServerRequest *request) const = 0;
  virtual void handleRequest(AsyncWebServerRequest *request) = 0;
  virtual void handleBody(AsyncWebServerRequest *, uint8_t *, size_t, size_t, size_t) {}
};

namespace esphome::web_server_base {
struct WebServerBase {
  AsyncWebHandler *handler{nullptr};
  void add_handler(AsyncWebHandler *h) { this->handler = h; }
};
inline WebServerBase *global_web_server_base = nullptr;
}  // namespace esphome::web_server_base

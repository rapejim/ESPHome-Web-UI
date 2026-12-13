#pragma once
// Host stub of the ESPHome Component API used by dashboard_storage.
namespace esphome {
namespace setup_priority {
static constexpr float WIFI = 250.0f;
}
class Component {
 public:
  virtual ~Component() = default;
  virtual void setup() {}
  virtual void dump_config() {}
  virtual float get_setup_priority() const { return 0.0f; }
  void mark_failed() { this->failed = true; }
  bool failed{false};
};
}  // namespace esphome

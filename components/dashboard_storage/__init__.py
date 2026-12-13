import esphome.codegen as cg
import esphome.config_validation as cv
from esphome.const import CONF_ID, PLATFORM_ESP32
from esphome.types import ConfigType

# The configuration is kept in its own ESP-IDF NVS namespace, so ESP32 only.
DEPENDENCIES = ["web_server"]
DOMAIN = "dashboard_storage"

dashboard_storage_ns = cg.esphome_ns.namespace("dashboard_storage")
DashboardStorage = dashboard_storage_ns.class_("DashboardStorage", cg.Component)

CONFIG_SCHEMA = cv.All(
    cv.Schema(
        {
            cv.GenerateID(): cv.declare_id(DashboardStorage),
        }
    ).extend(cv.COMPONENT_SCHEMA),
    cv.only_on([PLATFORM_ESP32]),
)


async def to_code(config: ConfigType) -> None:
    var = cg.new_Pvariable(config[CONF_ID])
    await cg.register_component(var, config)

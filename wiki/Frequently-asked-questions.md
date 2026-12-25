🇪🇸 [[Versión en español|Preguntas frecuentes]]

# Frequently asked questions

## Do I need the Internet?

No. The ESP serves the page, the styles and the icons. It works on a network with no Internet access.

## Do I need Home Assistant?

No. ESPHome to compile the firmware and a browser to use it are enough.

## Does anything change in Home Assistant?

No. The ESPHome integration stays the same, and what you change in one place shows in the other. The names, groups and hidden entities of the editor only affect this interface.

## Can I see several ESPs on one dashboard?

No. Each device serves its own interface. You can [[install each one as an app|Install as an app]] to keep them at hand, or bring them together in Home Assistant.

## Does it work on ESP8266?

It has not been tested. The interface should load, but you could not save your customization, because that component only exists for ESP32. See [[Requirements and compatibility]].

## How much memory does it take?

About 32 KB of flash, plus up to 4 KB for your customization.

## Does it keep history?

No. The charts on the cards are drawn in the browser from the moment you open the page. See [[Trends and metrics bar]].

## Which languages is it in?

Spanish or English. You choose when compiling with the `js_include` file: `ui.min.es.js` or `ui.min.en.js`. Entity names are the ones in your YAML.

## Can I go back to ESPHome's interface?

Yes. Remove `css_url`, `css_include`, `js_url` and `js_include` from `web_server`, and also `dashboard_storage:` with its `external_components`. Installing the firmware brings the usual page back.

## Can several people use it at once?

Yes, and everyone sees the changes straight away. The ESP accepts few simultaneous connections, so it is best to close the tabs nobody is using.

## Can there be users with different permissions?

No. `web_server` accepts a single username and password, and whoever gets in can use everything. To keep an entity from showing anywhere, use `internal: true` in the YAML; hiding it in the editor does not protect it.

## What license does it have?

[Mozilla Public License 2.0](https://github.com/rapejim/ESPHome-Web-UI/blob/main/LICENSE). You may use, modify and redistribute it, also in commercial products. If you distribute modified versions of its files, you must publish the source code of those files.

## How do I request an improvement or report a bug?

[Open an issue](https://github.com/rapejim/ESPHome-Web-UI/issues). For a bug, first see which details to include in [[Troubleshooting]].

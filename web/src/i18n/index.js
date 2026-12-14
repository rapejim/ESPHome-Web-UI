// Interface texts of the language being built. Modules import them from here
// (import * as T from "./i18n/index.js"); scripts/build.js replaces es.js with
// the catalog of each language, so a bundle only carries one language. Tests
// that load web/src directly get the Spanish catalog.
export * from "./es.js";

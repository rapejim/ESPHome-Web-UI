"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../web/src/card-presentation.js"),"utf8");
const {normalizeEntityStatus}=require("../web/src/card-presentation.js");
test("entity status preserves active, inactive, moving and unknown states",()=>{
 assert.equal(normalizeEntityStatus(true),"active");assert.equal(normalizeEntityStatus("off"),"inactive");
 assert.equal(normalizeEntityStatus("moving"),"moving");assert.equal(normalizeEntityStatus("unavailable"),"unknown");assert.equal(normalizeEntityStatus(null),"unknown");
});
test("browser build exposes the shared presentation namespace",()=>{
 const context=vm.createContext({});
 vm.runInContext(source,context);
 assert.equal(typeof context.ESPHomeCardPresentation,"object");
 assert.equal(typeof context.ESPHomeCardPresentation.createCardHeader,"function");
 assert.equal(typeof context.ESPHomeCardPresentation.updateCardHeader,"function");
 assert.equal(typeof context.ESPHomeCardPresentation.createValuePresentation,"function");
 assert.equal(typeof context.ESPHomeCardPresentation.updateValuePresentation,"function");
});
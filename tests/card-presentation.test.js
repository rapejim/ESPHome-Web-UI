"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const {normalizeEntityStatus}=require("../web/src/card-presentation.js");
test("entity status preserves active, inactive, moving and unknown states",()=>{
 assert.equal(normalizeEntityStatus(true),"active");assert.equal(normalizeEntityStatus("off"),"inactive");
 assert.equal(normalizeEntityStatus("moving"),"moving");assert.equal(normalizeEntityStatus("unavailable"),"unknown");assert.equal(normalizeEntityStatus(null),"unknown");
});
test("presentation module exports the shared card API",()=>{
 const presentation=require("../web/src/card-presentation.js");
 for(const name of ["createCardHeader","updateCardHeader","createValuePresentation","updateValuePresentation","setEntityStatus"])assert.equal(typeof presentation[name],"function",name);
});

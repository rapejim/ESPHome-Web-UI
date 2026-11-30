"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {normalizeEntityStatus}=require("../web/src/card-presentation.js");
test("entity status preserves active, inactive, moving and unknown states",()=>{
 assert.equal(normalizeEntityStatus(true),"active");assert.equal(normalizeEntityStatus("off"),"inactive");
 assert.equal(normalizeEntityStatus("moving"),"moving");assert.equal(normalizeEntityStatus("unavailable"),"unknown");assert.equal(normalizeEntityStatus(null),"unknown");
});
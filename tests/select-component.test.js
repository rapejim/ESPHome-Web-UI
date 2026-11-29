"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {getSelectPresentation,buildSelectCommandParams}=require("../web/src/select-component.js");
test("select reads and deduplicates advertised options",()=>{const v=getSelectPresentation({name:"Modo",state:"home",attributes:{option:["home","away","home"],value:"home"}});assert.deepEqual(v.options,["home","away"]);assert.equal(v.value,"home");});
test("select ignores malformed options",()=>{const v=getSelectPresentation({attributes:{option:"home"}});assert.deepEqual(v.options,[]);});
test("select command accepts only an advertised option",()=>{assert.equal(buildSelectCommandParams("away",["home","away"]).get("option"),"away");assert.equal(buildSelectCommandParams("bad",["home"]).has("option"),false);});

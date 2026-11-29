"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {getNumberPresentation,clampNumber,buildNumberCommandParams}=require("../web/src/number-component.js");
test("number reads value, limits, step and unit",()=>{const v=getNumberPresentation({name:"Consigna",state:"21.5",attributes:{min_value:10,max_value:30,step:0.5,unit_of_measurement:"°C"}});assert.equal(v.value,21.5);assert.equal(v.min,10);assert.equal(v.max,30);assert.equal(v.step,0.5);assert.equal(v.unit,"°C");assert.equal(v.hasRange,true);});
test("number handles invalid values and absent range",()=>{const v=getNumberPresentation({state:"NA",attributes:{min_value:"NA",max_value:5}});assert.equal(v.value,null);assert.equal(v.hasRange,false);assert.equal(v.step,1);});
test("number clamps values and serializes only finite values",()=>{assert.equal(clampNumber(99,0,10),10);assert.equal(clampNumber(-2,0,10),0);assert.equal(buildNumberCommandParams(4.5,0,10).get("value"),"4.5");assert.equal(buildNumberCommandParams("bad",0,10).has("value"),false);});

"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {getNumberPresentation,buildNumberCommandParams}=require("../web/src/number-component.js");
const {getSelectPresentation,buildSelectCommandParams}=require("../web/src/select-component.js");

test("number reads value, range, step, unit and mode from ESPHome attributes",()=>{
 const view=getNumberPresentation({name:"Consigna",state:"21.5",attributes:{min_value:5,max_value:35,step:0.5,uom:"°C",mode:"slider"}});
 assert.equal(view.value,21.5);assert.equal(view.min,5);assert.equal(view.max,35);assert.equal(view.step,0.5);assert.equal(view.unit,"°C");assert.equal(view.hasRange,true);
});
test("number handles missing and empty numeric values without inventing zero",()=>{
 const view=getNumberPresentation({state:"",attributes:{value:"",min_value:"",max_value:"NA"}});
 assert.equal(view.value,null);assert.equal(view.min,null);assert.equal(view.max,null);assert.equal(view.hasRange,false);
});
test("number command clamps values to the advertised range",()=>{
 const params=buildNumberCommandParams(50,0,10);assert.equal(params.get("value"),"10");
 assert.equal(buildNumberCommandParams("invalid",0,10).has("value"),false);
});
test("select reads the current option and advertised options",()=>{
 const view=getSelectPresentation({state:"Heat",attributes:{option:["Off","Heat","Cool"],value:"Heat"}});
 assert.equal(view.value,"Heat");assert.deepEqual(view.options,["Off","Heat","Cool"]);
});
test("select command accepts only an advertised option",()=>{
 assert.equal(buildSelectCommandParams("Cool",["Off","Cool"]).get("option"),"Cool");
 assert.equal(buildSelectCommandParams("Unknown",["Off","Cool"]).has("option"),false);
});

"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const {toFiniteNumber,clampNumericValue,getNumericControlConfig,formatNumericValue,readNumericInputValue}=require("../web/src/numeric-control.js");

test("numeric values distinguish unavailable, empty and invalid values from zero",()=>{
  for(const value of [null,undefined,"","   ","NA","invalid",Infinity])assert.equal(toFiniteNumber(value),null);
  assert.equal(toFiniteNumber(0),0);
  assert.equal(readNumericInputValue({value:""}),null);
  assert.equal(readNumericInputValue({value:"0"}),0);
});

test("numeric limits clamp finite values without manufacturing missing bounds",()=>{
  assert.equal(clampNumericValue(12,0,10),10);
  assert.equal(clampNumericValue(-2,0,10),0);
  assert.equal(clampNumericValue(2,null,10),2);
  assert.equal(clampNumericValue("invalid",0,10),null);
});

test("numeric configuration preserves absent bounds and normalizes step",()=>{
  assert.deepEqual(getNumericControlConfig({type:"range",min:null,max:30,step:0,value:null}),{
    type:"range",min:null,max:30,step:1,label:"",className:"",value:null
  });
  assert.throws(()=>getNumericControlConfig({type:"text"}),TypeError);
});

test("numeric formatting respects decimal precision and unit",()=>{
  assert.equal(formatNumericValue(21.5,0.5,"°C"),"21.5 °C");
  assert.equal(formatNumericValue(21.25,0.25),"21.25");
  assert.equal(formatNumericValue(null,0.5),"—");
});

test("numeric module publishes its browser namespace as well as CommonJS exports",()=>{
  const context={};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../web/src/numeric-control.js"),"utf8"),context);
  assert.equal(typeof context.ESPHomeNumericControl.createNumericInput,"function");
  assert.equal(typeof context.ESPHomeNumericControl.setNumericInputValue,"function");
});

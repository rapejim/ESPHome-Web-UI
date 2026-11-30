"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {getRangeProgress,paintRangeControl,setRangeControlValue}=require("../web/src/range-control.js");

test("range progress maps endpoints and intermediate values",()=>{
  assert.equal(getRangeProgress(0,0,100),0);
  assert.equal(getRangeProgress(25,0,100),25);
  assert.equal(getRangeProgress(100,0,100),100);
});

test("range progress clamps values and treats a single-value range as complete",()=>{
  assert.equal(getRangeProgress(-5,0,10),0);
  assert.equal(getRangeProgress(15,0,10),100);
  assert.equal(getRangeProgress(1,1,1),100);
  assert.equal(getRangeProgress("invalid",0,10),100);
});

test("paintRangeControl updates progress and formatted output",()=>{
  const input={value:"0.5",min:"0",max:"1",style:{setProperty(name,value){this[name]=value;}}};
  const output={textContent:""};
  assert.equal(paintRangeControl(input,output,{formatValue:value=>(value*100).toFixed(0)+" %"}),50);
  assert.equal(input.style["--range-progress"],"50%");
  assert.equal(output.textContent,"50 %");
});

test("setRangeControlValue updates input and presentation",()=>{
  const input={value:"1",min:"0",max:"4",style:{setProperty(name,value){this[name]=value;}}};
  const output={textContent:""};
  assert.equal(setRangeControlValue(input,output,3,{preserveFocus:false,formatValue:value=>"Level "+value}),"3");
  assert.equal(input.style["--range-progress"],"75%");
  assert.equal(output.textContent,"Level 3");
});

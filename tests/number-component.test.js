"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const {getNumberPresentation,clampNumber,buildNumberCommandParams,updateNumberCard}=require("../web/src/number-component.js");

test("number reads value, limits, step, unit and ESPHome mode",()=>{
 const v=getNumberPresentation({name:"Consigna",state:"21.5",attributes:{min_value:10,max_value:30,step:0.5,unit_of_measurement:"°C",mode:1}});
 assert.equal(v.value,21.5);assert.equal(v.min,10);assert.equal(v.max,30);assert.equal(v.step,0.5);assert.equal(v.unit,"°C");assert.equal(v.mode,"box");assert.equal(v.hasRange,true);
});
test("number mode maps ESPHome AUTO, BOX and SLIDER values without treating unknown modes as slider",()=>{
 assert.equal(getNumberPresentation({state:"1",attributes:{mode:0}}).mode,"auto");
 assert.equal(getNumberPresentation({state:"1",attributes:{mode:1}}).mode,"box");
 assert.equal(getNumberPresentation({state:"1",attributes:{mode:2}}).mode,"slider");
 assert.equal(getNumberPresentation({state:"1",attributes:{mode:"box"}}).mode,"box");
 assert.equal(getNumberPresentation({state:"1",attributes:{mode:"slider"}}).mode,"slider");
 assert.equal(getNumberPresentation({state:"1",attributes:{mode:99}}).mode,"auto");
 assert.equal(getNumberPresentation({state:"1",attributes:{}}).mode,"auto");
});
test("number handles invalid values and absent or invalid ranges",()=>{
 const v=getNumberPresentation({state:"NA",attributes:{min_value:"NA",max_value:5}});
 assert.equal(v.value,null);assert.equal(v.hasRange,false);assert.equal(v.step,1);
 assert.equal(getNumberPresentation({state:"5",attributes:{min_value:10,max_value:10}}).hasRange,false);
 assert.equal(getNumberPresentation({state:"5",attributes:{min_value:20,max_value:10}}).hasRange,false);
});
test("number clamps values and serializes only finite values without losing decimals",()=>{
 assert.equal(clampNumber(99,0,10),10);assert.equal(clampNumber(-2,0,10),0);
 assert.equal(buildNumberCommandParams(4.25,0,10).get("value"),"4.25");
 assert.equal(buildNumberCommandParams(99,0,10).get("value"),"10");
 assert.equal(buildNumberCommandParams("bad",0,10).has("value"),false);
});

class FakeInput {
 constructor(type){this.type=type;this.value="";this.min="";this.max="";this.step="";this.disabled=false;this.hidden=false;this.attributes={};this.style={setProperty(){}};}
 setAttribute(key,value){this.attributes[key]=String(value);if(key==="min")this.min=String(value);if(key==="max")this.max=String(value);}
 removeAttribute(key){delete this.attributes[key];if(key==="min")this.min="";if(key==="max")this.max="";}
 addEventListener(){}
}
function makeCard(){
 const elements={
  ".actuator-name":{textContent:""},
  ".number-slider":new FakeInput("range"),
  ".number-input":new FakeInput("number"),
  ".number-control":{hidden:false},
  ".number-value":{textContent:""}
 };
 return {elements,card:{_draft:null,_draftUntil:0,querySelector(selector){return elements[selector];}}};
}
test("DOM renders explicit box mode as bounded decimal input, not a slider",()=>{
 const previous=global.document;global.document={activeElement:null};
 try{
  const {card,elements}=makeCard();
  updateNumberCard(card,{id:"number/target",name:"Consigna",state:"21.25",attributes:{min_value:10,max_value:30,step:0.25,uom:"°C",mode:1}});
  assert.equal(elements[".number-control"].hidden,true);
  assert.equal(elements[".number-input"].hidden,false);
  assert.equal(elements[".number-input"].disabled,false);
  assert.equal(elements[".number-input"].min,"10");
  assert.equal(elements[".number-input"].max,"30");
  assert.equal(elements[".number-input"].step,"0.25");
  assert.equal(elements[".number-input"].value,"21.25");
  assert.equal(elements[".number-value"].textContent,"21.25 °C");
  assert.equal(card._usesSlider,false);
 }finally{if(previous===undefined)delete global.document;else global.document=previous;}
});
test("DOM renders explicit slider mode as range control",()=>{
 const previous=global.document;global.document={activeElement:null};
 try{
  const {card,elements}=makeCard();
  updateNumberCard(card,{id:"number/target",state:"5",attributes:{min_value:0,max_value:10,step:0.5,mode:2}});
  assert.equal(elements[".number-control"].hidden,false);
  assert.equal(elements[".number-input"].hidden,true);
  assert.equal(elements[".number-slider"].min,"0");
  assert.equal(elements[".number-slider"].max,"10");
  assert.equal(elements[".number-slider"].step,"0.5");
  assert.equal(elements[".number-slider"].value,"5");
  assert.equal(card._usesSlider,true);
 }finally{if(previous===undefined)delete global.document;else global.document=previous;}
});
test("DOM falls back to numeric input when slider mode has no valid range",()=>{
 const previous=global.document;global.document={activeElement:null};
 try{
  const {card,elements}=makeCard();
  updateNumberCard(card,{id:"number/target",state:"5.25",attributes:{min_value:10,max_value:10,step:0.25,mode:2}});
  assert.equal(elements[".number-control"].hidden,true);
  assert.equal(elements[".number-input"].hidden,false);
  assert.equal(elements[".number-input"].min,"");
  assert.equal(elements[".number-input"].max,"");
  assert.equal(elements[".number-input"].value,"5.25");
  assert.equal(card._usesSlider,false);
 }finally{if(previous===undefined)delete global.document;else global.document=previous;}
});
test("number module publishes browser globals for view and update functions",()=>{
 const context={};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../web/src/number-component.js"),"utf8"),context);
 assert.equal(typeof context.getNumberPresentation,"function");
 assert.equal(typeof context.updateNumberCard,"function");
});

test("box mode clamps the displayed value only when a complete valid range exists",()=>{
 const previous=global.document;global.document={activeElement:null};
 try{
  const {card,elements}=makeCard();
  updateNumberCard(card,{id:"number/target",state:"35",attributes:{min_value:10,max_value:30,step:0.5,mode:1}});
  assert.equal(elements[".number-input"].value,"30");
  assert.equal(elements[".number-value"].textContent,"30.0");
  const {card:partial,elements:partialElements}=makeCard();
  updateNumberCard(partial,{id:"number/partial",state:"5.25",attributes:{min_value:10,step:0.25,mode:1}});
  assert.equal(partialElements[".number-input"].value,"5.25");
  assert.equal(partialElements[".number-input"].min,"");
  assert.equal(partialElements[".number-input"].max,"");
 }finally{if(previous===undefined)delete global.document;else global.document=previous;}
});

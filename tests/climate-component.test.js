"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {getClimatePresentation,buildClimateCommandParams}=require("../web/src/climate-component.js");

test("climate detects advertised modes and optional controls",()=>{
  const view=getClimatePresentation({name:"Aire",attributes:{mode:"COOL",action:"COOLING",modes:["OFF","COOL"],fan_modes:["AUTO","HIGH"],swing_modes:["OFF","VERTICAL"],presets:["ECO"],current_temperature:"24.5",target_temperature:"22",min_temp:"16",max_temp:"30",step:"0.5",temperature_unit:0}});
  assert.equal(view.name,"Aire");
  assert.equal(view.mode,"COOL");
  assert.equal(view.action,"COOLING");
  assert.deepEqual(view.modes,["OFF","COOL"]);
  assert.deepEqual(view.fanModes,["AUTO","HIGH"]);
  assert.deepEqual(view.swingModes,["OFF","VERTICAL"]);
  assert.deepEqual(view.presets,["ECO"]);
  assert.equal(view.currentTemperature,24.5);
  assert.equal(view.targetTemperature,22);
  assert.equal(view.unit,"°C");
});

test("climate supports custom fan modes and presets",()=>{
  const view=getClimatePresentation({attributes:{custom_fan_modes:["quiet","turbo"],custom_presets:["eco_plus"]}});
  assert.deepEqual(view.fanModes,["quiet","turbo"]);
  assert.deepEqual(view.presets,["eco_plus"]);
});

test("climate detects two-point target temperatures",()=>{
  const view=getClimatePresentation({attributes:{target_temperature_low:"18",target_temperature_high:"24",temperature_unit:1}});
  assert.equal(view.twoPoint,true);
  assert.equal(view.targetLow,18);
  assert.equal(view.targetHigh,24);
  assert.equal(view.unit,"°F");
});

test("climate ignores unavailable and malformed numeric values",()=>{
  const view=getClimatePresentation({attributes:{current_temperature:"NA",target_temperature:"invalid",min_temp:"NA",step:0}});
  assert.equal(view.currentTemperature,null);
  assert.equal(view.targetTemperature,null);
  assert.equal(view.minTemperature,null);
  assert.equal(view.step,0.5);
});

test("climate command serializes only supported supplied values",()=>{
  const params=buildClimateCommandParams({mode:"HEAT",fan_mode:"AUTO",swing_mode:"VERTICAL",preset:"ECO",target_temperature:21.5});
  assert.equal(params.get("mode"),"HEAT");
  assert.equal(params.get("fan_mode"),"AUTO");
  assert.equal(params.get("swing_mode"),"VERTICAL");
  assert.equal(params.get("preset"),"ECO");
  assert.equal(params.get("target_temperature"),"21.5");
  assert.equal(params.has("target_temperature_low"),false);
});

test("climate command serializes two-point targets and rejects non-numeric values",()=>{
  const params=buildClimateCommandParams({target_temperature_low:18,target_temperature_high:24,target_temperature:"NA"});
  assert.equal(params.get("target_temperature_low"),"18");
  assert.equal(params.get("target_temperature_high"),"24");
  assert.equal(params.has("target_temperature"),false);
});

test("climate reads the advertised temperature limits and step",()=>{
 const view=getClimatePresentation({attributes:{min_temp:17,max_temp:29,step:0.25}});
 assert.equal(view.minTemperature,17);assert.equal(view.maxTemperature,29);assert.equal(view.step,0.25);
});

test("climate treats empty and whitespace numeric attributes as unavailable",()=>{ const view=getClimatePresentation({attributes:{current_temperature:"",target_temperature:"   ",target_temperature_low:"",target_temperature_high:"24"}}); assert.equal(view.currentTemperature,null); assert.equal(view.targetTemperature,null); assert.equal(view.twoPoint,false); assert.equal(view.targetLow,null); assert.equal(view.targetHigh,24); });

test("climate uses the shared numeric and option controls",()=>{
 const fs=require("node:fs");
 const path=require("node:path");
 const source=fs.readFileSync(path.join(__dirname,"../web/src/climate-component.js"),"utf8");
 assert.match(source,/import \{[^}]*createNumericInput[^}]*\} from "\.\/numeric-control\.js"/);
 assert.match(source,/import \{[^}]*createDropdownSelector[^}]*\} from "\.\/option-control\.js"/);
});

test("climate creates its temperature slider with the shared numeric control",()=>{
 const fs=require("node:fs");
 const path=require("node:path");
 const vm=require("node:vm");
 class Element{
  constructor(tag="div"){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attributes={};this.classList={toggle(){},remove(){},add(){}};this.style={setProperty(){}};this.value="";this.hidden=false;this.parentElement=null;this.nodes=new Map();}
  set innerHTML(value){this._html=value;}
  get innerHTML(){return this._html||"";}
  querySelector(selector){if(!this.nodes.has(selector)){const node=new Element("div");node.parentElement=this;this.nodes.set(selector,node);}return this.nodes.get(selector);}
  querySelectorAll(selector){if(selector===".climate-option-field")return [];const all=[];const visit=node=>{for(const child of node.children){if(selector==="input"&&child.tagName==="INPUT")all.push(child);visit(child);}};visit(this);return all;}
  append(...nodes){for(const node of nodes){node.parentElement=this;this.children.push(node);}}
  prepend(node){node.parentElement=this;this.children.unshift(node);}
  replaceChildren(...nodes){this.children=[];if(nodes.length)this.append(...nodes);}
  setAttribute(key,value){this.attributes[key]=String(value);}
  getAttribute(key){return this.attributes[key]??null;}
  addEventListener(){}
 }
 const previousDocument=globalThis.document;
 globalThis.document={createElement:tag=>new Element(tag),createElementNS:()=>new Element("svg"),activeElement:null};
 const {createClimateCard}=require("../web/src/climate-component.js");
 let card;
 try{card=createClimateCard({id:"climate.test",name:"Climatización",attributes:{mode:"HEAT",target_temperature:21.5,step:0.5}},()=>{});}finally{globalThis.document=previousDocument;}
 assert.ok(card);
 const inputs=card.querySelector(".climate-target").querySelectorAll("input");
 assert.equal(inputs.length,1);
 assert.equal(inputs[0].type,"range");
});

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

test("climate tile uses the shared slider and drop-down primitives",()=>{
 const {setupDom}=require("./fixtures/dom.js");setupDom();
 const {createClimateCard,updateClimateCard}=require("../web/src/climate-component.js");
 const calls=[];
 const entity={id:"climate/test",domain:"climate",name:"Climatización",attributes:{mode:"HEAT",action:"HEATING",current_temperature:20.5,target_temperature:21.5,step:0.5,min_temp:16,max_temp:30,modes:["OFF","HEAT","COOL"]}};
 const card=createClimateCard(entity,(...args)=>calls.push(args));
 const sliders=[...card.querySelectorAll(".slider")].filter(field=>!field.hidden);
 assert.equal(sliders.length,1);
 assert.equal(sliders[0].querySelector("input").type,"range");
 assert.equal(sliders[0].querySelector("output").textContent,"21.5 °C");
 assert.equal(card.querySelector(".tile-value strong").textContent,"20.5");
 assert.equal(card.querySelector(".tile-state").textContent,"Calor · Calentando");
 assert.equal(card.dataset.mode,"heat");
 assert.equal(card.dataset.size,"2x3");
 const modes=[...card.querySelectorAll(".dd")][0];
 assert.equal(modes.hidden,false);
 assert.equal(modes.querySelector(".dd-current").textContent.trim(),"Calor");
 assert.ok(modes.querySelector(".dd-current svg"),"the current mode shows its icon");
 assert.equal(card.querySelector(".tile-icon path").getAttribute("d"),require("../web/src/icons.js").ICONS.fire,"the tile icon follows the mode");
 [...modes.querySelectorAll(".chip")].find(chip=>chip.dataset.value==="COOL").click();
 assert.equal(calls[0][2].get("mode"),"COOL");
 assert.equal([...card.querySelectorAll(".dd")][1].hidden,true,"fan modes are hidden when not advertised");
 updateClimateCard(card,{...entity,attributes:{...entity.attributes,target_temperature:null,target_temperature_low:18,target_temperature_high:24}});
 assert.equal([...card.querySelectorAll(".slider")].filter(field=>!field.hidden).length,2,"two-point thermostats show a low/high pair");
});

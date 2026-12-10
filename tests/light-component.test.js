"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const {getLightPresentation,buildLightCommandParams}=require("../web/src/light-component.js");

test("light detects RGB, brightness, RGBW white, color temperature and available effects",()=>{
  const view=getLightPresentation({name:"Tira RGBW",state:"ON",attributes:{
    color_mode:"rgbw",brightness:128,color:{r:255,g:10,b:0,w:64},white_value:64,
    color_temp:250,effect:"Arcoiris",effects:["None","Arcoiris","Pulso"]
  }});
  assert.equal(view.name,"Tira RGBW");
  assert.equal(view.isOn,true);
  assert.equal(view.supportsColor,true);
  assert.equal(view.supportsBrightness,true);
  assert.equal(view.brightness,128);
  assert.equal(view.supportsWhite,true);
  assert.equal(view.whiteValue,64);
  assert.equal(view.supportsColorTemperature,true);
  assert.equal(view.colorTemp,250);
  assert.equal(view.effect,"Arcoiris");
  assert.deepEqual(view.effects,["None","Arcoiris","Pulso"]);
  assert.equal(view.supportsEffects,true);
});

test("light detects capabilities from color mode when the current channel value is absent",()=>{
  const view=getLightPresentation({state:"OFF",attributes:{color_mode:"rgbct",effects:["None"]}});
  assert.equal(view.supportsColor,true);
  assert.equal(view.supportsColorTemperature,true);
  assert.equal(view.supportsWhite,false);
  assert.equal(view.supportsEffects,false);
  assert.equal(view.colorTemp,null);
});

test("light without optional capabilities remains a simple on/off control",()=>{
  const view=getLightPresentation({state:"OFF",attributes:{}});
  assert.equal(view.supportsColor,false);
  assert.equal(view.supportsBrightness,false);
  assert.equal(view.supportsWhite,false);
  assert.equal(view.supportsColorTemperature,false);
  assert.equal(view.supportsEffects,false);
});

test("light ignores malformed optional attributes instead of inventing capabilities",()=>{
  const view=getLightPresentation({attributes:{brightness:"NA",white_value:"",color_temp:"invalid",effects:["",null,1]}});
  assert.equal(view.supportsBrightness,false);
  assert.equal(view.supportsWhite,false);
  assert.equal(view.supportsColorTemperature,false);
  assert.deepEqual(view.effects,[]);
  assert.equal(getLightPresentation({attributes:{color_temp:0}}).supportsColorTemperature,false);
});

test("RGBWW warm-white channel is not misclassified as the single RGBW white channel",()=>{
  const view=getLightPresentation({attributes:{color_mode:"rgbww",color:{r:10,g:20,b:30,c:40,w:50}}});
  assert.equal(view.supportsColor,true);
  assert.equal(view.supportsWhite,false);
});

test("light command serializes RGB, brightness, RGBW white, color temperature, effect and transition",()=>{
  const params=buildLightCommandParams({
    color:"#ff0a00",brightness:128,supportsColor:true,supportsBrightness:true,
    whiteValue:64,supportsWhite:true,colorTemp:250,supportsColorTemperature:true,
    effect:"Arcoiris",transition:1.5
  });
  assert.equal(params.get("r"),"255");
  assert.equal(params.get("g"),"10");
  assert.equal(params.get("b"),"0");
  assert.equal(params.get("brightness"),"128");
  assert.equal(params.get("white_value"),"64");
  assert.equal(params.get("color_temp"),"250");
  assert.equal(params.get("effect"),"Arcoiris");
  assert.equal(params.get("transition"),"1.5");
});

test("light command clamps channel values, color temperature bounds and transition",()=>{
  const params=buildLightCommandParams({
    brightness:300,supportsBrightness:true,whiteValue:-10,supportsWhite:true,
    colorTemp:900,supportsColorTemperature:true,minMireds:153,maxMireds:500,transition:99
  });
  assert.equal(params.get("brightness"),"255");
  assert.equal(params.get("white_value"),"0");
  assert.equal(params.get("color_temp"),"500");
  assert.equal(params.get("transition"),"10");
});

test("light command omits unsupported and invalid parameters",()=>{
  const params=buildLightCommandParams({
    color:"#bad",brightness:"invalid",supportsColor:false,supportsBrightness:true,
    whiteValue:10,supportsWhite:false,colorTemp:0,supportsColorTemperature:true,
    effect:"",transition:"invalid"
  });
  assert.equal(params.has("r"),false);
  assert.equal(params.has("brightness"),false);
  assert.equal(params.has("white_value"),false);
  assert.equal(params.has("color_temp"),false);
  assert.equal(params.has("effect"),false);
  assert.equal(params.get("transition"),"0.3");
});

test("light component uses the shared drop-down and loads capabilities",()=>{
  const source=fs.readFileSync(path.join(__dirname,"../web/src/light-component.js"),"utf8");
  assert.match(source,/import \{[^}]*dropdown[^}]*\} from "\.\/option-control\.js"/);
  const {DEFAULT_CARDS}=require("../web/src/component-registry.js");
  const light=require("../web/src/light-component.js");
  assert.deepEqual(DEFAULT_CARDS.light,[light.createLightCard,light.updateLightCard,true]);
});

const {setupDom}=require("./fixtures/dom.js");
const RGBW={id:"light/rgbw",name:"Tira RGBW",state:"ON",attributes:{color_mode:"rgbw",brightness:180,color:{r:255,g:0,b:0,w:64},white_value:64,color_temp:250,effect:"None",effects:["None","Arcoiris","Pulso"]}};

test("light card renders detail capabilities and sends a selected effect",async()=>{
  setupDom();
  const light=require("../web/src/light-component.js");
  const calls=[];
  const card=light.createLightCard(RGBW,async(...args)=>{calls.push(args);});
  const field=label=>card.querySelector(`input[aria-label="${label}"]`).closest(".field");
  assert.equal(field("Canal blanco").hidden,false);
  assert.equal(field("Temperatura").hidden,false);
  assert.equal(card.dataset.size,"2x2");
  const effects=card.querySelector(".dd");
  assert.equal(effects.hidden,false);
  const chips=[...effects.querySelectorAll(".chip")];
  assert.equal(chips.find(chip=>chip.dataset.value==="None").textContent,"Ninguno");
  const pulse=chips.find(chip=>chip.dataset.value==="Pulso");
  assert.equal(pulse.textContent,"Pulso","effect options must have visible labels");
  pulse.click();
  light.updateLightCard(card,RGBW);
  assert.equal(effects.querySelector(".dd-current").textContent,"Pulso","an unconfirmed effect draft must survive an older SSE state");
  assert.equal(pulse.getAttribute("aria-pressed"),"true");
  assert.equal(calls.length,1);
  assert.deepEqual([calls[0][0],calls[0][1],calls[0][2].get("effect"),calls[0][2].get("transition")],["light/rgbw","turn_on","Pulso","0.3"]);
  light.updateLightCard(card,{...RGBW,attributes:{...RGBW.attributes,effect:"Pulso"}});
  assert.equal(card._draft.effect,undefined,"a confirmed draft is released");
  require("../web/src/draft.js").clearTimers(card);
});

test("light toggle turns the light off and on with its current settings",()=>{
  setupDom();
  const light=require("../web/src/light-component.js");
  const calls=[];
  const card=light.createLightCard(RGBW,(...args)=>calls.push(args));
  const toggle=card.querySelector("[role=switch]");
  assert.equal(toggle.getAttribute("aria-checked"),"true");
  toggle.click();
  assert.equal(calls[0][1],"turn_off");
  assert.equal(calls[0][2].has("brightness"),false);
  light.updateLightCard(card,{...RGBW,state:"OFF"});
  assert.equal(toggle.getAttribute("aria-checked"),"false");
  assert.equal(card.classList.contains("on"),false);
  toggle.click();
  assert.equal(calls[1][1],"turn_on");
  assert.equal(calls[1][2].get("brightness"),"180");
  assert.equal(calls[1][2].get("r"),"255");
  assert.equal(calls[1][2].has("effect"),false,"turning on does not resend the effect");
});

test("a simple light is a 1x1 tile without detail controls",()=>{
  setupDom();
  const card=require("../web/src/light-component.js").createLightCard({id:"light/simple",name:"Luz",state:"OFF",attributes:{}},()=>{});
  assert.equal(card.dataset.size,"1x1");
  assert.equal(card.querySelector(".dd").hidden,true);
  assert.ok([...card.querySelectorAll(".tile-body > *")].every(node=>node.hidden));
});

test("the colour temperature slider tints the tile with the chosen tone",()=>{
  setupDom();
  const light=require("../web/src/light-component.js");
  const card=light.createLightCard({id:"light/warm",name:"Cálida",state:"ON",attributes:{color_mode:"color_temperature",brightness:128,color_temp:370,min_mireds:153,max_mireds:500}},()=>{});
  const input=card.querySelector('input[aria-label="Temperatura"]');
  assert.equal(String(input.min),"2000");
  assert.equal(String(input.max),"6536");
  // 370 mireds; browsers then snap the slider to its 50 K step.
  assert.equal(input.closest(".field").querySelector("output").textContent,"2703 K");
  assert.equal(card.style.getPropertyValue("--tint"),light.kelvinToRgb(2703).join(" "));
});

test("colour temperature is shown in kelvin with a matching preview tone",()=>{
  const {kelvinToRgb,getKelvinRange}=require("../web/src/light-component.js");
  assert.deepEqual(getKelvinRange({minMireds:153,maxMireds:500,colorTemp:370}),[2000,6536]);
  assert.deepEqual(getKelvinRange({minMireds:null,maxMireds:null,colorTemp:null}),[2000,6500]);
  assert.deepEqual(getKelvinRange({minMireds:null,maxMireds:null,colorTemp:1000}),[1000,6500]);
  const warm=kelvinToRgb(2200),neutral=kelvinToRgb(4000),cool=kelvinToRgb(6500);
  assert.equal(warm[0],255);
  assert.ok(warm[2]<neutral[2]&&neutral[2]<cool[2],"blue grows with kelvin");
  assert.ok(cool.every(value=>value>=240),"6500 K is close to white");
});

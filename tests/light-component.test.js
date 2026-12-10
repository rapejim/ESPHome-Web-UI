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

test("light component uses the shared option control and loads capabilities",()=>{
  const source=fs.readFileSync(path.join(__dirname,"../web/src/light-component.js"),"utf8");
  assert.match(source,/import \{[^}]*createDropdownSelector[^}]*\} from "\.\/option-control\.js"/);
  const {DEFAULT_CARDS}=require("../web/src/component-registry.js");
  const light=require("../web/src/light-component.js");
  assert.deepEqual(DEFAULT_CARDS.light,[light.createLightCard,light.updateLightCard,true]);
});

class FakeElement{
  constructor(){
    this.children=[];this.dataset={};this.attributes={};this.listeners={};this.style={setProperty(){}};
    this.className="";this.textContent="";this.hidden=false;this.disabled=false;this.type="";
    this.value="";this.parentElement=null;
    this.classList={toggle(){},add(){},remove(){}};
  }
  querySelector(selector){
    if(selector===".climate-selector-current-label"&&this.nodes?.has(".light-effect-field"))return this.nodes.get(".light-effect-field").querySelector(selector);
    if(!this.nodes)this.nodes=new Map();
    if(!this.nodes.has(selector)){
      const node=new FakeElement();node.parentElement=this;
      const defaults={".light-color":"#ffffff",".light-brightness":"255",".light-white":"0",".light-color-temp":"",".light-transition":"0.3"};
      if(Object.prototype.hasOwnProperty.call(defaults,selector))node.value=defaults[selector];
      this.nodes.set(selector,node);
    }
    return this.nodes.get(selector);
  }
  querySelectorAll(){return [];}
  addEventListener(name,callback){(this.listeners[name]??=[]).push(callback);}
  dispatch(name,event={}){for(const callback of this.listeners[name]||[])callback(event);}
  append(...nodes){for(const node of nodes){node.parentElement=this;this.children.push(node);}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  setAttribute(name,value){this.attributes[name]=String(value);}
  getAttribute(name){return this.attributes[name]??null;}
  removeAttribute(name){delete this.attributes[name];}
  focus(){global.document.activeElement=this;}
}

test("light card renders detail capabilities and sends a selected effect",async()=>{
  const previous=global.document;
  global.document={activeElement:null,createElement:()=>new FakeElement()};
  try{
    const calls=[];
    const card=require("../web/src/light-component.js").createLightCard({
      id:"light.rgbw",name:"Tira RGBW",state:"ON",
      attributes:{color_mode:"rgbw",brightness:180,color:{r:255,g:0,b:0,w:64},white_value:64,color_temp:250,effect:"None",effects:["None","Arcoiris","Pulso"]}
    },async(...args)=>{calls.push(args);return {accepted:true};});
    assert.equal(card.querySelector(".light-white-control").hidden,false);
    assert.equal(card.querySelector(".light-color-temp-control").hidden,false);
    assert.equal(card.querySelector(".light-effect-field").hidden,false);
    const pulse=card.querySelector(".light-effects").children.find(button=>button.dataset.value==="Pulso");
    assert.ok(pulse);
    assert.equal(pulse.textContent,"Pulso","effect options must have visible labels");
    assert.equal(card.querySelector(".light-effects").children.find(button=>button.dataset.value==="None").textContent,"Ninguno");
    pulse.dispatch("click");
    await Promise.resolve();
    require("../web/src/light-component.js").updateLightCard(card,{
      id:"light.rgbw",name:"Tira RGBW",state:"ON",
      attributes:{color_mode:"rgbw",brightness:180,color:{r:255,g:0,b:0,w:64},white_value:64,color_temp:250,effect:"None",effects:["None","Arcoiris","Pulso"]}
    });
    assert.equal(card.querySelector(".climate-selector-current-label").textContent,"Pulso","an unconfirmed effect draft must survive an older SSE state");
    const colorTempInput=card.querySelector(".light-color-temp");
    colorTempInput.value="";
    colorTempInput.dispatch("change");
    assert.notEqual(card._lightDirty,true,"an empty color temperature must not schedule a turn_on command");
    assert.equal(card.querySelector(".light-effects").children.find(button=>button.dataset.value==="Pulso").getAttribute("aria-pressed"),"true");
    assert.equal(calls.length,1);
    assert.equal(calls[0][0],"light.rgbw");
    assert.equal(calls[0][1],"turn_on");
    assert.equal(calls[0][2].get("effect"),"Pulso");
    assert.equal(calls[0][2].get("transition"),"0.3");
    assert.equal(card.querySelector(".climate-selector-current-label").textContent,"Pulso");
    clearTimeout(card._lightDraftTimer);
  }finally{global.document=previous;}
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

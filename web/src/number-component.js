(function(root,factory){
  const range=root?.ESPHomeRangeControl||(typeof require==="function"?require("./range-control.js"):null);
  const numeric=root?.ESPHomeNumericControl||(typeof require==="function"?require("./numeric-control.js"):null);
  const api=factory(range,numeric);
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)Object.assign(root,api);
})(typeof globalThis!=="undefined"?globalThis:this,function(range,numeric){
"use strict";
const num=v=>numeric.toFiniteNumber(v);
function getNumberPresentation(entity){
 const a=entity.attributes||{},value=num(a.value)??num(entity.state),min=num(a.min_value)??num(a.min),max=num(a.max_value)??num(a.max),step=num(a.step);
 const rawMode=a.mode,modeNumber=num(rawMode);
 const mode=rawMode==="box"||modeNumber===1?"box":rawMode==="slider"||modeNumber===2?"slider":"auto";
 return {name:entity.name||entity.objectId||"Número",value,min,max,step:step>0?step:1,unit:typeof a.uom==="string"?a.uom:(typeof a.unit_of_measurement==="string"?a.unit_of_measurement:""),mode,hasRange:min!==null&&max!==null&&max>min};
}
function clampNumber(value,min,max){return numeric.clampNumericValue(value,min,max);}
function buildNumberCommandParams(value,min,max){const raw=num(value),n=raw===null?null:(Number.isFinite(min)&&Number.isFinite(max)?clampNumber(raw,min,max):raw),p=new URLSearchParams();if(n!==null)p.set("value",String(n));return p;}
function formatNumber(value,step){return numeric.formatNumericValue(value,step);}
function createNumberCard(entity,onCommand,api){
 const card=document.createElement("article");card.className="card number-card";card.dataset.entityId=entity.id;
 card.innerHTML='<div class="number-heading"><h3 class="actuator-name"></h3><output class="number-value"></output></div><label class="number-control"><span class="number-control-label">Valor</span><input class="range-slider number-slider" type="range"></label><input class="number-input" type="number">';
 const slider=card.querySelector(".number-slider"),input=card.querySelector(".number-input"),output=card.querySelector(".number-value");
 const paint=()=>numeric.setNumericInputValue(slider,slider.value,{step:Number(slider.step),unit:card._unit,output,formatValue:value=>formatNumber(value,Number(slider.step))+(card._unit?" "+card._unit:"")});
 const send=()=>{
  if(card._timer)clearTimeout(card._timer);
  const value=numeric.readNumericInputValue(card._usesSlider?slider:input);
  const params=buildNumberCommandParams(value,card._hasRange?Number(slider.min):null,card._hasRange?Number(slider.max):null);
  if(params.has("value")){card._draft=Number(params.get("value"));card._draftUntil=Date.now()+3000;if(card._draftTimer)clearTimeout(card._draftTimer);card._draftTimer=setTimeout(()=>{card._draft=null;if(card._lastEntity)updateNumberCard(card,card._lastEntity);},3100);onCommand(entity.id,"set",params);}
 };
 slider.addEventListener("input",paint);slider.addEventListener("change",send);input.addEventListener("change",send);
 updateNumberCard(card,entity);return card;
}
function updateNumberCard(card,entity){
 card._lastEntity=entity;const v=getNumberPresentation(entity);card._unit=v.unit;card.querySelector(".actuator-name").textContent=v.name;
 const slider=card.querySelector(".number-slider"),input=card.querySelector(".number-input"),control=card.querySelector(".number-control"),output=card.querySelector(".number-value");
 card._hasRange=v.hasRange;
 // ESPHome NumberMode: AUTO=0, BOX=1, SLIDER=2. AUTO keeps the
 // previous adaptive behavior; explicit modes take precedence.
 card._usesSlider=v.hasRange&&v.mode!=="box";
 if(v.mode==="slider"&&!v.hasRange)card._usesSlider=false;
 numeric.configureNumericInput(slider,{type:"range",min:v.hasRange?v.min:null,max:v.hasRange?v.max:null,step:v.step,label:"Valor"});
 numeric.configureNumericInput(input,{type:"number",min:v.hasRange?v.min:null,max:v.hasRange?v.max:null,step:v.step,label:"Valor"});
 control.hidden=!card._usesSlider||v.value===null;input.hidden=card._usesSlider;
 slider.disabled=v.value===null;input.disabled=v.value===null;
 let value=v.value;
 if(card._draft!==null&&card._draft!==undefined){
  if(v.value!==null&&Math.abs(v.value-card._draft)<1e-6){card._draft=null;if(card._draftTimer)clearTimeout(card._draftTimer);}
  else if(Date.now()<card._draftUntil)value=card._draft;else card._draft=null;
 }
 if(value===null){numeric.setNumericInputValue(slider,null);numeric.setNumericInputValue(input,null);output.textContent="—";return;}
 const displayedValue=v.hasRange?clampNumber(value,v.min,v.max):value;
 if(card._usesSlider){
  numeric.setNumericInputValue(slider,displayedValue,{step:v.step,unit:v.unit,output,formatValue:number=>formatNumber(number,v.step)+(v.unit?" "+v.unit:"")});
 }else{
  numeric.setNumericInputValue(input,displayedValue,{step:v.step,unit:v.unit});
  output.textContent=formatNumber(displayedValue,v.step)+(v.unit?" "+v.unit:"");
 }
}
return{getNumberPresentation,clampNumber,buildNumberCommandParams,formatNumber,createNumberCard,updateNumberCard};
});

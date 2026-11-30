(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root)Object.assign(root,api);})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const num=v=>v!==undefined&&v!==null&&v!==""&&v!=="NA"&&Number.isFinite(Number(v))?Number(v):null;
function getNumberPresentation(entity){
 const a=entity.attributes||{},value=num(a.value)??num(entity.state),min=num(a.min_value)??num(a.min),max=num(a.max_value)??num(a.max),step=num(a.step);
 return {name:entity.name||entity.objectId||"Número",value,min,max,step:step>0?step:1,unit:typeof a.uom==="string"?a.uom:(typeof a.unit_of_measurement==="string"?a.unit_of_measurement:""),mode:a.mode===1||a.mode==="box"?"box":"slider",hasRange:min!==null&&max!==null&&max>min};
}
function clampNumber(value,min,max){const n=num(value);if(n===null)return null;return Math.min(max,Math.max(min,n));}
function buildNumberCommandParams(value,min,max){const raw=num(value),n=raw===null?null:(Number.isFinite(min)&&Number.isFinite(max)?clampNumber(raw,min,max):raw),p=new URLSearchParams();if(n!==null)p.set("value",String(n));return p;}
function formatNumber(value,step){const decimals=Math.max(0,Math.min(6,(String(step).split(".")[1]||"").length));return Number(value).toFixed(decimals);}
function createNumberCard(entity,onCommand,api){
 const card=document.createElement("article");card.className="card number-card";card.dataset.entityId=entity.id;
 card.innerHTML='<div class="number-heading"><h3 class="actuator-name"></h3><output class="number-value"></output></div><label class="number-control"><span class="number-control-label">Valor</span><input class="range-slider number-slider" type="range"></label><input class="number-input" type="number">';
 const slider=card.querySelector(".number-slider"),input=card.querySelector(".number-input");
 const paint=()=>{const min=Number(slider.min),max=Number(slider.max),v=Number(slider.value);slider.style.setProperty("--range-progress",((v-min)/(max-min)*100)+"%");card.querySelector(".number-value").textContent=formatNumber(v,Number(slider.step))+(card._unit?" "+card._unit:"");};
 const send=()=>{if(card._timer)clearTimeout(card._timer);const value=Number(card._hasRange?slider.value:input.value);const params=buildNumberCommandParams(value,card._hasRange?Number(slider.min):null,card._hasRange?Number(slider.max):null);if(params.has("value")){card._draft=value;card._draftUntil=Date.now()+3000;if(card._draftTimer)clearTimeout(card._draftTimer);card._draftTimer=setTimeout(()=>{card._draft=null;if(card._lastEntity)updateNumberCard(card,card._lastEntity);},3100);onCommand(entity.id,"set",params);}};
 slider.addEventListener("input",()=>{paint();});slider.addEventListener("change",send);input.addEventListener("change",send);
 updateNumberCard(card,entity);return card;
}
function updateNumberCard(card,entity){
 card._lastEntity=entity;const v=getNumberPresentation(entity);card._unit=v.unit;card.querySelector(".actuator-name").textContent=v.name;
 const slider=card.querySelector(".number-slider"),input=card.querySelector(".number-input"),control=card.querySelector(".number-control");
 card._hasRange=v.hasRange;control.hidden=!v.hasRange;input.hidden=v.hasRange;
 if(v.hasRange){slider.min=String(v.min);slider.max=String(v.max);slider.step=String(v.step);input.min=String(v.min);input.max=String(v.max);input.step=String(v.step);}
 let value=v.value;if(card._draft!==null&&card._draft!==undefined){if(Math.abs((v.value??NaN)-card._draft)<1e-6){card._draft=null;if(card._draftTimer)clearTimeout(card._draftTimer);}else if(Date.now()<card._draftUntil)value=card._draft;else card._draft=null;}
 if(value===null){card.querySelector(".number-value").textContent="—";return;}
 if(v.hasRange){if(document.activeElement!==slider||card._draft!==null)slider.value=String(clampNumber(value,v.min,v.max));const decimals=formatNumber(value,v.step);card.querySelector(".number-value").textContent=decimals+(v.unit?" "+v.unit:"");const pct=(Number(slider.value)-v.min)/(v.max-v.min)*100;slider.style.setProperty("--range-progress",pct+"%");}
 else{input.value=String(value);card.querySelector(".number-value").textContent=String(value)+(v.unit?" "+v.unit:"");}
}
return{getNumberPresentation,clampNumber,buildNumberCommandParams,createNumberCard,updateNumberCard};
});
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root)Object.assign(root,api);})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
function getSelectPresentation(entity){const a=entity.attributes||{},options=Array.isArray(a.option)?[...new Set(a.option.filter(x=>typeof x==="string"))]:[];return{name:entity.name||entity.objectId||"Selector",value:typeof a.value==="string"?a.value:(typeof entity.state==="string"?entity.state:""),options};}
function buildSelectCommandParams(option,options){const p=new URLSearchParams();if(typeof option==="string"&&options.includes(option))p.set("option",option);return p;}
function createSelectCard(entity,onCommand,api){
 const card=document.createElement("article");card.className="card select-card";card.dataset.entityId=entity.id;
 card.innerHTML='<div class="select-heading"><h3 class="actuator-name"></h3></div><section class="climate-option-field select-field"><button class="climate-selector-toggle select-toggle" type="button" aria-expanded="false"><span class="climate-field-title">Opción</span><span class="climate-selector-current"><span class="climate-selector-current-icon select-current-icon" aria-hidden="true">☷</span><span class="climate-selector-current-label select-current-value">Seleccionar</span></span><span class="climate-selector-chevron" aria-hidden="true">⌄</span></button><div class="climate-chips select-options" hidden></div></section>';
 const field=card.querySelector(".select-field"),toggle=card.querySelector(".select-toggle"),optionsBox=card.querySelector(".select-options");
 toggle.addEventListener("click",()=>{const open=toggle.getAttribute("aria-expanded")!=="true";toggle.setAttribute("aria-expanded",String(open));optionsBox.hidden=!open;field.classList.toggle("is-open",open);});
 card._choose=option=>{const params=buildSelectCommandParams(option,card._options||[]);if(!params.has("option"))return;card.querySelector(".select-current-value").textContent=option;toggle.setAttribute("aria-expanded","false");optionsBox.hidden=true;field.classList.remove("is-open");for(const button of optionsBox.children)button.setAttribute("aria-pressed",String(button.dataset.option===option));card._draft=option;card._draftUntil=Date.now()+3000;if(card._draftTimer)clearTimeout(card._draftTimer);card._draftTimer=setTimeout(()=>{card._draft=null;if(card._lastEntity)updateSelectCard(card,card._lastEntity);},3100);onCommand(entity.id,"set",params);};
 updateSelectCard(card,entity);return card;
}
function updateSelectCard(card,entity){
 card._lastEntity=entity;const v=getSelectPresentation(entity);card.querySelector(".actuator-name").textContent=v.name;card._options=v.options;
 const current=card._draft&&Date.now()<card._draftUntil?card._draft:v.value;card.querySelector(".select-current-value").textContent=current||"Seleccionar";
 const box=card.querySelector(".select-options"),signature=v.options.join("\u0000");
 if(box.dataset.options!==signature){box.replaceChildren();box.dataset.options=signature;for(const option of v.options){const button=document.createElement("button");button.type="button";button.className="climate-chip select-option";button.dataset.option=option;const icon=document.createElement("span");icon.className="climate-chip-icon";icon.setAttribute("aria-hidden","true");icon.textContent="•";const text=document.createElement("span");text.textContent=option;button.append(icon,text);button.addEventListener("click",()=>card._choose(option));box.append(button);}}
 for(const button of box.children)button.setAttribute("aria-pressed",String(button.dataset.option===current));
 card.hidden=v.options.length===0;
 if(card._draft&&v.value===card._draft){card._draft=null;if(card._draftTimer)clearTimeout(card._draftTimer);}
}
return{getSelectPresentation,buildSelectCommandParams,createSelectCard,updateSelectCard};
});
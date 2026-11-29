(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root)Object.assign(root,api);})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const STATES={LOCKED:"Bloqueada",UNLOCKED:"Desbloqueada",JAMMED:"Atascada",LOCKING:"Bloqueándose",UNLOCKING:"Desbloqueándose",OPENING:"Abriendo",OPEN:"Abierta"};
function getLockPresentation(entity){
 const state=String(entity.state??entity.attributes?.state??"").trim().toUpperCase();
 const busy=["LOCKING","UNLOCKING","OPENING"].includes(state);
 return {name:entity.name||entity.objectId||"Cerradura",state,stateLabel:STATES[state]||"Estado desconocido",locked:state==="LOCKED",unlocked:state==="UNLOCKED",busy,jammed:state==="JAMMED",open:state==="OPEN"};
}
function createLockCard(entity,onCommand){
 const card=document.createElement("article");card.className="card actuator-card lock-card";card.dataset.entityId=entity.id;
 card.innerHTML='<div class="lock-heading"><div class="lock-copy"><span class="lock-icon" aria-hidden="true">▣</span><div><h3 class="actuator-name"></h3><p class="muted lock-state" aria-live="polite"></p></div></div></div><div class="actuator-actions lock-actions"><button class="button secondary lock-lock" type="button">Bloquear</button><button class="button secondary lock-unlock" type="button">Desbloquear</button><button class="button primary lock-open" type="button">Abrir pestillo</button></div>';
 for(const [action,selector,confirmRequired] of [["lock","lock-lock",false],["unlock","lock-unlock",true],["open","lock-open",true]]){
  card.querySelector("."+selector).addEventListener("click",()=>{
   if(confirmRequired&&typeof globalThis.confirm==="function"&&!globalThis.confirm(action==="unlock"?"¿Desbloquear "+(card._lastEntity?.name||"la cerradura")+"?":"¿Abrir el pestillo de "+(card._lastEntity?.name||"la cerradura")+"?"))return;
   onCommand(entity.id,action);
  });
 }
 updateLockCard(card,entity);return card;
}
function updateLockCard(card,entity){
 card._lastEntity=entity;const view=getLockPresentation(entity);
 card.querySelector(".actuator-name").textContent=view.name;card.querySelector(".lock-state").textContent=view.stateLabel;
 card.classList.toggle("lock-locked",view.locked);card.classList.toggle("lock-unlocked",view.unlocked||view.open);
 card.classList.toggle("lock-problem",view.jammed);card.classList.toggle("lock-busy",view.busy);
 card.querySelector(".lock-lock").disabled=view.locked||view.busy;
 card.querySelector(".lock-unlock").disabled=view.unlocked||view.busy;
 card.querySelector(".lock-open").disabled=view.busy;
}
return{getLockPresentation,createLockCard,updateLockCard};
});

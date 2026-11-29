(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root)Object.assign(root,api);})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
function getTextSensorPresentation(entity){
 const attributes=entity.attributes||{},raw=entity.state??attributes.value??attributes.state;
 return {name:entity.name||entity.objectId||"Sensor de texto",value:raw===null||raw===undefined||raw===""?"—":String(raw),description:entity.description||""};
}
function createTextSensorCard(entity){
 const card=document.createElement("article");
 card.className="card sensor-card text-sensor-card";card.dataset.entityId=entity.id;
 card.innerHTML='<span class="card-label"></span><strong class="sensor-value"></strong><span class="sensor-description"></span>';
 updateTextSensorCard(card,entity);return card;
}
function updateTextSensorCard(card,entity){
 const view=getTextSensorPresentation(entity);
 card.querySelector(".card-label").textContent=view.name;
 card.querySelector(".sensor-value").textContent=view.value;
 const description=card.querySelector(".sensor-description");
 description.textContent=view.description;description.hidden=!view.description;
}
return {getTextSensorPresentation,createTextSensorCard,updateTextSensorCard};
});
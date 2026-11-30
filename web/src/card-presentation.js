(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root){root.ESPHomeCardPresentation=api;Object.assign(root,api);}})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
function createCardHeader({title="",className="card-header",titleClass="card-header-title",icon=null,iconClass="card-header-icon"}={}){
 const header=document.createElement("header");header.className=className;
 if(icon!==null&&icon!==""){const slot=document.createElement("span");slot.className=iconClass;slot.dataset.cardHeaderIcon="";slot.setAttribute("aria-hidden","true");slot.textContent=String(icon);header.append(slot);}
 const heading=document.createElement("span");heading.className=titleClass;heading.dataset.cardHeaderTitle="";heading.textContent=title;header.append(heading);return header;
}
function updateCardHeader(root,{title,subtitle,value,unit,titleSelector="[data-card-header-title]",subtitleSelector="[data-card-header-subtitle]",valueSelector="[data-card-header-value]",unitSelector="[data-card-header-unit]"}={}){
 if(!root)return;const set=(selector,next,hideEmpty=false)=>{if(next===undefined)return;const node=root.querySelector(selector);if(!node)return;node.textContent=next===null?"":String(next);if(hideEmpty)node.hidden=next===null||next===undefined||next==="";};
 set(titleSelector,title);set(subtitleSelector,subtitle,true);set(valueSelector,value);set(unitSelector,unit,true);
}
function normalizeEntityStatus(state){if(state===true||state==="active"||state==="on")return"active";if(state===false||state==="inactive"||state==="off")return"inactive";if(state==="moving")return"moving";return"unknown";}
function setEntityStatus(target,state,{label,statusElement=null,activeClass="entity-active",inactiveClass="",movingClass="entity-moving"}={}){
 if(!target)return"unknown";const normalized=normalizeEntityStatus(state);
 if(activeClass)target.classList.toggle(activeClass,normalized==="active");if(inactiveClass)target.classList.toggle(inactiveClass,normalized==="inactive");if(movingClass)target.classList.toggle(movingClass,normalized==="moving");
 target.dataset.entityState=normalized;if(statusElement){if(label!==undefined)statusElement.textContent=String(label);statusElement.setAttribute("role","status");statusElement.setAttribute("aria-label",label===undefined?"Estado: "+normalized:"Estado: "+String(label));}return normalized;
}

function createValuePresentation({titleClass="card-label",valueClass="sensor-value",unitClass="sensor-unit",descriptionClass="sensor-description",includeUnit=true,includeDescription=true}={}){
 const title=document.createElement("span");title.className=titleClass;
 const value=document.createElement("strong");value.className=valueClass;
 const unit=includeUnit?document.createElement("span"):null;if(unit)unit.className=unitClass;
 const description=includeDescription?document.createElement("span"):null;if(description)description.className=descriptionClass;
 return{title,value,unit,description};
}
function updateValuePresentation(parts,{title,value,unit="",description=""}={}){
 if(!parts)return;
 if(title!==undefined)parts.title.textContent=title===null?"":String(title);
 if(value!==undefined)parts.value.textContent=value===null||value===undefined||value===""?"—":String(value);
 if(parts.unit){parts.unit.textContent=unit===null||unit===undefined?"":String(unit);parts.unit.hidden=parts.unit.textContent==="";}
 if(parts.description){parts.description.textContent=description===null||description===undefined?"":String(description);parts.description.hidden=parts.description.textContent==="";}
}
return{createCardHeader,updateCardHeader,createValuePresentation,updateValuePresentation,normalizeEntityStatus,setEntityStatus};
});
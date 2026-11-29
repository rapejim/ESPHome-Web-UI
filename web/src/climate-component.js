(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)Object.assign(root,api);
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const list=value=>Array.isArray(value)?[...new Set(value.filter(item=>typeof item==="string"&&item.length))]:[];
  const number=value=>value!==undefined&&value!==null&&value!=="NA"&&Number.isFinite(Number(value))?Number(value):null;
  const LABELS={OFF:"Apagado",HEAT:"Calor",COOL:"Frío",AUTO:"Automático",HEAT_COOL:"Calor / frío",FAN_ONLY:"Solo ventilador",DRY:"Deshumidificar",ON:"Encendido",LOW:"Bajo",MEDIUM:"Medio",HIGH:"Alto",MIDDLE:"Intermedio",FOCUS:"Dirigido",DIFFUSE:"Difuso",QUIET:"Silencioso",BOTH:"Ambos",VERTICAL:"Vertical",HORIZONTAL:"Horizontal",NONE:"Ninguno",ECO:"Eco",AWAY:"Ausente",BOOST:"Potencia",COMFORT:"Confort",HOME:"Casa",SLEEP:"Sueño",ACTIVITY:"Actividad"};
  const ICONS={OFF:"⏻",HEAT:"☀",COOL:"❄",AUTO:"A",HEAT_COOL:"↔",FAN_ONLY:"✣",DRY:"💧",ON:"⏻",LOW:"Ⅰ",MEDIUM:"Ⅱ",HIGH:"Ⅲ",MIDDLE:"Ⅱ",QUIET:"◌",FOCUS:"➤",DIFFUSE:"✣",BOTH:"↕",VERTICAL:"↕",HORIZONTAL:"↔",NONE:"—",ECO:"♧",AWAY:"⌂",BOOST:"⚡",COMFORT:"♥",HOME:"⌂",SLEEP:"☾",ACTIVITY:"↗"};
  function getClimatePresentation(entity){
    const a=entity.attributes||{},modes=list(a.modes),fanModes=list([...(a.fan_modes||[]),...(a.custom_fan_modes||[])]),swingModes=list(a.swing_modes),presets=list([...(a.presets||[]),...(a.custom_presets||[])]);
    const low=number(a.target_temperature_low),high=number(a.target_temperature_high),target=number(a.target_temperature);
    return {name:entity.name||entity.objectId||"Climatización",mode:typeof a.mode==="string"?a.mode:"OFF",action:typeof a.action==="string"?a.action:"",modes,fanModes,swingModes,presets,fanMode:typeof a.custom_fan_mode==="string"?a.custom_fan_mode:(typeof a.fan_mode==="string"?a.fan_mode:""),swingMode:typeof a.swing_mode==="string"?a.swing_mode:"",preset:typeof a.custom_preset==="string"?a.custom_preset:(typeof a.preset==="string"?a.preset:""),currentTemperature:number(a.current_temperature),currentHumidity:number(a.current_humidity),targetTemperature:target,targetLow:low,targetHigh:high,twoPoint:low!==null&&high!==null,minTemperature:number(a.min_temp),maxTemperature:number(a.max_temp),step:number(a.step)>0?number(a.step):0.5,unit:a.temperature_unit===1?"°F":a.temperature_unit===2?"K":"°C"};
  }
  function buildClimateCommandParams(values={}){const p=new URLSearchParams();for(const k of ["mode","fan_mode","swing_mode","preset"])if(typeof values[k]==="string"&&values[k])p.set(k,values[k]);for(const k of ["target_temperature","target_temperature_low","target_temperature_high"]){const v=number(values[k]);if(v!==null)p.set(k,String(v));}return p;}
  function label(value){return LABELS[value]||String(value).replaceAll("_"," ");}
  function makeChips(container,options,selected,key,send){
    container.hidden=options.length===0;
    const signature=options.join("\\u0000");
    if(container.dataset.options!==signature){
      container.replaceChildren();container.dataset.options=signature;
      for(const value of options){const button=document.createElement("button");button.type="button";button.className="climate-chip";button.dataset.value=value;const icon=document.createElement("span");icon.className="climate-chip-icon";icon.setAttribute("aria-hidden","true");icon.textContent=ICONS[value]||"•";const text=document.createElement("span");text.textContent=label(value);button.append(icon,text);button.addEventListener("click",()=>{for(const sibling of container.children)sibling.setAttribute("aria-pressed",String(sibling===button));send({[key]:value});});container.append(button);}
    }
    for(const button of container.children)button.setAttribute("aria-pressed",String(button.dataset.value===selected));
  }
  function createClimateCard(entity,onCommand){
    const card=document.createElement("article");card.className="card climate-card actuator-card";card.dataset.entityId=entity.id;
    card.innerHTML='<div class="climate-heading"><div><h3 class="actuator-name"></h3><p class="muted climate-status">Cargando capacidades…</p></div><div class="climate-current"></div></div><div class="climate-controls"><section class="climate-option-field climate-mode-field"><span class="climate-field-title">Modo</span><div class="climate-chips climate-modes"></div></section><div class="climate-target"></div><section class="climate-option-field climate-fan-field" hidden><span class="climate-field-title">Ventilador</span><div class="climate-chips climate-fan"></div></section><section class="climate-option-field climate-swing-field" hidden><span class="climate-field-title">Oscilación</span><div class="climate-chips climate-swing"></div></section><section class="climate-option-field climate-preset-field" hidden><span class="climate-field-title">Programa</span><div class="climate-chips climate-preset"></div></section></div>';
    const send=values=>{const targetKeys=Object.keys(values).filter(k=>k.startsWith("target_temperature"));if(targetKeys.length){card._climateDraft=card._climateDraft||{};Object.assign(card._climateDraft,values);if(card._climateDraftTimer)clearTimeout(card._climateDraftTimer);card._climateDraftTimer=setTimeout(()=>{card._climateDraft=null;if(card._lastEntity)updateClimateCard(card,card._lastEntity);},5000);}onCommand(entity.id,"set",buildClimateCommandParams(values));};
    card._sendClimate=send;updateClimateCard(card,entity);return card;
  }
  function addTemperatureSlider(card,target,labelText,key,value,view){
    const wrapper=document.createElement("label");wrapper.className="climate-temperature-control";const head=document.createElement("span");head.className="climate-temperature-heading";const title=document.createElement("span");title.textContent=labelText;const output=document.createElement("output");output.className="climate-temperature-value";head.append(title,output);
    const input=document.createElement("input");input.type="range";input.className="climate-temperature";input.dataset.key=key;input.step=String(view.step);const min=view.minTemperature??Math.max(0,value-10),max=view.maxTemperature??value+10;input.min=String(min);input.max=String(max);input.value=String(Math.min(max,Math.max(min,value)));output.textContent=Number(input.value).toFixed(1)+" "+view.unit;
    const paint=()=>{const pct=(Number(input.value)-min)/(max-min)*100;input.style.setProperty("--range-progress",pct+"%");output.textContent=Number(input.value).toFixed(1)+" "+view.unit;};input.addEventListener("input",()=>{paint();card._climateDraft=card._climateDraft||{};card._climateDraft[key]=Number(input.value);});
    input.addEventListener("change",()=>{const v=Number(input.value);card._sendClimate({[key]:v});});wrapper.append(head,input);target.append(wrapper);paint();
  }
  function updateClimateCard(card,entity){
    card._lastEntity=entity;const v=getClimatePresentation(entity);card.querySelector(".actuator-name").textContent=v.name;
    card.querySelector(".climate-status").textContent=[label(v.mode),label(v.action)].filter(Boolean).join(" · ");
    card.querySelector(".climate-current").textContent=[v.currentTemperature===null?"":v.currentTemperature.toFixed(1)+" "+v.unit,v.currentHumidity===null?"":Math.round(v.currentHumidity)+" %"].filter(Boolean).join(" · ");
    const send=card._sendClimate||(()=>{});
    makeChips(card.querySelector(".climate-modes"),v.modes,v.mode,"mode",send);
    const target=card.querySelector(".climate-target"),signature=v.twoPoint?"two":v.targetTemperature!==null?"single":"none";
    if(target.dataset.type!==signature){target.replaceChildren();target.dataset.type=signature;if(signature!=="none"){if(v.twoPoint){addTemperatureSlider(card,target,"Temperatura mínima","target_temperature_low",v.targetLow,v);addTemperatureSlider(card,target,"Temperatura máxima","target_temperature_high",v.targetHigh,v);}else addTemperatureSlider(card,target,"Temperatura objetivo","target_temperature",v.targetTemperature,v);}}
    const draft=card._climateDraft;for(const input of target.querySelectorAll("input")){const key=input.dataset.key,server=key==="target_temperature"?v.targetTemperature:key==="target_temperature_low"?v.targetLow:v.targetHigh;const pending=draft&&number(draft[key]);if(pending!==null&&pending!==undefined){input.value=String(pending);input.dispatchEvent(new Event("input",{bubbles:false}));if(Math.abs(server-pending)<0.001)delete draft[key];}else if(document.activeElement!==input&&server!==null){input.value=String(server);input.dispatchEvent(new Event("input",{bubbles:false}));}}
    if(draft&&!Object.keys(draft).length){card._climateDraft=null;if(card._climateDraftTimer)clearTimeout(card._climateDraftTimer);}
    makeChips(card.querySelector(".climate-fan"),v.fanModes,v.fanMode,"fan_mode",send);makeChips(card.querySelector(".climate-swing"),v.swingModes,v.swingMode,"swing_mode",send);makeChips(card.querySelector(".climate-preset"),v.presets,v.preset,"preset",send);
    card.querySelector(".climate-mode-field").hidden=!v.modes.length;card.querySelector(".climate-fan-field").hidden=!v.fanModes.length;card.querySelector(".climate-swing-field").hidden=!v.swingModes.length;card.querySelector(".climate-preset-field").hidden=!v.presets.length;card.classList.toggle("climate-active",v.mode!=="OFF");card.classList.toggle("entity-active",v.mode!=="OFF");
  }
  return {getClimatePresentation,buildClimateCommandParams,createClimateCard,updateClimateCard};
});

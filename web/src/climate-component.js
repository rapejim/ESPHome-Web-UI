(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)Object.assign(root,api);
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const list=value=>Array.isArray(value)?[...new Set(value.filter(item=>typeof item==="string"&&item.length))]:[];
  const number=value=>value!==undefined&&value!==null&&!(typeof value==="string"&&value.trim()==="")&&value!=="NA"&&Number.isFinite(Number(value))?Number(value):null;
  const LABELS={OFF:"Apagado",HEAT:"Calor",COOL:"Frío",AUTO:"Automático",HEAT_COOL:"Calor / frío",FAN_ONLY:"Solo ventilador",DRY:"Deshumidificar",ON:"Encendido",LOW:"Bajo",MEDIUM:"Medio",HIGH:"Alto",MIDDLE:"Intermedio",FOCUS:"Dirigido",DIFFUSE:"Difuso",QUIET:"Silencioso",BOTH:"Ambos",VERTICAL:"Vertical",HORIZONTAL:"Horizontal",NONE:"Ninguno",ECO:"Eco",AWAY:"Ausente",BOOST:"Potencia",COMFORT:"Confort",HOME:"Casa",SLEEP:"Sueño",ACTIVITY:"Actividad"};
  const ICONS={OFF:"⏻",HEAT:"☀",COOL:"❄",AUTO:"A",HEAT_COOL:"↔",FAN_ONLY:"✣",DRY:"💧",ON:"⏻",LOW:"Ⅰ",MEDIUM:"Ⅱ",HIGH:"Ⅲ",MIDDLE:"Ⅱ",QUIET:"◌",FOCUS:"➤",DIFFUSE:"✣",BOTH:"↕",VERTICAL:"↕",HORIZONTAL:"↔",NONE:"—",ECO:"♧",AWAY:"⌂",BOOST:"⚡",COMFORT:"♥",HOME:"⌂",SLEEP:"☾",ACTIVITY:"↗"};
  function getClimatePresentation(entity){
    const a=entity.attributes||{},modes=list(a.modes),fanModes=list([...(a.fan_modes||[]),...(a.custom_fan_modes||[])]),swingModes=list(a.swing_modes),presets=list([...(a.presets||[]),...(a.custom_presets||[])]);
    const low=number(a.target_temperature_low),high=number(a.target_temperature_high),target=number(a.target_temperature);
    return {name:entity.name||entity.objectId||"Climatización",mode:typeof a.mode==="string"?a.mode:"OFF",action:typeof a.action==="string"?a.action:"",modes,fanModes,swingModes,presets,fanMode:typeof a.custom_fan_mode==="string"?a.custom_fan_mode:(typeof a.fan_mode==="string"?a.fan_mode:""),swingMode:typeof a.swing_mode==="string"?a.swing_mode:"",preset:typeof a.custom_preset==="string"?a.custom_preset:(typeof a.preset==="string"?a.preset:""),currentTemperature:number(a.current_temperature),currentHumidity:number(a.current_humidity),targetTemperature:target,targetLow:low,targetHigh:high,twoPoint:low!==null&&high!==null,minTemperature:number(a.min_temp),maxTemperature:number(a.max_temp),step:number(a.step)>0?number(a.step):0.5,unit:a.temperature_unit===1?"°F":a.temperature_unit===2?"K":"°C"};
  }
  function buildClimateCommandParams(values={}){const p=new URLSearchParams();for(const k of ["mode","fan_mode","swing_mode","preset"])if(typeof values[k]==="string"&&values[k])p.set(k,values[k]);for(const k of ["target_temperature","target_temperature_low","target_temperature_high"]){const v=number(values[k]);if(v!==null)p.set(k,String(v));}return p;}
  function label(value){return LABELS[value]||String(value).replaceAll("_"," ");}
  function setClimateIcon(element,value){
    element.replaceChildren();
    if(value==="OFF"||value==="ON"){
      const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
      svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");
      const path=document.createElementNS("http://www.w3.org/2000/svg","path");
      path.setAttribute("d","M12 2v10 M6.2 6.2a8 8 0 1 0 11.6 0");
      path.setAttribute("fill","none");path.setAttribute("stroke","currentColor");
      path.setAttribute("stroke-width","2");path.setAttribute("stroke-linecap","round");
      svg.append(path);element.append(svg);return;
    }
    element.textContent=ICONS[value]||"•";
  }
  function makeChips(field,options,selected,key,send){
    const container=field.querySelector(".climate-chips");
    const toggle=field.querySelector(".climate-selector-toggle");
    const current=field.querySelector(".climate-selector-current");
    // Keep the selector resilient if markup is older or partially customized.
    let currentIcon=current.querySelector(".climate-selector-current-icon");
    let currentLabel=current.querySelector(".climate-selector-current-label");
    if(!currentIcon){currentIcon=document.createElement("span");currentIcon.className="climate-selector-current-icon";currentIcon.setAttribute("aria-hidden","true");current.prepend(currentIcon);}
    if(!currentLabel){currentLabel=document.createElement("span");currentLabel.className="climate-selector-current-label";currentLabel.textContent=current.textContent||"Seleccionar";current.append(currentLabel);}
    const setCurrent=value=>{setClimateIcon(currentIcon,value);currentLabel.textContent=label(value);};
    field.hidden=options.length===0;
    const signature=options.join("\\u0000");
    if(container.dataset.options!==signature){
      container.replaceChildren();container.dataset.options=signature;
      for(const value of options){
        const button=document.createElement("button");button.type="button";button.className="climate-chip";button.dataset.value=value;
        const icon=document.createElement("span");icon.className="climate-chip-icon";icon.setAttribute("aria-hidden","true");setClimateIcon(icon,value);
        const text=document.createElement("span");text.textContent=label(value);button.append(icon,text);
        button.addEventListener("click",()=>{
          setCurrent(value);
          for(const sibling of field.parentElement.querySelectorAll(".climate-option-field")){
            const siblingToggle=sibling.querySelector(".climate-selector-toggle");
            const siblingChips=sibling.querySelector(".climate-chips");
            if(siblingToggle){siblingToggle.setAttribute("aria-expanded","false");sibling.classList.remove("is-open");}
            if(siblingChips)siblingChips.hidden=true;
          }
          toggle.setAttribute("aria-expanded","false");field.classList.remove("is-open");container.hidden=true;
          for(const sibling of container.children)sibling.setAttribute("aria-pressed",String(sibling===button));
          send({[key]:value});
        });
        container.append(button);
      }
    }
    if(selected)setCurrent(selected);else{currentIcon.textContent="";currentLabel.textContent="Seleccionar";}
    for(const button of container.children)button.setAttribute("aria-pressed",String(button.dataset.value===selected));
  }
  function createClimateCard(entity,onCommand,api){
    const card=document.createElement("article");card.className="card climate-card actuator-card";card.dataset.entityId=entity.id;
    card.innerHTML='<div class="climate-heading"><div><h3 class="actuator-name"></h3><p class="muted climate-status">Cargando capacidades…</p></div><div class="climate-current"></div></div><div class="climate-controls"><div class="climate-target"></div><section class="climate-option-field climate-mode-field" hidden><button type="button" class="climate-selector-toggle" aria-expanded="false"><span class="climate-field-title">Modo</span><span class="climate-selector-current"><span class="climate-selector-current-icon" aria-hidden="true"></span><span class="climate-selector-current-label">Seleccionar</span></span><span class="climate-selector-chevron" aria-hidden="true">⌄</span></button><div class="climate-chips climate-modes" hidden></div></section><section class="climate-option-field climate-fan-field" hidden><button type="button" class="climate-selector-toggle" aria-expanded="false"><span class="climate-field-title">Ventilador</span><span class="climate-selector-current"><span class="climate-selector-current-icon" aria-hidden="true"></span><span class="climate-selector-current-label">Seleccionar</span></span><span class="climate-selector-chevron" aria-hidden="true">⌄</span></button><div class="climate-chips climate-fan" hidden></div></section><section class="climate-option-field climate-swing-field" hidden><button type="button" class="climate-selector-toggle" aria-expanded="false"><span class="climate-field-title">Oscilación</span><span class="climate-selector-current"><span class="climate-selector-current-icon" aria-hidden="true"></span><span class="climate-selector-current-label">Seleccionar</span></span><span class="climate-selector-chevron" aria-hidden="true">⌄</span></button><div class="climate-chips climate-swing" hidden></div></section><section class="climate-option-field climate-preset-field" hidden><button type="button" class="climate-selector-toggle" aria-expanded="false"><span class="climate-field-title">Programa</span><span class="climate-selector-current"><span class="climate-selector-current-icon" aria-hidden="true"></span><span class="climate-selector-current-label">Seleccionar</span></span><span class="climate-selector-chevron" aria-hidden="true">⌄</span></button><div class="climate-chips climate-preset" hidden></div></section></div>';
    const send=values=>{const targetKeys=Object.keys(values).filter(k=>k.startsWith("target_temperature"));if(targetKeys.length){card._climateDraft=card._climateDraft||{};Object.assign(card._climateDraft,values);if(card._climateDraftTimer)clearTimeout(card._climateDraftTimer);card._climateDraftTimer=setTimeout(()=>{card._climateDraft=null;if(card._lastEntity)updateClimateCard(card,card._lastEntity);},5000);}onCommand(entity.id,"set",buildClimateCommandParams(values));};
    for(const field of card.querySelectorAll(".climate-option-field")){
      const toggle=field.querySelector(".climate-selector-toggle"),chips=field.querySelector(".climate-chips");
      toggle.addEventListener("click",()=>{
        const open=toggle.getAttribute("aria-expanded")!=="true";
        for(const sibling of card.querySelectorAll(".climate-option-field")){
          const siblingToggle=sibling.querySelector(".climate-selector-toggle"),siblingChips=sibling.querySelector(".climate-chips");
          if(siblingToggle){siblingToggle.setAttribute("aria-expanded","false");sibling.classList.remove("is-open");}
          if(siblingChips)siblingChips.hidden=true;
        }
        if(open){toggle.setAttribute("aria-expanded","true");field.classList.add("is-open");chips.hidden=false;}
      });
    }
    card._sendClimate=send;updateClimateCard(card,entity);return card;
  }
  function addTemperatureSlider(card,target,labelText,key,value,view){
    const wrapper=document.createElement("label");wrapper.className="climate-temperature-control";const head=document.createElement("span");head.className="climate-temperature-heading";const title=document.createElement("span");title.textContent=labelText;const output=document.createElement("output");output.className="climate-temperature-value";head.append(title,output);
    const input=document.createElement("input");input.type="range";input.className="range-slider climate-temperature";input.dataset.key=key;input.step=String(view.step);const min=view.minTemperature??Math.max(0,value-10),max=view.maxTemperature??value+10;input.min=String(min);input.max=String(max);input.value=String(Math.min(max,Math.max(min,value)));output.textContent=Number(input.value).toFixed(1)+" "+view.unit;
    const paint=()=>{const pct=(Number(input.value)-min)/(max-min)*100;input.style.setProperty("--range-progress",pct+"%");output.textContent=Number(input.value).toFixed(1)+" "+view.unit;};input.addEventListener("input",()=>{paint();card._climateDraft=card._climateDraft||{};card._climateDraft[key]=Number(input.value);});
    input.addEventListener("change",()=>{const v=Number(input.value);card._sendClimate({[key]:v});});wrapper.append(head,input);target.append(wrapper);paint();
  }
  function updateClimateCard(card,entity){
    card._lastEntity=entity;const v=getClimatePresentation(entity);card.querySelector(".actuator-name").textContent=v.name;
    card.querySelector(".climate-status").textContent=[label(v.mode),label(v.action)].filter(Boolean).join(" · ");
    card.querySelector(".climate-current").textContent=[v.currentTemperature===null?"":v.currentTemperature.toFixed(1)+" "+v.unit,v.currentHumidity===null?"":Math.round(v.currentHumidity)+" %"].filter(Boolean).join(" · ");
    const send=card._sendClimate||(()=>{});
    makeChips(card.querySelector(".climate-mode-field"),v.modes,v.mode,"mode",send);
    const target=card.querySelector(".climate-target"),signature=v.twoPoint?"two":v.targetTemperature!==null?"single":"none";
    if(target.dataset.type!==signature){target.replaceChildren();target.dataset.type=signature;if(signature!=="none"){if(v.twoPoint){addTemperatureSlider(card,target,"Temperatura mínima","target_temperature_low",v.targetLow,v);addTemperatureSlider(card,target,"Temperatura máxima","target_temperature_high",v.targetHigh,v);}else addTemperatureSlider(card,target,"Temperatura objetivo","target_temperature",v.targetTemperature,v);}}
    const draft=card._climateDraft;for(const input of target.querySelectorAll("input")){const key=input.dataset.key,server=key==="target_temperature"?v.targetTemperature:key==="target_temperature_low"?v.targetLow:v.targetHigh;const pending=draft&&number(draft[key]);if(pending!==null&&pending!==undefined){input.value=String(pending);input.dispatchEvent(new Event("input",{bubbles:false}));if(Math.abs(server-pending)<0.001)delete draft[key];}else if(document.activeElement!==input&&server!==null){input.value=String(server);input.dispatchEvent(new Event("input",{bubbles:false}));}}
    if(draft&&!Object.keys(draft).length){card._climateDraft=null;if(card._climateDraftTimer)clearTimeout(card._climateDraftTimer);}
    makeChips(card.querySelector(".climate-fan-field"),v.fanModes,v.fanMode,"fan_mode",send);makeChips(card.querySelector(".climate-swing-field"),v.swingModes,v.swingMode,"swing_mode",send);makeChips(card.querySelector(".climate-preset-field"),v.presets,v.preset,"preset",send);
card.classList.toggle("climate-active",v.mode!=="OFF");card.classList.toggle("entity-active",v.mode!=="OFF");
  }
  return {getClimatePresentation,buildClimateCommandParams,createClimateCard,updateClimateCard};
});

(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)Object.assign(root,api);
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";

  const list=value=>Array.isArray(value)?value.filter(item=>typeof item==="string"&&item.length):[];
  const number=value=>value!==undefined&&value!==null&&value!=="NA"&&Number.isFinite(Number(value))?Number(value):null;
  const LABELS={OFF:"Apagado",HEAT:"Calor",COOL:"Frío",AUTO:"Automático",HEAT_COOL:"Calor / frío",FAN_ONLY:"Solo ventilador",DRY:"Deshumidificar",ON:"Encendido",LOW:"Bajo",MEDIUM:"Medio",HIGH:"Alto",MIDDLE:"Intermedio",FOCUS:"Dirigido",DIFFUSE:"Difuso",QUIET:"Silencioso",BOTH:"Ambos",VERTICAL:"Vertical",HORIZONTAL:"Horizontal",NONE:"Ninguno",ECO:"Eco",AWAY:"Ausente",BOOST:"Potencia",COMFORT:"Confort",HOME:"Casa",SLEEP:"Sueño",ACTIVITY:"Actividad",HEATING:"Calentando",COOLING:"Enfriando",IDLE:"En espera",DRYING:"Deshumidificando",FAN:"Ventilando",DEFROSTING:"Descongelando"};

  function getClimatePresentation(entity){
    const a=entity.attributes||{};
    const modes=list(a.modes),fanModes=[...list(a.fan_modes),...list(a.custom_fan_modes)];
    const swingModes=list(a.swing_modes),presets=[...list(a.presets),...list(a.custom_presets)];
    const low=number(a.target_temperature_low),high=number(a.target_temperature_high);
    const target=number(a.target_temperature);
    const current=number(a.current_temperature),humidity=number(a.current_humidity);
    return {
      name:entity.name||entity.objectId||"Climatización",
      mode:typeof a.mode==="string"?a.mode:"OFF",
      action:typeof a.action==="string"?a.action:"",
      modes,fanModes,swingModes,presets,
      fanMode:typeof a.custom_fan_mode==="string"?a.custom_fan_mode:(typeof a.fan_mode==="string"?a.fan_mode:""),
      swingMode:typeof a.swing_mode==="string"?a.swing_mode:"",
      preset:typeof a.custom_preset==="string"?a.custom_preset:(typeof a.preset==="string"?a.preset:""),
      currentTemperature:current,currentHumidity:humidity,
      targetTemperature:target,targetLow:low,targetHigh:high,
      twoPoint:low!==null&&high!==null,
      minTemperature:number(a.min_temp),maxTemperature:number(a.max_temp),
      step:number(a.step)||0.5,
      unit:a.temperature_unit===1?"°F":a.temperature_unit===2?"K":"°C"
    };
  }

  function buildClimateCommandParams(values={}){
    const params=new URLSearchParams();
    for(const key of ["mode","fan_mode","swing_mode","preset"]){
      if(typeof values[key]==="string"&&values[key])params.set(key,values[key]);
    }
    for(const key of ["target_temperature","target_temperature_low","target_temperature_high"]){
      const value=number(values[key]);
      if(value!==null)params.set(key,String(value));
    }
    return params;
  }

  function createClimateCard(entity,onCommand){
    const card=document.createElement("article");
    card.className="card climate-card actuator-card";
    card.dataset.entityId=entity.id;
    card.innerHTML='<div class="climate-heading"><div><h3 class="actuator-name"></h3><p class="muted climate-status">Cargando capacidades…</p></div><span class="climate-current"></span></div><div class="climate-controls"><label class="climate-field climate-mode-field"><span>Modo</span><select class="climate-mode"></select></label><div class="climate-target"></div><label class="climate-field climate-fan-field" hidden><span>Ventilador</span><select class="climate-fan"></select></label><label class="climate-field climate-swing-field" hidden><span>Oscilación</span><select class="climate-swing"></select></label><label class="climate-field climate-preset-field" hidden><span>Programa</span><select class="climate-preset"></select></label></div>';
    const send=(values)=>onCommand(entity.id,"set",buildClimateCommandParams(values));
    const bindSelect=(selector,key)=>card.querySelector(selector).addEventListener("change",event=>send({[key]:event.target.value}));
    bindSelect(".climate-mode","mode");
    bindSelect(".climate-fan","fan_mode");
    bindSelect(".climate-swing","swing_mode");
    bindSelect(".climate-preset","preset");
    updateClimateCard(card,entity);
    return card;
  }

  function setOptions(select,options,value){
    const signature=options.join("\u0000");
    if(select.dataset.options!==signature){
      select.replaceChildren();
      options.forEach(option=>{const node=document.createElement("option");node.value=option;node.textContent=LABELS[option]||option.replaceAll("_"," ");select.append(node);});
      select.dataset.options=signature;
    }
    if(value&&options.includes(value)&&document.activeElement!==select)select.value=value;
  }

  function updateClimateCard(card,entity){
    card._lastEntity=entity;
    const view=getClimatePresentation(entity);
    card.querySelector(".actuator-name").textContent=view.name;
    const status=[LABELS[view.mode]||view.mode,LABELS[view.action]||view.action].filter(Boolean).join(" · ");
    card.querySelector(".climate-status").textContent=status||"Estado no disponible";
    const current=card.querySelector(".climate-current");
    current.textContent=[view.currentTemperature===null?"":view.currentTemperature.toFixed(1)+" "+view.unit,view.currentHumidity===null?"":Math.round(view.currentHumidity)+" %"].filter(Boolean).join(" · ");
    const modeField=card.querySelector(".climate-mode-field");
    modeField.hidden=view.modes.length===0;
    setOptions(card.querySelector(".climate-mode"),view.modes,view.mode);
    const target=card.querySelector(".climate-target");
    const targetSignature=view.twoPoint?"two":(view.targetTemperature!==null?"single":"none");
    if(target.dataset.type!==targetSignature){
      target.replaceChildren();target.dataset.type=targetSignature;
      const addTemperature=(label,key,value)=>{
        const wrapper=document.createElement("label");wrapper.className="climate-field";
        const title=document.createElement("span");title.textContent=label;
        const input=document.createElement("input");input.type="number";input.className="climate-temperature";input.dataset.key=key;
        input.step=String(view.step);if(view.minTemperature!==null)input.min=String(view.minTemperature);if(view.maxTemperature!==null)input.max=String(view.maxTemperature);
        input.addEventListener("change",()=>{if(!input.checkValidity()){input.reportValidity();return;}const v=number(input.value);if(v!==null)send({[key]:v});});
        wrapper.append(title,input);target.append(wrapper);
      };
      if(view.twoPoint){addTemperature("Temperatura mínima","target_temperature_low",view.targetLow);addTemperature("Temperatura máxima","target_temperature_high",view.targetHigh);}
      else if(view.targetTemperature!==null)addTemperature("Temperatura objetivo","target_temperature",view.targetTemperature);
    }
    target.querySelectorAll("input").forEach(input=>{
      const key=input.dataset.key,value=view[key==="target_temperature"?"targetTemperature":key==="target_temperature_low"?"targetLow":"targetHigh"];
      if(value!==null&&document.activeElement!==input)input.value=String(value);
    });
    const fields=[
      [".climate-fan-field",".climate-fan",view.fanModes,view.fanMode],
      [".climate-swing-field",".climate-swing",view.swingModes,view.swingMode],
      [".climate-preset-field",".climate-preset",view.presets,view.preset]
    ];
    fields.forEach(([wrapper,selector,options,value])=>{
      card.querySelector(wrapper).hidden=options.length===0;
      setOptions(card.querySelector(selector),options,value);
    });
    card.classList.toggle("climate-active",view.mode!=="OFF");
  }

  return {getClimatePresentation,buildClimateCommandParams,createClimateCard,updateClimateCard};
});

import { configureButtonControl } from "./button-control.js";
import { createDropdownSelector } from "./option-control.js";
import { paintRangeControl } from "./range-control.js";

const finite=value=>value!==undefined&&value!==null&&!(typeof value==="string"&&value.trim()==="")&&Number.isFinite(Number(value));
  const numeric=value=>finite(value)?Number(value):null;
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  const channel=value=>{const parsed=numeric(value);return parsed===null?0:clamp(Math.round(parsed),0,255);};
  const list=value=>Array.isArray(value)?[...new Set(value.filter(item=>typeof item==="string"&&item.length))]:[];

  function getLightPresentation(entity){
    const attributes=entity.attributes||{};
    const color=attributes.color&&typeof attributes.color==="object"?attributes.color:null;
    const colorMode=typeof attributes.color_mode==="string"?attributes.color_mode.toLowerCase():"";
    const supportsColor=!!color&&["r","g","b"].every(key=>finite(color[key]))||["rgb","rgbw","rgbct","rgbww"].includes(colorMode);
    const brightnessValue=numeric(attributes.brightness);
    const whiteValue=numeric(attributes.white_value??(colorMode==="rgbww"?undefined:color?.w));
    const colorTempValue=numeric(attributes.color_temp);
    const colorTemp=colorTempValue!==null&&colorTempValue>0?colorTempValue:null;
    const minMireds=numeric(attributes.min_mireds);
    const maxMireds=numeric(attributes.max_mireds);
    const effects=list(attributes.effects);
    const effect=typeof attributes.effect==="string"?attributes.effect:"None";
    const isOn=entity.state==="ON"||entity.state===true;
    return {
      name:entity.name||entity.objectId||"Luz",
      isOn,
      state:isOn?"Encendida":"Apagada",
      colorMode,
      supportsColor,
      supportsBrightness:brightnessValue!==null,
      brightness:brightnessValue!==null?channel(brightnessValue):255,
      color:supportsColor?(color&&["r","g","b"].every(key=>finite(color[key]))?color:{r:255,g:255,b:255}):null,
      supportsWhite:whiteValue!==null||["white","rgbw"].includes(colorMode),
      whiteValue:whiteValue!==null?channel(whiteValue):0,
      supportsColorTemperature:colorTemp!==null||["color_temp","rgbct"].includes(colorMode),
      colorTemp:colorTemp!==null?Math.round(colorTemp):null,
      minMireds:minMireds!==null&&minMireds>0?Math.ceil(minMireds):null,
      maxMireds:maxMireds!==null&&maxMireds>0?Math.floor(maxMireds):null,
      effects,
      effect,
      supportsEffects:effects.length>1
    };
  }

  // Colour temperature: ESPHome speaks mireds, people read kelvin (warm on the left).
  const DEFAULT_KELVIN=[2000,6500];
  const toKelvin=mireds=>Math.round(1e6/mireds);
  const toKelvinMireds=kelvin=>{const value=numeric(kelvin);return value>0?Math.round(1e6/value):null;};
  function getKelvinRange(view){
    let low=view.maxMireds?toKelvin(view.maxMireds):DEFAULT_KELVIN[0];
    let high=view.minMireds?toKelvin(view.minMireds):DEFAULT_KELVIN[1];
    if(view.colorTemp){const k=toKelvin(view.colorTemp);low=Math.min(low,k);high=Math.max(high,k);}
    return [low,high];
  }
  // Approximate RGB of a black body at `kelvin` (Tanner Helland's fit).
  function kelvinToRgb(kelvin){
    const t=clamp(kelvin,1000,40000)/100;
    const r=t<=66?255:329.7*(t-60)**-0.1332;
    const g=t<=66?99.47*Math.log(t)-161.12:288.12*(t-60)**-0.0755;
    const b=t>=66?255:t<=19?0:138.52*Math.log(t-10)-305.04;
    return [r,g,b].map(channel);
  }

  function channelHex(value){
    return channel(value).toString(16).padStart(2,"0");
  }

  function buildLightCommandParams(settings={}){
    const params=new URLSearchParams();
    const transition=numeric(settings.transition??0.3);
    params.set("transition",String(transition===null?0.3:clamp(transition,0,10)));
    if(settings.supportsBrightness&&finite(settings.brightness)){
      params.set("brightness",String(channel(settings.brightness)));
    }
    if(settings.supportsColor){
      const hex=String(settings.color??"").replace(/^#/,"");
      if(/^[0-9a-f]{6}$/i.test(hex)){
        params.set("r",String(Number.parseInt(hex.slice(0,2),16)));
        params.set("g",String(Number.parseInt(hex.slice(2,4),16)));
        params.set("b",String(Number.parseInt(hex.slice(4,6),16)));
      }
    }
    if(settings.supportsWhite&&finite(settings.whiteValue)){
      params.set("white_value",String(channel(settings.whiteValue)));
    }
    if(settings.supportsColorTemperature&&finite(settings.colorTemp)&&Number(settings.colorTemp)>0){
      const min=settings.minMireds!==null&&settings.minMireds!==undefined?Number(settings.minMireds):1;
      const max=settings.maxMireds!==null&&settings.maxMireds!==undefined?Number(settings.maxMireds):65535;
      const value=Math.round(Number(settings.colorTemp));
      if(Number.isFinite(min)&&Number.isFinite(max)&&min>0&&max>=min){
        params.set("color_temp",String(clamp(value,min,max)));
      }
    }
    if(typeof settings.effect==="string"&&settings.effect.length){
      params.set("effect",settings.effect);
    }
    return params;
  }

  function paintColorTemp(card,kelvin,preview=true){
    const input=card.querySelector(".light-color-temp");
    paintRangeControl(input,card.querySelector(".light-color-temp-value"),{value:kelvin,formatValue:value=>`${Math.round(value)} K`});
    if(!preview||!(kelvin>0))return;
    const rgb=kelvinToRgb(kelvin).join(" ");
    card.querySelector(".light-preview").style.backgroundColor=`rgb(${rgb})`;
    card.style.setProperty("--tint",rgb);
  }

  function createLightCard(entity,onCommand){
    const card=document.createElement("article");
    card.className="card light-card actuator-card";
    card.dataset.entityId=entity.id;
    card.innerHTML='<div class="light-heading"><div><h3 class="actuator-name"></h3><p class="muted actuator-state"></p></div><span class="light-preview"></span></div><div class="light-controls"><label class="color-control light-color-control" hidden><span>Color</span><input class="light-color" type="color" value="#ffffff" aria-label="Elegir color"></label><label class="brightness-control" hidden><span>Brillo</span><input class="range-slider light-brightness" type="range" min="0" max="255" step="1" value="255"><output class="brightness-value">100 %</output></label><label class="brightness-control light-white-control" hidden><span>Canal blanco</span><input class="range-slider light-white" type="range" min="0" max="255" step="1" value="0"><output class="white-value">0 %</output></label><label class="light-setting-control light-color-temp-control" hidden><span>Temperatura</span><input class="range-slider light-color-temp" type="range" min="2000" max="6500" step="50" value="2700" aria-label="Temperatura de color en kelvin"><output class="light-color-temp-value">—</output></label><section class="climate-option-field light-effect-field" hidden><button type="button" class="climate-selector-toggle light-effect-toggle" aria-expanded="false"><span class="climate-field-title">Efecto</span><span class="climate-selector-current"><span class="climate-selector-current-label">Ninguno</span></span><span class="climate-selector-chevron" aria-hidden="true">⌄</span></button><div class="climate-chips light-effects" hidden></div></section><label class="light-setting-control light-transition-control"><span>Transición</span><select class="light-transition" aria-label="Duración de transición"><option value="0">Instantánea</option><option value="0.1">0,1 s</option><option value="0.3" selected>0,3 s</option><option value="0.5">0,5 s</option><option value="1">1 s</option><option value="2">2 s</option><option value="5">5 s</option><option value="10">10 s</option></select></label><div class="actuator-actions"><button class="button secondary light-on" type="button">Encender</button><button class="button secondary light-off" type="button">Apagar</button></div></div>';

    const colorInput=card.querySelector(".light-color");
    const brightnessInput=card.querySelector(".light-brightness");
    const whiteInput=card.querySelector(".light-white");
    const colorTempInput=card.querySelector(".light-color-temp");
    const transitionInput=card.querySelector(".light-transition");
    const effectField=card.querySelector(".light-effect-field");
    const effectToggle=card.querySelector(".light-effect-toggle");
    const effectsContainer=card.querySelector(".light-effects");
    const effectCurrent=effectField.querySelector(".climate-selector-current-label");
    const effectSelector=createDropdownSelector({field:effectField,toggle:effectToggle,container:effectsContainer,scope:card});
    card._effectSelector=effectSelector;

    const currentSettings=()=>({
      color:colorInput.value,
      brightness:Number(brightnessInput.value),
      whiteValue:Number(whiteInput.value),
      colorTemp:card.querySelector(".light-color-temp-control").hidden?null:toKelvinMireds(colorTempInput.value),
      transition:Number(transitionInput.value),
      supportsColor:!card.querySelector(".light-color-control").hidden,
      supportsBrightness:!card.querySelector(".brightness-control").hidden,
      supportsWhite:!card.querySelector(".light-white-control").hidden,
      supportsColorTemperature:!card.querySelector(".light-color-temp-control").hidden,
      minMireds:card._lightView?.minMireds??null,
      maxMireds:card._lightView?.maxMireds??null
    });

    const setDraft=(draft)=>{
      if(card._lightDraftTimer)clearTimeout(card._lightDraftTimer);
      card._lightDraft={...draft,expiresAt:Date.now()+4000};
      card._lightDraftTimer=setTimeout(()=>{
        card._lightDraft=null;
        if(card._lastEntity)updateLightCard(card,card._lastEntity);
      },4100);
    };

    const sendSettings=async()=>{
      if(card._lightTimer)clearTimeout(card._lightTimer);
      card._lightTimer=null;
      if(!card._lightDirty)return;
      card._lightDirty=false;
      const settings=currentSettings();
      setDraft(settings);
      await onCommand(entity.id,"turn_on",buildLightCommandParams(settings));
    };

    const scheduleSettings=(delay=100)=>{
      card._lightDirty=true;
      if(card._lightTimer)clearTimeout(card._lightTimer);
      card._lightTimer=setTimeout(()=>{sendSettings();},delay);
    };

    const sendEffect=async(value)=>{
      if(card._lightDirty)await sendSettings();
      const transition=Number(transitionInput.value);
      setDraft({effect:value,transition});
      effectCurrent.textContent=value==="None"?"Ninguno":value;
      await onCommand(entity.id,"turn_on",buildLightCommandParams({effect:value,transition}));
    };
    card._sendLightEffect=sendEffect;

    brightnessInput.addEventListener("input",()=>{
      card.querySelector(".brightness-value").textContent=`${Math.round(Number(brightnessInput.value)/255*100)} %`;
    });
    brightnessInput.addEventListener("change",()=>scheduleSettings(100));
    whiteInput.addEventListener("input",()=>{
      card.querySelector(".white-value").textContent=`${Math.round(Number(whiteInput.value)/255*100)} %`;
    });
    whiteInput.addEventListener("change",()=>scheduleSettings(100));
    colorInput.addEventListener("input",()=>{
      card.querySelector(".light-preview").style.backgroundColor=colorInput.value;
    });
    colorInput.addEventListener("change",()=>scheduleSettings(80));
    colorTempInput.addEventListener("input",()=>paintColorTemp(card,Number(colorTempInput.value),!card._lightView?.supportsColor||card._lightView.colorMode==="color_temperature"));
    colorTempInput.addEventListener("change",()=>{
      const value=numeric(colorTempInput.value);
      if(value===null||value<=0)return;
      scheduleSettings(100);
    });

    configureButtonControl(card.querySelector(".light-on"),{label:"Encender",variant:"secondary",onClick:async()=>{
      if(card._lightDirty)await sendSettings();
      else await onCommand(entity.id,"turn_on",buildLightCommandParams(currentSettings()));
    }});
    configureButtonControl(card.querySelector(".light-off"),{label:"Apagar",variant:"secondary",onClick:async()=>{
      if(card._lightDirty)await sendSettings();
      await onCommand(entity.id,"turn_off",buildLightCommandParams({transition:Number(transitionInput.value)}));
    }});

    effectSelector.update([],null,{buttonClass:"climate-chip",onSelect:sendEffect});
    updateLightCard(card,entity);
    return card;
  }

  function updateLightCard(card,entity){
    card._lastEntity=entity;
    const view=getLightPresentation(entity);
    card._lightView=view;
    card.querySelector(".actuator-name").textContent=view.name;
    card.querySelector(".actuator-state").textContent=view.state;
    configureButtonControl(card.querySelector(".light-on"),{disabled:view.isOn,variant:"secondary"});
    configureButtonControl(card.querySelector(".light-off"),{disabled:!view.isOn,variant:"secondary"});
    card.classList.toggle("entity-active",view.isOn);

    const colorControl=card.querySelector(".light-color-control");
    const brightnessControl=card.querySelector(".brightness-control");
    const whiteControl=card.querySelector(".light-white-control");
    const colorTempControl=card.querySelector(".light-color-temp-control");
    colorControl.hidden=!view.supportsColor;
    brightnessControl.hidden=!view.supportsBrightness;
    whiteControl.hidden=!view.supportsWhite;
    colorTempControl.hidden=!view.supportsColorTemperature;
    card.classList.toggle("has-extra-controls",view.supportsColor||view.supportsBrightness||view.supportsWhite||view.supportsColorTemperature||view.supportsEffects);

    let draft=card._lightDraft;
    if(draft&&Date.now()>=draft.expiresAt){
      card._lightDraft=null;
      draft=null;
    }
    if(draft){
      const colorMatches=!draft.supportsColor||(view.supportsColor&&view.color&&Number(view.color.r)===Number.parseInt(draft.color.slice(1,3),16)&&Number(view.color.g)===Number.parseInt(draft.color.slice(3,5),16)&&Number(view.color.b)===Number.parseInt(draft.color.slice(5,7),16));
      const brightnessMatches=!draft.supportsBrightness||(view.supportsBrightness&&view.brightness===channel(draft.brightness));
      const whiteMatches=!draft.supportsWhite||(view.supportsWhite&&view.whiteValue===channel(draft.whiteValue));
      const colorTempMatches=!draft.supportsColorTemperature||(view.supportsColorTemperature&&(draft.colorTemp===null?view.colorTemp===null:view.colorTemp===Math.round(Number(draft.colorTemp))));
      const effectConfirmed=draft.effect===undefined||view.effect===draft.effect;
      if(colorMatches&&brightnessMatches&&whiteMatches&&colorTempMatches&&effectConfirmed){
        card._lightDraft=null;
        if(card._lightDraftTimer)clearTimeout(card._lightDraftTimer);
        draft=null;
      }
    }

    if(view.supportsColor){
      const hex=draft?.supportsColor?draft.color:`#${channelHex(view.color?.r)}${channelHex(view.color?.g)}${channelHex(view.color?.b)}`;
      const input=card.querySelector(".light-color");
      if(!draft&&document.activeElement!==input)input.value=hex;
      if(draft)input.value=hex;
      card.querySelector(".light-preview").style.backgroundColor=hex;
      // The card tint follows the light color (see --tint in the theme tokens).
      if(/^#[0-9a-f]{6}$/i.test(hex))card.style.setProperty("--tint",[1,3,5].map(index=>parseInt(hex.slice(index,index+2),16)).join(" "));
    }
    if(view.supportsBrightness){
      const brightness=draft?.supportsBrightness?channel(draft.brightness):view.brightness;
      const input=card.querySelector(".light-brightness");
      if(!draft&&document.activeElement!==input)input.value=String(brightness);
      if(draft)input.value=String(brightness);
      card.querySelector(".brightness-value").textContent=`${Math.round(brightness/255*100)} %`;
      input.style.setProperty("--range-progress",(brightness/255*100)+"%");
    }
    if(view.supportsWhite){
      const white=draft?.supportsWhite?channel(draft.whiteValue):view.whiteValue;
      const input=card.querySelector(".light-white");
      if(!draft&&document.activeElement!==input)input.value=String(white);
      if(draft)input.value=String(white);
      card.querySelector(".white-value").textContent=`${Math.round(white/255*100)} %`;
      input.style.setProperty("--range-progress",(white/255*100)+"%");
    }
    if(view.supportsColorTemperature){
      const input=card.querySelector(".light-color-temp");
      const [low,high]=getKelvinRange(view);
      input.min=String(low);
      input.max=String(high);
      const mireds=draft?.supportsColorTemperature?draft.colorTemp:view.colorTemp;
      if(mireds&&(draft||document.activeElement!==input))input.value=String(toKelvin(mireds));
      // The preview and tint follow the white tone unless the light shows a colour.
      paintColorTemp(card,Number(input.value),!view.supportsColor||view.colorMode==="color_temperature");
    }
    const selectedEffect=typeof draft?.effect==="string"?draft.effect:view.effect;
    const effectCurrent=card.querySelector(".climate-selector-current-label");
    effectCurrent.textContent=selectedEffect==="None"?"Ninguno":selectedEffect;
    card._effectSelector.update(view.effects,selectedEffect,{buttonClass:"climate-chip",decorate(button,value){button.textContent=value==="None"?"Ninguno":value;},onSelect:value=>card._sendLightEffect(value)});
  }

  export { getLightPresentation, buildLightCommandParams, createLightCard, updateLightCard, kelvinToRgb, getKelvinRange };

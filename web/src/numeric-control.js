(function(root,factory){
  const range=root?.ESPHomeRangeControl||(typeof require==="function"?require("./range-control.js"):null);
  const api=factory(range);
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.ESPHomeNumericControl=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(range){
  "use strict";
  function toFiniteNumber(value){
    return value!==undefined&&value!==null&&!(typeof value==="string"&&value.trim()==="")&&value!=="NA"&&Number.isFinite(Number(value))?Number(value):null;
  }
  function clampNumericValue(value,min=null,max=null){
    const number=toFiniteNumber(value);if(number===null)return null;
    const low=toFiniteNumber(min),high=toFiniteNumber(max);
    return Math.min(high===null?number:high,Math.max(low===null?number:low,number));
  }
  function getNumericControlConfig({type="number",min=null,max=null,step=1,label="",className="",value=null}={}){
    if(type!=="number"&&type!=="range")throw new TypeError("El tipo de control numérico no es válido.");
    const low=toFiniteNumber(min),high=toFiniteNumber(max),increment=toFiniteNumber(step);
    return {type,min:low,max:high,step:increment!==null&&increment>0?increment:1,label:String(label||""),className:String(className||""),value:toFiniteNumber(value)};
  }
  function formatNumericValue(value,step=1,unit=""){
    const number=toFiniteNumber(value);if(number===null)return "—";
    const increment=toFiniteNumber(step)??1;
    const decimals=Math.max(0,Math.min(6,(String(increment).split(".")[1]||"").length));
    return number.toFixed(decimals)+(unit?" "+String(unit):"");
  }
  function configureNumericInput(input,options={}){
    if(!input)throw new TypeError("Se necesita un elemento input.");
    const config=getNumericControlConfig(options);
    input.type=config.type;
    if(config.className)input.className=config.className;
    for(const [key,value] of [["min",config.min],["max",config.max]]){
      if(value===null)input.removeAttribute(key);else input.setAttribute(key,String(value));
    }
    input.step=String(config.step);
    if(config.label)input.setAttribute("aria-label",config.label);
    if(Object.prototype.hasOwnProperty.call(options,"value"))input.value=config.value===null?"":String(config.value);
    return input;
  }
  function createNumericInput(options={}){
    const input=document.createElement("input");
    return configureNumericInput(input,options);
  }
  function readNumericInputValue(input){return toFiniteNumber(input?.value);}
  function setNumericInputValue(input,value,{preserveFocus=true,output=null,step=1,unit="",formatValue=null}={}){
    if(!input)return null;
    const next=toFiniteNumber(value);
    const focused=preserveFocus&&typeof document!=="undefined"&&document.activeElement===input;
    if(!focused)input.value=next===null?"":String(next);
    const displayed=focused?readNumericInputValue(input):next;
    const formatter=typeof formatValue==="function"?formatValue:number=>formatNumericValue(number,step,unit);
    if(output)output.textContent=formatter(displayed);
    if(input.type==="range"&&displayed!==null&&range?.paintRangeControl){
      range.paintRangeControl(input,null,{formatValue:()=>""});
    }
    return displayed;
  }
  return {toFiniteNumber,clampNumericValue,getNumericControlConfig,formatNumericValue,configureNumericInput,createNumericInput,readNumericInputValue,setNumericInputValue};
});
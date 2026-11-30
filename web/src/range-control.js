(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.ESPHomeRangeControl=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  function getRangeProgress(value,min,max){
    const low=Number(min),high=Number(max),current=Number(value);
    if(!Number.isFinite(low)||!Number.isFinite(high)||!Number.isFinite(current)||high<=low)return 100;
    return Math.max(0,Math.min(100,(current-low)/(high-low)*100));
  }
  function paintRangeControl(input,output,{value=input.value,min=input.min,max=input.max,formatValue=v=>String(v)}={}){
    const current=Number(value),progress=getRangeProgress(current,min,max);
    input.style.setProperty("--range-progress",progress+"%");
    if(output)output.textContent=formatValue(current);
    return progress;
  }
  function setRangeControlValue(input,output,value,{preserveFocus=true,formatValue=v=>String(v)}={}){
    if(!preserveFocus||typeof document==="undefined"||document.activeElement!==input)input.value=String(value);
    paintRangeControl(input,output,{formatValue});
    return input.value;
  }
  return {getRangeProgress,paintRangeControl,setRangeControlValue};
});

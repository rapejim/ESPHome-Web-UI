(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.ESPHomeOptionControl=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  function renderOptionChips(container,options,selected,{buttonClass="option-chip",decorate,onSelect}={}){
    const values=Array.isArray(options)?options:[];
    const signature=values.join("\u0000");
    if(container.dataset.options!==signature){
      container.replaceChildren();
      container.dataset.options=signature;
      for(const value of values){
        const button=document.createElement("button");
        button.type="button";
        button.className=buttonClass;
        button.dataset.value=value;
        if(typeof decorate==="function")decorate(button,value);
        button.addEventListener("click",()=>{if(typeof onSelect==="function")onSelect(value,button);});
        container.append(button);
      }
    }
    for(const button of container.children)button.setAttribute("aria-pressed",String(button.dataset.value===selected));
  }
  return {renderOptionChips};
});

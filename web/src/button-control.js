(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.ESPHomeButtonControl=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";

  const VARIANTS=["primary","secondary","danger"];

  function configureButtonControl(button,options={}){
    if(!button)throw new TypeError("Se necesita un elemento button.");
    if(!button._buttonControlBound){
      button.addEventListener("click",event=>button._buttonControlHandler?.(event));
      button._buttonControlBound=true;
    }
    if(Object.prototype.hasOwnProperty.call(options,"onClick"))button._buttonControlHandler=typeof options.onClick==="function"?options.onClick:null;
    if(options.label!==undefined)button.textContent=String(options.label);
    if(options.disabled!==undefined)button.disabled=!!options.disabled;
    if(options.variant!==undefined){
      const classes=String(button.className||"").split(/\s+/).filter(Boolean).filter(name=>!VARIANTS.includes(name));
      if(!classes.includes("button"))classes.unshift("button");
      if(VARIANTS.includes(options.variant))classes.push(options.variant);
      button.className=[...new Set(classes)].join(" ");
    }
    if(options.ariaLabel!==undefined){
      if(options.ariaLabel===null||options.ariaLabel==="")button.removeAttribute("aria-label");
      else button.setAttribute("aria-label",String(options.ariaLabel));
    }
    if(options.ariaPressed!==undefined)button.setAttribute("aria-pressed",String(!!options.ariaPressed));
    if(options.hidden!==undefined)button.hidden=!!options.hidden;
    if(!button.type)button.type="button";
    return button;
  }

  function createButtonControl(options={}){
    const button=document.createElement("button");
    button.type="button";
    button.className="button";
    return configureButtonControl(button,options);
  }

  return {createButtonControl,configureButtonControl};
});

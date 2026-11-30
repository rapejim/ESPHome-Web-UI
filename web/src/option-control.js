(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.ESPHomeOptionControl=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  let selectorSequence=0;
  function renderOptionChips(container,options,selected,{buttonClass="option-chip",decorate,onSelect}={}){
    const values=Array.isArray(options)?[...new Set(options.filter(value=>typeof value==="string"))]:[];
    const signature=JSON.stringify(values);
    container._optionOnSelect=onSelect;
    if(container.dataset.options!==signature){
      container.replaceChildren();
      container.dataset.options=signature;
      for(const value of values){
        const button=document.createElement("button");
        button.type="button";button.className=buttonClass;button.dataset.value=value;
        button.setAttribute("aria-pressed","false");
        if(typeof decorate==="function")decorate(button,value);
        button.addEventListener("click",()=>container._optionOnSelect?.(value,button));
        container.append(button);
      }
    }
    for(const button of container.children)button.setAttribute("aria-pressed",String(button.dataset.value===selected));
  }
  function createDropdownSelector({field,toggle,container,scope=field,buttonClass="option-chip",decorate,onSelect}={}){
    if(!field||!toggle||!container)throw new TypeError("El selector necesita field, toggle y container.");
    if(!container.id)container.id="esphome-option-list-"+(++selectorSequence);
    toggle.setAttribute("aria-haspopup","true");toggle.setAttribute("aria-controls",container.id);toggle.setAttribute("aria-expanded","false");
    container.setAttribute("role","group");
    let selected=null;
    const close=({restoreFocus=false}={})=>{toggle.setAttribute("aria-expanded","false");container.hidden=true;field.classList.remove("is-open");if(restoreFocus)toggle.focus();};
    const open=({focusSelected=false}={})=>{
      for(const sibling of scope.querySelectorAll(".climate-option-field")){
        if(sibling===field)continue;
        sibling.querySelector(".climate-selector-toggle")?.setAttribute("aria-expanded","false");
        const siblingList=sibling.querySelector(".climate-chips");if(siblingList)siblingList.hidden=true;
        sibling.classList.remove("is-open");
      }
      toggle.setAttribute("aria-expanded","true");container.hidden=false;field.classList.add("is-open");
      const buttons=[...container.children];
      if(buttons.length)(focusSelected?buttons.find(button=>button.dataset.value===selected)||buttons[0]:buttons[0]).focus();
    };
    toggle.addEventListener("click",()=>toggle.getAttribute("aria-expanded")==="true"?close():open());
    toggle.addEventListener("keydown",event=>{
      if(event.key==="ArrowDown"||event.key==="ArrowUp"){event.preventDefault();open({focusSelected:true});}
      else if(event.key==="Escape"&&toggle.getAttribute("aria-expanded")==="true"){event.preventDefault();close();}
    });
    container.addEventListener("keydown",event=>{
      const buttons=[...container.children],index=buttons.indexOf(document.activeElement);
      if(event.key==="Escape"){event.preventDefault();close({restoreFocus:true});return;}
      if(event.key==="Tab"){close();return;}
      if(!buttons.length)return;
      let next=null;
      if(event.key==="ArrowDown")next=(index+1)%buttons.length;
      else if(event.key==="ArrowUp")next=(index-1+buttons.length)%buttons.length;
      else if(event.key==="Home")next=0;
      else if(event.key==="End")next=buttons.length-1;
      if(next!==null){event.preventDefault();buttons[next].focus();}
    });
    const update=(values,nextSelected,config={})=>{
      const normalized=Array.isArray(values)?[...new Set(values.filter(value=>typeof value==="string"))]:[];
      selected=nextSelected;
      renderOptionChips(container,normalized,selected,{buttonClass:config.buttonClass||buttonClass,decorate:config.decorate||decorate,onSelect:(value,button)=>{
        selected=value;for(const item of container.children)item.setAttribute("aria-pressed",String(item===button));
        close({restoreFocus:true});(config.onSelect||onSelect)?.(value,button);
      }});
      field.hidden=normalized.length===0;if(!normalized.length)close();
      return {values:normalized,selected};
    };
    return {update,open,close,isOpen:()=>toggle.getAttribute("aria-expanded")==="true"};
  }
  return {renderOptionChips,createDropdownSelector};
});

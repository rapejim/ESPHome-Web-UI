(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root)Object.assign(root,api);})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
// Theme choice: "auto" follows prefers-color-scheme; "light"/"dark" are kept in
// localStorage. The resolved theme is written to <html data-theme>, which is
// what the CSS tokens read.
const THEME_STORAGE_KEY="esphome-web-ui.theme";
const THEME_CHOICES=["auto","light","dark"];
const THEME_LABELS={auto:"Auto",light:"Claro",dark:"Oscuro"};
const THEME_NAMES={auto:"automático",light:"claro",dark:"oscuro"};
function readThemeChoice(storage){try{const value=storage?.getItem(THEME_STORAGE_KEY);return THEME_CHOICES.includes(value)?value:"auto";}catch{return"auto";}}
function resolveTheme(choice,prefersLight){return choice==="auto"?(prefersLight?"light":"dark"):choice;}
function createThemeController({target,button=null,storage=null,media=null}={}){
 let choice=readThemeChoice(storage);
 const apply=()=>{
  const theme=resolveTheme(choice,!!media?.matches);
  if(target)target.dataset.theme=theme;
  if(button){button.textContent=THEME_LABELS[choice];button.setAttribute("aria-label",`Tema ${THEME_NAMES[choice]}. Cambiar tema`);button.title=`Tema: ${THEME_NAMES[choice]}`;}
  return theme;
 };
 const onMediaChange=()=>{if(choice==="auto")apply();};
 const cycle=()=>{choice=THEME_CHOICES[(THEME_CHOICES.indexOf(choice)+1)%THEME_CHOICES.length];try{choice==="auto"?storage?.removeItem(THEME_STORAGE_KEY):storage?.setItem(THEME_STORAGE_KEY,choice);}catch{}return apply();};
 media?.addEventListener?.("change",onMediaChange);
 button?.addEventListener("click",cycle);
 apply();
 return{get choice(){return choice;},apply,cycle,dispose(){media?.removeEventListener?.("change",onMediaChange);button?.removeEventListener("click",cycle);}};
}
return{THEME_STORAGE_KEY,THEME_CHOICES,readThemeChoice,resolveTheme,createThemeController};
});

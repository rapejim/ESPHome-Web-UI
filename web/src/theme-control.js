(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root)Object.assign(root,api);})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
// Theme choice: "auto" follows prefers-color-scheme; "light"/"dark" are kept in
// localStorage. The resolved theme is written to <html data-theme>, which is
// what the CSS tokens read.
const THEME_STORAGE_KEY="esphome-web-ui.theme";
const THEME_CHOICES=["auto","light","dark"];
const THEME_LABELS={auto:"Auto",light:"Claro",dark:"Oscuro"};
const THEME_NAMES={auto:"automático",light:"claro",dark:"oscuro"};
// Constant markup only: icons are drawn with currentColor so they follow the theme.
const THEME_ICONS={
 auto:'<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>',
 light:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
 dark:'<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.6 6.6 0 0 0 10.5 10.5z"/>'
};
function readThemeChoice(storage){try{const value=storage?.getItem(THEME_STORAGE_KEY);return THEME_CHOICES.includes(value)?value:"auto";}catch{return"auto";}}
function resolveTheme(choice,prefersLight){return choice==="auto"?(prefersLight?"light":"dark"):choice;}
function createThemeController({target,button=null,storage=null,media=null}={}){
 let choice=readThemeChoice(storage);
 const apply=()=>{
  const theme=resolveTheme(choice,!!media?.matches);
  if(target)target.dataset.theme=theme;
  if(button){if(typeof button.innerHTML==="string")button.innerHTML=`<svg class="theme-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${THEME_ICONS[choice]}</svg><span class="theme-label">${THEME_LABELS[choice]}</span>`;else button.textContent=THEME_LABELS[choice];button.setAttribute("aria-label",`Tema ${THEME_NAMES[choice]}. Cambiar tema`);button.title=`Tema: ${THEME_NAMES[choice]}`;}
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

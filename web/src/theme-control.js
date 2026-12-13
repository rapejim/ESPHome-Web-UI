import { h } from "./dom.js";
import { icon } from "./icons.js";

// Theme choice: "auto" follows prefers-color-scheme; "light"/"dark" are kept in
// localStorage. The resolved theme is written to <html data-theme>, which is
// what the CSS tokens read.
const THEME_STORAGE_KEY="esphome-web-ui.theme";
const THEME_CHOICES=["auto","light","dark"];
const THEME_LABELS={auto:"Auto",light:"Claro",dark:"Oscuro"};
const THEME_NAMES={auto:"automático",light:"claro",dark:"oscuro"};
// Icons of the shared set, drawn with currentColor so they follow the theme.
const THEME_ICONS={auto:"theme-light-dark",light:"weather-sunny",dark:"weather-night"};
function readThemeChoice(storage){try{const value=storage?.getItem(THEME_STORAGE_KEY);return THEME_CHOICES.includes(value)?value:"auto";}catch{return"auto";}}
function resolveTheme(choice,prefersLight){return choice==="auto"?(prefersLight?"light":"dark"):choice;}
// onChange(theme) runs after every change, e.g. to update theme-color.
function createThemeController({target,button=null,storage=null,media=null,onChange=null}={}){
 let choice=readThemeChoice(storage);
 const apply=()=>{
  const theme=resolveTheme(choice,!!media?.matches);
  if(target)target.dataset.theme=theme;
  if(button){button.replaceChildren(icon(THEME_ICONS[choice]),h("span",{className:"theme-label"},THEME_LABELS[choice]));button.setAttribute("aria-label",`Tema ${THEME_NAMES[choice]}. Cambiar tema`);button.title=`Tema: ${THEME_NAMES[choice]}`;}
  onChange?.(theme);
  return theme;
 };
 const onMediaChange=()=>{if(choice==="auto")apply();};
 const cycle=()=>{choice=THEME_CHOICES[(THEME_CHOICES.indexOf(choice)+1)%THEME_CHOICES.length];try{choice==="auto"?storage?.removeItem(THEME_STORAGE_KEY):storage?.setItem(THEME_STORAGE_KEY,choice);}catch{}return apply();};
 media?.addEventListener?.("change",onMediaChange);
 button?.addEventListener("click",cycle);
 apply();
 return{get choice(){return choice;},apply,cycle,dispose(){media?.removeEventListener?.("change",onMediaChange);button?.removeEventListener("click",cycle);}};
}
export { THEME_STORAGE_KEY, THEME_CHOICES, readThemeChoice, resolveTheme, createThemeController };

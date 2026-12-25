import * as T from "./i18n/index.js";
const DASHBOARD_CONFIG={deviceName:"",subtitle:"",showUnconfiguredEntities:true,sparklines:true,groups:[
  {id:"readings",title:T.groupReadings,domains:["sensor","binary_sensor","text_sensor","event"],order:10},
  {id:"controls",title:T.groupControls,domains:["switch","button","light","fan","climate","number","select","cover","lock","valve","text","date","time","datetime","update","alarm_control_panel","water_heater"],order:20}],entities:{},sortingGroups:{}};
 // Tile sizes (columns x rows) an entity can be given in the editor.
 const SIZES=["1x1","2x1","2x2","2x3"];
 const clone=value=>JSON.parse(JSON.stringify(value));
 // Bytes the ESP can store (dashboard_storage MAX_CONFIG_SIZE).
 const CONFIG_LIMIT=4096;
 // Entity settings are saved with one-letter keys to fit more entities in the
 // limit; mergeDashboardConfig turns them into the long names used in memory.
 const SHORT={visible:"v",label:"l",description:"d",size:"s",group:"g",order:"o",spark:"p",top:"t"};
 const LONG=Object.fromEntries(Object.entries(SHORT).map(([k,v])=>[v,k]));
 const rename=(object,keys)=>Object.fromEntries(Object.entries(object).map(([k,v])=>[keys[k]||k,v]));
 function mergeDashboardConfig(base,saved){
  if(!saved||typeof saved!=="object"||Array.isArray(saved))return base;
  let groups=base.groups;
  if(Array.isArray(saved.groups))groups=saved.groups.filter(g=>g&&typeof g.id==="string"&&(base.groups.some(x=>x.id===g.id)||(typeof g.title==="string"&&Array.isArray(g.domains))))
   .map(g=>{const original=base.groups.find(x=>x.id===g.id);return {...(original||{}),...g,domains:Array.isArray(g.domains)?g.domains:[...(original?.domains||[])]};})
   .filter(g=>typeof g.title==="string"&&Array.isArray(g.domains));
  const entities=saved.entities&&typeof saved.entities==="object"&&!Array.isArray(saved.entities)?Object.fromEntries(Object.entries(saved.entities).filter(([,v])=>v&&typeof v==="object"&&!Array.isArray(v)).map(([id,v])=>[id,rename(v,LONG)])):{};
  return {...base,deviceName:typeof saved.deviceName==="string"?saved.deviceName:base.deviceName,subtitle:typeof saved.subtitle==="string"?saved.subtitle:base.subtitle,
   showUnconfiguredEntities:typeof saved.showUnconfiguredEntities==="boolean"?saved.showUnconfiguredEntities:base.showUnconfiguredEntities,sparklines:saved.sparklines!==false,groups,entities:{...base.entities,...entities},
   sortingGroups:cleanSortingGroups(saved.sortingGroups)};
 }
 // Bytes a serialized configuration takes in the ESP.
 const configBytes=saved=>new TextEncoder().encode(JSON.stringify(saved)).length;
 // Changes to the ESPHome sorting groups, by group name, and to the fixed
 // groups, by "#" and their id: a title and an order (0-999). Anything else is
 // dropped.
 function cleanSortingGroups(value){
  const result={};
  if(!value||typeof value!=="object"||Array.isArray(value))return result;
  for(const [name,v] of Object.entries(value)){
   if(!v||typeof v!=="object")continue;const item={};
   if(typeof v.title==="string"&&v.title.trim()&&v.title.trim()!==(FIXED_GROUPS.find(g=>"#"+g.id===name)?.title||name))item.title=v.title.trim();
   if(v.order!==null&&v.order!==""&&Number.isFinite(Number(v.order)))item.order=Math.max(0,Math.min(999,Number(v.order)));
   if(Object.keys(item).length)result[name]=item;
  }
  return result;
 }
 // ESPHome sorting groups (web_server version 3). The YAML's sorting_groups
 // reach the page as `sorting_group` events with their weight, and each entity
 // names its group in sorting_group. known maps group names to their weight
 // (undefined when only an entity named it; ESPHome's default weight is 50).
 // A group's weight is its order among all groups (Sensores 10, Controles 20,
 // Configuración 30, Diagnóstico 40...); equal orders sort by title. A title
 // or order saved in the editor wins.
 const SORTING_WEIGHT=50;
 const groupWeight=w=>Number.isFinite(w)?w:SORTING_WEIGHT;
 function sortingGroupList(config,known=new Map()){
  const saved=config.sortingGroups||{};
  return [...known].map(([name,w])=>{
   const custom=saved[name]||{};
   return {id:"sg:"+name,name,title:custom.title||name,order:custom.order??groupWeight(w),weight:groupWeight(w),esphome:true,domains:[]};
  }).sort((a,b)=>a.order-b.order||a.title.localeCompare(b.title,T.LANG));
 }
 // The config with its ESPHome groups resolved (esphomeGroups), as used to
 // place the entities; nothing of it is saved.
 const withSortingGroups=(config,known)=>({...config,esphomeGroups:sortingGroupList(config,known)});
 // Without a saved choice, ESPHome metadata places the entity: entity_category
 // config (1) goes to Configuración, diagnostic (2) to Diagnóstico, sorting_group to a group of
 // that name and sorting_weight sets the order. Saved configuration wins.
 // Like ESPHome's own version 3 page: Sensores, Controles, Configuración,
 // Diagnóstico and then the YAML's groups.
 const CONFIG_GROUP={id:"config",title:T.groupConfig,order:30},DIAGNOSTIC_GROUP={id:"diagnostic",title:T.groupDiagnostic,order:40};
 function metaGroup(a={},esphomeGroups=[]){
  const name=typeof a.sorting_group==="string"&&a.sorting_group.trim();
  if(name)return esphomeGroups.find(g=>g.name===name)||{id:"sg:"+name,name,title:name,order:SORTING_WEIGHT,weight:SORTING_WEIGHT,esphome:true,domains:[]};
  if([1,"config"].includes(a.entity_category))return CONFIG_GROUP;
  if([2,"diagnostic"].includes(a.entity_category))return DIAGNOSTIC_GROUP;
 }
 // Device metrics and buttons shown in the top bar: diagnostic temperature,
 // WiFi signal and uptime sensors, and config or restart buttons (restart,
 // safe mode). `top` in the saved configuration wins.
 function isTopEntity({domain,attributes:a={}}){
  return domain==="sensor"?[2,"diagnostic"].includes(a.entity_category)&&["temperature","signal_strength","duration"].includes(a.device_class)
   :domain==="button"&&([1,"config"].includes(a.entity_category)||a.device_class==="restart");
 }
 // Group of an entity without a saved choice.
 const OTHER={id:"other",title:T.groupOther,order:1000};
 // Groups that are not in `groups`: their title and order can be changed, but
 // not their entities.
 const FIXED_GROUPS=[CONFIG_GROUP,DIAGNOSTIC_GROUP,OTHER];
 const customFixedGroup=(group,config)=>FIXED_GROUPS.includes(group)?{...group,...config.sortingGroups?.["#"+group.id]}:group;
 const defaultGroup=(entity,groups,esphomeGroups)=>metaGroup(entity.attributes,esphomeGroups)||groups.find(g=>g.domains.includes(entity.domain))||OTHER;
 function getDashboardEntityConfig(entity,config=DASHBOARD_CONFIG){
  const custom=config.entities?.[entity.id]||{},compatible=[...config.groups.filter(g=>g.domains.includes(entity.domain)),...config.esphomeGroups||[]],a=entity.attributes;
  const group=compatible.find(g=>g.id===custom.group)||defaultGroup(entity,config.groups,config.esphomeGroups);
  const order=[custom.order,a?.sorting_weight].find(v=>v!==undefined&&v!==null&&v!==""&&Number.isFinite(Number(v)));
  return {visible:custom.visible===undefined?config.showUnconfiguredEntities!==false:custom.visible===true,label:custom.label||entity.name,description:custom.description||"",size:SIZES.includes(custom.size)?custom.size:"",group:customFixedGroup(group,config),order:order===undefined?1000:Number(order),
   spark:config.sparklines!==false&&custom.spark!==false,top:typeof custom.top==="boolean"?custom.top:isTopEntity(entity)};
 }
 function serializeDashboardConfig(config,entityList=[]){
  const saved={};if(config.deviceName)saved.deviceName=config.deviceName;if(config.subtitle)saved.subtitle=config.subtitle;
  if(config.showUnconfiguredEntities!==true)saved.showUnconfiguredEntities=config.showUnconfiguredEntities;
  if(config.sparklines===false)saved.sparklines=false;
  const defaults=new Map(DASHBOARD_CONFIG.groups.map(g=>[g.id,g]));
  const groupDiff=config.groups.length!==DASHBOARD_CONFIG.groups.length||config.groups.some(g=>{const d=defaults.get(g.id);return !d||g.title!==d.title||JSON.stringify(g.domains)!==JSON.stringify(d.domains)||g.order!==d.order;});
  if(groupDiff)saved.groups=config.groups.map(g=>{const d=defaults.get(g.id);if(!d)return clone(g);const item={id:g.id};if(g.title!==d.title)item.title=g.title;if(JSON.stringify(g.domains)!==JSON.stringify(d.domains))item.domains=clone(g.domains);if(g.order!==d.order)item.order=g.order;return item;});
  const byId=new Map(entityList.map(e=>[e.id,e])),entities={};
  for(const [id,c] of Object.entries(config.entities||{})){const e=byId.get(id),d={};
   if(c.visible!==undefined&&c.visible!==(config.showUnconfiguredEntities!==false))d.visible=c.visible;
   if(c.label&&(!e||c.label!==e.name))d.label=c.label;if(c.description)d.description=c.description;if(SIZES.includes(c.size))d.size=c.size;
   if(c.group&&(!e||c.group!==defaultGroup(e,config.groups,config.esphomeGroups).id))d.group=c.group;
   if(c.order!==undefined&&c.order!==1000)d.order=c.order;if(c.spark===false)d.spark=false;
   if(typeof c.top==="boolean"&&(!e||c.top!==isTopEntity(e)))d.top=c.top;if(Object.keys(d).length)entities[id]=rename(d,SHORT);
  }
  if(Object.keys(entities).length)saved.entities=entities;
  const sortingGroups=cleanSortingGroups(config.sortingGroups);if(Object.keys(sortingGroups).length)saved.sortingGroups=sortingGroups;
  return saved;
 }
 export { DASHBOARD_CONFIG, CONFIG_LIMIT, FIXED_GROUPS, SIZES, configBytes, defaultGroup, metaGroup, isTopEntity, mergeDashboardConfig, getDashboardEntityConfig, serializeDashboardConfig, sortingGroupList, withSortingGroups };

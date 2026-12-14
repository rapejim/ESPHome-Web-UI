import * as T from "./i18n/index.js";
const DASHBOARD_CONFIG={deviceName:"",subtitle:"",showUnconfiguredEntities:true,sparklines:true,groups:[
  {id:"readings",title:T.groupReadings,domains:["sensor","text_sensor","event"],order:10},
  {id:"binary",title:T.groupBinary,domains:["binary_sensor"],order:20},
  {id:"controls",title:T.groupControls,domains:["switch","button","light","fan","climate","number","select","cover","lock","valve","text","date","time","datetime","update","alarm_control_panel","water_heater"],order:30}],entities:{}};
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
   showUnconfiguredEntities:typeof saved.showUnconfiguredEntities==="boolean"?saved.showUnconfiguredEntities:base.showUnconfiguredEntities,sparklines:saved.sparklines!==false,groups,entities:{...base.entities,...entities}};
 }
 // Without a saved choice, ESPHome metadata places the entity: entity_category
 // config/diagnostic (1/2) goes to a system group, sorting_group to a group of
 // that name and sorting_weight sets the order. Saved configuration wins.
 const SYSTEM_GROUP={id:"system",title:T.groupSystem,order:900};
 function metaGroup(a={}){
  if(typeof a.sorting_group==="string"&&a.sorting_group.trim())return {id:"sg:"+a.sorting_group.trim(),title:a.sorting_group.trim(),order:500};
  if([1,2,"config","diagnostic"].includes(a.entity_category))return SYSTEM_GROUP;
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
 const defaultGroup=(entity,groups)=>metaGroup(entity.attributes)||groups.find(g=>g.domains.includes(entity.domain))||OTHER;
 function getDashboardEntityConfig(entity,config=DASHBOARD_CONFIG){
  const custom=config.entities?.[entity.id]||{},compatible=config.groups.filter(g=>g.domains.includes(entity.domain)),a=entity.attributes;
  const group=compatible.find(g=>g.id===custom.group)||defaultGroup(entity,config.groups);
  const order=[custom.order,a?.sorting_weight].find(v=>v!==undefined&&v!==null&&v!==""&&Number.isFinite(Number(v)));
  return {visible:custom.visible===undefined?config.showUnconfiguredEntities!==false:custom.visible===true,label:custom.label||entity.name,description:custom.description||"",size:SIZES.includes(custom.size)?custom.size:"",group,order:order===undefined?1000:Number(order),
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
   if(c.group&&(!e||c.group!==defaultGroup(e,config.groups).id))d.group=c.group;
   if(c.order!==undefined&&c.order!==1000)d.order=c.order;if(c.spark===false)d.spark=false;
   if(typeof c.top==="boolean"&&(!e||c.top!==isTopEntity(e)))d.top=c.top;if(Object.keys(d).length)entities[id]=rename(d,SHORT);
  }
  if(Object.keys(entities).length)saved.entities=entities;return saved;
 }
 export { DASHBOARD_CONFIG, CONFIG_LIMIT, SIZES, defaultGroup, metaGroup, isTopEntity, mergeDashboardConfig, getDashboardEntityConfig, serializeDashboardConfig };

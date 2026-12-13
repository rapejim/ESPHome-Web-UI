const test = require("node:test");
const assert = require("node:assert/strict");
const { DASHBOARD_CONFIG, mergeDashboardConfig, getDashboardEntityConfig, serializeDashboardConfig } = require("../web/src/dashboard-config");

test("uses the domain's default group and displays unconfigured entities", () => {
  const result = getDashboardEntityConfig({id:"sensor/Temp",domain:"sensor",name:"Temp"});
  assert.equal(result.visible,true);
  assert.equal(result.group.id,"readings");
  assert.equal(result.label,"Temp");
});

test("supports explicit entity visibility, labels, descriptions, groups and order", () => {
  const config = {
    showUnconfiguredEntities:false,
    groups:[{id:"room",title:"Habitación",domains:["sensor"],layout:"sensors",order:1}],
    entities:{"sensor/Temp":{visible:true,label:"Temperatura",description:"Sonda exterior",group:"room",order:5}}
  };
  const result = getDashboardEntityConfig({id:"sensor/Temp",domain:"sensor",name:"Temp"},config);
  assert.equal(result.visible,true);
  assert.equal(result.label,"Temperatura");
  assert.equal(result.description,"Sonda exterior");
  assert.equal(result.group.id,"room");
  assert.equal(result.order,5);
  assert.equal(getDashboardEntityConfig({id:"sensor/Other",domain:"sensor",name:"Other"},config).visible,false);
});

test("saved configuration overrides defaults without mutating them", () => {
  const saved={groups:[{id:"custom",title:"Personalizado",domains:["sensor"],layout:"sensors",order:1}],entities:{"sensor/Temp":{visible:true}}};
  const merged=mergeDashboardConfig(DASHBOARD_CONFIG,saved);
  assert.equal(merged.groups[0].id,"custom");
  assert.equal(merged.entities["sensor/Temp"].visible,true);
  assert.equal(DASHBOARD_CONFIG.groups[0].id,"readings");
});

test("supports hiding a default entity", () => {
  const config = {...DASHBOARD_CONFIG,entities:{"light/Accent":{visible:false}}};
  assert.equal(getDashboardEntityConfig({id:"light/Accent",domain:"light",name:"Accent"},config).visible,false);
});

test("ignores malformed saved group and entity entries", () => {
  const merged=mergeDashboardConfig(DASHBOARD_CONFIG,{groups:[null,{id:"ok",title:"Válido",domains:["sensor"]}],entities:{"sensor/Bad":null,"sensor/Good":{visible:false}}});
  assert.equal(merged.groups.length,1);
  assert.equal(merged.groups[0].id,"ok");
  assert.equal(merged.entities["sensor/Bad"],undefined);
  assert.equal(merged.entities["sensor/Good"].visible,false);
});

test("an empty saved configuration restores firmware defaults", () => {
  const merged=mergeDashboardConfig(DASHBOARD_CONFIG,{});
  assert.deepEqual(merged.groups,DASHBOARD_CONFIG.groups);
  assert.equal(merged.deviceName,"");
  assert.equal(merged.subtitle,"");
  assert.equal(merged.showUnconfiguredEntities,true);
  assert.deepEqual(merged.entities,{});
});

test("rejects entity groups that do not support their domain",()=>{const config=mergeDashboardConfig(DASHBOARD_CONFIG,{groups:[{id:"readings",title:"Estado ambiental",domains:["sensor"]},{id:"controls",title:"Controles",domains:["switch","button","light"]},{id:"new",title:"Nuevo grupo",domains:["switch","light"]}],entities:{"switch/Demo":{group:"readings"}}});assert.equal(getDashboardEntityConfig({id:"switch/Demo",domain:"switch",name:"Demo"},config).group.id,"controls");});
test("serializes an unchanged dashboard as an empty object",()=>{assert.deepEqual(serializeDashboardConfig(DASHBOARD_CONFIG,[]),{});});
test("serializes only changed default-group fields",()=>{const groups=DASHBOARD_CONFIG.groups.map(g=>({...g,domains:[...g.domains]}));groups[2].title="Iluminación";const saved=serializeDashboardConfig({...DASHBOARD_CONFIG,groups},[]);assert.deepEqual(saved.groups,[{id:"readings"},{id:"binary"},{id:"controls",title:"Iluminación"}]);assert.equal(mergeDashboardConfig(DASHBOARD_CONFIG,saved).groups[0].title,"Estado ambiental");});

test("routes only domains without a component to Otras entidades",()=>{
  for(const domain of ["custom_domain","future_domain"]){
    const entity={id:domain+"/Demo",domain,name:"Demo"};
    const result=getDashboardEntityConfig(entity,DASHBOARD_CONFIG);
    assert.equal(result.visible,true);assert.equal(result.group.id,"other");assert.equal(result.group.title,"Otras entidades");
  }
  assert.equal(getDashboardEntityConfig({id:"number/Setpoint",domain:"number",name:"Setpoint"},DASHBOARD_CONFIG).group.id,"controls");
  assert.equal(getDashboardEntityConfig({id:"select/Mode",domain:"select",name:"Mode"},DASHBOARD_CONFIG).group.id,"controls");
  assert.equal(getDashboardEntityConfig({id:"cover/Blind",domain:"cover",name:"Blind"},DASHBOARD_CONFIG).group.id,"controls");
  assert.equal(getDashboardEntityConfig({id:"text_sensor/Status",domain:"text_sensor",name:"Status"},DASHBOARD_CONFIG).group.id,"readings");
});
test("routes number and select to a custom compatible group when removed from controls",()=>{
  const groups=DASHBOARD_CONFIG.groups.map(group=>group.id==="controls"?{...group,domains:group.domains.filter(domain=>!["number","select"].includes(domain))}:group);
  groups.push({id:"numeric",title:"Valores",domains:["number","select"],layout:"controls",order:40});
  const config=mergeDashboardConfig(DASHBOARD_CONFIG,{groups});
  assert.equal(getDashboardEntityConfig({id:"number/Setpoint",domain:"number",name:"Setpoint"},config).group.id,"numeric");
  assert.equal(getDashboardEntityConfig({id:"select/Mode",domain:"select",name:"Mode"},config).group.id,"numeric");
});

test("routes text sensors to a compatible custom readings group",()=>{
 const groups=DASHBOARD_CONFIG.groups.map(group=>group.id==="readings"?{...group,domains:group.domains.filter(domain=>domain!=="text_sensor")}:group);
 groups.push({id:"messages",title:"Mensajes",domains:["text_sensor"],layout:"sensors",order:40});
 const config=mergeDashboardConfig(DASHBOARD_CONFIG,{groups});
 assert.equal(getDashboardEntityConfig({id:"text_sensor/Status",domain:"text_sensor",name:"Status"},config).group.id,"messages");
});

test("an entity tile size chosen in the editor is kept and invalid sizes are ignored",()=>{
 const {getDashboardEntityConfig,serializeDashboardConfig,mergeDashboardConfig,DASHBOARD_CONFIG,SIZES}=require("../web/src/dashboard-config.js");
 assert.deepEqual(SIZES,["1x1","2x1","2x2","2x3"]);
 const entity={id:"light/Luz",domain:"light",name:"Luz"};
 const config=mergeDashboardConfig(DASHBOARD_CONFIG,{entities:{"light/Luz":{size:"2x2"},"sensor/T":{size:"9x9"}}});
 assert.equal(getDashboardEntityConfig(entity,config).size,"2x2");
 assert.equal(getDashboardEntityConfig({id:"sensor/T",domain:"sensor",name:"T"},config).size,"");
 assert.equal(getDashboardEntityConfig({id:"light/Otra",domain:"light",name:"Otra"},config).size,"");
 const saved=serializeDashboardConfig(config,[entity,{id:"sensor/T",domain:"sensor",name:"T"}]);
 assert.deepEqual(saved.entities,{"light/Luz":{s:"2x2"}});
});

test("entity settings are saved with one-letter keys and both formats are read",()=>{
 const {getDashboardEntityConfig,serializeDashboardConfig,mergeDashboardConfig,DASHBOARD_CONFIG,CONFIG_LIMIT}=require("../web/src/dashboard-config.js");
 assert.equal(CONFIG_LIMIT,4096);
 // Diagnostic: its default group is Sistema, so choosing Estado ambiental is saved.
 const entity={id:"sensor/T",domain:"sensor",name:"T",attributes:{entity_category:2}};
 const long={visible:false,label:"Temp",description:"Salón",size:"2x1",group:"readings",order:5,spark:false,top:true};
 const short={v:false,l:"Temp",d:"Salón",s:"2x1",g:"readings",o:5,p:false,t:true};
 const saved=serializeDashboardConfig(mergeDashboardConfig(DASHBOARD_CONFIG,{entities:{"sensor/T":long}}),[entity]);
 assert.deepEqual(saved.entities,{"sensor/T":short});
 for(const stored of [long,short]){
  const c=getDashboardEntityConfig(entity,mergeDashboardConfig(DASHBOARD_CONFIG,{sparklines:true,entities:{"sensor/T":stored}}));
  assert.deepEqual({visible:c.visible,label:c.label,description:c.description,size:c.size,group:c.group.id,order:c.order,spark:c.spark,top:c.top},long);
 }
 // A configuration saved by an older version round-trips into the compact format.
 assert.deepEqual(serializeDashboardConfig(mergeDashboardConfig(DASHBOARD_CONFIG,saved),[entity]),saved);
});

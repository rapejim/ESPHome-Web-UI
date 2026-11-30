"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const presentation=require("../web/src/card-presentation.js");
const {getSensorPresentation}=require("../web/src/sensor-component.js");
const {getTextSensorPresentation}=require("../web/src/text-sensor-component.js");
const {getBinarySensorPresentation}=require("../web/src/binary-sensor-component.js");
class FakeNode{constructor(tag){this.tagName=tag;this.className="";this.textContent="";this.hidden=false;this.attributes={};}setAttribute(name,value){this.attributes[name]=String(value);}}
test("shared value presentation creates optional metadata slots",()=>{
 const previous=global.document;global.document={createElement:tag=>new FakeNode(tag)};
 try{const parts=presentation.createValuePresentation();assert.equal(parts.title.className,"card-label");assert.equal(parts.value.className,"sensor-value");assert.ok(parts.unit);assert.ok(parts.description);const textParts=presentation.createValuePresentation({includeUnit:false});assert.equal(textParts.unit,null);assert.ok(textParts.description);}finally{global.document=previous;}
});
test("shared value presentation hides missing metadata and preserves long or untrusted text",()=>{
 const previous=global.document;global.document={createElement:tag=>new FakeNode(tag)};
 try{const parts=presentation.createValuePresentation();const longValue="Estado ".repeat(80);presentation.updateValuePresentation(parts,{title:"Estado",value:longValue,unit:"",description:""});assert.equal(parts.value.textContent,longValue);assert.equal(parts.unit.hidden,true);assert.equal(parts.description.hidden,true);presentation.updateValuePresentation(parts,{title:"Estado",value:"<img src=x>",unit:"°C",description:"Dato recibido"});assert.equal(parts.value.textContent,"<img src=x>");assert.equal(parts.unit.textContent,"°C");assert.equal(parts.unit.hidden,false);assert.equal(parts.description.textContent,"Dato recibido");assert.equal(parts.description.hidden,false);}finally{global.document=previous;}
});
test("numeric, text and binary sensor view models retain their domain semantics",()=>{
 assert.deepEqual(getSensorPresentation({name:"Temperatura",state:21.5,attributes:{unit_of_measurement:"°C"}}),{name:"Temperatura",value:"21.5",unit:"°C",description:""});
 assert.deepEqual(getTextSensorPresentation({name:"Estado",state:"Conectado"}),{name:"Estado",value:"Conectado",description:""});
 assert.equal(getBinarySensorPresentation({state:"OFF",attributes:{device_class:"door"}}).value,"Inactivo");
 assert.equal(getBinarySensorPresentation({state:"unavailable"}).value,"Desconocido");
});

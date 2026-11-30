"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {getTextSensorPresentation}=require("../web/src/text-sensor-component.js");

test("text sensor presents its string state without a numeric unit",()=>{
 const view=getTextSensorPresentation({id:"text_sensor/Status",name:"Estado",state:"Conectado",attributes:{value:"Conectado"}});
 assert.deepEqual(view,{title:"Estado",value:"Conectado",description:""});
});
test("text sensor falls back to the value attribute and handles empty states safely",()=>{
 assert.equal(getTextSensorPresentation({attributes:{value:"Listo"}}).value,"Listo");
 assert.equal(getTextSensorPresentation({state:""}).value,"—");
 assert.equal(getTextSensorPresentation({state:null,attributes:{value:null}}).value,"—");
});
test("text sensor values are converted to text and custom descriptions are retained",()=>{
 const view=getTextSensorPresentation({objectId:"rssi",state:-62,description:"Intensidad de señal"});
 assert.equal(view.title,"rssi");assert.equal(view.value,"-62");assert.equal(view.description,"Intensidad de señal");
});

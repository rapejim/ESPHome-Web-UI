"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {getLockPresentation}=require("../web/src/lock-component.js");
test("lock maps standard ESPHome states to readable labels",()=>{
 const cases={LOCKED:"Bloqueada",UNLOCKED:"Desbloqueada",JAMMED:"Atascada",LOCKING:"Bloqueándose",UNLOCKING:"Desbloqueándose",OPENING:"Abriendo",OPEN:"Abierta"};
 for(const [state,label] of Object.entries(cases)){const v=getLockPresentation({state});assert.equal(v.stateLabel,label);}
});
test("lock detects busy, locked, unlocked and jammed states",()=>{
 assert.equal(getLockPresentation({state:"LOCKING"}).busy,true);
 assert.equal(getLockPresentation({state:"LOCKED"}).locked,true);
 assert.equal(getLockPresentation({state:"UNLOCKED"}).unlocked,true);
 assert.equal(getLockPresentation({state:"JAMMED"}).jammed,true);
});
test("lock falls back to attributes state and entity name",()=>{
 const v=getLockPresentation({name:"Puerta",attributes:{state:"OPENING"}});
 assert.equal(v.name,"Puerta");assert.equal(v.state,"OPENING");assert.equal(v.busy,true);
});
test("unknown lock states remain visible without assuming locked or unlocked",()=>{
 const v=getLockPresentation({state:"UNKNOWN"});
 assert.equal(v.stateLabel,"Estado desconocido");assert.equal(v.locked,false);assert.equal(v.unlocked,false);
});

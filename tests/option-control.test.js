"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {renderOptionChips}=require("../web/src/option-control.js");

class FakeButton{
  constructor(){this.dataset={};this.attributes={};this.children=[];this.listeners={};}
  setAttribute(name,value){this.attributes[name]=value;}
  addEventListener(name,callback){this.listeners[name]=callback;}
  append(...items){this.children.push(...items);}
  click(){this.listeners.click?.();}
}
class FakeContainer{
  constructor(){this.dataset={};this.children=[];}
  replaceChildren(){this.children=[];}
  append(button){this.children.push(button);}
}
test("option chips are created once and expose the selected value accessibly",()=>{
  const previous=global.document;
  global.document={createElement:()=>new FakeButton()};
  try{
    const container=new FakeContainer();
    renderOptionChips(container,["OFF","HEAT"],"HEAT",{buttonClass:"climate-chip"});
    assert.equal(container.children.length,2);
    assert.equal(container.children[0].className,"climate-chip");
    assert.equal(container.children[0].attributes["aria-pressed"],"false");
    assert.equal(container.children[1].attributes["aria-pressed"],"true");
    const original=container.children[0];
    renderOptionChips(container,["OFF","HEAT"],"OFF",{buttonClass:"climate-chip"});
    assert.equal(container.children[0],original);
    assert.equal(container.children[0].attributes["aria-pressed"],"true");
  }finally{global.document=previous;}
});
test("option chip selection delegates the chosen value",()=>{
  const previous=global.document;
  global.document={createElement:()=>new FakeButton()};
  try{
    const container=new FakeContainer();let chosen=null;
    renderOptionChips(container,["A","B"],"A",{onSelect:value=>{chosen=value;}});
    container.children[1].click();
    assert.equal(chosen,"B");
  }finally{global.document=previous;}
});

test("option chip listeners use the latest callback without recreating nodes",()=>{
  const previous=global.document;global.document={createElement:()=>new FakeButton()};
  try{
    const container=new FakeContainer();let chosen=null;
    renderOptionChips(container,["A","B"],"A",{onSelect:value=>{chosen="old:"+value;}});
    const original=container.children[1];
    renderOptionChips(container,["A","B"],"A",{onSelect:value=>{chosen="new:"+value;}});
    container.children[1].click();assert.equal(container.children[1],original);assert.equal(chosen,"new:B");
  }finally{global.document=previous;}
});

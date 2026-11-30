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
  getAttribute(name){return this.attributes[name]??null;}
  focus(){global.document.activeElement=this;}
}
class FakeContainer{
  constructor(){this.dataset={};this.children=[];this.attributes={};this.listeners={};}
  replaceChildren(){this.children=[];}
  append(button){this.children.push(button);}
  setAttribute(name,value){this.attributes[name]=String(value);}
  addEventListener(name,callback){this.listeners[name]=callback;}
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

test("dropdown selector restores focus after selection and closes on Tab",()=>{
  const previous=global.document;
  global.document={activeElement:null,createElement:()=>new FakeButton()};
  try{
    const field={hidden:false,classList:{add(){},remove(){}},querySelector(){return null;}};
    const toggle=new FakeButton();
    const container=new FakeContainer();container.hidden=true;container.id="options";
    const scope={querySelectorAll:()=>[]};
    const selector=require("../web/src/option-control.js").createDropdownSelector({field,toggle,container,scope});
    let selected=null;
    selector.update(["one","two"],"one",{onSelect:value=>{selected=value;}});
    selector.open({focusSelected:true});
    assert.equal(global.document.activeElement,container.children[0]);
    container.children[1].click();
    assert.equal(selected,"two");
    assert.equal(toggle.getAttribute("aria-expanded"),"false");
    assert.equal(container.hidden,true);
    assert.equal(global.document.activeElement,toggle);
    selector.open();
    container.listeners.keydown({key:"Tab",preventDefault(){}});
    assert.equal(toggle.getAttribute("aria-expanded"),"false");
    assert.equal(container.hidden,true);
  }finally{global.document=previous;}
});

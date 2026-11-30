"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {configureButtonControl,createButtonControl}=require("../web/src/button-control.js");

class FakeButton{
  constructor(){this.className="button";this.attributes={};this.listeners={};this.textContent="";this.disabled=false;this.hidden=false;this.type="";}
  addEventListener(name,callback){this.listeners[name]=callback;}
  setAttribute(name,value){this.attributes[name]=value;}
  removeAttribute(name){delete this.attributes[name];}
  click(){this.listeners.click?.({type:"click"});}
}
global.document={createElement:()=>new FakeButton()};

test("createButtonControl configures type, variant, label and action",()=>{
  let calls=0;
  const button=createButtonControl({label:"Encender",variant:"primary",onClick:()=>calls++});
  assert.equal(button.type,"button");
  assert.equal(button.textContent,"Encender");
  assert.match(button.className,/primary/);
  button.click();
  assert.equal(calls,1);
});

test("configureButtonControl updates state without registering duplicate listeners",()=>{
  let first=0,second=0;
  const button=new FakeButton();
  configureButtonControl(button,{label:"Abrir",variant:"secondary",onClick:()=>first++});
  configureButtonControl(button,{label:"Cerrar",variant:"danger",disabled:true,onClick:()=>second++,ariaLabel:"Cerrar persiana"});
  button.click();
  assert.equal(first,0);
  assert.equal(second,1);
  assert.equal(button.textContent,"Cerrar");
  assert.equal(button.disabled,true);
  assert.equal(button.attributes["aria-label"],"Cerrar persiana");
  assert.equal((button.className.match(/button-control-bound/g)||[]).length,0);
});

test("configuration preserves domain classes and supports pressed/hidden state",()=>{
  const button=new FakeButton();
  button.className="button primary actuator-action";
  configureButtonControl(button,{variant:"secondary",ariaPressed:true,hidden:true});
  assert.match(button.className,/actuator-action/);
  assert.match(button.className,/secondary/);
  assert.doesNotMatch(button.className,/primary/);
  assert.equal(button.attributes["aria-pressed"],"true");
  assert.equal(button.hidden,true);
});

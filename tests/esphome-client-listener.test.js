"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {ESPHomeClient}=require("../web/src/esphome-client.js");
class FakeEventSource {
 constructor(){this.listeners=new Map();}
 addEventListener(type,callback){this.listeners.set(type,callback);}
 close(){}
 emit(type,data){this.listeners.get(type)?.({data});}
}
function createClient(){
 const client=new ESPHomeClient({EventSourceClass:FakeEventSource,fetchImpl:async()=>({ok:true}),setIntervalFn:()=>1,clearIntervalFn:()=>{}});
 client.connect();return{client,events:client.events};
}
test("state listener exceptions are not reported as malformed protocol JSON",()=>{
 const {client,events}=createClient();let protocolErrors=0;
 client.on("protocolError",()=>protocolErrors++);
 client.on("state",()=>{throw new Error("render failure");});
 assert.throws(()=>events.emit("state","{}"),/render failure/);
 assert.equal(protocolErrors,0);client.close();
});
test("malformed state JSON still emits protocolError",()=>{
 const {client,events}=createClient();let protocolErrors=0;
 client.on("protocolError",()=>protocolErrors++);
 events.emit("state","{");
 assert.equal(protocolErrors,1);client.close();
});
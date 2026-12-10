import test from "node:test";
import assert from "node:assert/strict";
import {TwinStickControls,bindChoiceButton} from "../src/input.js";
function fixture(){const log=[];const c=new TwinStickControls({move:(x,y)=>log.push(["move",x,y]),aim:(x,y)=>log.push(["aim",x,y]),stopMove:()=>log.push(["stopMove"]),stopAim:()=>log.push(["stopAim"])},()=>400);return {c,log};}
test("left and right stick operate independently in either touch order",()=>{const {c,log}=fixture();c.down(1,300,400);c.down(2,100,400);c.move(1,348,400);c.move(2,100,352);assert.deepEqual(log,[["aim",1,0],["move",0,-1]]);c.up(1);assert.equal(c.moveStick.id,2);assert.deepEqual(log.at(-1),["stopAim"]);});
test("stick roles remain fixed when fingers cross screen halves",()=>{const {c,log}=fixture();c.down(1,100,100);c.move(1,300,100);assert.deepEqual(log.at(-1),["move",1,0]);c.reset();assert.equal(c.moveStick,null);});
test("nonprimary touch selects mutation on release",()=>{let picks=0;const handlers={};const btn={addEventListener:(k,v)=>handlers[k]=v,setPointerCapture(){},getBoundingClientRect:()=>({left:0,right:100,top:0,bottom:100})};bindChoiceButton(btn,()=>picks++);const e={pointerId:2,pointerType:"touch",isPrimary:false,clientX:50,clientY:50,preventDefault(){},stopPropagation(){}};handlers.pointerdown(e);handlers.pointerup(e);assert.equal(picks,1);});

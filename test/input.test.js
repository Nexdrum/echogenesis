import test from "node:test";
import assert from "node:assert/strict";
import {TwinStickControls,bindChoiceButton} from "../src/input.js";
function fixture(){const log=[];const c=new TwinStickControls({move:(x,y)=>log.push(["move",x,y]),aim:(x,y)=>log.push(["aim",x,y]),stopMove:()=>log.push(["stopMove"]),stopAim:()=>log.push(["stopAim"])},()=>400);return {c,log};}
test("left and right stick operate independently in either touch order",()=>{const {c,log}=fixture();c.down(1,300,400);c.down(2,100,400);c.move(1,348,400);c.move(2,100,352);assert.deepEqual(log,[["aim",1,0],["move",0,-1]]);c.up(1);assert.equal(c.moveStick.id,2);assert.deepEqual(log.at(-1),["stopAim"]);});
test("stick roles remain fixed when fingers cross screen halves",()=>{const {c,log}=fixture();c.down(1,100,100);c.move(1,300,100);assert.deepEqual(log.at(-1),["move",1,0]);c.reset();assert.equal(c.moveStick,null);});
test("nonprimary touch selects mutation on release",()=>{let picks=0;const handlers={};const btn={addEventListener:(k,v)=>handlers[k]=v,setPointerCapture(){},getBoundingClientRect:()=>({left:0,right:100,top:0,bottom:100})};bindChoiceButton(btn,()=>picks++);const e={pointerId:2,pointerType:"touch",isPrimary:false,clientX:50,clientY:50,preventDefault(){},stopPropagation(){}};handlers.pointerdown(e);handlers.pointerup(e);assert.equal(picks,1);});

test("touch choice fires once even if a compatibility click follows",()=>{let n=0;const handlers={},btn={addEventListener:(k,v)=>handlers[k]=v,setPointerCapture(){},getBoundingClientRect:()=>({left:0,right:100,top:0,bottom:100})};bindChoiceButton(btn,()=>n++);const e={pointerId:4,pointerType:"touch",clientX:50,clientY:50,preventDefault(){},stopPropagation(){}};handlers.pointerdown(e);handlers.pointerup(e);handlers.click({...e,detail:1});handlers.click({detail:1,preventDefault(){},stopPropagation(){}});assert.equal(n,1);handlers.click({detail:0});assert.equal(n,2);btn.disabled=true;handlers.pointerdown(e);handlers.pointerup(e);handlers.click({detail:0});assert.equal(n,2);});
test("cancelled touch never activates its choice",()=>{let n=0;const h={},btn={addEventListener:(k,v)=>h[k]=v,setPointerCapture(){},getBoundingClientRect:()=>({left:0,right:100,top:0,bottom:100})};bindChoiceButton(btn,()=>n++);const e={pointerId:7,pointerType:"touch",clientX:50,clientY:50,preventDefault(){},stopPropagation(){}};h.pointerdown(e);h.pointercancel(e);h.pointerup(e);assert.equal(n,0);});

test("aim pointerdown signals exactly once, before any drag or dead zone",()=>{const {c,log}=fixture();c.actions.beginAim=()=>log.push(["beginAim"]);c.down(1,300,200);c.down(1,300,200);c.move(1,302,200);c.move(1,348,200);assert.deepEqual(log,[["beginAim"],["aim",0,0],["aim",1,0]]);});

test("aim touch timestamp survives independent pointer routing",()=>{const {c}=fixture();let at;c.actions.beginAim=t=>at=t;c.down(1,300,200,123.5);assert.equal(at,123.5);});

test("pointer release commits taps but cancel and reset do not",()=>{const {c}=fixture();const events=[];c.actions.stopAim=commit=>events.push(commit);c.down(1,300,200);c.up(1);c.down(2,300,200);c.up(2,false);c.down(3,300,200);c.reset();assert.deepEqual(events,[true,false,false]);});

test("mutation control reset preserves only the actual aim pointer and still handles its release",()=>{const {c}=fixture();const events=[];c.actions.stopAim=commit=>events.push(commit);c.down(1,100,100);c.down(2,300,100);c.reset(true);assert.equal(c.moveStick,null);assert.equal(c.aimStick.id,2);assert.deepEqual(events,[]);c.up(2,false);assert.equal(c.aimStick,null);assert.deepEqual(events,[false]);});

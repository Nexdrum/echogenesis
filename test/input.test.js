import test from "node:test";
import assert from "node:assert/strict";
import {TouchControls,SHIELD_HOLD_MS,bindChoiceButton} from "../src/input.js";
function fixture(){
 const log=[],jobs=new Map();let id=0;
 const c=new TouchControls({steer:(x,y)=>log.push(["steer",x,y]),stop:()=>log.push(["stop"]),dash:(x,y)=>log.push(["dash",x,y]),shield:()=>log.push(["shield"])},{set:(fn,ms)=>{assert.equal(ms,SHIELD_HOLD_MS);jobs.set(++id,fn);return id;},clear:id=>jobs.delete(id)});
 const fire=()=>{for(const [id,fn] of [...jobs]){jobs.delete(id);fn();}};return {c,log,jobs,fire};
}
test("secondary tap dashes toward the current primary target without stopping steering",()=>{const {c,log,fire}=fixture();c.down(1,10,20,0);c.down(2,200,300,50);c.move(1,90,30);c.up(2,130);fire();assert.deepEqual(log,[["steer",10,20],["steer",90,30],["dash",90,30]]);assert.equal(c.primary,1);c.up(1,200);assert.deepEqual(log.at(-1),["stop"]);});
test("long press shields once while held; release never dashes",()=>{const {c,log,fire}=fixture();c.down(1,30,40,0);c.down(2,200,300,50);c.move(2,230,330);fire();assert.deepEqual(log,[["steer",30,40],["shield"]]);c.move(1,50,60);c.up(2,400);assert.deepEqual(log.at(-1),["steer",50,60]);assert.equal(c.primary,1);});
test("delayed timer still recognizes a long press on release",()=>{const {c,log,fire}=fixture();c.down(1,30,40,0);c.down(2,200,300,50);c.up(2,50+SHIELD_HOLD_MS);fire();assert.deepEqual(log,[["steer",30,40],["shield"]]);});
test("shield then tap dash uses the same continuous steering touch",()=>{const {c,log,fire}=fixture();c.down(1,1,2,0);c.down(2,10,20,20);fire();c.up(2,350);c.down(3,10,20,400);c.up(3,460);assert.deepEqual(log,[["steer",1,2],["shield"],["dash",1,2]]);});
test("cancellation, primary release and reset cancel pending actions",()=>{const {c,log,fire,jobs}=fixture();c.down(1,0,0,0);c.down(2,0,0,10);c.up(2,40,true);fire();c.down(3,0,0,60);c.up(1,100);fire();c.up(3,350);c.down(4,10,20,400);c.down(5,30,40,420);c.reset();fire();assert.equal(jobs.size,0);assert.equal(log.filter(v=>v[0]==="dash"||v[0]==="shield").length,0);});
test("single-finger double tap is only steering; third finger does not trigger action",()=>{const {c,log,fire}=fixture();c.down(1,0,0,0);c.up(1,40);c.down(2,10,10,80);c.down(3,20,20,100);c.down(4,30,30,110);c.up(4,140);c.up(3,160);fire();assert.equal(log.filter(v=>v[0]==="dash").length,1);assert.equal(log.filter(v=>v[0]==="shield").length,0);});

test("mutation overlay cancels only the action gesture, preserving held steering",()=>{const {c,log,fire}=fixture();c.down(1,40,50,0);c.down(2,20,20,10);c.cancelAction();fire();c.move(1,60,70);c.up(2,200);assert.equal(c.primary,1);assert.deepEqual(log,[["steer",40,50],["steer",60,70]]);c.down(3,100,200,300);c.up(3,350);assert.deepEqual(log.at(-1),["dash",60,70]);});
test("nonprimary touch selects mutation on release without needing a native click",()=>{let picks=0;const handlers={};const btn={addEventListener:(k,v)=>handlers[k]=v,setPointerCapture(){},getBoundingClientRect:()=>({left:0,right:100,top:0,bottom:100})};bindChoiceButton(btn,()=>picks++);const e={pointerId:2,pointerType:"touch",isPrimary:false,clientX:50,clientY:50,preventDefault(){},stopPropagation(){}};handlers.pointerdown(e);handlers.pointerup(e);assert.equal(picks,1);handlers.pointerdown(e);handlers.pointercancel(e);handlers.pointerup(e);assert.equal(picks,1);});

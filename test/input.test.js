import test from "node:test";
import assert from "node:assert/strict";
import {TouchControls} from "../src/input.js";
function fixture(){const log=[];const controls=new TouchControls({steer:(x,y)=>log.push(["steer",x,y]),stop:()=>log.push(["stop"]),dash:(x,y)=>log.push(["dash",x,y]),shield:()=>log.push(["shield"])});return {controls,log};}
test("primary double tap dashes toward the second contact",()=>{const {controls:c,log}=fixture();c.down(1,10,20,0);c.up(1,70);c.down(2,90,30,190);assert.deepEqual(log.at(-1),["dash",90,30]);c.up(2,250);assert.deepEqual(log.at(-1),["stop"]);});
test("second finger shields without moving or releasing primary steering",()=>{const {controls:c,log}=fixture();c.down(1,30,40,0);c.down(2,200,300,50);c.move(2,230,330);c.up(2,90);assert.deepEqual(log,[["steer",30,40],["shield"]]);c.move(1,50,60);c.up(1,250);assert.deepEqual(log.at(-1),["stop"]);});
test("drag and cancellation do not count as taps; reset clears old gestures",()=>{const {controls:c,log}=fixture();c.down(1,0,0,0);c.move(1,50,0);c.up(1,100);c.down(2,20,20,150);c.up(2,180,true);c.down(3,20,20,210);c.up(3,240);c.reset();c.down(4,20,20,260);assert.equal(log.filter(v=>v[0]==="dash").length,0);});

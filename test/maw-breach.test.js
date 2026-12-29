import test from "node:test";import assert from "node:assert/strict";
import {makeBreach,beginMawRupture,breachContact,ruptureShake,drawBreach,drawMawRupture,drawPassage} from "../src/maw-breach.js";
test("Maw rupture opens the actual boundary and respects eligibility",()=>{
 const b=makeBreach(5050);assert.equal(Math.hypot(b.wallX-2525,b.wallY-2525),2525);
 assert.equal(breachContact(b,{x:b.x,y:b.y}),false);
 const q=beginMawRupture(b,{x:400,y:500,r:100},2);assert.equal(q.x,400);assert.equal(q.y,500);assert.equal(b.opened,true);
 assert.equal(breachContact(b,{x:b.x,y:b.y}),false);b.eligible=true;assert.equal(breachContact(b,{x:b.x,y:b.y}),true);
 assert.equal(breachContact(b,{x:2525,y:2525}),false);q.age=q.duration;assert.deepEqual(ruptureShake(q),{x:0,y:0});
});
test("rupture, opening, debris and passage render finite geometry",()=>{
 let depth=0,ops=0;const grad={addColorStop(){}};const c=new Proxy({save(){depth++;},restore(){depth--;},createRadialGradient(){return grad},createLinearGradient(){return grad}},{get(o,k){return k in o?o[k]:(...a)=>{ops++;assert.ok(a.filter(v=>typeof v==="number").every(Number.isFinite));}}});
 const b=makeBreach(5050),q=beginMawRupture(b,{x:400,y:500,r:100},0);
 for(let i=0;i<=10;i++){b.age=i*.2;q.age=i*.15;b.eligible=i%2===0;drawBreach(c,b,i*.2,290);drawMawRupture(c,q,i*.2,290);drawPassage(c,400,800,{age:i*.24,duration:2.4},290);}assert.equal(depth,0);assert.ok(ops>0&&ops<10000);
});
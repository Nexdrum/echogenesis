import test from "node:test";import assert from "node:assert/strict";
import {makeBreach,beginMawRupture,breachContact,ruptureShake,drawBreach,drawMawRupture,drawPassage,beginArchitectFinale,advanceArchitectFinale,architectFinaleVisual,architectFinaleShake,drawArchitectFinale,drawArchitectFinaleFade,ARCHITECT_BURST_AT,ARCHITECT_FINALE_SECONDS} from "../src/maw-breach.js";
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
test("Architect finale charges, bursts once, frames the boss and fades completely before credits",()=>{
 const q=beginArchitectFinale({x:600,y:500,r:124,mass:0},{x:300,y:300,zoom:1.05},{x:300,y:300},420,800);
 let bursts=0,last=0;for(let i=0;i<250;i++){const v=advanceArchitectFinale(q,.02);if(v.burst)bursts++;assert.ok(v.fade>=last);last=v.fade;assert.ok(Number.isFinite(v.camera.zoom)&&v.camera.zoom>0);if(q.age<ARCHITECT_BURST_AT)assert.ok(v.bodyAlpha>0);else assert.equal(v.bodyAlpha,0);}
 assert.equal(bursts,1);assert.equal(q.age,ARCHITECT_FINALE_SECONDS);assert.equal(last,1);assert.ok(architectFinaleVisual(q).done);assert.equal(advanceArchitectFinale(q,.5).burst,false);
});
test("Architect finale renders bounded finite effects and restores canvas state",()=>{
 let depth=0,ops=0;const grad={addColorStop(){}};const c=new Proxy({save(){depth++},restore(){depth--},createRadialGradient(){return grad}},{get(o,k){return k in o?o[k]:(...args)=>{ops++;assert.ok(args.filter(x=>typeof x==="number").every(Number.isFinite));}}});
 const q=beginArchitectFinale({x:600,y:500,r:124},{x:300,y:300,zoom:1},{x:300,y:300},800,600);
 for(let i=0;i<47;i++){advanceArchitectFinale(q,.1);drawArchitectFinale(c,q,290,(_c,e)=>{assert.equal(e.x,0);assert.equal(e.y,0);assert.ok(e.mass>0);});drawArchitectFinaleFade(c,800,600,q,400,300,290);const s=architectFinaleShake(q);assert.ok(Number.isFinite(s.x)&&Number.isFinite(s.y));}assert.equal(depth,0);assert.ok(ops>0&&ops<30000);
});

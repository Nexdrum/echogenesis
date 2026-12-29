import test from "node:test";import assert from "node:assert/strict";
import {deathWhirlpool,vortexGrowth,vortexPull,pullVortexFood,newDescent,advanceDescent,descentVisual,drawWhirlpool,drawDescentShaft} from "../src/descent.js";
test("guardian current is exactly at its death site and grows before capture",()=>{
 const g=deathWhirlpool({x:350,y:620,r:80},10),p={x:350,y:620,vx:0,vy:0};
 assert.equal(g.x,350);assert.equal(g.y,620);assert.equal(vortexGrowth(g,10),0);
 assert.equal(vortexPull(g,p,.1,11,false),false);assert.equal(vortexPull(g,p,.1,10.1,true),false);assert.equal(vortexPull(g,p,.1,11,true),true);
 p.x+=g.r*1.2;assert.equal(vortexPull(g,p,.1,11,true),false);assert.ok(p.vx<0);
 const f={x:g.x+g.r,y:g.y};pullVortexFood(g,[f],.1,11);assert.ok(f.x<g.x+g.r);
});
test("descent swaps once under a fully visible shaft and restores camera zoom",()=>{
 const g=deathWhirlpool({x:0,y:0,r:80},0),q=newDescent(g,{x:20,y:0,face:0},{zoom:.92});let swaps=0;
 for(let i=0;i<32;i++){const s=advanceDescent(q,.1);if(s.swap){assert.equal(descentVisual(q).cover,1);q.swapped=true;swaps++;}}
 assert.equal(swaps,1);assert.ok(Math.abs(descentVisual(q).zoom-1.05)<1e-8);assert.ok(descentVisual(q).cover<1e-8);
});
test("whirlpool and moving shaft draw bounded finite geometry",()=>{
 let depth=0,ops=0;const grad={addColorStop(){}};const c=new Proxy({save(){depth++;},restore(){depth--;},createRadialGradient(){return grad;}},{get(o,k){return k in o?o[k]:(...args)=>{ops++;assert.ok(args.filter(v=>typeof v==="number").every(Number.isFinite));};}});
 const g=deathWhirlpool({x:10,y:30,r:80},0),q=newDescent(g,{x:0,y:0},{zoom:1});
 for(let i=0;i<12;i++){advanceDescent(q,.25);drawWhirlpool(c,g,i*.25,160,true,.2);drawDescentShaft(c,400,800,q,160,i*.25);}
 assert.equal(depth,0);assert.ok(ops>0&&ops<10000);
});

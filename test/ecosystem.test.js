import test from "node:test";import assert from "node:assert/strict";
import {createAmbientSwimmers,beginArrival,advanceArrival,arrivalProgress,arenaWallSite,roomWallSite,drawArrival,drawAmbientSwimmers,enemyArrivalMode,arrivalFallback} from "../src/ecosystem.js";
import {canHitEnemy} from "../src/enemy-effects.js";
import {Game} from "../src/game.js";
import {voxCanSwallow} from "../src/vox.js";
test("ambient ecosystem is deterministic and bounded",()=>{const a=createAmbientSwimmers(7);assert.equal(a.length,48);assert.deepEqual(a,createAmbientSwimmers(7));assert.ok(a.every(x=>x.depth>0&&x.depth<1&&x.size>0));});
test("arrival moves smoothly and only becomes a combat target at completion",()=>{
 const e={kind:"hunter",mass:50,x:200,y:100,r:20,vx:15,vy:0};assert.ok(beginArrival(e,{x:200,y:100,fromX:100,fromY:100,duration:2,delay:.25}));assert.equal(e.x,100);assert.equal(canHitEnemy(e,{}),false);assert.equal(advanceArrival(e,.25),true);assert.equal(e.x,100);assert.equal(advanceArrival(e,1),true);assert.equal(e.x,150);assert.equal(arrivalProgress(e),.5);
 assert.equal(Game.prototype._damageCritter.call({},e,100,0,0),0);assert.equal(voxCanSwallow({vox:{active:true,open:1}},e),false);
 assert.equal(advanceArrival(e,1),false);assert.equal(e.x,200);assert.equal(e.vx,15);assert.equal(canHitEnemy(e,{}),true);assert.ok(e.biteCd>=.45);
});
test("wall sites originate on the boundary and end safely inside",()=>{
 const q=arenaWallSite(2600,{x:2500,y:1300},60);assert.ok(Math.abs(Math.hypot(q.wallX-1300,q.wallY-1300)-1300)<1e-8);assert.ok(Math.hypot(q.x-1300,q.y-1300)<1230);
 const edges=[{x1:0,y1:0,x2:500,y2:0}],inside=(x,y,m)=>x>=m&&x<=500-m&&y>=m&&y<=500-m,p=roomWallSite(edges,{x:250,y:150},30,inside,(x,y)=>({x,y}));assert.ok(p);assert.equal(p.wallY,0);assert.ok(inside(p.x,p.y,40));
});
test("all arrival modes and distant population render finite geometry",()=>{
 let depth=0,calls=0;const grad={addColorStop(){}};const c=new Proxy({save(){depth++;},restore(){depth--;},createRadialGradient(){return grad;},createLinearGradient(){return grad;}},{get(o,k){return k in o?o[k]:(...args)=>{calls++;assert.ok(args.filter(x=>typeof x==="number").every(Number.isFinite));};}});
 drawAmbientSwimmers(c,createAmbientSwimmers(),{x:500,y:500},400,700,3,6,"original");
 for(const mode of ["depth","wall","wall-brood","sac","brood","ground"]){const e={kind:"hunter",x:120,y:80,r:20,mass:50,hue:.4,face:0};beginArrival(e,{mode,x:120,y:80,fromX:40,fromY:80,duration:2});for(const dt of [.4,.5,.5,.5]){advanceArrival(e,dt);drawArrival(c,e,3,.1,"original",true);drawArrival(c,e,3,.1,"original");}assert.equal(depth,0);}assert.ok(calls>0);
});

test("arrival modes respect floor, open water, offspring and permanent residents",()=>{
 const normal={kind:"hunter"},heavy={kind:"pressuretank",tank:true};
 assert.equal(enemyArrivalMode(normal,"open"),"depth");
 assert.equal(enemyArrivalMode(normal,"seabed"),"ground");
 assert.equal(enemyArrivalMode(normal,"labyrinth"),"ground");
 assert.equal(enemyArrivalMode({kind:"grazer"},"seabed","depth"),"ground");
 assert.equal(enemyArrivalMode(heavy,"open"),"wall");
 assert.equal(enemyArrivalMode(heavy,"seabed"),"wall");
 assert.equal(enemyArrivalMode({kind:"broodmass",tank:true},"seabed"),"wall-brood");
 assert.equal(arrivalFallback("wall","seabed"),"ground");
 assert.equal(arrivalFallback("wall-brood","labyrinth"),"ground");
 assert.equal(arrivalFallback("wall","open"),"depth");
 assert.equal(enemyArrivalMode({boss:true},"open"),"sac");
 assert.equal(enemyArrivalMode({ancient:true,boss:true},"labyrinth","sac"),null);
 assert.equal(enemyArrivalMode({architect:true,boss:true},"labyrinth"),null);
 assert.equal(enemyArrivalMode({labResident:true},"labyrinth"),null);
 assert.equal(enemyArrivalMode(normal,"labyrinth","brood"),"brood");
});
test("ground emergence holds position and becomes active only at completion",()=>{
 const e={kind:"hunter",mass:100,x:200,y:300,r:24,vx:0,vy:0};
 beginArrival(e,{mode:"ground",duration:1.65});advanceArrival(e,.8);
 assert.equal(e.x,200);assert.equal(e.y,300);assert.equal(canHitEnemy(e,{}),false);
 advanceArrival(e,1);assert.equal(e.arrival,null);assert.equal(canHitEnemy(e,{}),true);
});

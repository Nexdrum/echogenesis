import test from "node:test";
import assert from "node:assert/strict";
import {vitality,biologicalState,phaseVitality,playerVitalGeometry,drawPlayerVitalOrgans,drawGuardianVitalOrgans} from "../src/biological-hud.js";
test("vital tissue reads live HP without altering the organism",()=>{
 const p={hp:37.5,maxHp:150,dnaXP:10};const before={...p};assert.equal(vitality(p),.25);assert.equal(vitality({hp:-5,maxHp:100}),0);assert.equal(vitality({hp:200,maxHp:100}),1);assert.equal(vitality({hp:NaN,maxHp:0}),0);
 const state=biologicalState(p,{cost:40,nodes:3,stages:4,pressure:2,maxPressure:6,banked:5,gate:false});assert.equal(state.dna,.25);assert.equal(state.growth,3);assert.equal(state.pressure,1/3);assert.equal(state.banked,5);assert.deepEqual(p,before);
});
test("Labyrinth progress uses resident buds and Architect phases retain independent vitality",()=>{
 const q=biologicalState({hp:50,maxHp:100},{nodes:4,labyrinth:{cleared:2,total:5}});assert.equal(q.growth,2);assert.equal(q.stages,5);assert.equal(q.labyrinth,true);
 for(let i=0;i<3;i++){const e={architect:true,labPhase:i,hp:25,maxHp:100};assert.deepEqual(phaseVitality(e),Array.from({length:3},(_,j)=>j<i?0:j===i?.25:1));}
});
test("each instrument has distinct body-local tissue and bounded growth sites",()=>{
 const ids=["cornu","polyrhythm","arco","vox"],geometry=ids.map(playerVitalGeometry);assert.equal(new Set(geometry.map(x=>JSON.stringify(x.health))).size,4);for(const g of geometry){assert.equal(g.buds.length,8);assert.equal(g.gills.length,6);assert.ok(g.health.every(x=>x.every(Number.isFinite)));assert.ok(g.buds.every(x=>Math.hypot(...x)<1.2));}
});
test("all vitality renderers draw finite geometry and balance canvas state at all health levels",()=>{
 let depth=0,ops=0;const c=new Proxy({save(){depth++},restore(){depth--}},{get(o,k){return k in o?o[k]:(...args)=>{ops++;assert.ok(args.filter(v=>typeof v==="number").every(Number.isFinite));};}});
 for(const weaponId of ["cornu","polyrhythm","arco","vox"])for(const hp of [0,1,25,50,100]){const p={x:20,y:80,r:25,face:1,weaponId,hp,maxHp:100,dnaXP:hp};const before=JSON.stringify(p);drawPlayerVitalOrgans(c,p,biologicalState(p,{cost:100,nodes:3,pressure:6,banked:2,gate:true}),2,.4,.7);assert.equal(depth,0);assert.equal(JSON.stringify(p),before);}
 for(const labPhase of [0,1,2])for(const hp of [0,25,100])drawGuardianVitalOrgans(c,{x:0,y:0,r:100,face:.3,mass:100,architect:true,labPhase,hp,maxHp:100},1);
 drawGuardianVitalOrgans(c,{x:0,y:0,r:30,mass:10,hp:50,maxHp:100},1);assert.equal(depth,0);assert.ok(ops>0&&ops<10000);
});
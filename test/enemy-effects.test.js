import test from "node:test";import assert from "node:assert/strict";
import {markEnemyHit,activeEnemyHits,drawEnemyHitEffects,ENEMY_HIT_TRAITS,pressureTankHP,pressureTankLimit,advancePressureTank} from "../src/enemy-effects.js";
import {COMPONENTS,componentImpact} from "../src/sequence.js";
import {Game} from "../src/game.js";
import {voxCanSwallow} from "../src/vox.js";
test("all 17 component marks are bounded, refresh in place and expire",()=>{
 const e={x:0,y:0,r:40,mass:100},all=Object.fromEntries(COMPONENTS.map(c=>[c.key,1]));assert.equal(Object.keys(ENEMY_HIT_TRAITS).length,17);
 for(let i=0;i<100;i++)markEnemyHit(e,all,i*.01,.4);
 assert.equal(Object.keys(e.hitMarks).length,17);assert.equal(activeEnemyHits(e,.99).length,17);assert.equal(activeEnemyHits(e,1.5).length,0);
 let depth=0,ops=0;const ctx=new Proxy({save(){depth++;},restore(){depth--;assert.ok(depth>=0);}},{get(o,k){return k in o?o[k]:(...a)=>{ops++;assert.ok(a.filter(v=>typeof v==="number").every(Number.isFinite));};}});
 for(const c of COMPONENTS){const target={...e,hitMarks:null};markEnemyHit(target,{[c.key]:1},1);drawEnemyHitEffects(ctx,target,1.1);assert.equal(depth,0);}
 const before=ops;drawEnemyHitEffects(ctx,{...e,poisonT:1,burnT:1,parasiteT:1,frostT:1},1.05);assert.ok(ops-before<200);assert.equal(depth,0);
});
test("component area, chain and delayed hits carry visual traits without changing damage",()=>{
 const e={x:0,y:0,r:20,mass:1000},q={x:30,y:0,r:20,mass:1000,vx:0,vy:0},hits=[],g={time:1,player:{weaponId:"cornu",x:-50,y:0},critters:[e,q],rings:[],hazards:[],_lineClear:()=>true,_weaponHit:(target,dmg,st)=>hits.push({target,dmg,st})};
 componentImpact(g,e,100,{component:{rupture:1,chain:1,echo:1,vortex:1}},0);assert.equal(hits.length,2);assert.equal(hits[0].dmg,24);assert.equal(hits[1].dmg,34);assert.ok(hits.every(h=>h.st.component===null));assert.ok(q.hitMarks.rupture&&q.hitMarks.chain&&q.hitMarks.vortex);assert.ok(g.hazards[0].visualTrait.echo);
});
test("Gravemantle has depth-scaled health, slow chase and a stable body until defeated",()=>{
 const g=Object.create(Game.prototype),p={weaponId:"cornu",x:200,y:0,muts:[]};g.player=p;g.time=0;g.zone=0;g._killCritter=e=>{e.mass=0;};const e={tank:true,mass:550,hp:pressureTankHP(0),maxHp:pressureTankHP(0),x:0,y:0,vx:0,vy:0,r:54};
 assert.equal(g._damageCritter(e,155,0,0),155);assert.equal(e.hp,895);assert.equal(e.mass,550);assert.equal(e.r,54);
 for(let i=0;i<60;i++)advancePressureTank(e,p,1/60,0);assert.ok(e.vx>0&&e.vx<42);assert.equal(e.vy,0);
 assert.ok(pressureTankHP(7)>pressureTankHP(0));assert.equal(pressureTankLimit(0,0),1);assert.equal(pressureTankLimit(7,6),4);
 assert.equal(voxCanSwallow({vox:{active:true,open:1},face:0,x:-20,y:0,r:100,mass:1000},e),false);
 g._damageCritter(e,10000,0,0);assert.equal(e.hp,0);assert.equal(e.mass,0);
});

import test from "node:test";
import assert from "node:assert/strict";
import {RESONATOR_MODES,resonatorModeAt,resonatorMode,resonatorRhythm,lockResonator,releaseResonator,resonatorReady,advanceResonator,resonatorInterval,resonatorImpact,updateResonatorField,resonatorCanvas} from "../src/resonator.js";
import {availableWeapons,WEAPONS,weaponStats} from "../src/game.js";
import {META_CATALOG,MetaProgress} from "../src/meta.js";
import {FluxMusic} from "../src/audio.js";
test("six unique phases, including both triplets and wraparound, select the matching visible mode",()=>{
 for(const m of RESONATOR_MODES)assert.equal(resonatorModeAt(m.phase).id,m.id);
 assert.equal(resonatorModeAt(.99).id,"rupture");assert.equal(new Set(RESONATOR_MODES.map(m=>m.color)).size,6);
});
test("firing locks a mode until released, and volleys are half-beat independent of upgrades",()=>{
 const p={weaponId:"resonator",muts:[],coolMul:1},r={phase:.25,period:.6,now:1};
 lockResonator(p,r);assert.equal(p.resonatorMode,"venom");assert.ok(resonatorReady(p,r));assert.equal(advanceResonator(p,r),.3);
 assert.equal(resonatorReady(p,{...r,phase:.5,now:1.2}),false);assert.equal(p.resonatorMode,"venom");
 assert.equal(resonatorReady(p,{...r,phase:.5,now:1.31}),true);
 const before=weaponStats(p);p.muts=Array.from({length:10},()=>({id:"over"}));p.muts.push({id:"over",super:true});const after=weaponStats(p);
 assert.equal(before.interval,after.interval);assert.ok(resonatorInterval(resonatorMode("venom"),after.effectRate)<resonatorInterval(resonatorMode("venom"),before.effectRate));
 releaseResonator(p);lockResonator(p,{...r,phase:.5});assert.equal(p.resonatorMode,"arc");
});
test("100 Super DNA unlock is not in the ordinary pool until purchased",()=>{
 assert.equal(META_CATALOG.find(x=>x.id==="resonator").cost,100);
 assert.ok(!availableWeapons(null).some(w=>w.id==="resonator"));assert.ok(availableWeapons({unlocked:["resonator"]}).some(w=>w.id==="resonator"));assert.equal(WEAPONS.length,16);
});
test("secondary effects retain projectile mode after release and refresh bounded attached fields",()=>{
 const e={kind:"hunter",mass:10,x:0,y:0,r:20,vx:0,vy:0,hp:1000},g={critters:[e],hazards:[],rings:[],beams:[],shots:[],_lineClear:()=>true,_damageCritter(e,d){e.hp-=d;}};
 const shot={x:0,y:0,mode:"venom",dmg:100,angle:0,stats:{reach:650,effectRate:2,pierce:0,bypass:0}};
 resonatorImpact(g,shot,e);resonatorImpact(g,shot,e);assert.equal(g.hazards.length,1);const h=g.hazards[0];assert.equal(h.interval,.18);
 updateResonatorField(g,h,.01);assert.equal(e.hp,968);assert.equal(g.rings[0].color,resonatorMode("venom").color);
 for(const mode of ["rupture","arc","vortex","cryostasis","parasite"]){resonatorImpact(g,{...shot,mode},e);const h=g.hazards.at(-1);updateResonatorField(g,h,.01);assert.ok(Number.isFinite(h.tick));}
 assert.ok(e.frostT>0);assert.ok(g.beams.length);assert.ok(g.shots.some(s=>s.resonatorChild&&s.mode==="parasite"));
});
test("whole-body canvas remapping uses black fills and selected outline",()=>{
 const stops=[],gradient={addColorStop(at,color){stops.push([at,color]);}},ctx={fillStyle:"red",strokeStyle:"green",createRadialGradient(){return gradient;}},draw=resonatorCanvas(ctx,"#ffd052");const gr=draw.createRadialGradient();gr.addColorStop(0,"hsla(45 60% 70% / .25)");gr.addColorStop(1,"transparent");draw.fillStyle=gr;assert.equal(ctx.fillStyle,gradient);assert.deepEqual(stops,[[0,"rgba(3,3,5,0.25)"],[1,"rgba(3,3,5,0)"]]);draw.fillStyle="rgba(20,40,60,.42)";assert.equal(ctx.fillStyle,"rgba(3,3,5,0.42)");draw.strokeStyle="hsla(12 60% 70% / .6)";assert.equal(ctx.strokeStyle,"rgba(255,208,82,0.6)");
 resonatorCanvas(ctx,"#4ce9ff");draw.strokeStyle="red";assert.equal(ctx.strokeStyle,"rgba(76,233,255,1)");
});
test("six mode cues are synthesized through the weapon bus in every theme",()=>{
 const param=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){assert.ok(v>0);this.value=v;}});
 for(const id of ["original","metal","jazz","alternative","industrial"]){
  const m=new FluxMusic();m.setTheme(id);const started=[],routes=[];const node=()=>({gain:param(),frequency:param(),Q:param(),detune:param(),connect(n){routes.push(n);},start(t){started.push(t);},stop(){},setPeriodicWave(){}});
  m.ctx={currentTime:1,createOscillator:node,createGain:node,createBiquadFilter:node,createWaveShaper:node,createPeriodicWave:()=>({})};m.weaponInstrumentBus=node();
  for(const mode of RESONATOR_MODES){const n=started.length;routes.length=0;m.resonatorNote(mode.id);assert.ok(started.length>n,id+":"+mode.id);assert.ok(routes.includes(m.weaponInstrumentBus));}
 }
});

test("starting choice requires Labyrinth entry and an available weapon",async()=>{const {startingWeapon,startingWeapons}=await import("../src/game.js");const p={labyrinthVisited:true,unlocked:["resonator"]};assert.ok(startingWeapons(p).some(w=>w.id==="resonator"));assert.equal(startingWeapon(p,"resonator",()=>0),"resonator");assert.equal(startingWeapon({...p,labyrinthVisited:false},"resonator",()=>0),"scythe");assert.equal(startingWeapon(p,"prism",()=>0),"scythe");assert.equal(startingWeapon(p,"resonator",()=>0,true),"scythe");});

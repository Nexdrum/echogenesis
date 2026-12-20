import test from "node:test";import assert from "node:assert/strict";
import {analyzePattern,newPolyState,recordPolyHit,polyStep,normalizePadLayout,polyWave,updatePolyWaves} from "../src/polyrhythm.js";
import {MetaProgress,META_CATALOG,hardModeUnlocked} from "../src/meta.js";
test("hard mode requires original archive; hard victory unlocks hidden weapon",()=>{const m=new MetaProgress();assert.equal(hardModeUnlocked(m.profile),false);m.profile.unlocked=META_CATALOG.filter(x=>!x.hardReward).map(x=>x.id);assert.equal(hardModeUnlocked(m.profile),true);assert.equal(m.discover("polyrhythm"),false);m.labyrinthVictory();assert.ok(!m.profile.unlocked.includes("polyrhythm"));m.labyrinthVictory(true);assert.ok(m.profile.unlocked.includes("polyrhythm"));});
test("patterns classify and simultaneous hits are preserved",()=>{const k=Array(16).fill(0),s=[...k];k[0]=k[8]=1;s[4]=s[12]=1;assert.equal(analyzePattern(k,s).style,"hybrid");s[0]=s[8]=1;assert.equal(analyzePattern(k,s).style,"harmonic");assert.equal(analyzePattern([],[]),null);});
test("bar creates turret repeating recorded steps with nine emitters",()=>{const poly=newPolyState(),g={poly,player:{weaponId:"polyrhythm",x:0,y:0},critters:[{x:100,y:0,r:10,mass:100}],shots:[],music:{},_lineClear:()=>true},stats={reach:650,count:9,effectRate:1,damage:85,pierce:0};polyStep(g,{id:1,step:0},stats);assert.ok(recordPolyHit(poly,{id:1,step:0},"kick",.9));assert.equal(recordPolyHit(poly,{id:2,step:1},"snare",.1),false);polyStep(g,{id:17,step:0},stats);assert.equal(poly.turrets.length,1);assert.equal(g.shots.length,9);polyStep(g,{id:18,step:1},stats);assert.equal(g.shots.length,9);for(let i=19;i<=81;i++)polyStep(g,{id:i,step:(i-1)%16},stats);assert.equal(poly.turrets.length,0);});
test("waves hit once and layout persists separately",()=>{const g={player:{x:0,y:0},poly:newPolyState(),critters:[{x:25,y:0,r:5,mass:100}],_lineClear:()=>true,_weaponHit(e,d){e.mass-=d;}};polyWave(g,"kick",{reach:100,damage:10});updatePolyWaves(g,.1);updatePolyWaves(g,.1);assert.equal(g.critters[0].mass,92);const l=normalizePadLayout({portrait:{kick:{x:.2,y:.3},opacity:.5}});assert.equal(l.portrait.kick.x,.2);assert.notEqual(l.landscape.kick.x,.2);});

test("colonies play their musical rhythm even without nearby targets",()=>{const poly=newPolyState(),sounds=[],g={poly,player:{weaponId:"polyrhythm",x:0,y:0},critters:[],shots:[],music:{polyVoice(style,e){sounds.push([style,e.step]);}},_lineClear:()=>true},stats={reach:650,count:1,effectRate:1,damage:85,pierce:0};polyStep(g,{id:1,step:0},stats);recordPolyHit(poly,{id:1,step:0},"kick",1);polyStep(g,{id:17,step:0},stats);assert.equal(poly.turrets.length,1);assert.deepEqual(sounds,[["heavy",0]]);assert.equal(g.shots.length,0);});

test("Polyrhythm is a mode exclusive organ, never an ordinary weapon choice",async()=>{const {availableWeapons,mutationOffer,startingWeapons}=await import("../src/game.js");const profile={labyrinthVisited:true,unlocked:META_CATALOG.map(x=>x.id)};assert.ok(hardModeUnlocked(profile));assert.ok(!availableWeapons(profile).some(w=>w.id==="polyrhythm"));assert.ok(!startingWeapons(profile).some(w=>w.id==="polyrhythm"));for(let i=0;i<20;i++)assert.ok(mutationOffer({weaponId:"polyrhythm",weaponSlots:["polyrhythm"],nodes:4,muts:[]},Math.random,profile).every(x=>!x.weapon));});
test("on-time and slightly late taps keep the nearest audible subdivision despite rendering latency",async()=>{
 const {FluxMusic}=await import("../src/audio.js");const m=new FluxMusic(),played=[],cancelled=[];
 m.ctx={currentTime:1.04};m.setPolyrhythmMode(true);let heard=1.008;m.resonatorAudibleTime=()=>heard;
 m.polyDrum=(pad,t)=>{played.push([pad,t]);return ()=>cancelled.push(pad);};
 m.resonatorGrid=[{id:1,step:0,t:1,period:.4},{id:2,step:1,t:1.1,period:.4},{id:3,step:2,t:1.2,period:.4}];
 m.queuePolyDrum("kick");m.queuePolyDrum("snare");assert.deepEqual(played,[["kick",1.043],["snare",1.043]]);
 const due=m.takePolyDrums(heard);assert.equal(due.length,2);assert.ok(due.every(e=>e.id===1&&e.t===1));
 m.queuePolyDrum("kick");assert.equal(played.length,2);
 heard=1.078;m.queuePolyDrum("kick");assert.deepEqual(played.at(-1),["kick",1.1]);assert.equal(m.takePolyDrums(1.09).length,0);
 assert.equal(m.takePolyDrums(1.1)[0].id,2);
 m.ctx.currentTime=1.23;heard=1.217;m.queuePolyDrum("snare");assert.equal(m.takePolyDrums(heard)[0].id,3);
 m.ctx.currentTime=1.5;heard=1.47;m.queuePolyDrum("kick");assert.equal(m.polyPendingPads.size,1);
 m._queuePendingPolyDrums({id:6,step:5,t:1.52,period:.4});assert.deepEqual(played.at(-1),["kick",1.52]);
 m.clearPolyDrums();assert.deepEqual(cancelled,["kick"]);assert.equal(m.takePolyDrums(1.6).length,0);
});

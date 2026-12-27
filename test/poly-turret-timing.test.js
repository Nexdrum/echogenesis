import test from "node:test";
import assert from "node:assert/strict";
import {FluxMusic} from "../src/audio.js";
import {newPolyState,polyStep,recordPolyHit} from "../src/polyrhythm.js";
import {newSequence,placeComponent} from "../src/sequence.js";
import {SLOT_ACHIEVEMENTS} from "../src/meta.js";
const profile={unlocked:["sequence-16","sequence-32"]};
const stats={reach:650,count:1,damage:85,pierce:0};
const entry=(id,step,t,bar=0)=>({id,step,t,bar,period:.5,swing:.34});
function fixture(){
 const m=new FluxMusic(),calls=[],cancelled=[],poly=newPolyState(),player={weaponId:"polyrhythm",sequence:newSequence(profile,"original","polyrhythm",2),x:0,y:0};
 const g={poly,player,meta:{profile},running:true,critters:[{x:100,y:0,r:10,mass:100}],shots:[],music:m,_lineClear:()=>true};
 m.ctx={currentTime:1.03};m.polyrhythmMode=true;m.resonatorAudibleTime=()=>m.ctx.currentTime-.02;
 m.polyCymbal=(style,component,volume,at)=>{const call={style,component,volume,at};calls.push(call);return ()=>cancelled.push(call);};
 return {m,g,calls,cancelled};
}
test("first colony note has Cornu forgiveness; all three layers then use exact swung transport timestamps",()=>{
 const {m,g,calls}=fixture();
 for(const style of ["heavy","hybrid","rapid"])g.poly.turrets.push({style,x:0,y:0,accuracy:1,stats});
 const a=entry(1,0,1),b=entry(2,1,1.1675),c=entry(3,2,1.335),d=entry(4,3,1.4175);
 m.resonatorGrid=[a,b,c,d];placeComponent(g.player.sequence,2,"acid",Array.from({length:32},(_,i)=>i));
 polyStep(g,a,stats);
 assert.equal(g.shots.length,1);
 assert.deepEqual(calls.map(x=>x.style).sort(),["heavy","hybrid","rapid","rapid"].sort());
 assert.ok(Math.abs(calls.find(x=>x.style==="heavy").at-1.034)<1e-9);
 assert.deepEqual(calls.filter(x=>x.style==="rapid").map(x=>x.at),[b.t,d.t]);
 assert.equal(calls.find(x=>x.style==="hybrid").at,c.t);
 assert.equal(calls.find(x=>x.style==="hybrid").component.venom,1);
 m.ctx.currentTime=b.t+.03;polyStep(g,b,stats);polyStep(g,b,stats);m._schedulePolyTurrets(b);
 assert.equal(calls.length,4);assert.equal(g.shots.length,2);
 const e=entry(5,4,1.5);m._schedulePolyTurrets(e);assert.equal(calls.at(-1).at,e.t);
 m.ctx.currentTime=1.9;m._schedulePolyTurrets(entry(9,8,1.8));assert.equal(calls.length,5);
});
test("replacement cancels future notes and preserves the already sounded downbeat",()=>{
 const {m,g,calls,cancelled}=fixture();const a=entry(1,0,1),b=entry(5,4,1.5);
 g.poly.turrets.push({style:"heavy",x:0,y:0,accuracy:1,stats});m.resonatorGrid=[a,b];polyStep(g,a,stats);
 m.ctx.currentTime=1.1;g.poly.turrets[0]={style:"heavy",x:400,y:0,accuracy:1,stats};
 m.syncPolyTurrets(g,a);assert.equal(cancelled.length,1);assert.equal(cancelled[0].at,b.t);
 assert.equal(calls.filter(x=>x.at<1.1).length,1);
 assert.equal(calls.at(-1).at,b.t);assert.equal(calls.at(-1).volume,.5);
 m._schedulePolyTurrets(b);assert.equal(calls.length,3);
});
test("pause, editor and room transitions cancel only unheard attacks; resume cannot replay stale entries",()=>{
 const {m,g,calls,cancelled}=fixture();const a=entry(1,0,1),b=entry(5,4,1.5);
 g.poly.turrets.push({style:"heavy",x:0,y:0,accuracy:1,stats});m.resonatorGrid=[a,b];polyStep(g,a,stats);
 m.ctx.currentTime=1.1;g.paused=true;m.clearPolyDrums();assert.deepEqual(cancelled.map(x=>x.at),[b.t]);
 m._schedulePolyTurrets(b);assert.equal(calls.length,2);
 g.paused=false;polyStep(g,a,stats);assert.equal(calls.length,3);assert.equal(calls.at(-1).at,b.t);
 g.pendingEvolve=true;m._schedulePolyTurrets(entry(9,8,2));assert.equal(cancelled.length,2);assert.equal(m.polyTurretHold,null);
 g.pendingEvolve=false;m.ctx.currentTime=1.65;g.poly=newPolyState();g.poly.turrets.push({style:"heavy",x:0,y:0,accuracy:1,stats});
 m.resonatorGrid=[b,entry(9,8,2)];polyStep(g,b,stats);assert.equal(calls.at(-1).at,2);assert.equal(calls.filter(x=>x.at===b.t).length,2);
});
test("newly earned colony can fire its first downbeat and respects rests and second measure",()=>{
 const {m,g,calls}=fixture();g.poly.last=entry(16,15,.875);recordPolyHit(g.poly,entry(9,8,.5),"snare",1);
 const a=entry(17,0,1,1),b=entry(21,4,1.5,1),c=entry(25,8,2,1);
 g.player.sequence[20].enabled=false;placeComponent(g.player.sequence,24,"acid",Array.from({length:32},(_,i)=>i));
 m.resonatorGrid=[a,b,c];polyStep(g,a,stats);
 assert.equal(g.poly.turrets.length,1);assert.equal(calls.length,2);assert.equal(calls[1].at,c.t);assert.equal(calls[1].component.venom,1);
 m.ctx.currentTime=b.t+.03;polyStep(g,b,stats);assert.equal(g.shots.length,1);assert.equal(calls.length,2);
});
test("cymbal cancellation stops both cached sample layers",()=>{
 const m=new FluxMusic(),sources=[];const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}),node=()=>({gain:param(),frequency:param(),Q:param(),playbackRate:param(),connect(){},start(){},stop(t){this.stopAt=t;}});
 m.ctx={currentTime:1,sampleRate:24000,createGain:node,createBiquadFilter:node,createBufferSource(){const s=node();sources.push(s);return s;},createBuffer(ch,n){const data=new Float32Array(n);return {getChannelData:()=>data};}};
 m.weaponInstrumentBus=node();const cancel=m.polyCymbal("rapid",{fission:1},1,1.5);assert.equal(sources.length,2);cancel();assert.ok(sources.every(s=>s.stopAt===1));
});

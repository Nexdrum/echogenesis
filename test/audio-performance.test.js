import test from "node:test";
import assert from "node:assert/strict";
import {FluxMusic} from "../src/audio.js";
import {BOSS_PROFILES,bossTellValues} from "../src/boss-audio.js";
import {metalGuitar} from "../src/metal-audio.js";
import {jazzVoice} from "../src/jazz-audio.js";
import {altVoice,scheduleAlt,ALT_SCORES} from "../src/alternative-audio.js";
const param=()=>({value:0,events:[],setValueAtTime(v,t){this.value=v;this.events.push(["set",v,t]);},linearRampToValueAtTime(v,t){this.value=v;this.events.push(["linear",v,t]);},exponentialRampToValueAtTime(v,t){this.value=v;this.events.push(["exp",v,t]);},setTargetAtTime(v,t){this.value=v;this.events.push(["target",v,t]);}});
function fixture(periodic=true){
 const osc=[],waves=[],links=[];
 const node=()=>({gain:param(),frequency:param(),Q:param(),detune:param(),delayTime:param(),connect(n){links.push([this,n]);},start(){},stop(){},setPeriodicWave(w){this.wave=w;}});
 const m=new FluxMusic();m.ctx={currentTime:1,sampleRate:48000,createGain:node,createBiquadFilter:node,createWaveShaper:node,createOscillator(){const o=node();osc.push(o);return o;},createBufferSource:node,createBuffer(ch,n){const data=new Float32Array(n);return {getChannelData(){return data;}};}};
 if(periodic)m.ctx.createPeriodicWave=(real,imag,options)=>{const wave={real,imag,options};waves.push(wave);return wave;};
 for(const key of ["musicBus","musicOutput","drumBus","touchFilter","stabDry","stabWet","pumpBus","delay","stabDelay","verb"])m[key]=node();
 return {m,osc,waves,links};
}
test("Metal boss is attenuated by more than 7 dB while retaining warning expression",()=>{
 assert.ok(20*Math.log10(BOSS_PROFILES.metal.level/.31)<-7);
 assert.ok(bossTellValues("metal",1).feedback<.15);
 assert.ok(bossTellValues("metal",1).drive>bossTellValues("metal",0).drive);
});
test("palm-muted chords use four oscillators, sustained chords retain six",()=>{
 const {m,osc}=fixture();metalGuitar(m,1.1,40,.1,.12,true,m.musicBus,true);assert.equal(osc.length,4);
 metalGuitar(m,1.3,40,.4,.12,false,m.musicBus,true);assert.equal(osc.length,10);
});
test("static organ and bowed string timbres use one cached waveform per instrument",()=>{
 const {m,osc,waves}=fixture();jazzVoice(m,1.1,48,.2,.1,"organ");jazzVoice(m,1.2,52,.2,.1,"organ");altVoice(m,1.1,48,.2,.1,"strings");altVoice(m,1.2,52,.2,.1,"strings");
 assert.equal(osc.length,4);assert.equal(waves.length,2);assert.equal(osc[0].wave,osc[1].wave);assert.equal(osc[2].wave,osc[3].wave);assert.ok(waves.every(w=>w.options.disableNormalization));
 assert.ok(Math.abs(waves[0].imag[1]-.57)<.00001);
});
test("acoustic steel guitar retains a decaying harmonic layer with two oscillators instead of six",()=>{
 const {m,osc,waves,links}=fixture();altVoice(m,1.1,48,.3,.1,"steel");assert.equal(osc.length,2);assert.equal(waves.length,2);
 assert.ok(Math.abs(waves[1].imag[2]-.42)<.00001);assert.ok(links.some(([a,b])=>a===osc[1]&&b.gain?.events.some(e=>e[0]==="exp"&&e[1]===.07)));
 altVoice(m,1.3,52,.3,.1,"steel");assert.equal(waves.length,2);assert.equal(osc[0].wave,osc[2].wave);
});
test("Alternative boss chord attack uses thirteen accompaniment oscillators rather than thirty-nine",()=>{
 const fast=fixture(),legacy=fixture(false);
 for(const {m} of [fast,legacy]){m.bossActive=true;scheduleAlt(m,0,1.1,ALT_SCORES[0]);}
 // One additional oscillator is the kick body, shared by both versions.
 assert.equal(fast.osc.length,14);assert.equal(legacy.osc.length,40);
});
test("unchanged analog axes do not repeatedly enqueue automation",()=>{
 const {m}=fixture();m.setMoveMod(0,-1,true);m.setAimMod(1,0,true);const f=m.touchFilter.frequency.events.length,w=m.stabWet.gain.events.length;
 for(let i=0;i<100;i++){m.setMoveMod(i/100,-1,true);m.setAimMod(1,i/100,true);}
 assert.equal(m.touchFilter.frequency.events.length,f);assert.equal(m.stabWet.gain.events.length,w);
});
test("late scheduler diagnostics count recovery without extending lookahead",()=>{
 const {m}=fixture();m.nextTime=.93;m._scheduleStep=()=>{};m._pump();assert.equal(m.audioLateRecoveries,1);assert.equal(m.audioWorstLateMs,70);
 m.nextTime=1.19;m._pump();assert.equal(m.audioLateRecoveries,1);
});

test("Original theme renders complete measures without throwing or repeating the downbeat",()=>{
 const {m}=fixture();m.leadBus=m.musicBus;m.feedbackBus=m.musicBus;m.backgroundInstrumentBus=m.musicBus;m.weaponInstrumentBus=m.musicBus;
 for(const section of ["menu","depth","labyrinth"]){
  const count=section==="depth"?8:section==="labyrinth"?3:1;
  for(let i=0;i<count;i++){
   if(section==="menu")m.setMenu();else if(section==="depth")m.setZone(i);else m.setLabyrinth(i,1);
   const z=m.score();m.resonatorGrid=[];m.kickClock=[];m.intensity=.4;
   for(let step=0;step<32;step++)assert.doesNotThrow(()=>m._scheduleStep(step,1+step*60/z.bpm/4,z),section+" "+i+" step "+step);
   assert.equal(m.resonatorGrid.at(-1).step,15);assert.equal(m.resonatorGrid.at(-1).bar,1);
  }
 }
});
test("a failed scheduled voice cannot repeat its subdivision",()=>{
 const {m}=fixture(),steps=[];m.nextTime=1.025;m.step=0;m._scheduleStep=(step)=>{steps.push(step);if(step===0)throw Error("synthetic audio fault");};
 for(let i=0;i<20;i++){m.ctx.currentTime=1+i*.042;m._pump();}
 assert.ok(steps.length>4);assert.deepEqual(steps,steps.map((_,i)=>i));assert.equal(m.audioScheduleErrors,1);assert.equal(m.audioLastScheduleError,"synthetic audio fault");
});

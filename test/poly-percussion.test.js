import test from "node:test";
import assert from "node:assert/strict";
import {FluxMusic,POLY_COLONY_MIX_GAIN} from "../src/audio.js";
import {THEMES} from "../src/themes.js";
import {POLY_PERCUSSION,polyPercussionLabels,polyPercussionProfile,synthPolyPercussion} from "../src/poly-percussion.js";
const styles=["heavy","hybrid","rapid"];
test("all 36 theme voices have distinct bounded samples at mobile sample rates",()=>{
 for(const sr of [24000,44100,48000]){
  const hashes=new Set();
  for(const t of THEMES)for(const style of styles){
   const p=polyPercussionProfile(t.id,style),data=new Float32Array(Math.floor(sr*p.length));synthPolyPercussion(data,sr,p,t.id,style);
   let hash=2166136261,peak=0,rms=0;for(const x of data){assert.ok(Number.isFinite(x)&&Math.abs(x)<=1);peak=Math.max(peak,Math.abs(x));rms+=x*x;hash=Math.imul(hash^Math.round(x*32767),16777619);}
   assert.ok(peak>.08&&Math.sqrt(rms/data.length)>.002,t.id+":"+style);
   hashes.add(hash);assert.equal(data[0],0);
  }
  assert.equal(hashes.size,36);
 }
 assert.equal(Object.keys(POLY_PERCUSSION).length,12);
});
test("cache is keyed by theme, role and sample rate and warmed before combat",()=>{
 const m=new FluxMusic();let created=0;
 m.ctx={currentTime:0,sampleRate:24000,createBuffer(ch,n){created++;const data=new Float32Array(n);return {length:n,getChannelData:()=>data};}};
 m.setPolyrhythmMode(true);assert.equal(created,3);const first=m._polyCymbalBuffer("heavy");assert.equal(created,3);
 m.theme=THEMES.find(t=>t.id==="primordial");m._warmPolyPercussion();assert.equal(created,6);assert.notEqual(m._polyCymbalBuffer("heavy"),first);
 assert.deepEqual(m.polyPercussionLabels(),["Hollow bone drum","Bone click","Seed rattle"]);
 m.theme=THEMES[0];assert.equal(m._polyCymbalBuffer("heavy"),first);assert.equal(created,6);
});
test("every theme preserves exact requested onset, volume scaling, mutations and cancellation",()=>{
 const m=new FluxMusic(),sources=[],gains=[],filters=[];const param=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.peak=v;},exponentialRampToValueAtTime(v){this.value=v;}}),node=()=>({gain:param(),frequency:param(),Q:param(),playbackRate:param(),connect(){},start(t){this.started=t;},stop(t){this.stopped=t;}});
 m.ctx={currentTime:1,sampleRate:24000,createBuffer(ch,n){const data=new Float32Array(n);return {getChannelData:()=>data};},createGain(){const n=node();gains.push(n);return n;},createBiquadFilter(){const n=node();filters.push(n);return n;},createWaveShaper:node,createBufferSource(){const n=node();sources.push(n);return n;}};
 m.weaponInstrumentBus=node();
 for(const t of THEMES){m.theme=t;for(const style of styles){const p=polyPercussionProfile(t.id,style),n=sources.length,k=gains.length;
  const cancel=m.polyCymbal(style,{fission:1},.5,2);assert.equal(sources.length,n+2);assert.equal(sources[n].started,2);assert.equal(sources[n].buffer,m._polyCymbalBuffer(style));assert.equal(gains[k].gain.peak,p.peak*.5*POLY_COLONY_MIX_GAIN);assert.ok(filters.at(-2).frequency.value>0);cancel();assert.equal(sources[n].stopped,1);assert.equal(sources[n+1].stopped,1);
 }}
 assert.ok(!m.polyCymbalError);
});

test("colony gain retains 65 percent of the original mix",()=>assert.equal(POLY_COLONY_MIX_GAIN,.65));

import test from "node:test";
import assert from "node:assert/strict";
import {compositeWave} from "../src/audio-waves.js";
import {primVoice} from "../src/primordial-audio.js";
import {neoVoice} from "../src/neoclassical-audio.js";
import {specVoice} from "../src/spectral-audio.js";
import {funkVoice} from "../src/funk-audio.js";
import {dubVoice} from "../src/dub-audio.js";
import {flamencoVoice} from "../src/flamenco-audio.js";
import {jazzVoice} from "../src/jazz-audio.js";
function fixture(fast=true){
 const oscillators=[],waves=[];
 const param=()=>({value:0,setValueAtTime(v){assert.ok(Number.isFinite(v));this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){assert.ok(v>0);this.value=v;}});
 const node=()=>({gain:param(),frequency:param(),Q:param(),connect(){},start(t){this.started=t;},stop(t){this.stopped=t;},setPeriodicWave(w){this.wave=w;}});
 const ctx={sampleRate:48000,currentTime:1,createGain:node,createBiquadFilter:node,createOscillator(){const o=node();oscillators.push(o);return o;}};
 if(fast)ctx.createPeriodicWave=(real,imag,options)=>{const w={real,imag,options};waves.push(w);return w;};
 return {m:{ctx,musicBus:node()},oscillators,waves};
}
test("composite wave preserves inharmonic ratios, phase weights and cache identity",()=>{
 const {m,waves}=fixture(),parts=[["sine",1,.72],["sine",2.01,.33],["sine",2.76,.18],["sine",5.13,.08]];
 const a=compositeWave(m,"bowl",parts);assert.equal(a.divisor,100);
 for(const [type,ratio,weight] of parts)assert.ok(Math.abs(a.wave.imag[Math.round(ratio*100)]-weight)<1e-6);
 assert.equal(compositeWave(m,"bowl",parts),a);assert.equal(waves.length,1);
 assert.equal(a.wave.options.disableNormalization,true);
 const g=compositeWave(m,"glass",[["sine",1,.78],["sine",3.006,.12],["sine",4.004,.07]]);
 assert.equal(g.divisor,500);assert.ok(Math.abs(g.wave.imag[1503]-.12)<1e-6);
});
for(const [name,voice,kind,count] of [["primordial",primVoice,"throat",1],["neoclassical",neoVoice,"harpsichord",2],["neoclassical",neoVoice,"cello",1],["spectral",specVoice,"glass",1],["spectral",specVoice,"bowl",2],["funk",funkVoice,"clav",1],["dub",dubVoice,"organ",1],["flamenco",flamencoVoice,"nylon",2],["jazz",jazzVoice,"piano",2]]){
 test(name+" "+kind+" uses "+count+" cached sources per note",()=>{
  const fast=fixture(),legacy=fixture(false);
  for(const x of [fast,legacy])voice(x.m,1.1,48,.35,.15,kind);
  assert.equal(fast.oscillators.length,count);assert.ok(legacy.oscillators.length>count);
  assert.ok(fast.oscillators.every(o=>o.started===1.1&&o.stopped>1.1));
  const w=fast.waves.length;voice(fast.m,1.5,50,.28,.15,kind);assert.equal(fast.waves.length,w);
 });
}

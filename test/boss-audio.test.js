import test from "node:test";
import assert from "node:assert/strict";
import {FluxMusic} from "../src/audio.js";
import {BOSS_PROFILES,bossTellValues} from "../src/boss-audio.js";
const param=()=>({value:0,events:[],setValueAtTime(v,t){this.value=v;this.events.push(["set",v,t]);},linearRampToValueAtTime(v,t){this.value=v;this.events.push(["linear",v,t]);},exponentialRampToValueAtTime(v,t){assert.ok(v>0);this.value=v;this.events.push(["exp",v,t]);},setTargetAtTime(v,t){this.value=v;this.events.push(["target",v,t]);},cancelScheduledValues(t){this.events.push(["cancel",t]);}});
function fixture(id){
 const links=[],osc=[],m=new FluxMusic();m.setTheme(id);m.setZone(0);
 const node=()=>({gain:param(),frequency:param(),Q:param(),detune:param(),delayTime:param(),connect(n){links.push([this,n]);},disconnect(){this.disconnected=true;},start(t){this.started=t;},stop(t){this.stopped=t;}});
 m.ctx={currentTime:1,sampleRate:8000,createGain:node,createOscillator(){const n=node();osc.push(n);return n;},createBiquadFilter:node,createWaveShaper:node,createBufferSource:node,createBuffer(ch,n){const a=new Float32Array(n);return {getChannelData(){return a;}};}};
 for(const k of ["musicBus","musicOutput","bossBus","bossFilter","touchFilter","stabDry","stabWet","stabDelay","delay","pumpBus","verb","drumBus","weaponInstrumentBus"])m[k]=node();
 return {m,links,osc};
}
for(const id of Object.keys(BOSS_PROFILES))test(id+" boss has continuous dedicated voice, warning expression and independent player controls",()=>{
 const {m,links,osc}=fixture(id);m.setBoss(true);const z=m.score();m._bossLayer(9,1.1,z);const d=m.bossDrone,count=osc.length;
 assert.equal(d.id,id);assert.ok(count>=5);assert.ok(links.some(([a,b])=>a===d.gain&&b===m.bossBus));assert.ok(!links.some(([a,b])=>a===d.gain&&b===m.bossFilter));
 const snap=()=>JSON.stringify(Object.values(d.parameters).map(n=>[n.gain?.value,n.frequency?.value,n.Q?.value]));
 const neutral=snap();m.setBossTell(1);assert.notEqual(snap(),neutral);const peak=snap();m.setMoveMod(0,-1,true);m.setAimMod(1,0,true);assert.equal(snap(),peak);m.setBossTell(0);assert.equal(snap(),neutral);
 const fr=d.partials[0].o.frequency.value;m._bossLayer(32,2,z);assert.notEqual(d.partials[0].o.frequency.value,fr);for(let s=33;s<96;s++)m._bossLayer(s,2+s*.1,z);assert.equal(osc.length,count);assert.equal(m.bossDrone,d);
 m.setBoss(false);assert.equal(m.bossDrone,null);assert.ok(osc.every(o=>Number.isFinite(o.stopped)));d.voices[0].onended();assert.ok(osc.every(o=>o.disconnected));
 m.setLabyrinth(2,3);m.setBoss(true);m._bossLayer(0,4,m.score());assert.equal(m.bossDrone.id,id);assert.notEqual(m.bossDrone,d);
});
test("each boss warning uses a distinct modulation parameter",()=>{
 assert.ok(bossTellValues("metal",1).drive>bossTellValues("metal",0).drive);
 assert.ok(bossTellValues("jazz",1).vibrato>bossTellValues("jazz",0).vibrato);
 assert.ok(bossTellValues("alternative",1).bow>bossTellValues("alternative",0).bow);
 assert.ok(bossTellValues("industrial",1).ring>bossTellValues("industrial",0).ring);
});
test("scheduler recovers from late frames without burst scheduling overdue attacks",()=>{
 const {m}=fixture("original");m.nextTime=.86;m.step=7;const calls=[];m._scheduleStep=(s,t)=>calls.push([s,t]);m._pump();
 assert.ok(calls.length>0&&calls.length<4);assert.equal(calls[0][0],7);assert.ok(calls[0][1]>=1.012);assert.ok(calls.every(([s,t],i)=>!i||t>calls[i-1][1]));assert.equal(m.delay.delayTime.events.length,1);
});
test("noise buffers are reused and original drum attacks fade in",()=>{
 const {m,links}=fixture("original");assert.equal(m._noiseBuffer("pick",.015,1),m._noiseBuffer("pick",.015,1));assert.notEqual(m._noiseBuffer("pick",.015,1),m._noiseBuffer("clap",.12,2));
 m._hat(1,.2);const g=links.find(([a,b])=>b===m.drumBus)[0];assert.equal(g.gain.events[0][1],.0001);assert.equal(g.gain.events[1][0],"linear");
});

test("scheduler uses the original low-latency lookahead without catching up past notes",()=>{
 const {m}=fixture("original");m.nextTime=1.19;const calls=[];m._scheduleStep=(s,t)=>calls.push(t);m._pump();assert.equal(calls.length,0);
 m.nextTime=1.02;m._pump();assert.ok(calls.length>0);assert.ok(calls.every(t=>t>=1.012&&t<1.18));
});

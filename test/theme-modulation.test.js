import test from "node:test";
import assert from "node:assert/strict";
import {FluxMusic} from "../src/audio.js";
import {modulationValues,MODULATION_LABELS} from "../src/theme-modulation.js";
const param=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){assert.ok(v>0);this.value=v;},setTargetAtTime(v){this.value=v;},cancelScheduledValues(){}});
function fixture(id){
 const links=[],oscillators=[];
 const node=()=>({gain:param(),frequency:param(),Q:param(),detune:param(),delayTime:param(),playbackRate:param(),connect(n){links.push([this,n]);},disconnect(){this.disconnected=true;},start(){},stop(){this.stopped=true;}});
 const m=new FluxMusic();m.setTheme(id);m.setZone(0);
 const c=m.ctx={currentTime:0,sampleRate:8000,createGain:node,createOscillator(){const n=node();oscillators.push(n);return n;},createBiquadFilter:node,createWaveShaper:node,createBufferSource:node,createBuffer(ch,n){const data=new Float32Array(n);return {getChannelData(){return data;}};}};
 for(const key of ["musicOutput","musicBus","drumBus","sfxDrumBus","weaponInstrumentBus","touchFilter","stabDry","stabWet","stabDelay","pumpBus","backgroundInstrumentBus","verb"])m[key]=node();
 m._refreshThemeModulation();m.setMoveMod(0,0,false);m.setAimMod(0,0,false);
 return {m,links,oscillators};
}
for(const id of ["metal","jazz","alternative","industrial"])test(id+" routes actual accompaniment through its independent modulation graph",()=>{
 const {m,links}=fixture(id),input=m.themeModBus,p=m.themeModulation.parameters;
 assert.ok(input);assert.ok(MODULATION_LABELS[id]);
 const snapshot=()=>Object.fromEntries(Object.entries(p).map(([k,n])=>[k,[n.gain?.value,n.frequency?.value,n.Q?.value]]));
 const neutral=snapshot();m.setMoveMod(0,-1,true);const up=snapshot();assert.notDeepEqual(up,neutral);m.setMoveMod(0,1,true);assert.notDeepEqual(snapshot(),up);m.setMoveMod(0,0,false);assert.deepEqual(snapshot(),neutral);
 m.setAimMod(-1,0,true);const left=snapshot();assert.notDeepEqual(left,neutral);m.setAimMod(1,0,true);assert.notDeepEqual(snapshot(),left);m.setAimMod(0,0,false);assert.deepEqual(snapshot(),neutral);
 for(const section of ["menu","depth","labyrinth"]){
  if(section==="menu")m.setMenu();else if(section==="labyrinth")m.setLabyrinth(2);else m.setZone(0);
  const z=m.score();links.length=0;m.kickClock=[];
  for(let s=0;s<16;s++)m._scheduleStep(s,1+s*60/z.bpm/4,z);
  assert.ok(links.some(([a,b])=>a!==input&&b===input),section+" sends accompaniment through effects");
  assert.ok(links.some(([a,b])=>b===m.drumBus));
  assert.ok(!links.some(([a,b])=>b===m.weaponInstrumentBus));
  assert.equal(m.kickClock.length,4);
 }
 links.length=0;m._nextGridTime=()=>1.1;m.weaponNote("needle");
 assert.ok(links.some(([a,b])=>b===m.weaponInstrumentBus));assert.ok(!links.some(([a,b])=>b===input));
});
test("the modulation modes actually differ and controls are independent",()=>{
 const metal=modulationValues("metal",-1,1),jazz=modulationValues("jazz",-1,1),alt=modulationValues("alternative",1,1),ind=modulationValues("industrial",-1,1);
 assert.ok(metal.frequency>2000&&metal.drive>5&&metal.wahGain>0);assert.ok(jazz.tone>0&&jazz.depth>.4);assert.ok(alt.body>0&&alt.room>2);assert.ok(ind.frequency>6000&&ind.depth>.5);
 assert.equal(modulationValues("metal",-1,0).frequency,metal.frequency);assert.equal(modulationValues("industrial",0,1).depth,ind.depth);
});
test("switching theme disposes old modulation nodes and restores original routing",()=>{
 const {m,oscillators}=fixture("jazz");const old=m.themeModBus;assert.equal(oscillators.length,1);m.setTheme("industrial");assert.ok(old.disconnected);assert.ok(oscillators[0].stopped);assert.notEqual(m.themeModBus,old);m.setTheme("original");assert.ok(oscillators[1].stopped);assert.equal(m.themeModBus,null);
 m.setMoveMod(0,-1,true);assert.equal(m.touchFilter.frequency.value,6000);m.setAimMod(1,0,true);assert.equal(m.stabWet.gain.value,.6);
});

test("new themes swap actual stick effects, preserve axis independence and increase transformative effect upward",()=>{
 const checks={metal:["pre","gain","wah","frequency"],jazz:["lfoGain","gain","tone","gain"],alternative:["send","gain","body","gain"],industrial:["mod","gain","sweep","frequency"]};
 for(const [id,[effect,ep,tone,tp]] of Object.entries(checks)){
  const {m}=fixture(id),p=m.themeModulation.parameters,e=()=>p[effect][ep].value,t=()=>p[tone][tp].value;
  const en=e(),tn=t();m.setMoveMod(1,0,true);assert.equal(e(),en);assert.equal(t(),tn);
  m.setMoveMod(0,-1,true);assert.ok(e()>en);assert.equal(t(),tn);const high=e();
  m.setAimMod(0,1,true);assert.equal(t(),tn);assert.equal(e(),high);
  m.setAimMod(1,0,true);assert.notEqual(t(),tn);assert.equal(e(),high);
  m.setMoveMod(0,1,true);assert.ok(e()<en);m.setMoveMod(0,0,false);assert.equal(e(),en);
  m.setAimMod(0,0,false);assert.equal(t(),tn);
 }
 assert.deepEqual(MODULATION_LABELS.original,{move:"Pad filter",aim:"Chord delay"});
 assert.equal(MODULATION_LABELS.industrial.move,"Ring modulation");assert.equal(MODULATION_LABELS.metal.aim,"Guitar wah");
});

test("Polyrhythm pads use the strong SFX drum bus in Original; cymbals and other themes retain weapon routing",()=>{for(const theme of ["original","metal","jazz","alternative","industrial"]){const {m,links}=fixture(theme);for(const pad of ["kick","snare"]){links.length=0;m.polyDrum(pad);assert.ok(links.some(([a,b])=>b===(theme==="original"?m.sfxDrumBus:m.weaponInstrumentBus)),theme+" "+pad);}for(const [i,style] of ["heavy","rapid","hybrid"].entries()){links.length=0;m.polyVoice(style,{id:i+1,step:i,chord:[0,4,7],root:48});assert.ok(links.some(([a,b])=>b===m.weaponInstrumentBus),theme+" "+style);assert.ok(!m.polyCymbalError);}}});

test("Polyrhythm leaves the backing percussion bus audible at normal gain",()=>{for(const theme of ["original","metal","jazz","alternative","industrial"]){const {m}=fixture(theme);m.drumBus.gain.value=.82;m.weaponInstrumentBus.gain.value=.12;m.setPolyrhythmMode(true);assert.equal(m.drumBus.gain.value,.82);assert.equal(m.weaponInstrumentBus.gain.value,.12);m.setMenu();assert.equal(m.drumBus.gain.value,.82);}});
test("Original Polyrhythm adds exactly one downbeat hat per measure and retains offbeats without backing kick or clap",()=>{
 const {m}=fixture("original"),played=[];m._kick=t=>played.push({kind:"kick",t});m._clap=t=>played.push({kind:"clap",t});m._hat=(t,v,open=false)=>played.push({kind:"hat",t,v,open});
 for(const name of ["_sidechain","_bass","_pad","_synthStab","_feedbackNote","_labPulse"])m[name]=()=>{};
 for(const [section,i] of [...Array.from({length:8},(_,i)=>["zone",i]),...Array.from({length:3},(_,i)=>["lab",i])]){
  if(section==="zone")m.setZone(i);else m.setLabyrinth(i,1);
  const z=m.score(),step=60/z.bpm/4;
  const run=active=>{m.setPolyrhythmMode(active);played.length=0;for(let s=0;s<32;s++)m._scheduleStep(s,1+s*step,z);return [...played];};
  const poly=run(true),normal=run(false);
  assert.ok(poly.every(x=>x.kind==="hat"));assert.ok(normal.some(x=>x.kind==="kick")&&normal.some(x=>x.kind==="clap"));
  const accents=poly.filter(x=>Math.round((x.t-1)/step)%16===0);
  assert.equal(accents.length,2);assert.ok(accents.every(x=>!x.open&&x.v===.30));
  assert.deepEqual(poly.filter(x=>Math.round((x.t-1)/step)%16!==0),normal.filter(x=>x.kind==="hat"));
 }
});
test("Polyrhythm suppresses kick and snare families but keeps the other theme percussion across depths and labyrinth",()=>{
 const specs={metal:["metalNoise",["hat","crash"],["kick","snare"]],jazz:["jazzNoise",["ride"],["kick","brush","cross"]],alternative:["altNoise",["shaker","cymbal"],["kick","snare"]],industrial:["indNoise",["clang","steam","tick"],["kick","snare"]]};
 for(const [theme,[bank,kept,removed]] of Object.entries(specs)){
  const {m}=fixture(theme);
  for(const section of [...Array.from({length:8},(_,i)=>["zone",i]),...Array.from({length:3},(_,i)=>["lab",i])]){
   if(section[0]==="zone")m.setZone(section[1]);else m.setLabyrinth(section[1],1);
   const run=active=>{m.setPolyrhythmMode(active);m[bank]=new Map();const z=m.score();for(let s=0;s<32;s++)m._scheduleStep(s,1+s*60/z.bpm/4,z);return [...m[bank].keys()].map(k=>k.split(":")[0]).sort();};
   const poly=run(true),normal=run(false);
   assert.ok(poly.length>0&&poly.every(k=>kept.includes(k)),theme+" "+section+" "+poly);
   assert.ok(normal.includes("kick")&&normal.some(k=>removed.includes(k)&&k!=="kick"));
   assert.deepEqual(poly,normal.filter(k=>!removed.includes(k)));
  }
 }
});

test("Original Polyrhythm kick uses the backing kick envelope and both pads bypass the quiet weapon bus",()=>{
 const {m,links,oscillators}=fixture("original"),t=1;
 links.length=0;const cancel=m.polyDrum("kick",t);
 assert.equal(oscillators.length,2);
 assert.equal(oscillators[0].frequency.value,43);
 assert.equal(oscillators[1].type,"triangle");
 assert.equal(links.filter(([a,b])=>b===m.sfxDrumBus).length,2);
 assert.ok(!links.some(([a,b])=>b===m.weaponInstrumentBus));
 assert.equal(typeof cancel,"function");cancel();assert.ok(oscillators.every(o=>o.stopped));
 links.length=0;m.polyDrum("snare",t);
 assert.ok(links.some(([a,b])=>b===m.sfxDrumBus));
 assert.ok(!links.some(([a,b])=>b===m.weaponInstrumentBus));
});

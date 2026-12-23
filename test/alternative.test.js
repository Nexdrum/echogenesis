import test from "node:test";
import assert from "node:assert/strict";
import {FluxMusic,ZONE_SCORES,MENU_SCORE,LAB_SCORES,WEAPON_VOICES} from "../src/audio.js";
import {ALT_SCORES,ALT_MENU,ALT_LAB,ALT_WEAPONS} from "../src/alternative-audio.js";
import {ALT_ART,altHue,altHabitat} from "../src/alternative.js";
import {themedHue} from "../src/metal.js";
import {GameOptions} from "../src/themes.js";
test("acoustic Alternative includes eight distinct arrangements and unchanged tempo",()=>{
 const m=new FluxMusic();m.setTheme("alternative");m.setMenu();assert.equal(m.score(),ALT_MENU);
 for(let i=0;i<8;i++){m.setZone(i);assert.equal(m.score(),ALT_SCORES[i]);assert.equal(m.targetBpm(),ZONE_SCORES[i].bpm);}
 assert.equal(new Set(ALT_SCORES.map(s=>JSON.stringify(s.pad))).size,8);
 for(let i=0;i<3;i++){m.setLabyrinth(i);assert.equal(m.score(),ALT_LAB[i]);assert.equal(m.targetBpm(),LAB_SCORES[i].bpm);}
 m.setTheme("original");m.setMenu();assert.equal(m.score(),MENU_SCORE);
});
function fixture(){
 const routes=[],starts=[],types=[];
 const param=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){assert.ok(v>0);this.value=v;}});
 const node=()=>({gain:param(),frequency:param(),Q:param(),connect(n){routes.push(n);},start(t){starts.push(t);if(this.type)types.push(this.type);},stop(){}});
 const m=new FluxMusic();m.setTheme("alternative");m.ctx={currentTime:0,sampleRate:8000,createGain:node,createOscillator:node,createBiquadFilter:node,createBufferSource:node,createBuffer(ch,n){const data=new Float32Array(n);return {getChannelData(){return data;}};}};
 m.musicBus=node();m.drumBus=node();m.weaponInstrumentBus=node();return {m,routes,starts,types};
}
test("acoustic music is routed separately, uses clean partials and preserves quarter heartbeat",()=>{const {m,routes,starts,types}=fixture();m.setZone(5);const z=m.score();for(let s=0;s<16;s++)m._scheduleStep(s,s*60/z.bpm/4,z);assert.equal(m.kickClock.length,4);assert.ok(starts.length>30);assert.ok(routes.includes(m.musicBus));assert.ok(routes.includes(m.drumBus));assert.ok(!routes.includes(m.weaponInstrumentBus));assert.ok(types.every(t=>t==="sine"));m.muted=true;m.kickClock=[];for(let s=0;s<16;s++)m._scheduleStep(s,s*60/z.bpm/4,z);assert.equal(m.kickClock.length,4);});
test("all weapon voices use the acoustic effects path",()=>{const {m,routes,starts}=fixture();m._nextGridTime=()=>.1;assert.deepEqual(Object.keys(ALT_WEAPONS).sort(),Object.keys(WEAPON_VOICES).sort());for(const id of Object.keys(WEAPON_VOICES))m.weaponNote(id);assert.ok(starts.length>15);assert.ok(routes.includes(m.weaponInstrumentBus));assert.ok(!routes.includes(m.musicBus));});
test("Alternative colors and persistent selection",()=>{assert.equal(ALT_ART.length,8);assert.equal(new Set(ALT_ART.map(a=>a.sky[0])).size,8);assert.equal(themedHue(150,"original"),150);assert.equal(themedHue(150,"alternative"),altHue(150));assert.ok(["fern","mushroom","root"].includes(altHabitat("grass",.3,0).kind));const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};new GameOptions(storage).update({theme:"alternative"});assert.equal(new GameOptions(storage).values.theme,"alternative");});

test("Cornu follows Alternative chord quality instead of transposing the tonic mode",async()=>{
 const {sequencePitch}=await import("../src/audio.js");
 const {ALT_SCORES,ALT_MENU,ALT_LAB}=await import("../src/alternative-audio.js");
 const z=ALT_SCORES[0],entry={root:z.root,scale:z.scale,chord:z.pad[1]};
 assert.deepEqual([0,2,4,2].map(p=>sequencePitch(entry,z,p)),[57,60,64,60]); // A C E C, not A C# E C#
 assert.deepEqual(Array.from({length:7},(_,i)=>sequencePitch(entry,z,i)),[57,59,60,62,64,65,67]);
 for(const score of [...ALT_SCORES,ALT_MENU,...ALT_LAB])for(const chord of score.pad){
  const entry={root:score.root,scale:score.scale,chord},root=sequencePitch(entry,score,0),pcs=chord.map(n=>((n-chord[0])%12+12)%12);
  const third=sequencePitch(entry,score,2)-root,fifth=sequencePitch(entry,score,4)-root;
  assert.equal(root,score.root+chord[0]+12);
  if(pcs.includes(3)&&!pcs.includes(4))assert.equal(third,3,score.name+" "+chord);
  if(pcs.includes(4)&&!pcs.includes(3))assert.equal(third,4,score.name+" "+chord);
  if(pcs.includes(7))assert.equal(fifth,7);
  else if(pcs.includes(6)&&!pcs.includes(8))assert.equal(fifth,6);
  else if(pcs.includes(8)&&!pcs.includes(6))assert.equal(fifth,8);
 }
});
test("Cornu oscillator actually plays the minor third of the current Alternative chord",()=>{
 const {m}=fixture();m.setZone(0);const z=m.score(),entry={root:z.root,scale:z.scale,chord:z.pad[1],period:60/z.bpm};
 const original=m.ctx.createOscillator,notes=[];m.ctx.createOscillator=()=>{const o=original.call(m.ctx),start=o.start;o.start=function(t){notes.push(this.frequency.value);return start.call(this,t);};return o;};
 m.cornuNote(entry,2);assert.equal(notes.length,1);assert.ok(Math.abs(notes[0]-440*2**((60-69)/12))<1e-7);
});

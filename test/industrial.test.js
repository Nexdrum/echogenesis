import test from "node:test";
import assert from "node:assert/strict";
import {FluxMusic,ZONE_SCORES,MENU_SCORE,LAB_SCORES,WEAPON_VOICES} from "../src/audio.js";
import {IND_SCORES,IND_MENU,IND_LAB,IND_WEAPONS} from "../src/industrial-audio.js";
import {IND_ART,indHue,indHabitat} from "../src/industrial.js";
import {themedHue} from "../src/metal.js";
import {GameOptions,THEMES} from "../src/themes.js";
test("Industrial includes eight distinct scores, menu and labyrinth at unchanged tempo",()=>{
 const m=new FluxMusic();m.setTheme("industrial");m.setMenu();assert.equal(m.score(),IND_MENU);
 for(let i=0;i<8;i++){m.setZone(i);assert.equal(m.score(),IND_SCORES[i]);assert.equal(m.targetBpm(),ZONE_SCORES[i].bpm);assert.equal(m.score().riff.length,16);}
 assert.equal(new Set(IND_SCORES.map(s=>JSON.stringify(s.riff))).size,8);
 for(let i=0;i<3;i++){m.setLabyrinth(i);assert.equal(m.score(),IND_LAB[i]);assert.equal(m.targetBpm(),LAB_SCORES[i].bpm);}
 m.setTheme("original");m.setMenu();assert.equal(m.score(),MENU_SCORE);
});
function fixture(){
 const routes=[],starts=[],types=[],curves=[];
 const param=()=>({value:0,setValueAtTime(v){assert.ok(Number.isFinite(v));this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){assert.ok(v>0);this.value=v;}});
 const node=()=>({gain:param(),frequency:param(),Q:param(),connect(n){routes.push(n);},start(t){starts.push(t);if(this.type)types.push(this.type);},stop(){}});
 const m=new FluxMusic();m.setTheme("industrial");m.ctx={currentTime:0,sampleRate:8000,createGain:node,createOscillator:node,createBiquadFilter:node,createBufferSource:node,createWaveShaper(){const n=node();Object.defineProperty(n,"curve",{set(v){curves.push(v);}});return n;},createBuffer(ch,n){const data=new Float32Array(n);return {getChannelData(){return data;}};}};
 m.musicBus=node();m.drumBus=node();m.weaponInstrumentBus=node();return {m,routes,starts,types,curves};
}
test("industrial synths use distortion and route music and effects independently",()=>{const {m,routes,starts,types,curves}=fixture();m.setZone(5);const z=m.score();for(let s=0;s<16;s++)m._scheduleStep(s,s*60/z.bpm/4,z);assert.equal(m.kickClock.length,4);assert.ok(starts.length>30);assert.ok(routes.includes(m.musicBus));assert.ok(routes.includes(m.drumBus));assert.ok(!routes.includes(m.weaponInstrumentBus));assert.ok(types.includes("sawtooth"));assert.ok(curves.length>0);assert.ok(curves.every(c=>c.every(v=>Math.abs(v)<=.751)));});
test("all weapons have industrial effects voices",()=>{const {m,routes,starts}=fixture();m._nextGridTime=()=>.1;assert.deepEqual(Object.keys(IND_WEAPONS).sort(),Object.keys(WEAPON_VOICES).sort());for(const id of Object.keys(WEAPON_VOICES))m.weaponNote(id);assert.ok(starts.length>15);assert.ok(routes.includes(m.weaponInstrumentBus));assert.ok(!routes.includes(m.musicBus));});
test("all twelve themes retain a quarter-note heartbeat at their own score tempo",()=>{
 const legacy=new Set(["original","metal","jazz","alternative","industrial"]);
 assert.equal(THEMES.length,12);
 for(const theme of THEMES){
  assert.equal(theme.enabled,true);
  const m=new FluxMusic();m.setTheme(theme.id);m.ctx={currentTime:0};m.muted=true;
  for(let zone=0;zone<8;zone++){
   m.setZone(zone);m.kickClock=[];
   const z=m.score(),period=60/z.bpm;
   assert.ok(Number.isFinite(z.bpm)&&z.bpm>0,theme.id);
   assert.equal(m.targetBpm(),z.bpm,theme.id+" base tempo");
   if(legacy.has(theme.id))assert.equal(z.bpm,ZONE_SCORES[zone].bpm,theme.id+" legacy tempo");
   for(let s=0;s<16;s++)m._scheduleStep(s,s*period/4,z);
   assert.equal(m.kickClock.length,4,theme.id+" quarter pulses");
   for(const [i,beat] of m.kickClock.entries()){
    assert.equal(beat.beat,i);
    assert.ok(Math.abs(beat.t-i*period)<1e-9);
    assert.equal(beat.period,period);
    assert.equal(beat.ratio,1);
   }
  }
 }
});
test("industrial palette and persistent selection",()=>{assert.equal(IND_ART.length,8);assert.equal(new Set(IND_ART.map(a=>a.sky[0])).size,8);assert.equal(themedHue(150,"original"),150);assert.equal(themedHue(150,"industrial"),indHue(150));assert.ok(["conduit","coil","plate"].includes(indHabitat("grass",.3,0).kind));const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};new GameOptions(storage).update({theme:"industrial"});assert.equal(new GameOptions(storage).values.theme,"industrial");});

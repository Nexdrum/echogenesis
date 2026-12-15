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

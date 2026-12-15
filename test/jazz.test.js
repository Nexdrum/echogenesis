import test from "node:test";
import assert from "node:assert/strict";
import {FluxMusic,ZONE_SCORES,MENU_SCORE,LAB_SCORES,WEAPON_VOICES} from "../src/audio.js";
import {METAL_SCORES} from "../src/metal-audio.js";
import {JAZZ_SCORES,JAZZ_MENU,JAZZ_LAB,JAZZ_WEAPONS,scheduleJazz,jazzVoice} from "../src/jazz-audio.js";
import {JAZZ_ART,jazzHue,jazzHabitat} from "../src/jazz.js";
import {themedHue} from "../src/metal.js";
import {GameOptions} from "../src/themes.js";
test("Jazz offers eight unique extended-chord arrangements, menu and labyrinth at unchanged tempo",()=>{
 const m=new FluxMusic();m.setTheme("jazz");m.setMenu();assert.equal(m.score(),JAZZ_MENU);
 for(let i=0;i<8;i++){m.setZone(i);assert.equal(m.score(),JAZZ_SCORES[i]);assert.equal(m.targetBpm(),ZONE_SCORES[i].bpm);assert.ok(m.score().pad.every(c=>c.length===5));}
 assert.equal(new Set(JAZZ_SCORES.map(s=>JSON.stringify(s.pad))).size,8);
 for(let i=0;i<3;i++){m.setLabyrinth(i);assert.equal(m.score(),JAZZ_LAB[i]);assert.equal(m.targetBpm(),LAB_SCORES[i].bpm);}
 m.setTheme("metal");m.setZone(0);assert.equal(m.score(),METAL_SCORES[0]);m.setTheme("original");m.setMenu();assert.equal(m.score(),MENU_SCORE);
});
test("Jazz leaves one logical heartbeat per quarter, even muted",()=>{const m=new FluxMusic();m.setTheme("jazz");m.setZone(0);m.ctx={currentTime:0};m.muted=true;const z=m.score();for(let s=0;s<16;s++)m._scheduleStep(s,s*60/z.bpm/4,z);assert.equal(m.kickClock.length,4);});
function fixture(){
 const routes=[],starts=[];
 const param=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){assert.ok(v>0);this.value=v;}});
 const node=()=>({gain:param(),frequency:param(),Q:param(),connect(n){routes.push(n);},start(t){starts.push(t);},stop(){}});
 const m=new FluxMusic();m.setTheme("jazz");m.ctx={currentTime:0,sampleRate:8000,createGain:node,createOscillator:node,createBiquadFilter:node,createBufferSource:node,createBuffer(ch,n){const data=new Float32Array(n);return {getChannelData(){return data;}};}};
 m.musicBus=node();m.drumBus=node();m.weaponInstrumentBus=node();return {m,routes,starts};
}
test("Jazz scheduler produces audible notes and drums exclusively on music paths",()=>{const {m,routes,starts}=fixture();m.setZone(0);const z=m.score();for(let s=0;s<16;s++)m._scheduleStep(s,s*60/z.bpm/4,z);assert.equal(m.kickClock.length,4);assert.ok(starts.length>30);assert.ok(routes.includes(m.musicBus));assert.ok(routes.includes(m.drumBus));assert.ok(!routes.includes(m.weaponInstrumentBus));});
test("Jazz weapon voices cover all weapons and route only to effects",()=>{const {m,routes,starts}=fixture();m._nextGridTime=()=>.1;assert.deepEqual(Object.keys(JAZZ_WEAPONS).sort(),Object.keys(WEAPON_VOICES).sort());for(const id of Object.keys(WEAPON_VOICES))m.weaponNote(id);assert.ok(starts.length>15);assert.ok(routes.includes(m.weaponInstrumentBus));assert.ok(!routes.includes(m.musicBus));});
test("Jazz visual identity and selection persist without changing original hues",()=>{assert.equal(JAZZ_ART.length,8);assert.equal(new Set(JAZZ_ART.map(a=>a.sky[0])).size,8);assert.equal(themedHue(150,"original"),150);assert.equal(themedHue(150,"jazz"),jazzHue(150));assert.ok(["ribbon","fan","lantern"].includes(jazzHabitat("grass",.3,0).kind));const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};new GameOptions(storage).update({theme:"jazz"});assert.equal(new GameOptions(storage).values.theme,"jazz");});

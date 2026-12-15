import test from "node:test";
import assert from "node:assert/strict";
import {FluxMusic,ZONE_SCORES,MENU_SCORE,LAB_SCORES} from "../src/audio.js";
import {METAL_SCORES,METAL_MENU,METAL_LAB,scheduleMetal} from "../src/metal-audio.js";
import {METAL_ART,metalHue,themedHue,metalHabitat} from "../src/metal.js";
import {GameOptions} from "../src/themes.js";
test("Metal has separate eight compositions, menu and labyrinth without altering base tempo",()=>{
 const m=new FluxMusic();m.setTheme("metal");m.setMenu();assert.equal(m.score(),METAL_MENU);
 for(let i=0;i<8;i++){m.setZone(i);assert.equal(m.score(),METAL_SCORES[i]);assert.equal(m.targetBpm(),ZONE_SCORES[i].bpm);assert.equal(m.score().riff.length,16);}
 assert.equal(new Set(METAL_SCORES.map(s=>JSON.stringify(s.riff))).size,8);
 for(let i=0;i<3;i++){m.setLabyrinth(i);assert.equal(m.score(),METAL_LAB[i]);assert.equal(m.targetBpm(),LAB_SCORES[i].bpm);}
 m.setTheme("original");m.setMenu();assert.equal(m.score(),MENU_SCORE);
});
test("Metal preserves one logical heartbeat per quarter even when muted",()=>{
 const m=new FluxMusic();m.setTheme("metal");m.setZone(5);m.ctx={currentTime:0};m.muted=true;const z=m.score();for(let s=0;s<16;s++)m._scheduleStep(s,s*60/z.bpm/4,z);assert.equal(m.kickClock.length,4);
});
test("Metal palette has eight depths and original hue is untouched",()=>{
 assert.equal(METAL_ART.length,8);assert.equal(new Set(METAL_ART.map(a=>a.sky[0])).size,8);
 for(const h of [0,50,140,220,359]){assert.equal(themedHue(h,"original"),h);assert.ok(Number.isFinite(metalHue(h)));}
 assert.ok(["slag","fang","thorn","rib"].includes(metalHabitat("grass",.3,0).kind));
});
test("Metal selection persists",()=>{const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};new GameOptions(storage).update({theme:"metal"});assert.equal(new GameOptions(storage).values.theme,"metal");});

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
 const param=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){assert.ok(v>0);this.value=v;},setTargetAtTime(v){this.value=v;},cancelScheduledValues(){}});
 const node=()=>({gain:param(),frequency:param(),Q:param(),connect(n){routes.push(n);},start(t){starts.push(t);},stop(){}});
 const m=new FluxMusic();m.setTheme("jazz");m.ctx={currentTime:0,sampleRate:8000,createGain:node,createOscillator:node,createBiquadFilter:node,createBufferSource:node,createBuffer(ch,n){const data=new Float32Array(n);return {getChannelData(){return data;}};}};
 m.musicBus=node();m.drumBus=node();m.weaponInstrumentBus=node();return {m,routes,starts};
}
test("Jazz scheduler produces audible notes and drums exclusively on music paths",()=>{const {m,routes,starts}=fixture();m.setZone(0);const z=m.score();for(let s=0;s<16;s++)m._scheduleStep(s,s*60/z.bpm/4,z);assert.equal(m.kickClock.length,4);assert.ok(starts.length>30);assert.ok(routes.includes(m.musicBus));assert.ok(routes.includes(m.drumBus));assert.ok(!routes.includes(m.weaponInstrumentBus));});
test("Jazz weapon voices cover all weapons and route only to effects",()=>{const {m,routes,starts}=fixture();m._nextGridTime=()=>.1;assert.deepEqual(Object.keys(JAZZ_WEAPONS).sort(),Object.keys(WEAPON_VOICES).sort());for(const id of Object.keys(WEAPON_VOICES))m.weaponNote(id);assert.ok(starts.length>15);assert.ok(routes.includes(m.weaponInstrumentBus));assert.ok(!routes.includes(m.musicBus));});
test("Jazz visual identity and selection persist without changing original hues",()=>{assert.equal(JAZZ_ART.length,8);assert.equal(new Set(JAZZ_ART.map(a=>a.sky[0])).size,8);assert.equal(themedHue(150,"original"),150);assert.equal(themedHue(150,"jazz"),jazzHue(150));assert.ok(["ribbon","fan","lantern"].includes(jazzHabitat("grass",.3,0).kind));const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};new GameOptions(storage).update({theme:"jazz"});assert.equal(new GameOptions(storage).values.theme,"jazz");});

test("shared Jazz grid swings all sixteenths, preserves quarter beats and straight scores",()=>{
 for(const [theme,zone,swing] of [["jazz",0,.34],["jazz",3,.4],["jazz",4,0],["jazz",5,0],["original",0,0]]){
  const {m}=fixture();m.setTheme(theme);m.setZone(zone);m.muted=true;const z=m.score(),period=60/z.bpm;
  m.currentBpm=z.bpm;m.nextTime=.1;m.step=0;m.delay={delayTime:{setTargetAtTime(){}}};
  for(let i=0;i<150;i++){m.ctx.currentTime=i*.02;m._pump();if(m.resonatorGrid.length>=17)break;}
  const entries=m.resonatorGrid;assert.ok(entries.length>=17);assert.equal(m.audioScheduleErrors||0,0);
  const first=entries[0].t;
  for(let i=0;i<=16;i++){const offset=[0,(1+swing)/4,(1+swing)/2,(3+swing)/4][i%4];assert.ok(Math.abs(entries[i].t-first-period*(Math.floor(i/4)+offset))<1e-8,theme+" "+zone+" "+i);assert.equal(entries[i].step,i%16);assert.equal(entries[i].swing,swing);}
  assert.ok(Math.abs(entries[16].t-first-4*period)<1e-8);
 }
});
test("Jazz accompaniment uses the same swung onset as the sequencer without double swing",()=>{
 const {m,starts}=fixture();m.setZone(0);const z=m.score(),t=1+60/z.bpm*(1+z.swing)/2;
 m._scheduleStep(2,t,z);assert.ok(starts.length>0);assert.ok(starts.every(start=>Math.abs(start-t)<1e-9));assert.equal(m.resonatorGrid[0].t,t);
});
test("Polyrhythm quantization honors the longer and shorter Jazz intervals",()=>{
 const {m}=fixture();m.setZone(0);m.setPolyrhythmMode(true);
 const period=60/m.score().bpm,swing=m.score().swing;
 const offsets=[0,(1+swing)/4,(1+swing)/2,(3+swing)/4,1];
 m.resonatorGrid=offsets.map((n,i)=>({id:i+1,step:i,t:1+n*period,period,swing}));
 const played=[];m.polyDrum=(pad,t)=>played.push([pad,t]);
 let heard=1+period*(1+swing)/8-.002;m.resonatorAudibleTime=()=>heard;m.ctx.currentTime=heard+.01;
 // Near the middle of the long interval, beyond the old straight tolerance.
 assert.ok(heard-1>period/8+.012);m.queuePolyDrum("kick");assert.equal(m.polyDrumQueue[0].step,0);assert.equal(m.polyPendingPads.size,0);
 heard=m.resonatorGrid[2].t-.002;m.ctx.currentTime=heard+.01;m.queuePolyDrum("snare");assert.equal(m.polyDrumQueue[1].step,2);assert.ok(m.polyHitState().accuracy>.9);assert.equal(played.length,2);
});

import test from "node:test";
import assert from "node:assert/strict";
import {FluxMusic} from "../src/audio.js";
import {THEMES} from "../src/themes.js";
import {rehearsalDestination,rehearsalScore,setRehearsal} from "../src/sanctuary-rehearsal.js";
test("rehearsal resolves the next depth, fresh expeditions, final refuge and Labyrinth",()=>{
 assert.deepEqual(rehearsalDestination(null),{kind:"depth",index:0,label:"Depth 1"});
 for(let i=0;i<8;i++)assert.equal(rehearsalDestination({nextZone:i}).index,i);
 assert.equal(rehearsalDestination({nextZone:7,final:true}).index,7);
 assert.deepEqual(rehearsalDestination({nextZone:7,final:true,maze:{seed:23}}),{kind:"labyrinth",index:0,level:1,label:"Labyrinth"});
});
test("all 12 theme packs rehearse the exact combat score and return to the menu transport",()=>{
 for(const theme of THEMES){
  const m=new FluxMusic();m.setTheme(theme.id);
  for(let i=0;i<8;i++){
   const d=rehearsalDestination({nextZone:i});m.setZone(i);const combat=m.score();
   m.setPressure(5);m.step=41;m.grid=[.2];m.kickClock=[{t:1}];
   assert.equal(m.sanctuaryScore(d),combat);assert.equal(m.setSanctuaryRehearsal(d),combat);
   assert.equal(m.menuMode,false);assert.equal(m.zone,i);assert.equal(m.labTheme,null);assert.equal(m.pressure,0);assert.equal(m.bossActive,false);assert.equal(m.currentBpm,combat.bpm);assert.equal(m.targetBpm(),combat.bpm);assert.equal(m.step,0);assert.deepEqual(m.grid,[]);assert.deepEqual(m.kickClock,[]);
   m.setSanctuaryRehearsal(null);assert.equal(m.menuMode,true);assert.equal(m.score(),m.scorePack.menu);
  }
  const d=rehearsalDestination({nextZone:7,final:true,maze:{}});m.setZone(7);m.setLabyrinth(0,1);const lab=m.score();
  m.setSanctuaryRehearsal(d);assert.equal(m.score(),lab);assert.equal(m.labIntensity,1);assert.equal(m.targetBpm(),lab.bpm);
 }
});
test("theme switching retains rehearsal destination and selects its own harmony and tempo",()=>{
 const m=new FluxMusic(),d=rehearsalDestination({nextZone:3});m.setSanctuaryRehearsal(d);
 for(const theme of THEMES){m.setTheme(theme.id);assert.equal(m.score(),rehearsalScore(m.scorePack,d));assert.equal(m.zone,3);assert.equal(m.menuMode,false);assert.equal(m.currentBpm,m.score().bpm);}
});
test("rehearsal switching clears preview and reuses the existing clock without another scheduler",()=>{
 const events=[],music={ctx:{currentTime:20},timer:123,scorePack:{menu:{bpm:96},zones:Array.from({length:8},(_,i)=>({bpm:100+i})),labyrinth:[{bpm:144}]},zone:0,
 setMenu(){events.push("menu");this.preview=null;this.menuMode=true;this.labTheme=null;},setZone(i){events.push("zone");this.menuMode=false;this.zone=i;},setLabyrinth(i,l){events.push("lab");this.labTheme=i;this.labIntensity=l;},setIntensity(v){this.intensity=v;},score(){return this.menuMode?this.scorePack.menu:this.labTheme==null?this.scorePack.zones[this.zone]:this.scorePack.labyrinth[this.labTheme];},preview:{},grid:[1],kickClock:[2],step:8};
 setRehearsal(music,rehearsalDestination({nextZone:7,maze:{}}));assert.deepEqual(events,["menu","zone","lab"]);assert.equal(music.preview,null);assert.equal(music.currentBpm,144);assert.equal(music.nextTime,20.06);assert.equal(music.timer,123);assert.equal(music.step,0);assert.deepEqual(music.grid,[]);
 setRehearsal(music,null);assert.equal(music.currentBpm,96);assert.equal(music.timer,123);
});
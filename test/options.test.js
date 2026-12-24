import test from "node:test";
import assert from "node:assert/strict";
import {GameOptions,THEMES,resolveTheme,normalizeOptions,OPTIONS_KEY} from "../src/themes.js";
import {FluxMusic,MENU_SCORE,ZONE_SCORES,LAB_SCORES} from "../src/audio.js";
test("all twelve themes are available; unknown choices fall back",()=>{
 assert.deepEqual(THEMES.map(t=>t.name),["EDM","Metal","Jazz","Alternative","Industrial","Primordial","Neoclassical","Spectral","Chiptune","Dub","Funk","Flamenco"]);
 assert.deepEqual(THEMES.filter(t=>t.enabled).map(t=>t.id),["original","metal","jazz","alternative","industrial","primordial","neoclassical","spectral","chiptune","dub","funk","flamenco"]);
 for(const id of ["missing",undefined])assert.equal(resolveTheme(id).id,"original");
});
test("settings persist separately from progression and accept zero",()=>{
 const data=new Map([["echogenesis.meta.v1","unchanged"]]);const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 const a=new GameOptions(storage);assert.deepEqual(a.values,{theme:"original",musicVolume:1,sfxVolume:1});
 assert.equal(a.update({musicVolume:0,sfxVolume:.37,theme:"missing"}),true);
 assert.deepEqual(new GameOptions(storage).values,{theme:"original",musicVolume:0,sfxVolume:.37});
 assert.equal(data.get("echogenesis.meta.v1"),"unchanged");
 assert.ok(data.has(OPTIONS_KEY));assert.deepEqual(normalizeOptions({musicVolume:-1,sfxVolume:3}),{theme:"original",musicVolume:0,sfxVolume:1});
 data.set(OPTIONS_KEY,"invalid");assert.equal(new GameOptions(storage).values.musicVolume,1);
});
test("audio settings control independent outputs without disabling the rhythmic clock",()=>{
 const m=new FluxMusic();m.setVolumes(.3,0);assert.equal(m.musicVolume,.3);assert.equal(m.sfxVolume,0);
 const gain=()=>({gain:{setTargetAtTime(v){this.value=v;}}});
 m.ctx={currentTime:1};m.musicOutput=gain();m.sfxOutput=gain();m.setVolumes(0,.8);
 assert.equal(m.musicOutput.gain.value,0);assert.equal(m.sfxOutput.gain.value,.8);assert.equal(m.muted,false);
 m.kickClock=[{t:1,period:.5,ratio:1}];assert.equal(m.pulseState(1).pulse,1);
});
test("Original keeps all existing scores and unknown themes cannot replace them",()=>{
 const m=new FluxMusic();m.setTheme("missing");m.setMenu();assert.equal(m.score(),MENU_SCORE);m.setZone(3);assert.equal(m.score(),ZONE_SCORES[3]);m.setLabyrinth(2);assert.equal(m.score(),LAB_SCORES[2]);
});

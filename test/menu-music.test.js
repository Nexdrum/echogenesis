import test from "node:test";
import assert from "node:assert/strict";
import {FluxMusic} from "../src/audio.js";
import {MENU_SONGS,scheduleMenuMusic} from "../src/menu-music.js";
import {THEMES,normalizeOptions} from "../src/themes.js";
test("all renamed themes retain their saved IDs and audiovisual dispatch keys",()=>{
 assert.equal(new Set(THEMES.map(t=>t.name)).size,12);
 for(const t of THEMES){assert.equal(normalizeOptions({theme:t.id}).theme,t.id);assert.equal(t.audio,t.id);assert.equal(t.visual,t.id);}
});
for(const [id,song] of Object.entries(MENU_SONGS))test(id+" dedicated eight-bar menu uses written phrases and does not replace combat scores",()=>{
 const m=new FluxMusic();m.setTheme(id);m.setMenu();const z=m.score();
 assert.equal(z.menuArrangement,id);assert.equal(z.bpm,song.bpm);assert.equal(z.pad.length,4);assert.equal(song.mel.length,8);
 const events=[],voice=(m,t,n,d,level,kind)=>events.push({t,n,d,level,kind}),drum=()=>{};
 for(let s=0;s<128;s++)scheduleMenuMusic(m,s,1+s*60/z.bpm/4,z,voice,drum);
 assert.ok(events.length>20);assert.ok(events.every(e=>Number.isFinite(e.n)&&e.d>0&&e.level>0&&e.kind));
 for(const bar of song.mel)for(const [i,n,d] of bar){assert.ok(i>=0&&i<16&&d>0);assert.ok(song.scale.includes((n%12+12)%12)||id==="flamenco");}
 for(let i=0;i<8;i++){m.setZone(i);assert.equal(m.score().menuArrangement,undefined);}
 for(let i=0;i<3;i++){m.setLabyrinth(i);assert.equal(m.score().menuArrangement,undefined);}
});
test("Prism title uses consonant triads and sparse inharmonic accents",()=>{
 const a=MENU_SONGS.spectral;assert.deepEqual(a.pad,[[0,4,7],[9,12,16],[5,9,12],[7,11,14]]);
 const m=new FluxMusic();m.setTheme("spectral");m.setMenu();const z=m.score(),kinds=[];
 for(let s=0;s<128;s++)scheduleMenuMusic(m,s,s*60/z.bpm/4,z,(m,t,n,d,v,k)=>kinds.push(k),()=>{});
 assert.equal(kinds.filter(k=>k==="bowl").length,4);assert.ok(kinds.filter(k=>k==="clear").length>kinds.filter(k=>k==="bowl").length);
});

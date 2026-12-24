import test from "node:test";
import assert from "node:assert/strict";
import {THEMES} from "../src/themes.js";
import {FluxMusic,sequencePitch} from "../src/audio.js";
import {newSequence,sequencePositions,THEME_SEQUENCE_PATTERNS,sequenceDegreeCount,effectiveSequencePitch,syncSequenceUnlocks,placeComponent} from "../src/sequence.js";
test("twelve distinct, complete two-measure themes with original quarter-note unlocking",()=>{
 const motifs=new Set();
 for(const t of THEMES){const p=THEME_SEQUENCE_PATTERNS[t.id].replace(/[^0-9]/g,"");assert.equal(p.length,32);assert.notEqual(p.slice(0,16),p.slice(16));motifs.add(p);
 const seq=newSequence({},t.id);assert.equal(seq.length,32);assert.deepEqual(seq.flatMap((n,i)=>n.enabled?[i]:[]),sequencePositions({}));assert.deepEqual(seq.map(n=>n.pitch),Array.from(p,Number).map(n=>n-1));}
 assert.equal(motifs.size,12);assert.equal(THEME_SEQUENCE_PATTERNS.original.split(" | ")[0],"1111 3333 5555 3333");
});
test("every default fits all existing scales of its theme including labyrinth",()=>{
 for(const t of THEMES){const m=new FluxMusic();m.setTheme(t.id);const seq=newSequence({},t.id,m.scorePack.zones[0].scale);
 for(const z of [...m.scorePack.zones,...m.scorePack.labyrinth]){const count=sequenceDegreeCount(z.scale);assert.ok([5,6,7].includes(count));for(const n of seq)assert.ok(n.pitch<count,t.id+" "+z.name+" "+(n.pitch+1)+"/"+count);}}
});
test("effective degree limits follow score length without deleting authored pitches",()=>{
 const s=newSequence({},"jazz"),n=s[0];n.pitch=6;placeComponent(s,0,"acid",[0]);const before=JSON.stringify(s);
 for(const scale of [[0,2,4,7,9],[0,2,4,6,8,10],[0,2,4,5,7,9,11]]){assert.equal(effectiveSequencePitch(n.pitch,scale),scale.length-1);const z={scale,root:48,pad:[[0,4,7]]};assert.equal(sequencePitch(null,z,6),sequencePitch(null,z,scale.length-1));}
 assert.equal(JSON.stringify(s),before);const p={sequence:s,sequenceUnlocked:sequencePositions({})};syncSequenceUnlocks(p,{});assert.equal(JSON.stringify(s),before);
});

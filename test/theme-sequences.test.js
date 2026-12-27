import test from "node:test";
import assert from "node:assert/strict";
import {THEMES} from "../src/themes.js";
import {FluxMusic,sequencePitch} from "../src/audio.js";
import {newSequence,sequencePositions,THEME_SEQUENCE_PATTERNS,sequenceDegreeCount,SEQUENCE_PITCH_CHOICES,sequencePitchSlot,sequenceDegree,syncSequenceUnlocks,placeComponent} from "../src/sequence.js";
test("twelve distinct, complete two-measure themes with eight starting notes",()=>{
 const motifs=new Set();
 for(const t of THEMES){const p=THEME_SEQUENCE_PATTERNS[t.id].replace(/[^0-9]/g,"");assert.equal(p.length,32);assert.notEqual(p.slice(0,16),p.slice(16));motifs.add(p);
 const seq=newSequence({},t.id);assert.equal(seq.length,32);assert.equal(seq.filter(n=>n.enabled).length,8);assert.ok(seq.slice(16).every(n=>!n.enabled));assert.deepEqual(seq.map(n=>n.pitch),Array.from(p,Number).map(n=>n-1));}
 assert.equal(motifs.size,12);assert.equal(THEME_SEQUENCE_PATTERNS.original.split(" | ")[0],"1111 3333 5555 3333");
});
test("seven positions stay distinct across every existing score and chord",()=>{
 for(const t of THEMES){const m=new FluxMusic();m.setTheme(t.id);const seq=newSequence({},t.id);
 for(const z of [...m.scorePack.zones,...m.scorePack.labyrinth]){const count=sequenceDegreeCount(z.scale);assert.ok([5,6,7].includes(count));for(const n of seq)assert.ok(n.pitch>=0&&n.pitch<SEQUENCE_PITCH_CHOICES);
 for(const chord of z.pad){const entry={root:z.root,scale:z.scale,chord},base=sequencePitch(entry,z,0,0);
 for(let i=count;i<7;i++)assert.equal(sequencePitch(entry,z,i,0),sequencePitch(entry,z,i-count,0)+12);
 assert.equal(sequencePitch(entry,z,count-1,0)<base+12,true);
 }}}
});
test("all seven editor labels reflect the same octave mapping as combat",()=>{
 for(const [scale,labels] of [[[0,2,4,7,9],["1","2","3","4","5","+1","+2"]],[[0,2,4,6,8,10],["1","2","3","4","5","6","+1"]],[[0,2,4,5,7,9,11],["1","2","3","4","5","6","7"]]]){
 assert.deepEqual(Array.from({length:7},(_,i)=>sequenceDegree(i,scale).label),labels);
 const z={scale,root:48,pad:[[0,4,7]]};assert.deepEqual(Array.from({length:7},(_,i)=>sequencePitch(null,z,i,0)),Array.from({length:7},(_,i)=>48+scale[i%scale.length]+12*Math.floor(i/scale.length)));
 }
 assert.equal(sequencePitchSlot(-1),0);assert.equal(sequencePitchSlot(9),6);
});
test("changing scale preserves every stored note, rest and mutation",()=>{
 const s=newSequence({},"jazz"),n=s[0];n.pitch=6;placeComponent(s,0,"acid",[0]);s[4].enabled=false;const before=JSON.stringify(s);
 for(const scale of [[0,2,4,7,9],[0,2,4,6,8,10],[0,2,4,5,7,9,11]]){const d=sequenceDegree(n.pitch,scale);assert.equal(d.index,6%scale.length);assert.equal(d.octaves,Math.floor(6/scale.length));}
 const p={sequence:s,sequenceUnlocked:sequencePositions({})};syncSequenceUnlocks(p,{});assert.equal(JSON.stringify(s),before);
});

test("artist-authored default melodies reproduce all 384 supplied pitch slots",()=>{
 const expected={
  "original": "11113333555533331112333355543337",
  "metal": "11611611411111121161161151111112",
  "jazz": "13553531137737311355135113551351",
  "alternative": "13513523543232121351354676543212",
  "industrial": "11151173114113111117555255455355",
  "primordial": "11122233344455671112226712345432",
  "neoclassical": "13532464357546161356542424676545",
  "spectral": "51151151161161316116116113113151",
  "chiptune": "15351545152515351535153546564321",
  "dub": "11111122222233332222221111112222",
  "funk": "56541151115111517151415111511454",
  "flamenco": "12123212143232121212321214321212"
};
 for(const t of THEMES){assert.equal(newSequence({},t.id).map(n=>n.pitch+1).join(""),expected[t.id]);}
});

test("all 48 starter combinations use the supplied eight-note masks with matching second measures",()=>{
 const cornu=["1010101010101010","1010110011001001","1010110010101100","1001101010101100","1001001110101100","1001001110101010","1001100111010010","1011010011001010","1010101011010010","1010101001011010","1001100101101010","1100100101101100"];
 const pulsus=["1010011010010110","1010101010011100","1010011001100110","1010011010100110","1010101011001001","0110101000101011","1001001101010011","1001010101101010","1010011010100011","1010011010100110","1010011000110110","1100011001101100"];
 const full={unlocked:["sequence-16","sequence-32"]};
 for(const [i,t] of THEMES.entries())for(const instrument of ["cornu","vox","arco","polyrhythm"]){
  const mask=["cornu","vox"].includes(instrument)?cornu[i]:pulsus[i],read=s=>s.map(n=>+n.enabled).join("");
  assert.equal(mask.split("1").length-1,8);
  assert.equal(read(newSequence({},t.id,instrument)).slice(0,16),mask);
  assert.equal(read(newSequence(full,t.id,instrument)),mask+mask);
  assert.equal(read(newSequence(full,t.id,instrument,2)),"1".repeat(32));
 }
});

import test from "node:test";import assert from "node:assert/strict";
import {nurseryAction,NURSERY_RESIDENTS,NURSERY_THEMES,NURSERY_SEQUENCE,NURSERY_WORLD,NURSERY_VORTEX,NURSERY_START,captureNurseryDraft,restoreNurseryDraft} from "../src/nursery.js";
import {initializeSequence} from "../src/sequence.js";
test("nursery touch targets are accessible only nearby and respect Vox unlock",()=>{
 const r=NURSERY_RESIDENTS.find(x=>x.id==="vox"),p={x:r.x,y:r.y,weaponId:"cornu"};assert.equal(nurseryAction(p,r.x,r.y,()=>false),null);assert.deepEqual(nurseryAction(p,r.x,r.y,()=>true),{kind:"instrument",id:"vox"});assert.equal(nurseryAction({...NURSERY_START,weaponId:"cornu"},r.x,r.y,()=>true),null);
 for(const t of NURSERY_THEMES)assert.deepEqual(nurseryAction(t,t.x,t.y,()=>true),{kind:"theme",id:t.id});const q=NURSERY_SEQUENCE;assert.equal(nurseryAction(q,q.x,q.y+8,()=>true,32).index,24);
 for(const q of [...NURSERY_THEMES,...NURSERY_RESIDENTS,NURSERY_VORTEX])assert.ok(Math.hypot(q.x-NURSERY_WORLD/2,q.y-NURSERY_WORLD/2)<NURSERY_WORLD/2-80);
});
test("drafts retain independent patterns and cannot import combat components or extra notes",()=>{
 const profile={unlocked:["sequence-16","sequence-32"]},a={weaponId:"cornu"},b={weaponId:"cornu"};initializeSequence(a,profile,"metal");a.sequencePatterns[0][0].pitch=5;a.sequencePatterns[1][0].pitch=3;a.sequencePatterns[0][0].component={parasite:10};a.secondMeasureEnabled=false;const d=captureNurseryDraft(a);initializeSequence(b,profile,"metal");assert.ok(restoreNurseryDraft(b,profile,d));assert.equal(b.sequencePatterns[0][0].pitch,5);assert.equal(b.sequencePatterns[1][0].pitch,3);assert.equal(b.sequencePatterns[0][0].component,null);assert.equal(b.secondMeasureEnabled,false);const low={weaponId:"cornu"};initializeSequence(low,{unlocked:[]},"metal");restoreNurseryDraft(low,{unlocked:[]},d);assert.ok(low.sequence.filter(n=>n.enabled).length<=8);assert.equal(low.sequencePattern,1);
});
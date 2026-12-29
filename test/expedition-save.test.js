import test from "node:test";
import assert from "node:assert/strict";
import {captureExpedition,parseExpedition,restoreExpeditionPlayer,writeExpedition,readExpedition,clearExpedition,EXPEDITION_KEY} from "../src/expedition-save.js";
import {initializeSequence,selectSequencePattern} from "../src/sequence.js";
const profile={unlocked:["sequence-16","sequence-32"]},basePassive={id:"heart",name:"Deep Heart",superName:"Titan Heart",superDesc:"More health",apply(){throw Error("Do not apply saved bonuses again");},superApply(){throw Error("Do not apply saved bonuses again");}};
function fixture(){
 const p={weaponId:"cornu",mass:200,hp:300,maxHp:300,nodes:11,dnaXP:29,stage:3,speedMul:1.18,damageTaken:.8,muts:[...Array.from({length:10},()=>({...basePassive,super:false})),{...basePassive,super:true}],forms:["serpentine","carapace"],synergies:["Feast Cycle"],componentHistory:["scythe"],livingBastion:true};
 initializeSequence(p,profile,"metal");p.sequencePatterns[0][0].component={rupture:3};p.sequencePatterns[1][18].component={rupture:1,echo:2};p.sequencePatterns[1][18].pitch=4;selectSequencePattern(p,profile,2);p.secondMeasureEnabled=false;
 return {nursery:true,player:p,expeditionReturn:{nextZone:4,final:false},labyrinthEligible:true,bankedMutationCount:5,formCredits:2,secretCredits:{prism:1},runSuperDNA:4,runRecord:{peakPressure:3,maxPressureSeconds:0,startedAtZero:true},eatenMass:1234,maxCombo:12,time:400};
}
test("checkpoint round-trip keeps both patterns, every component, mastered mutation and stats without applying bonuses",()=>{
 const g=fixture(),v=parseExpedition(JSON.stringify(captureExpedition(g)));assert.ok(v);const p={weaponId:"cornu"};initializeSequence(p,profile);assert.ok(restoreExpeditionPlayer(p,v,profile,[basePassive]));
 assert.equal(p.maxHp,300);assert.equal(p.mass,200);assert.equal(p.nodes,11);assert.equal(p.muts.length,11);assert.equal(p.muts[10].super,true);assert.equal(p.sequencePattern,2);assert.equal(p.secondMeasureEnabled,false);assert.equal(p.sequence,p.sequencePatterns[1]);assert.deepEqual(p.sequencePatterns[0][0].component,{rupture:3});assert.deepEqual(p.sequence[18].component,{rupture:1,echo:2});assert.equal(p.sequence[18].pitch,4);assert.deepEqual(p.forms,g.player.forms);assert.equal(v.credits,5);assert.equal(v.formCredits,2);assert.equal(v.secretCredits.prism,1);assert.equal(v.nextZone,4);assert.equal(v.runRecord.peakPressure,3);
});
test("checkpoint storage refuses combat, practice, death and corrupt data and preserves last safe save",()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},g=fixture();assert.ok(writeExpedition(storage,g));const raw=data.get(EXPEDITION_KEY);
 g.nursery=false;g.player.hp=1;assert.equal(writeExpedition(storage,g),false);assert.equal(data.get(EXPEDITION_KEY),raw);g.nursery=true;g.over=true;assert.equal(writeExpedition(storage,g),false);g.over=false;g.debug=true;assert.equal(writeExpedition(storage,g),false);assert.equal(readExpedition(storage).stats.hp,300);assert.ok(clearExpedition(storage));assert.equal(readExpedition(storage),null);assert.equal(writeExpedition({setItem(){throw Error("full")}},fixture()),false);
 for(const v of ["{",JSON.stringify({...captureExpedition(fixture()),nextZone:8}),JSON.stringify({...captureExpedition(fixture()),version:9})])assert.equal(parseExpedition(v),null);
});
test("final-depth checkpoint is valid and cannot point past the eight depths",()=>{
 const g=fixture();g.expeditionReturn={nextZone:7,final:true};assert.equal(parseExpedition(captureExpedition(g)).final,true);g.expeditionReturn.nextZone=6;assert.equal(parseExpedition(captureExpedition(g)),null);
});
test("New Game Plus survives checkpoint round-trip with more than eight metamorphoses",()=>{const g=fixture();g.ngPlus=2;g.expeditionReturn={nextZone:0,final:false};g.player.forms=Array.from({length:17},()=>"carapace");g.player.stage=18;const v=parseExpedition(JSON.stringify(captureExpedition(g)));assert.ok(v);assert.equal(v.ngPlus,2);assert.equal(v.nextZone,0);assert.equal(v.forms.length,17);assert.equal(v.stats.stage,18);const p={weaponId:"cornu"};initializeSequence(p,profile);assert.ok(restoreExpeditionPlayer(p,v,profile,[basePassive]));assert.equal(p.forms.length,17);assert.deepEqual(p.sequencePatterns[1][18].component,{rupture:1,echo:2});});

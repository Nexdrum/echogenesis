import test from "node:test";
import assert from "node:assert/strict";
import {dnaCost,ROW_SIZE,formsFor,synergies} from "../src/biology.js";
test("four nodes per row and increasing DNA cost",()=>{assert.equal(ROW_SIZE,4);assert.ok(dnaCost({nodes:4})>dnaCost({nodes:0}));});
test("universal combat synergies apply once and forms reflect acquired mutations",()=>{
 const p={muts:[{id:"damage"},{id:"over"},{id:"damage"}],synergies:[],weaponDamage:1,coolMul:1};
 assert.deepEqual(synergies(p),["Predatory Rhythm"]);assert.equal(p.weaponDamage,1.15);
 assert.deepEqual(synergies(p),[]);assert.equal(p.weaponDamage,1.15);
 assert.equal(formsFor(p)[0].id,"raptorial");
});
test("movement and defensive synergies survive the twin-stick redesign",()=>{
 const p={muts:[{id:"fins"},{id:"ghost"},{id:"membrane"},{id:"regen"},{id:"fins"}],synergies:[],speedMul:1,stealth:1};
 assert.deepEqual(synergies(p),["Silent Current","Living Bastion"]);assert.equal(p.stealth,2);assert.equal(p.speedMul,1.08);assert.equal(p.livingBastion,true);
 assert.deepEqual(synergies(p),[]);assert.equal(formsFor(p)[0].id,"serpentine");
});

test("music synergy applies once when both passives acquired",()=>{const p={muts:[{id:"beatfiber"},{id:"kickguard"},{id:"offbeat"},{id:"over"}],synergies:[]};const result=synergies(p);assert.ok(result.includes("Four on the Floor"));assert.ok(result.includes("Syncopated Predator"));assert.equal(p.kickGuardMul,1.25);assert.equal(p.offbeatMul,1.3);assert.equal(synergies(p).length,0);});
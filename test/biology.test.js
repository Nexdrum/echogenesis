import test from "node:test";
import assert from "node:assert/strict";
import {dnaCost,ROW_SIZE,formsFor,synergies,formLevels,formSummary,morphology,TRAIT_ANATOMY,resetBodyRig,advanceBodyRig} from "../src/biology.js";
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
test("guardian anatomy accumulates and repeated segmentation lengthens the spine",()=>{const p={forms:[],muts:[]},base=morphology(p);p.forms.push("serpentine","carapace","serpentine","medusoid","colonial","raptorial");const m=morphology(p);assert.equal(formLevels(p).serpentine,2);assert.ok(formSummary(p).includes("Serpentine ×2"));assert.equal(m.segments,base.segments+5);assert.equal(m.armor,1);assert.equal(m.radial,1);assert.equal(m.colony,1);assert.equal(m.predator,1);assert.ok(m.width>base.width);assert.ok(m.length>base.length);});
test("every passive has graded size and a distinct mature super expression",()=>{for(const id of Object.keys(TRAIT_ANATOMY)){const p={forms:[],muts:[{id}]};const a=morphology(p).traits[0];p.muts=Array.from({length:10},()=>({id}));const b=morphology(p).traits[0];p.muts.push({id,super:true});const c=morphology(p).traits[0];assert.ok(a.size<b.size&&b.size<c.size);assert.ok(c.super&&c.count>=b.count);assert.equal(c.id,id);}});
test("soft tail retains direction through a turn and resets safely after a teleport",()=>{const p={x:100,y:100,r:20,face:0,vx:100,vy:0,forms:["serpentine","serpentine"],muts:[]};resetBodyRig(p);const tail=p.bodyRig.nodes.at(-1),x=tail.x,y=tail.y;p.face=Math.PI/2;p.y+=3;advanceBodyRig(p,.016);assert.ok(Math.abs(p.bodyRig.angle)<Math.PI/2);assert.ok(Math.hypot(tail.x-x,tail.y-y)<20);for(let i=0;i<120;i++)advanceBodyRig(p,.016);assert.ok(Math.abs(p.bodyRig.angle-Math.PI/2)<.01);assert.ok(p.bodyRig.nodes.at(-1).y<p.y);p.x+=2000;p.y+=1000;advanceBodyRig(p,.016);assert.ok(p.bodyRig.nodes.every(q=>Math.hypot(q.x-p.x,q.y-p.y)<150));});

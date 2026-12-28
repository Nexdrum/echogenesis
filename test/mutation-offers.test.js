import test from "node:test";
import assert from "node:assert/strict";
import {mutationOffer,passivesFor} from "../src/game.js";
import {COMPONENTS,INSTRUMENTS} from "../src/sequence.js";
import {META_CATALOG,availableContent} from "../src/meta.js";
const player=id=>({weaponId:id,sequence:[],muts:[],nodes:0});
test("every instrument roll offers an unlocked component first and two distinct passives",()=>{
 for(const instrument of INSTRUMENTS)for(const profile of [null,{unlocked:META_CATALOG.map(x=>x.id)}]){
  const p=player(instrument.id),seen=new Set();
  for(let i=0;i<100;i++){p.nodes=i;const picks=mutationOffer(p,()=>((i*37)%100)/100,profile);
   assert.equal(picks.length,3);assert.equal(picks[0].component,true);
   assert.ok(COMPONENTS.some(c=>c.id===picks[0].id));
   assert.ok(picks.slice(1).every(m=>!m.component&&!m.weapon));
   assert.equal(picks.length,new Set(picks.map(m=>m.id)).size);
   assert.ok(picks.every(m=>availableContent(m.id,profile)));seen.add(picks[0].id);
  }
  assert.equal(seen.size,COMPONENTS.filter(c=>availableContent(c.id,profile)).length);
 }
});
test("owned passive upgrades and mastery rules remain intact in the two passive slots",()=>{
 const p=player("cornu"),damage=passivesFor(p).find(m=>m.id==="damage");
 p.muts=Array(10).fill(damage);let picks=mutationOffer(p,()=>.5);
 assert.equal(picks.find(m=>m.id==="damage").super,true);
 p.muts.push({...damage,super:true});picks=mutationOffer(p,()=>.5);assert.ok(!picks.some(m=>m.id==="damage"));
});
test("exhausted passive pool still offers a valid component rather than invalid passives",()=>{
 const p=player("vox"),profile={unlocked:META_CATALOG.map(x=>x.id)},pool=passivesFor(p);
 p.muts=pool.map(m=>({...m,super:true}));let picks=mutationOffer(p,()=>.5,profile);
 assert.equal(picks.length,1);assert.equal(picks[0].component,true);
 p.muts.pop();picks=mutationOffer(p,()=>.5,profile);assert.equal(picks.length,2);assert.equal(picks[0].component,true);assert.ok(!picks[1].component);
});

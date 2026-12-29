import test from "node:test";
import assert from "node:assert/strict";
import {Game} from "../src/game.js";
import {SLOT_ACHIEVEMENTS} from "../src/meta.js";
import {initializeSequence} from "../src/sequence.js";
import {SANCTUARY_ROOMS} from "../src/sanctuary.js";
import {captureNurseryDraft,restoreNurseryDraft} from "../src/nursery.js";
import {newDeath,newHatch,advanceDeath,advanceHatch,deathFade,hatchVisual,drawHatch,drawRebirthFade,writePendingHatch,readPendingHatch,clearPendingHatch,pendingHatchResetsSequence,REBIRTH_KEY,DEATH_SECONDS,HATCH_SECONDS} from "../src/rebirth.js";
test("death and egg animation are deterministic and frame driven",()=>{
 const d=newDeath("cornu"),h=newHatch("cornu");assert.equal(deathFade(d),0);assert.equal(advanceDeath(d,.3),false);assert.ok(deathFade(d)>0);assert.equal(advanceDeath(d,DEATH_SECONDS),true);assert.equal(deathFade(d),1);
 let previous=hatchVisual(h);assert.equal(previous.fade,1);for(let j=0;j<32;j++){advanceHatch(h,.1);const next=hatchVisual(h);assert.ok(next.growth>=previous.growth&&next.crack>=previous.crack&&next.emerge>=previous.emerge&&next.shell<=previous.shell);previous=next;}assert.equal(advanceHatch(h,.01),true);assert.equal(hatchVisual(h).shell,0);assert.equal(hatchVisual(h).growth,1);
});
test("pending hatch survives restart and rejects invalid instruments and corrupt records",()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 for(const id of ["cornu","arco","polyrhythm","vox"]){assert.ok(writePendingHatch(storage,id));assert.equal(readPendingHatch(storage),id);}assert.equal(writePendingHatch(storage,"unknown"),false);assert.equal(readPendingHatch(storage),"vox");data.set(REBIRTH_KEY,"{");assert.equal(readPendingHatch(storage),null);assert.ok(clearPendingHatch(storage));assert.equal(readPendingHatch(storage),null);
});
test("egg and fragment geometry stays finite and preserves canvas state",()=>{
 let depth=0,draws=0;const grad={addColorStop(){}};const c=new Proxy({save(){depth++},restore(){depth--},createRadialGradient(){return grad}},{get(o,k){return k in o?o[k]:(...a)=>assert.ok(a.filter(v=>typeof v==="number").every(Number.isFinite));}});
 const p={x:100,y:200,r:20};for(let j=0;j<=32;j++){const h=newHatch("vox");h.age=j*.1;drawHatch(c,p,h,302,()=>draws++);drawRebirthFade(c,360,640,hatchVisual(h).fade);assert.equal(depth,0);}assert.equal(draws,33);
});
test("all four organisms respawn inside the Hatchery with a fresh body and preserved musical drafts",()=>{
 const before={window:globalThis.window,innerWidth:globalThis.innerWidth,innerHeight:globalThis.innerHeight,requestAnimationFrame:globalThis.requestAnimationFrame};
 Object.assign(globalThis,{window:{devicePixelRatio:1},innerWidth:800,innerHeight:600,requestAnimationFrame:()=>1});
 try{
 for(const id of ["cornu","arco","polyrhythm","vox"]){
 const profile={wins:1,achievements:SLOT_ACHIEVEMENTS.map(a=>a.id),unlocked:["sequence-16","sequence-32"]},events=[];let draft=null;
 const music=new Proxy({theme:{id:"original"}},{get:(o,k)=>k in o?o[k]:()=>{}}),ui={toast(){},hud(){},expeditionLost(p){draft=captureNurseryDraft(p);events.push("lost:"+p.weaponId);},loadNurseryDraft(p){restoreNurseryDraft(p,profile,draft);},rebirthStarted(id){events.push("egg:"+id);},rebirthFinished(id){events.push("hatched:"+id);},over(){throw Error("campaign showed game over");}};
 const g=new Game({getContext:()=>({})},music,ui,{profile});g._hudState=()=>({});g.setVisualTheme({id:"original",visual:"original"});g.start(3,false,id);
 const old=g.player;old.hp=0;old.maxHp=270;old.nodes=9;old.muts=[{id:"heart"}];old.forms=["carapace"];old.sequencePatterns[0][0].pitch=4;old.sequencePatterns[0][0].component={rupture:2};g.bankedMutationCount=6;g.formCredits=2;g.secretCredits.prism=1;
 const profileBefore=JSON.stringify(profile);g._die();g._die();assert.equal(g.over,true);assert.equal(g.deathTransition.id,id);g._step(DEATH_SECONDS+.01);
 const p=g.player,room=SANCTUARY_ROOMS.find(r=>r.id==="hatchery");assert.ok(p!==old&&g.nursery&&!g.over&&g.hatch);assert.equal(p.weaponId,id);assert.equal(p.x,room.x);assert.equal(p.y,room.y);assert.equal(p.hp,100);assert.equal(p.maxHp,100);assert.equal(p.nodes,0);assert.equal(p.muts.length,0);assert.equal(p.forms.length,0);assert.equal(g.bankedMutationCount,0);assert.equal(g.formCredits,0);assert.equal(Object.keys(g.secretCredits).length,0);assert.equal(g.expeditionReturn,null);assert.equal(p.sequencePatterns[0][0].pitch,4);assert.equal(p.sequencePatterns[0][0].component,null);assert.equal(g.beginNurseryDescent(),false);assert.equal(g.nurseryTouch(0,0),false);
 for(let i=0;i<65;i++)g._step(.05);assert.equal(g.hatch,null);assert.equal(p.x,room.x);assert.equal(p.y,room.y);assert.equal(g.zone,0);assert.equal(JSON.stringify(profile),profileBefore);assert.deepEqual(events,["lost:"+id,"egg:"+id,"hatched:"+id]);assert.ok(g.beginNurseryDescent());
 }
 }finally{for(const [k,v] of Object.entries(before)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
test("voluntary pending hatch records a fresh-sequence reset across restart",()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 assert.ok(writePendingHatch(storage,"arco",true));assert.equal(readPendingHatch(storage),"arco");assert.equal(pendingHatchResetsSequence(storage),true);
 assert.ok(writePendingHatch(storage,"arco"));assert.equal(pendingHatchResetsSequence(storage),false);
});
test("voluntary rebirth requires the Hatchery and resets all temporary progress and both sequence patterns",()=>{
 const before={window:globalThis.window,innerWidth:globalThis.innerWidth,innerHeight:globalThis.innerHeight,requestAnimationFrame:globalThis.requestAnimationFrame};
 Object.assign(globalThis,{window:{devicePixelRatio:1},innerWidth:800,innerHeight:600,requestAnimationFrame:()=>1});
 try{
 for(const id of ["cornu","arco","polyrhythm","vox"]){
 const profile={wins:1,achievements:SLOT_ACHIEVEMENTS.map(a=>a.id),unlocked:["sequence-16","sequence-32"]};
 const music=new Proxy({theme:{id:"metal"}},{get:(o,k)=>k in o?o[k]:()=>{}}),events=[];let allowed=false,loads=0;
 const ui={toast(){},hud(){},loadNurseryDraft(p){loads++;p.sequencePatterns[0][0].pitch=12;},prepareSanctuaryRebirth(){events.push("prepare");return allowed;},rebirthStarted(){events.push("hatch");},rebirthFinished(){events.push("done");}};
 const g=new Game({getContext:()=>({})},music,ui,{profile});g._hudState=()=>({});g.setVisualTheme({id:"metal",visual:"metal"});g.start(0,false,id,false,false,true);
 const p=g.player,expected={weaponId:id};initializeSequence(expected,profile,"metal");
 g.expeditionReturn={nextZone:7,final:true,maze:{seed:23}};g.bankedMutationCount=9;g.formCredits=3;g.secretCredits.prism=2;p.maxHp=250;p.hp=250;p.nodes=6;p.muts=[{id:"heart"}];p.forms=["carapace"];p.sequencePatterns[1][0].component={rupture:3};p.secondMeasureEnabled=false;
 assert.equal(g.restartSanctuaryRun(),false);const room=SANCTUARY_ROOMS.find(r=>r.id==="hatchery");Object.assign(p,room.plate);g.sanctuaryActive=room.id;
 assert.equal(g.restartSanctuaryRun(),false);assert.equal(g.player,p);assert.equal(g.bankedMutationCount,9);allowed=true;const originalProfile=JSON.stringify(profile);assert.ok(g.restartSanctuaryRun());assert.ok(g.hatch);assert.equal(g.restartSanctuaryRun(),false);
 assert.equal(g.player.weaponId,id);assert.equal(g.player.hp,100);assert.equal(g.player.maxHp,100);assert.equal(g.player.nodes,0);assert.equal(g.player.muts.length,0);assert.equal(g.player.forms.length,0);assert.equal(g.expeditionReturn,null);assert.equal(g.bankedMutationCount,0);assert.equal(g.formCredits,0);assert.deepEqual(g.secretCredits,{});assert.deepEqual(g.player.sequencePatterns,expected.sequencePatterns);assert.equal(g.player.sequencePattern,expected.sequencePattern);assert.equal(g.player.secondMeasureEnabled,true);assert.equal(loads,1);assert.equal(JSON.stringify(profile),originalProfile);
 for(let i=0;i<65;i++)g._step(.05);assert.equal(g.hatch,null);assert.deepEqual(events,["prepare","prepare","hatch","done"]);assert.ok(g.beginNurseryDescent());
 }
 }finally{for(const [k,v] of Object.entries(before)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
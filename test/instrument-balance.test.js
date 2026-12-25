import test from "node:test";
import assert from "node:assert/strict";
import {weaponStats} from "../src/game.js";
import {newSequence,fireCornu,multistrikeGain} from "../src/sequence.js";
import {newArcoState,arcoCombat} from "../src/arco.js";
import {newVoxState,setVoxShape,fireVox} from "../src/vox.js";
import {newPolyState,polyStep,polyWave,polyImpact} from "../src/polyrhythm.js";
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7*Math.max(1,Math.abs(b)),a+" != "+b);
const base=(damage,count)=>({damage,count,reach:650,pierce:0,effectRate:1,propagation:1,force:100});
test("instrument base damage and maximum damage mutation match approved values",()=>{
 for(const [weaponId,damage] of Object.entries({cornu:155,arco:45,polyrhythm:56,vox:158})){
  const p={weaponId,muts:[],sequence:newSequence()};
  close(weaponStats(p).damage,damage);
  p.muts=[...Array.from({length:10},()=>({id:"damage"})),{id:"damage",super:true},{id:"multi",super:true}];
  close(weaponStats(p).damage,damage*6.93);assert.equal(weaponStats(p).count,9);
 }
});
test("all instrument attack paths share square-root Multistrike scaling",()=>{
 const counts=[1,2,3,4,5,6,9],entry={id:1,step:0,bar:0};
 for(const count of counts){
  const gain=Math.sqrt(count);close(multistrikeGain(count),gain);
  const p={weaponId:"cornu",x:0,y:0,r:20,sequence:newSequence()},g={player:p,aim:{x:1,y:0},music:{},shots:[],time:1,_lineClear:()=>true};
  const roots=Array.from({length:9},(_,id)=>({x:0,y:0,id}));
  assert.ok(fireCornu(g,entry,base(155,count),roots));assert.equal(g.shots.length,count);
  close(g.shots.reduce((s,q)=>s+q.dmg,0),155*gain);
  const arco=newArcoState(),hits=[],ag={player:{x:0,y:0},music:{},rings:[],critters:[{x:5,y:0,r:10,mass:100}],_lineClear:()=>true,_weaponHit(e,d){hits.push(d);}};
  arco.sounding.fill(true);arco.level=1;arco.plucks.push(0,1,2);
  arcoCombat(ag,arco,base(45,count),.01,entry);
  assert.equal(arco.waves.filter(w=>w.pizzicato).length,3);
  for(const w of arco.waves)close(w.dmg,45*(w.pizzicato?.16:w.string===0?.85:.65)*gain);
  close(hits[0],45*.58*gain);
  const vp={weaponId:"vox",x:0,y:0,r:20,face:0,sequence:newSequence(),vox:newVoxState()},vg={player:vp,music:{},_lineClear:()=>true};
  for(const y of [-1,1]){
   setVoxShape(vp,0,y);assert.ok(fireVox(vg,entry,base(158,count)));
   close(vp.vox.waves.at(-1).dmg,158*(1.13-.23*vp.vox.open)*gain);
  }
  const poly=newPolyState(),pg={poly,player:{weaponId:"polyrhythm",x:0,y:0},music:{},shots:[],rings:[],critters:[{x:100,y:0,r:10,mass:100}],_lineClear:()=>true};
  for(const [style,step,mul] of [["heavy",0,1.55],["hybrid",2,1.1],["rapid",1,.85]]){
   poly.turrets=[{style,x:0,y:0,accuracy:1}];poly.last=null;pg.shots=[];
   polyStep(pg,{id:step+1,step,bar:0},base(56,count));assert.equal(pg.shots.length,count);
   close(pg.shots.reduce((s,q)=>s+q.dmg,0),56*mul*gain);
   if(style==="rapid")assert.ok(pg.shots.every(q=>q.pierceLeft===1));
  }
  poly.amp={x:0,y:0};for(const [pad,mul] of [["kick",.4],["snare",.25]]){
   polyWave(pg,pad,base(56,count));const [direct,amp]=poly.waves.slice(-2);
   close(direct.dmg,56*mul*gain);close(amp.dmg,direct.dmg*.5);close(amp.max,direct.max*.5);
  }
 }
});

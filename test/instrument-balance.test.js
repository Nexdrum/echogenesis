import test from "node:test";
import assert from "node:assert/strict";
import {weaponStats} from "../src/game.js";
import {newSequence,fireCornu,multistrikeGain,sequencePositions} from "../src/sequence.js";
import {newArcoState,arcoCombat,ARCO_SEQUENCE_DAMAGE,ARCO_FIELD_DAMAGE} from "../src/arco.js";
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
  close(g.shots.reduce((s,q)=>s+q.dmg,0),155*gain*Math.pow(4/7,.55));
  const arco=newArcoState(),hits=[],ag={player:{x:0,y:0},music:{},rings:[],critters:[{x:5,y:0,r:10,mass:100}],_lineClear:()=>true,_weaponHit(e,d,st){if(!st.arcoField)hits.push(d);}};
  arco.plucks.push(...[0,1,2].map(string=>({string,bowed:false})));arcoCombat(ag,arco,base(45,count),.01,{id:0,step:3,period:.5});
  arco.sounding.fill(true);arco.level=1;
  for(const [id,step] of [[1,0],[2,2],[3,1]])arcoCombat(ag,arco,base(45,count),.01,{id,step,period:.5});
  assert.equal(arco.waves.filter(w=>w.pizzicato).length,3);assert.equal(arco.waves.filter(w=>!w.pizzicato).length,2);assert.equal(hits.length,1);
  for(const w of arco.waves)close(w.dmg,45*(w.pizzicato?.16:(w.string===0?.85*.5/.18:.65*.25/.18)*ARCO_SEQUENCE_DAMAGE)*gain);
  close(hits[0],45*.58*gain*.5/.18*ARCO_SEQUENCE_DAMAGE);
  const vp={weaponId:"vox",x:0,y:0,r:20,face:0,sequence:newSequence(),vox:newVoxState()},vg={player:vp,music:{},_lineClear:()=>true};
  for(const y of [-1,1]){
   setVoxShape(vp,0,y);assert.ok(fireVox(vg,entry,base(158,count)));
   close(vp.vox.waves.at(-1).dmg,158*(1.13-.23*vp.vox.open)*gain*Math.pow(4/7,.55));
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

test("Arco's three bowed strings partition the enabled grid at the approved 11/12 damage multiplier",()=>{
 const profile={achievements:Array.from({length:12},(_,i)=>"slot"+i)};
 for(const period of [.33,.5,.75]){
  const s=newArcoState(),seq=newSequence(profile),hits=[],g={player:{x:0,y:0,sequence:seq},meta:{profile},music:{ctx:{}},rings:[],critters:[{x:5,y:0,r:1,mass:1}],_lineClear:()=>true,_weaponHit(e,d,st){if(!st.arcoField)hits.push(d);}};
  seq.forEach(n=>n.enabled=true);s.sounding.fill(true);s.level=1;
  const sums=[0,0,0],counts=[0,0,0],st=base(45,9);
  for(let step=0;step<32;step++){
   const entry={id:step+1,step:step%16,bar:Math.floor(step/16),period},old=s.waves.length,h=hits.length;
   arcoCombat(g,s,st,.016,entry);arcoCombat(g,s,st,.016,entry);
   const i=step%4===0?0:step%2===0?1:2;
   assert.equal(s.waves.length-old,i===1?0:1);assert.equal(hits.length-h,i===1?1:0);
   sums[i]+=i===1?hits.at(-1):s.waves.at(-1).dmg;counts[i]++;
  }
  assert.deepEqual(counts,[8,8,16]);
  for(let i=0;i<3;i++)close(sums[i]/(8*period),45*[.85,.58,.65][i]*3/.18*ARCO_SEQUENCE_DAMAGE);
  const old=s.waves.length;seq[0].enabled=false;arcoCombat(g,s,st,.016,{id:33,step:0,bar:0,period});assert.equal(s.waves.length,old);
  s.sounding[2]=false;arcoCombat(g,s,st,.016,{id:34,step:1,bar:0,period});assert.equal(s.waves.length,old);
 }
});
test("radial reach at maximum Extended Nerves equals former starting radius; Vox remains broad",()=>{
 for(const mult of [1,3]){
  const st={...base(45,1),reach:650*mult},s=newArcoState(),g={player:{x:0,y:0},music:{ctx:{}},rings:[],critters:[],_lineClear:()=>true};
  // Sample pizzicato between grid slots, then measure all three bowed
  // layers independently. A coincident onset must not double-fire.
  s.plucks.push({string:0,bowed:false});arcoCombat(g,s,st,.016,null);
  s.sounding.fill(true);s.level=1;
  for(const [id,step] of [[1,0],[2,2],[3,1]])arcoCombat(g,s,st,.016,{id,step,period:.5});
  assert.equal(s.waves.length,3);assert.equal(g.rings.length,1);
  assert.ok(s.waves[0].pizzicato);assert.equal(s.waves[1].string,0);assert.equal(s.waves[2].string,2);
  close(s.waves[0].max,130*mult/3);close(s.waves[1].max,403*mult/3);close(s.waves[2].max,546*mult/3);close(g.rings[0].r/.91,279.5*mult/3);
  g.poly=newPolyState();g.poly.amp={x:0,y:0};
  for(const [pad,r] of [["kick",377],["snare",279.5]]){polyWave(g,pad,st);const [w,amp]=g.poly.waves.slice(-2);close(w.max,r*mult/3);close(amp.max,w.max*.5);}
 }
 assert.equal(weaponStats({weaponId:"vox",muts:[],sequence:newSequence()}).reach,400);
 assert.equal(weaponStats({weaponId:"polyrhythm",muts:[],sequence:newSequence()}).reach,650);
});

test("fresh sequencer enables all three Arco and colony layers; achievement growth preserves prior unlocks",()=>{
 const seq=newSequence(),counts=[0,0,0],s=newArcoState(),hits=[],g={player:{x:0,y:0,sequence:seq,weaponId:"arco"},music:{ctx:{}},rings:[],critters:[{x:5,y:0,r:1,mass:1}],_lineClear:()=>true,_weaponHit(e,d,st){if(!st.arcoField)hits.push(d);}};
 s.sounding.fill(true);s.level=1;
 const poly=newPolyState(),pg={...g,player:{...g.player,weaponId:"polyrhythm"},poly,shots:[]};
 for(const style of ["heavy","hybrid","rapid"])poly.turrets.push({style,x:0,y:0,accuracy:1});
 for(let step=0;step<16;step++){
  const entry={id:step+1,step,bar:0,period:.5},before=s.waves.length+hits.length,shots=pg.shots.length;
  arcoCombat(g,s,base(45,1),.016,entry);polyStep(pg,entry,base(56,1));
  assert.equal(s.waves.length+hits.length-before,seq[step].enabled?1:0);
  assert.equal(pg.shots.length-shots,seq[step].enabled?1:0);
  if(seq[step].enabled)counts[step%4===0?0:step%2===0?1:2]++;
 }
 assert.deepEqual(counts,[4,1,2]);assert.equal(pg.shots.length,7);
 for(let n=0;n<=12;n++){
  const profile={achievements:Array.from({length:n},(_,i)=>"slot"+i)},slots=sequencePositions(profile),old=[0,4,8,12];
  for(let j=0;j<Math.min(n,4);j++)old.push(2+j*4);
  for(let j=0;j<Math.min(Math.max(n-4,0)*2,8);j++)old.push(1+j*2);
  for(let j=0;j<Math.max(0,n-8)*4;j++)old.push(16+[0,4,8,12,2,6,10,14,1,3,5,7,9,11,13,15][j]);
  assert.ok(old.every(i=>slots.includes(i)));assert.equal(slots.length,n<8?7+n:n===8?16:16+(n-8)*4);
 }
});

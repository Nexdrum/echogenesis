import test from "node:test";
import assert from "node:assert/strict";
import {weaponStats} from "../src/game.js";
import {newSequence,fireCornu,multistrikeGain,sequencePositions} from "../src/sequence.js";
import {newArcoState,arcoCombat,ARCO_NOTE_DAMAGE,ARCO_PLUCK_FACTOR} from "../src/arco.js";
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
  close(g.shots.reduce((s,q)=>s+q.dmg,0),155*gain*Math.pow(4/8,.55));
  const arco=newArcoState(),ag={player:{x:0,y:0},music:{ctx:{}},critters:[]};arco.held.fill(true);arco.level=1;
  arcoCombat(ag,arco,base(45,count),.01,entry);close(arco.waves[0].dmg,45*ARCO_NOTE_DAMAGE*gain);
  arco.level=0;arcoCombat(ag,arco,base(45,count),.01,{id:2,step:1});close(arco.waves[1].dmg,45*ARCO_NOTE_DAMAGE*ARCO_PLUCK_FACTOR*gain);
  const vp={weaponId:"vox",x:0,y:0,r:20,face:0,sequence:newSequence(),vox:newVoxState()},vg={player:vp,music:{},_lineClear:()=>true};
  for(const y of [-1,1]){
   setVoxShape(vp,0,y);assert.ok(fireVox(vg,entry,base(158,count)));
   close(vp.vox.waves.at(-1).dmg,158*(1.13-.23*vp.vox.open)*gain*Math.pow(4/8,.55));
  }
  const poly=newPolyState(),pg={poly,player:{weaponId:"polyrhythm",x:0,y:0},music:{},shots:[],rings:[],critters:[{x:100,y:0,r:10,mass:100}],_lineClear:()=>true};
  for(const [style,step,mul] of [["heavy",0,1.55],["hybrid",2,1.1],["rapid",1,.85]]){
   poly.turrets=[{style,x:0,y:0,accuracy:1}];poly.last=null;pg.shots=[];
   polyStep(pg,{id:step+1,step,bar:0},base(56,count));assert.equal(pg.shots.length,count);
   close(pg.shots.reduce((s,q)=>s+q.dmg,0),56*mul*gain);
   if(style==="rapid")assert.ok(pg.shots.every(q=>q.pierceLeft===1));
  }
  poly.amp={x:0,y:0};for(const [pad,mul] of [["kick",.46],["snare",.2875]]){
   polyWave(pg,pad,base(56,count));const [direct,amp]=poly.waves.slice(-2);
   close(direct.dmg,56*mul*gain);close(amp.dmg,direct.dmg*.5);close(amp.max,direct.max*.5);
  }
 }
});

test("Arco every enabled note plays all held strings and preserves combined damage",()=>{const profile={unlocked:["sequence-16","sequence-32"]},s=newArcoState(),seq=newSequence(profile,"original","arco",2),g={player:{x:0,y:0,sequence:seq},meta:{profile},music:{ctx:{}},critters:[]};s.held.fill(true);s.level=1;for(let i=0;i<32;i++){const e={id:i+1,step:i%16,bar:Math.floor(i/16),period:.5};arcoCombat(g,s,base(45,9),.01,e);arcoCombat(g,s,base(45,9),.01,e);}assert.equal(s.waves.length,32);assert.ok(s.waves.every(w=>w.strings.length===3));for(const w of s.waves)close(w.dmg,45*ARCO_NOTE_DAMAGE*3);});
test("Arco and Pulsus wave reach scales with Extended Nerves; Vox remains broad",()=>{
 for(const mult of [1,3]){
  const st={...base(45,1),reach:650*mult},s=newArcoState(),g={player:{x:0,y:0},music:{ctx:{}},rings:[],critters:[],_lineClear:()=>true};
  s.held[0]=true;s.level=1;arcoCombat(g,s,st,.01,{id:1,step:0});s.level=0;arcoCombat(g,s,st,.01,{id:2,step:1});
  close(s.waves[0].max,650*mult*.63/3);close(s.waves[1].max,s.waves[0].max*ARCO_PLUCK_FACTOR);
  g.poly=newPolyState();g.poly.amp={x:0,y:0};
  for(const [pad,r] of [["kick",377],["snare",279.5]]){polyWave(g,pad,st);const [w,amp]=g.poly.waves.slice(-2);close(w.max,r*mult/3);close(amp.max,w.max*.5);}
 }
 assert.equal(weaponStats({weaponId:"vox",muts:[],sequence:newSequence()}).reach,400);
 assert.equal(weaponStats({weaponId:"polyrhythm",muts:[],sequence:newSequence()}).reach,650);
});

test("fresh Pulsus and Arco patterns enable all three layers without achievement requirements",()=>{
 const seq=newSequence({},"original","arco"),counts=[0,0,0],s=newArcoState(),hits=[],g={player:{x:0,y:0,sequence:seq,weaponId:"arco"},music:{ctx:{}},rings:[],critters:[{x:5,y:0,r:1,mass:1}],_lineClear:()=>true,_weaponHit(e,d,st){if(!st.arcoField)hits.push(d);}};
 s.held.fill(true);s.level=1;
 const poly=newPolyState(),pg={...g,player:{...g.player,weaponId:"polyrhythm"},poly,shots:[]};
 for(const style of ["heavy","hybrid","rapid"])poly.turrets.push({style,x:0,y:0,accuracy:1});
 for(let step=0;step<16;step++){
  const entry={id:step+1,step,bar:0,period:.5},before=s.waves.length+hits.length,shots=pg.shots.length;
  arcoCombat(g,s,base(45,1),.016,entry);polyStep(pg,entry,base(56,1));
  assert.equal(s.waves.length+hits.length-before,seq[step].enabled?1:0);
  assert.equal(pg.shots.length-shots,seq[step].enabled?1:0);
  if(seq[step].enabled)counts[step%4===0?0:step%2===0?1:2]++;
 }
 assert.deepEqual(counts,[2,3,3]);assert.equal(pg.shots.length,8);
 for(let n=0;n<=12;n++)assert.equal(sequencePositions({achievements:Array.from({length:n},(_,i)=>"slot"+i)}).length,16);
});

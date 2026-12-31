import test from "node:test";
import assert from "node:assert/strict";
import {dnaCost,ROW_SIZE,formsFor,synergies,formLevels,formSummary,morphology,TRAIT_ANATOMY,ANATOMY_SYSTEMS,integratedAnatomy,resetBodyRig,advanceBodyRig,ENEMY_BODY_TYPES,enemyBodyType,drawEnemyOrganism} from "../src/biology.js";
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

test("every passive belongs to exactly one integrated anatomy system",()=>{const ids=Object.values(ANATOMY_SYSTEMS).flat();assert.equal(ids.length,35);assert.equal(new Set(ids).size,35);assert.deepEqual([...ids].sort(),Object.keys(TRAIT_ANATOMY).sort());});
test("node size and tendril length grow independently without runaway scaling",()=>{const make=(id,n,s=false)=>morphology({muts:[...Array.from({length:n},()=>({id})),...(s?[{id,super:true}]:[])],forms:[]});const a=integratedAnatomy(make("damage",0)),b=integratedAnatomy(make("damage",10,true)),c=integratedAnatomy(make("reach",10,true));assert.ok(b.socketScale>a.socketScale&&b.tendrilWidth>a.tendrilWidth);assert.equal(a.tendrilLength,b.tendrilLength);assert.ok(c.tendrilLength>a.tendrilLength&&c.tendrilLength<1.6);assert.equal(c.socketScale,a.socketScale);assert.ok(integratedAnatomy(make("piercing",10,true)).spikes);assert.ok(!integratedAnatomy(make("piercing",10)).spikes);});

test("late DNA curve accelerates steeply without changing early progression",()=>{assert.equal(dnaCost({nodes:0}),32);assert.equal(dnaCost({nodes:20}),362);assert.ok(dnaCost({nodes:200})>30000);assert.ok(dnaCost({nodes:650})>500000);assert.ok(dnaCost({nodes:400})-dnaCost({nodes:399})>dnaCost({nodes:100})-dnaCost({nodes:99}));});
test("calm tail settles after repeated turns without overshooting or excessive joint bends",()=>{const p={x:100,y:100,r:20,face:0,vx:0,vy:0,forms:Array(8).fill("serpentine"),muts:[]};resetBodyRig(p);for(let i=0;i<240;i++){p.face=i%40<20?Math.PI:0;advanceBodyRig(p,.016);}p.face=0;for(let i=0;i<500;i++)advanceBodyRig(p,.016);assert.ok(Math.abs(p.bodyRig.angle)<.01);assert.ok(p.bodyRig.nodes.every(n=>Math.abs(n.y-p.y)<3));});

test("propulsion tail boost only starts from rest during real acceleration, then fades",()=>{const p={kind:"player",x:100,y:100,r:20,face:0,vx:0,vy:0,forms:["serpentine"],muts:[]};resetBodyRig(p);p.vx=30;p.x+=.25;advanceBodyRig(p,.016);assert.ok(p.bodyRig.launchBoost>.5);for(let i=0;i<20;i++){p.vx+=5;p.x+=p.vx*.016;advanceBodyRig(p,.016);}assert.equal(p.bodyRig.launchBoost,0);p.face=Math.PI/2;p.vx=0;p.vy=200;p.y+=3.2;advanceBodyRig(p,.016);assert.equal(p.bodyRig.launchBoost,0);p.vx=0;p.vy=0;advanceBodyRig(p,.016);p.vy=30;p.y+=.25;advanceBodyRig(p,.016);assert.ok(p.bodyRig.launchBoost>.5);p.vy=0;p.vx=60;p.x+=.5;advanceBodyRig(p,.016);assert.equal(p.bodyRig.launchBoost,0);});
test("tail launch does not activate during stationary facing changes or absent displacement",()=>{const p={kind:"player",x:100,y:100,r:20,face:0,vx:0,vy:0,forms:[],muts:[]};resetBodyRig(p);p.face=Math.PI;advanceBodyRig(p,.016);assert.equal(p.bodyRig.launchBoost,0);p.vx=50;advanceBodyRig(p,.016);assert.equal(p.bodyRig.launchBoost,0);});
test("all enemy bodies have distinct finite geometry and independent species identity",()=>{const signatures=new Set(),types=new Set();for(const key of Object.keys(ENEMY_BODY_TYPES)){const e={kind:key,x:100,y:100,r:30,hue:.4,face:0,wob:0,mass:100,vx:40,vy:0,tell:.3,labTell:.4,aimFace:.4,labAngle:.4};if(key.startsWith("lab-")){e.kind="hunter";e.labKind=key.slice(4);}if(key.startsWith("guardian-")){e.kind="leviathan";e.boss=true;e.depthIndex=Number(key.slice(9));}if(key.startsWith("ancient-")){e.kind="leviathan";e.ancient=e.boss=true;e.weaponId=key.slice(8);}if(key==="architect"){e.kind="leviathan";e.architect=e.boss=true;e.labPhase=2;}types.add(enemyBodyType(e));let depth=0,ops=[];const grad={addColorStop(){}};const ctx=new Proxy({save(){depth++;},restore(){depth--;assert.ok(depth>=0);},createRadialGradient(...v){assert.ok(v.every(Number.isFinite));return grad;}},{get(o,k){return k in o?o[k]:(...args)=>{assert.ok(args.filter(v=>typeof v==="number").every(Number.isFinite));ops.push([k,...args]);};}});drawEnemyOrganism(ctx,e,.31,.6);assert.equal(depth,0);assert.ok(ops.length>10);signatures.add(JSON.stringify(ops));}assert.equal(types.size,Object.keys(ENEMY_BODY_TYPES).length);assert.equal(signatures.size,types.size);});

test("active tail strokes accelerate from rest and continue gently at cruising speed",()=>{const p={kind:"player",x:0,y:0,r:20,face:0,vx:0,vy:0,forms:["serpentine"],muts:[]};const h=.01;resetBodyRig(p);let maxRate=0,signs=new Set();for(let i=0;i<65;i++){p.vx=240*(1-Math.exp(-9*(i+1)*h));p.x+=p.vx*h;advanceBodyRig(p,h);maxRate=Math.max(maxRate,p.bodyRig.swimRate);const q=p.bodyRig.nodes.at(-1);if(Math.abs(q.drawY-q.y)>.5)signs.add(Math.sign(q.drawY-q.y));}assert.ok(maxRate>2.5);assert.equal(signs.size,2);let lo=Infinity,hi=-Infinity;for(let i=0;i<400;i++){p.vx=240;p.x+=p.vx*h;advanceBodyRig(p,h);const q=p.bodyRig.nodes.at(-1);if(i>150){lo=Math.min(lo,q.drawY-q.y);hi=Math.max(hi,q.drawY-q.y);}}assert.ok(p.bodyRig.swimRate>.8&&p.bodyRig.swimRate<1.2);assert.ok(lo<-1&&hi>1);assert.ok(Math.abs(p.bodyRig.nodes.at(-1).y)<.01);});
test("tail strokes do not speed up on constant-speed turns and fade to rest",()=>{const p={kind:"player",x:0,y:0,r:20,face:0,vx:200,vy:0,forms:[],muts:[]};resetBodyRig(p);for(let i=0;i<150;i++){p.face=i*.025;p.vx=200*Math.cos(p.face);p.vy=200*Math.sin(p.face);p.x+=p.vx*.01;p.y+=p.vy*.01;advanceBodyRig(p,.01);assert.ok(p.bodyRig.swimRate<1.1);assert.equal(p.bodyRig.swimBurst,0);}p.vx=p.vy=0;for(let i=0;i<200;i++)advanceBodyRig(p,.01);assert.ok(p.bodyRig.swimAmplitude<.001);assert.ok(p.bodyRig.swimRate<.001);for(const q of p.bodyRig.nodes)assert.ok(Math.hypot(q.drawX-q.x,q.drawY-q.y)<.05);});
test("drawn tail preserves exact segment lengths throughout propulsion",()=>{const p={kind:"player",x:0,y:0,r:20,face:0,vx:0,vy:0,forms:Array(8).fill("serpentine"),muts:[]};resetBodyRig(p);for(let i=0;i<150;i++){p.vx=220*(1-Math.exp(-i*.1));p.x+=p.vx*.016;advanceBodyRig(p,.016);const a=p.bodyRig.angle,root={x:p.x-Math.cos(a)*p.r*.69,y:p.y-Math.sin(a)*p.r*.69};let prev=root;for(const q of p.bodyRig.nodes){assert.ok(Math.abs(Math.hypot(q.drawX-prev.x,q.drawY-prev.y)-p.r*p.bodyRig.morph.spacing)<1e-6);prev={x:q.drawX,y:q.drawY};}}});

test("guardian form descriptions reflect mode anatomy without changing effects",async()=>{const {formAnatomyDescription}=await import("../src/biology.js");assert.match(formAnatomyDescription({weaponId:"polyrhythm"},"serpentine"),/flagella/);assert.match(formAnatomyDescription({weaponId:"arco"},"serpentine"),/trailing fins/);assert.match(formAnatomyDescription({weaponId:"arco"},"raptorial"),/swept-back predatory jawlets from the head along the shoulders/);assert.match(formAnatomyDescription({weaponId:"scythe"},"serpentine"),/spine/);for(const weaponId of ["scythe","arco","polyrhythm"]){const p={weaponId,muts:Array(10).fill({id:"fins"}),forms:[],speedMul:1};const form=formsFor(p).find(x=>x.id==="serpentine");assert.ok(form);form.apply(p);assert.equal(p.speedMul,1.18);}});

test("Cornu turns propagate without snapping and straighten promptly",()=>{
 const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 for(const segments of [0,2,8])for(const dt of [.008,.016,.033]){
  const p={kind:"player",weaponId:"cornu",x:0,y:0,r:20,face:0,vx:160,vy:0,forms:Array(segments).fill("serpentine"),muts:[]};resetBodyRig(p);
  let last=null,maxTurn=0,curled=false;
  const step=(heading,speed=160)=>{
   p.face=heading;p.vx=speed*Math.cos(heading);p.vy=speed*Math.sin(heading);p.x+=p.vx*dt;p.y+=p.vy*dt;advanceBodyRig(p,dt);
   const rig=p.bodyRig,rest=rig.angle+Math.PI,L=p.r*rig.morph.spacing,angles=[];let prev={x:p.x+Math.cos(rest)*p.r*.69,y:p.y+Math.sin(rest)*p.r*.69},lead=rest;
   for(const q of rig.nodes){const dx=q.drawX-prev.x,dy=q.drawY-prev.y,a=lead+angle(Math.atan2(dy,dx),lead);assert.ok(Math.abs(Math.hypot(dx,dy)-L)<1e-6);assert.ok(Math.abs(a-lead)<=.761);angles.push(a);if(Math.abs(a-rest)>1.6)curled=true;lead=a;prev={x:q.drawX,y:q.drawY};}
   assert.ok(Math.max(rest,...angles)-Math.min(rest,...angles)<=2.781);
   if(last)for(let j=0;j<angles.length;j++)maxTurn=Math.max(maxTurn,Math.abs(angle(angles[j],last[j]))/dt);
   last=angles;
  };
  for(let t=0;t<3;t+=dt)step(t*8);
  for(let t=0;t<3;t+=dt)step(24-t*11);
  // Repeated abrupt changes of direction, including the angle wrap.
  for(let t=0;t<2;t+=dt)step(Math.floor(t/.15)%2?Math.PI:0);
  for(let t=0;t<1.3;t+=dt)step(0);
  assert.ok(p.bodyRig.nodes.every(q=>Math.abs(angle(q.heading,Math.PI))<.05));
  assert.ok(p.bodyRig.swimAmplitude>.45);
  assert.ok(maxTurn<28);
  if(segments===8)assert.ok(curled);
  for(let t=0;t<1.3;t+=dt)step(0,0);
  assert.ok(p.bodyRig.nodes.every(q=>Math.abs(q.drawY-p.y)<3));
 }
});

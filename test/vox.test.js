import test from "node:test";import assert from "node:assert/strict";
import {newVoxState,voxShape,setVoxShape,voxCanSwallow,voxHeal,fireVox,updateVoxWaves,drawVoxPlayer,drawVoxWaves,playVoxVoice,playVoxRest,retargetVoxVoice,stopVoxVoice,leaveVoxPrey,updateVoxPrey,advanceVoxMotion,resetVoxTail,advanceVoxTail,voxTailPoints,voxTailRibbon,advanceVoxFins,voxFinGeometry,VOX_PREY_LINGER,advanceVoxBreath,voxJawGeometry,VOX_BREATH_MAX,VOX_PASSIVE_BREATH_MAX,voxInhalePull,voxInhaleLines,drawVoxInhale,voxInhaleFilter} from "../src/vox.js";
import {newSequence,placeComponent,sequencePositions} from "../src/sequence.js";
import {instrumentUnlocked,META_CATALOG,SLOT_ACHIEVEMENTS} from "../src/meta.js";
import {weaponStats} from "../src/game.js";
import {FluxMusic} from "../src/audio.js";
test("Vox requires all twelve achievements but no archive or sequencer purchases",()=>{const achievements=SLOT_ACHIEVEMENTS.map(a=>a.id),unlocked=META_CATALOG.map(x=>x.id);assert.equal(instrumentUnlocked("vox",{}),false);assert.equal(instrumentUnlocked("vox",{unlocked}),false);assert.equal(instrumentUnlocked("vox",{achievements}),true);assert.equal(instrumentUnlocked("vox",{achievements:achievements.slice(1),unlocked}),false);});
test("mouth opening and front-back formants independently affect wave shape",()=>{const narrow=voxShape(0,-1),wide=voxShape(0,1),front=voxShape(-1,0),back=voxShape(1,0);assert.ok(wide.halfAngle>narrow.halfAngle&&wide.rangeMul<narrow.rangeMul);assert.ok(front.formants[1]>back.formants[1]);assert.equal(front.open,back.open);assert.equal(voxShape(0,0,false).open,0);});
test("swallowing requires a front-facing open mouth, size limit and clear path; never bosses",()=>{const p={x:0,y:0,r:25,mass:60,mawMul:1,face:0,hp:30,maxHp:100,vox:newVoxState()},e={x:28,y:0,r:12,mass:40,kind:"hunter"};assert.ok(!voxCanSwallow(p,e));setVoxShape(p,0,1);assert.ok(voxCanSwallow(p,e));assert.ok(!voxCanSwallow(p,{...e,x:-28}));assert.ok(!voxCanSwallow(p,{...e,mass:200}));assert.ok(!voxCanSwallow(p,{...e,boss:true}));assert.ok(!voxCanSwallow(p,e,()=>false));setVoxShape(p,0,-1);assert.ok(!voxCanSwallow(p,e));voxHeal(p,30);assert.equal(p.hp,42);voxHeal(p,98);assert.equal(p.hp,100);});
test("Vox fires a sequenced cone and hits multiple frontal targets once, not enemies behind",()=>{const p={weaponId:"vox",x:0,y:0,r:20,face:0,muts:[],forms:[],sequence:newSequence(),vox:newVoxState()},hits=[],notes=[],g={player:p,time:1,critters:[{x:90,y:20,r:6,mass:100},{x:90,y:-20,r:6,mass:100},{x:-80,y:0,r:6,mass:100}],music:{voxNote:(...x)=>notes.push(x)},_lineClear:()=>true,_weaponHit(e,d,s){hits.push([e,s]);}};setVoxShape(p,0,1);placeComponent(p.sequence,0,"acid",sequencePositions({}));const st=weaponStats(p);assert.equal(st.w.id,"vox");assert.equal(fireVox(g,{id:1,step:5},st),false);assert.ok(fireVox(g,{id:2,step:0},st));for(let j=0;j<20;j++)updateVoxWaves(g,.025);assert.equal(hits.length,2);assert.ok(hits.every(([e,s])=>e.x>0&&s.component.venom===1));assert.equal(notes.length,1);assert.ok(fireVox(g,{id:3,step:4,audioScheduled:true},st));assert.equal(notes.length,1);});
test("Vox preview and combat use vocal audio on the shared grid",()=>{const m=new FluxMusic(),p={weaponId:"vox",sequence:newSequence(),vox:voxShape(0,1)},calls=[];m.ctx={currentTime:0,createGain:()=>({gain:{value:1},connect(){}})};m.weaponInstrumentBus={};m.voxNote=(...args)=>calls.push(args);m.resonatorGrid=[{id:1,step:0,bar:0,t:.1,period:.5}];assert.ok(m.startCornuHold(p,{}));assert.equal(calls[0][3],p.vox);assert.equal(calls[0][4],.1);assert.equal(m.takeCornuShots(.1).length,1);m.stopCornuHold();m.startSequencePreview(p,{});assert.equal(calls[1][4],.1);assert.equal(calls[1][5],m.sequencePreview.bus);});
test("shark anatomy and expanding fronts render finite paths across themes",()=>{const p={x:0,y:0,r:22,face:1,forms:["carapace","serpentine","raptorial","colonial","medusoid"],muts:[],vox:newVoxState()},c={save(){},restore(){},translate(){},rotate(){},scale(){},beginPath(){},closePath(){},stroke(){},fill(){},moveTo(...a){assert.ok(a.every(Number.isFinite));},lineTo(...a){assert.ok(a.every(Number.isFinite));},ellipse(...a){assert.ok(a.every(Number.isFinite));},quadraticCurveTo(...a){assert.ok(a.every(Number.isFinite));},bezierCurveTo(...a){assert.ok(a.every(Number.isFinite));},createLinearGradient(){return {addColorStop(){}};}};setVoxShape(p,0,1);p.vox.waves.push({x:0,y:0,r:100,max:300,angle:1,half:1.1,hue:322,stats:{component:{inferno:1}}});for(const theme of ["original","metal","jazz","alternative","industrial"]){drawVoxPlayer(c,p,{count:9},1,theme);drawVoxWaves(c,p,1,theme);}});
test("sustained voice opens once, changes pitches without oscillator restart, then closes on release",()=>{const events=[],param=()=>({value:0,setValueAtTime(v,t){this.value=v;events.push(["set",v,t]);},linearRampToValueAtTime(v,t){this.value=v;events.push(["linear",v,t]);},exponentialRampToValueAtTime(v,t){this.value=v;events.push(["exp",v,t]);},setTargetAtTime(v,t){this.value=v;events.push(["target",v,t]);},cancelScheduledValues(){}}),starts=[],stops=[],node=()=>({frequency:param(),gain:param(),Q:param(),connect(){},start(t){starts.push(t);},stop(t){stops.push(t);}});const m={ctx:{currentTime:1,createOscillator:node,createGain:node,createBiquadFilter:node,createWaveShaper:node},weaponInstrumentBus:node()};const shape=voxShape(0,1);playVoxVoice(m,{period:.5},48,{inferno:1},shape,1.2);assert.deepEqual(starts,[1.2,1.2]);const v=m.voxSustains.get("combat");assert.equal(v.filters.length,3);assert.ok(events.some(([k,f,t])=>k==="set"&&f===170&&t===1.2));assert.ok(events.some(([k,f,t])=>k==="exp"&&f===shape.cutoff&&Math.abs(t-1.285)<1e-9));playVoxVoice(m,{period:.5},50,{fission:1},shape,1.4);assert.equal(starts.length,2);assert.equal(m.voxSustains.get("combat"),v);assert.ok(events.some(([k,f,t])=>k==="target"&&Math.abs(f-440*2**((50-69)/12))<1e-7&&t===1.4));m.ctx.currentTime=1.5;const old=v.filters[1].frequency.value;retargetVoxVoice(m,voxShape(-1,1));assert.ok(v.filters[1].frequency.value>old);stopVoxVoice(m);assert.equal(m.voxSustains.size,0);assert.equal(stops.length,2);assert.equal(v.g.gain.value,0);});
test("defeated prey is detached, harmless and edible; expiration gives one normal kill",()=>{const p={weaponId:"vox",x:0,y:0,r:25,mass:60,mawMul:1,face:0,hp:30,maxHp:100,vox:newVoxState()},e={x:28,y:0,r:35,mass:100,kind:"hunter",vx:0,vy:0},calls=[],g={player:p,time:1,_lineClear:()=>true,_eatCritter:e=>calls.push("eat"),_killCritter:e=>calls.push("kill")};assert.ok(leaveVoxPrey(g,e));assert.equal(e.mass,0);assert.equal(p.vox.prey.length,1);setVoxShape(p,0,1);updateVoxPrey(g,.1);assert.deepEqual(calls,["eat"]);assert.equal(p.hp,42);assert.equal(p.vox.prey.length,0);const far={...e,x:500,mass:50};assert.ok(leaveVoxPrey(g,far));assert.equal(VOX_PREY_LINGER,2);updateVoxPrey(g,1.9);assert.equal(p.vox.prey.length,1);updateVoxPrey(g,.11);updateVoxPrey(g,1);assert.deepEqual(calls,["eat","kill"]);assert.ok(!leaveVoxPrey(g,{...e,mass:50,boss:true}));});
test("Vox turning is responsive but continuous and the visible jaw eases",()=>{const p={face:0,vox:newVoxState()};setVoxShape(p,0,1);advanceVoxMotion(p,0,1,.016);assert.ok(p.face>0&&p.face<Math.PI/2);assert.ok(p.vox.jaw>0&&p.vox.jaw<1);for(let j=0;j<20;j++)advanceVoxMotion(p,0,1,.016);assert.ok(Math.abs(p.face-Math.PI/2)<.01);setVoxShape(p,0,0,false);advanceVoxMotion(p,0,0,.016);assert.ok(p.vox.jaw>0&&p.vox.jaw<1);});

test("Vox tail stays behind the old heading during a fast turn and gradually follows without stretching",()=>{
 const p={x:0,y:0,r:25,face:0,vx:0,vy:0,forms:[],vox:newVoxState()},rig=resetVoxTail(p);
 const old={...rig.nodes.at(-1)},oldRoot={...rig.root};p.face=Math.PI/2;advanceVoxTail(p,.016);
 // Moving the attachment rearward increases its translation during a turn.
 // Subtract that translation to measure actual trailing-link rotation.
 const end=rig.nodes.at(-1),dx=(end.x-rig.root.x)-(old.x-oldRoot.x),dy=(end.y-rig.root.y)-(old.y-oldRoot.y);
 assert.ok(end.x< -55);assert.ok(Math.hypot(dx,dy)<.15*p.r);
 assert.ok(Math.abs(end.heading-Math.PI)<.01);
 // The old direction is also preserved when converted into head-local drawing coordinates.
 const tip=voxTailPoints(p).at(-1);assert.ok(Math.abs(tip.y)>2);
 for(let i=0;i<240;i++)advanceVoxTail(p,.016);
 assert.ok(Math.abs(rig.nodes.at(-1).x)<.5);assert.ok(rig.nodes.at(-1).y< -80);
 let prev=rig.root;for(const q of rig.nodes){assert.ok(Math.abs(Math.hypot(q.x-prev.x,q.y-prev.y)-rig.length)<1e-8);prev=q;}
});
test("Vox rope follows a moving reversal, keeps finite geometry, lengthens with Serpentine and resets on teleport",()=>{
 const p={x:0,y:0,r:20,face:0,vx:220,vy:0,forms:[],vox:newVoxState()};resetVoxTail(p);const original=p.vox.tailRig.length;
 for(let i=0;i<180;i++){p.face=i<30?0:Math.PI;p.vx=i<30?220:-220;p.x+=p.vx*.016;if(i===65)p.forms.push("serpentine");advanceVoxTail(p,.016);assert.ok(voxTailPoints(p).every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)));let prev=p.vox.tailRig.root;for(const q of p.vox.tailRig.nodes){assert.ok(Math.abs(Math.hypot(q.x-prev.x,q.y-prev.y)-p.vox.tailRig.length)<1e-8);prev=q;}}
 assert.ok(p.vox.tailRig.length>original);p.x=5000;advanceVoxTail(p,.016);assert.ok(p.vox.tailRig.nodes.every(q=>Math.abs(q.x-p.x)<150));
});

test("Vox fins visibly row while swimming, flex asymmetrically in turns and relax at rest",()=>{
 const p={face:0,vx:0,vy:0,forms:[],vox:newVoxState(),bodyRig:{swimBurst:0}};
 const rest=voxFinGeometry(p,1).deform(-.8,1.18);
 for(let i=0;i<60;i++)advanceVoxFins(p,.016);
 assert.deepEqual(voxFinGeometry(p,1).deform(-.8,1.18),rest);
 p.vx=200;p.bodyRig.swimBurst=1;const samples=[];
 for(let i=0;i<70;i++){advanceVoxFins(p,.016);const a=voxFinGeometry(p,1).deform(-.8,1.18),b=voxFinGeometry(p,-1).deform(-.8,1.18);samples.push(a);assert.ok(Math.abs(a.x-b.x)<1e-9&&Math.abs(a.y+b.y)<1e-9);}
 assert.ok(Math.max(...samples.map(q=>q.x))-Math.min(...samples.map(q=>q.x))>.45);
 p.face=.7;advanceVoxFins(p,.016);const a=voxFinGeometry(p,1).deform(-.8,1.18),b=voxFinGeometry(p,-1).deform(-.8,1.18);
 assert.ok(Math.abs(a.x-b.x)+Math.abs(a.y+b.y)>.01);
 p.vx=0;p.bodyRig.swimBurst=0;for(let i=0;i<150;i++)advanceVoxFins(p,.016);
 assert.ok(p.vox.finDrive<.001);const still=voxFinGeometry(p,1).deform(-.8,1.18);assert.ok(Math.hypot(still.x-rest.x,still.y-rest.y)<.001);
});

test("Vox body and tail meet at one fixed tapered cross-section during turns",()=>{
 const p={x:0,y:0,r:25,face:0,vx:0,vy:0,forms:[],vox:newVoxState()};
 resetVoxTail(p);
 for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2,0]){
  p.face=angle;
  for(let i=0;i<15;i++){
   advanceVoxTail(p,.016);
   const {points,edges}=voxTailRibbon(p);
   assert.deepEqual(points[0],{x:-.98,y:0});
   assert.deepEqual(edges[0][0],{x:-.98,y:-.28});
   assert.deepEqual(edges[1][0],{x:-.98,y:.28});
   assert.ok(points[1].x<points[0].x&&points[2].x<points[1].x);
   for(const edge of edges){assert.ok(edge[1].x<=-.98&&edge[2].x<=-.98);assert.ok(edge.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)));}
  }
 }
});

test("Vox charges four passive quarter-note ticks or sixteen held-rest ticks per measure",()=>{
 const p={sequence:newSequence(),vox:newVoxState()};p.sequence.forEach(n=>n.enabled=false);
 const grid=i=>({id:i,step:i%16,bar:Math.floor(i/16),period:.5});
 for(let i=0;i<16;i++){
  assert.equal(advanceVoxBreath(p,grid(i),false,{}),i%4===0?1:0);
  assert.equal(advanceVoxBreath(p,grid(i),false,{}),0);
  assert.equal(p.vox.breath,Math.floor(i/4)+1);
 }
 assert.equal(p.vox.breath,VOX_PASSIVE_BREATH_MAX);assert.equal(p.vox.breath,4);
 for(let i=16;i<32;i++)advanceVoxBreath(p,grid(i),false,{});assert.equal(p.vox.breath,4);
 p.vox=newVoxState();
 for(let i=0;i<16;i++){assert.equal(advanceVoxBreath(p,grid(i),true,{}),1);assert.equal(advanceVoxBreath(p,grid(i),true,{}),0);assert.equal(p.vox.breath,i+1);}
 assert.equal(p.vox.breath,VOX_BREATH_MAX);assert.equal(p.vox.breath,16);
 for(let i=16;i<32;i++)advanceVoxBreath(p,grid(i),false,{});assert.equal(p.vox.breath,16);
 assert.equal(advanceVoxBreath(p,grid(32),true,{}),0);
});
test("one idle measure plus three beats of held rests fills Vox, without losing charge when idle",()=>{
 const p={sequence:newSequence(),vox:newVoxState()};p.sequence.forEach(n=>n.enabled=false);
 const grid=i=>({id:i,step:i%16,bar:Math.floor(i/16),period:.5});
 for(let i=0;i<16;i++)advanceVoxBreath(p,grid(i),false,{});
 for(let i=16;i<28;i++){advanceVoxBreath(p,grid(i),true,{});assert.equal(p.vox.breath,i-11);}
 assert.equal(p.vox.breath,16);
 assert.equal(advanceVoxBreath(p,grid(28),false,{}),0);assert.equal(p.vox.breath,16);
 p.vox.breath=9;assert.equal(advanceVoxBreath(p,grid(32),false,{}),0);assert.equal(p.vox.breath,9);
 // Switching from passive to active on an already processed quarter cannot double-charge.
 p.vox=newVoxState();assert.equal(advanceVoxBreath(p,grid(36),false,{}),1);assert.equal(advanceVoxBreath(p,grid(36),true,{}),0);
});
test("held notes do not charge; the next valid Vox wave consumes stored sixteenth damage once",()=>{
 const p={weaponId:"vox",x:0,y:0,r:20,face:0,muts:[],forms:[],sequence:newSequence(),vox:newVoxState()},g={player:p,time:1,music:{},_lineClear:()=>true};
 setVoxShape(p,0,0);const st=weaponStats(p);
 advanceVoxBreath(p,{id:1,step:0},true,{});assert.equal(p.vox.breath,0);
 assert.ok(fireVox(g,{id:1,step:0},st));const normal=p.vox.waves.at(-1).dmg;
 p.vox.breath=4;g._lineClear=()=>false;assert.equal(fireVox(g,{id:2,step:0},st),false);assert.equal(p.vox.breath,4);
 g._lineClear=()=>true;assert.ok(fireVox(g,{id:2,step:0},st));const boosted=p.vox.waves.at(-1).dmg;
 assert.ok(Math.abs(boosted-normal-st.damage*p.vox.damageMul*4*.40)<1e-8);assert.equal(p.vox.breath,0);
 assert.ok(fireVox(g,{id:3,step:0},st));assert.equal(p.vox.waves.at(-1).dmg,normal);
 // Forgiven attack on the same slot cannot retain a free passive tick.
 advanceVoxBreath(p,{id:4,step:0},false,{});assert.ok(p.vox.breath>0);fireVox(g,{id:4,step:0},st);assert.equal(p.vox.waves.at(-1).dmg,normal);
});
test("Vox breath swells the vocal chambers and lateral skin without changing the lip or tail seam",()=>{
 const p={face:0,vox:newVoxState()};p.vox.breath=VOX_BREATH_MAX;
 for(let i=0;i<90;i++)advanceVoxMotion(p,0,0,.016);assert.ok(p.vox.breathVisual>.999);
 const empty=voxJawGeometry(.6),full=voxJawGeometry(.6,p.vox.breathVisual);assert.equal(empty.wide,full.wide);
 assert.ok(full.section(-.3).outer>empty.section(-.3).outer+.1);assert.equal(full.section(1.1).outer,empty.section(1.1).outer);
 assert.deepEqual(voxTailRibbon({...p,r:20}).edges[0][0],{x:-.98,y:-.28});
 p.vox.breath=0;advanceVoxMotion(p,0,0,.016);assert.ok(p.vox.breathVisual>0&&p.vox.breathVisual<.999);for(let i=0;i<90;i++)advanceVoxMotion(p,0,0,.016);assert.ok(p.vox.breathVisual<.001);
});

test("held rests schedule inhalation, not attacks, and preview uses its own inhalation bus",()=>{
 const m=new FluxMusic(),p={weaponId:"vox",sequence:newSequence(),vox:voxShape(0,1)},calls=[];
 p.sequence[1].enabled=false;p.sequence[2].enabled=false;p.sequence[3].enabled=true;
 m.ctx={currentTime:0,createGain:()=>({gain:{value:1},connect(){}})};m.weaponInstrumentBus={};
 m.voxNote=(...x)=>calls.push(["note",x[0].id,x[5]]);m.voxRest=(...x)=>calls.push(["rest",x[0].id,x[3]]);
 m.resonatorGrid=[0,1,2,3].map(i=>({id:i+1,step:i,bar:0,t:.1+i*.125,period:.5}));
 m.startCornuHold(p,{});assert.deepEqual(calls.map(x=>x.slice(0,2)),[["note",1],["rest",2],["rest",3],["note",4]]);
 assert.deepEqual(m.takeCornuShots(.6).map(x=>x.id),[4]);m.stopCornuHold();
 calls.length=0;m.startSequencePreview(p,{});assert.deepEqual(calls.map(x=>x.slice(0,2)),[["note",1],["rest",2],["rest",3],["note",4]]);assert.ok(calls.every(x=>x[2]===m.sequencePreview.bus));
});
test("Vox inhalation crossfades without restarting the oscillators and resumes with a gentler sweep",()=>{
 const events=[],starts=[],stops=[],param=()=>({value:0,setValueAtTime(v,t){this.value=v;events.push(["set",v,t]);},linearRampToValueAtTime(v,t){this.value=v;events.push(["linear",v,t]);},exponentialRampToValueAtTime(v,t){this.value=v;events.push(["exp",v,t]);},setTargetAtTime(v,t){this.value=v;events.push(["target",v,t]);},cancelScheduledValues(t){events.push(["cancel",t]);}}),node=()=>({frequency:param(),gain:param(),Q:param(),connect(){},start(t){starts.push(t);},stop(t){stops.push(t);}});
 const m={ctx:{currentTime:1,sampleRate:100,createOscillator:node,createGain:node,createBiquadFilter:node,createBufferSource:node,createBuffer:()=>({getChannelData:()=>new Float32Array(100)})},weaponInstrumentBus:node()},shape=voxShape(0,1);
 playVoxVoice(m,{period:.5},48,null,shape,1.1);const v=m.voxSustains.get("combat");assert.equal(v.mode,"sing");
 playVoxRest(m,{period:.5},shape,1.225);assert.equal(v.mode,"inhale");assert.equal(v.g.gain.value,0);assert.ok(v.inhale.gain.gain.value>0);assert.equal(starts.length,3);
 playVoxRest(m,{period:.5},shape,1.35);assert.equal(starts.length,3);
 playVoxVoice(m,{period:.5},50,null,shape,1.475);assert.equal(v.mode,"sing");assert.equal(v.inhale.gain.gain.value,0);assert.equal(starts.length,3);
 assert.ok(events.some(([k,f,t])=>k==="set"&&Math.abs(f-shape.cutoff*.62)<1e-8&&t===1.475));assert.ok(events.some(([k,f,t])=>k==="exp"&&f===shape.cutoff&&Math.abs(t-1.52)<1e-8));
 stopVoxVoice(m);assert.equal(m.voxSustains.size,0);assert.equal(stops.length,3);assert.equal(v.g.gain.value,0);
});
test("charged wave stores its visual intensity before breath clears and keeps identical range and angle",()=>{
 const p={weaponId:"vox",x:0,y:0,r:20,face:0,muts:[],forms:[],sequence:newSequence(),vox:newVoxState()},g={player:p,time:1,music:{},_lineClear:()=>true};setVoxShape(p,0,1);const st=weaponStats(p);
 for(const [i,breath] of [0,4,16].entries()){p.vox.breath=breath;assert.ok(fireVox(g,{id:i+1,step:0},st));}
 const [normal,low,full]=p.vox.waves;assert.deepEqual([normal.breath,low.breath,full.breath],[0,4,16]);assert.ok(p.vox.waves.every(w=>w.max===normal.max&&w.half===normal.half));assert.equal(p.vox.breath,0);
 const widths=[];const c={save(){},restore(){},translate(){},rotate(){},beginPath(){},ellipse(){},stroke(){widths.push(this.lineWidth);}};
 for(const w of [normal,low,full]){w.r=100;widths.length=0;drawVoxWaves(c,{vox:{waves:[w]}},1,"original");w.visualWidth=Math.max(...widths);}
 assert.ok(normal.visualWidth<low.visualWidth&&low.visualWidth<full.visualWidth);
});

test("Vox inhalation follows held rests even when full and ceases on note or release",()=>{
 const p={vox:newVoxState(),sequence:newSequence()};setVoxShape(p,0,1);p.vox.breath=16;
 advanceVoxBreath(p,{id:1,step:5},true,{});assert.equal(p.vox.inhaling,true);assert.equal(p.vox.breath,16);
 advanceVoxBreath(p,{id:2,step:8},true,{});assert.equal(p.vox.inhaling,false);
 advanceVoxBreath(p,{id:3,step:5},true,{});assert.equal(p.vox.inhaling,true);setVoxShape(p,0,0,false);assert.equal(p.vox.inhaling,false);
 advanceVoxBreath(p,{id:4,step:0},false,{});assert.equal(p.vox.inhaling,false);
});
test("inhaling gently pulls only nearby detached prey in the frontal cone",()=>{
 const p={x:0,y:0,r:25,face:0,mass:60,hp:30,maxHp:100,vox:newVoxState(),sequence:newSequence()};setVoxShape(p,0,1);
 const e={x:67,y:8,r:5,mass:10,defeated:true,vx:0,vy:0,life:2};
 assert.deepEqual(voxInhalePull(p,e),{x:0,y:0});
 advanceVoxBreath(p,{id:1,step:5},true,{});const pull=voxInhalePull(p,e);
 assert.ok(pull.x<0&&pull.y<0&&Math.hypot(pull.x,pull.y)<=42);
 for(const q of [{...e,defeated:false},{...e,x:-60},{...e,x:200},{...e,y:100}])assert.deepEqual(voxInhalePull(p,q),{x:0,y:0});
 assert.deepEqual(voxInhalePull(p,e,()=>false),{x:0,y:0});
 p.vox.prey=[e];const g={player:p,time:1,_lineClear:()=>true,_eatCritter(){throw Error("not yet in mouth")},_killCritter(){throw Error("not expired")}};
 updateVoxPrey(g,.1);assert.ok(e.x<67&&e.x>62&&e.y<8);
 const x=e.x;advanceVoxBreath(p,{id:2,step:8},true,{});updateVoxPrey(g,.1);assert.equal(e.x,x);
});
test("inhalation streamlines travel inward and fade without affecting mouth geometry",()=>{
 const p={face:0,vox:newVoxState()};setVoxShape(p,0,1);p.vox.inhaling=true;
 for(let i=0;i<20;i++)advanceVoxMotion(p,0,0,.016);assert.ok(p.vox.inhaleVisual>.95);
 const a=voxInhaleLines(1,.1),b=voxInhaleLines(1,.12);assert.equal(a.length,7);assert.ok(a[0].a.x>b[0].a.x&&a[0].a.x>a[0].c.x);
 let curves=0;const c={save(){},restore(){},beginPath(){},moveTo(...v){assert.ok(v.every(Number.isFinite));},quadraticCurveTo(...v){assert.ok(v.every(Number.isFinite));curves++;},stroke(){}};
 drawVoxInhale(c,p.vox,.1,"original");assert.equal(curves,7);setVoxShape(p,0,0,false);
 for(let i=0;i<40;i++)advanceVoxMotion(p,0,0,.016);drawVoxInhale(c,p.vox,.1,"original");assert.equal(curves,7);
});

test("Vox inhale uses a softer mouth-position filter and retargets continuously without changing gain",()=>{
 const narrow=voxShape(0,-1),wide=voxShape(0,1),front=voxShape(-1,0),back=voxShape(1,0),a=voxInhaleFilter(narrow),b=voxInhaleFilter(wide);
 assert.ok(b.cutoff>a.cutoff&&b.band>a.band&&b.q<a.q);
 assert.ok(voxInhaleFilter(front).band>voxInhaleFilter(back).band);
 const param=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;},cancelScheduledValues(){}}),starts=[],node=()=>({frequency:param(),gain:param(),Q:param(),connect(){},start(t){starts.push(t);},stop(){}});
 const m={ctx:{currentTime:1,sampleRate:100,createOscillator:node,createGain:node,createBiquadFilter:node,createBufferSource:node,createBuffer:()=>({getChannelData:()=>new Float32Array(100)})},weaponInstrumentBus:node()};
 playVoxRest(m,{period:.5},narrow,1.1);const n=m.voxSustains.get("combat").inhale,gain=n.gain.gain.value;
 assert.equal(n.band.frequency.value,a.band);assert.equal(n.air.frequency.value,a.cutoff);assert.equal(n.band.Q.value,a.q);
 m.ctx.currentTime=1.15;retargetVoxVoice(m,wide);assert.equal(n.band.frequency.value,b.band);assert.equal(n.air.frequency.value,b.cutoff);assert.equal(n.band.Q.value,b.q);
 playVoxRest(m,{period:.5},front,1.225);assert.equal(n.air.frequency.value,voxInhaleFilter(front).cutoff);assert.equal(n.gain.gain.value,gain);assert.equal(starts.length,3);
});


test("Vox throttles redundant live automation, updates only the active branch, and disconnects released graphs",()=>{
 const calls=[],nodes=[],param=()=>({value:0,setValueAtTime(v,t){this.value=v;calls.push([this,"set",t,v]);},linearRampToValueAtTime(v,t){this.value=v;calls.push([this,"linear",t,v]);},exponentialRampToValueAtTime(v,t){this.value=v;calls.push([this,"exp",t,v]);},setTargetAtTime(v,t){this.value=v;calls.push([this,"target",t,v]);},cancelScheduledValues(t){calls.push([this,"cancel",t]);},cancelAndHoldAtTime(t){calls.push([this,"hold",t]);}}),node=()=>{const n={frequency:param(),gain:param(),Q:param(),connect(){},disconnect(){this.disconnected=true;},start(){},stop(){}};nodes.push(n);return n;};
 const m={ctx:{currentTime:1,sampleRate:100,createOscillator:node,createGain:node,createBiquadFilter:node,createWaveShaper:node,createBufferSource:node,createBuffer:()=>({getChannelData:()=>new Float32Array(100)})},weaponInstrumentBus:node()},shape=voxShape(0,1),other=voxShape(-1,-1);
 playVoxVoice(m,{period:.5},48,null,shape,1.1);const v=m.voxSustains.get("combat");
 let before=calls.length;playVoxVoice(m,{period:.5},48,null,shape,1.15);assert.equal(calls.length,before);
 playVoxRest(m,{period:.5},shape,1.225);const n=v.inhale;before=calls.length;
 playVoxRest(m,{period:.5},shape,1.25);assert.equal(calls.length,before);
 m.ctx.currentTime=1.16;retargetVoxVoice(m,other);const updates=calls.slice(before);assert.ok(updates.length>0&&updates.length<=3);assert.ok(updates.every(x=>[n.band.frequency,n.band.Q,n.air.frequency].includes(x[0])&&x[2]>=1.25));
 before=calls.length;for(let i=1;i<=5;i++){m.ctx.currentTime=1.16+i*.004;retargetVoxVoice(m,shape);}assert.equal(calls.length,before);
 m.ctx.currentTime=1.24;retargetVoxVoice(m,other);assert.equal(calls.length,before);
 playVoxVoice(m,{period:.5},50,null,other,1.375);assert.ok(!calls.some(x=>x[0]===v.g.gain&&x[1]==="set"&&x[3]===.001));
 before=calls.length;m.ctx.currentTime=1.43;retargetVoxVoice(m,shape);assert.ok(calls.slice(before).every(x=>[v.mouth.frequency,...v.filters.map(f=>f.frequency)].includes(x[0])));
 stopVoxVoice(m);assert.equal(m.voxSustains.size,0);v.o.onended();n.source.onended();assert.ok(nodes.filter(x=>x!==m.weaponInstrumentBus).every(x=>x.disconnected));
});

test("tanks cannot be swallowed or converted into edible corpses",()=>{const p={x:0,y:0,r:25,mass:200,mawMul:2,face:0,vox:newVoxState()},e={x:28,y:0,r:12,mass:20,tank:true,kind:"pressuretank"};setVoxShape(p,0,1);assert.equal(voxCanSwallow(p,e),false);assert.equal(voxCanSwallow(p,{...e,defeated:true}),false);assert.equal(leaveVoxPrey({player:p},e),false);assert.equal(e.mass,20);assert.equal(p.vox.prey.length,0);});

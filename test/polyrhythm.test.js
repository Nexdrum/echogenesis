import test from "node:test";import assert from "node:assert/strict";
import {analyzePattern,newPolyState,recordPolyHit,polyStep,normalizePadLayout,polyWave,updatePolyWaves,polyOrganGeometry,drawPoly,polyPlayerGeometry,markPolyPulse,drawPolyPlayer} from "../src/polyrhythm.js";
import {MetaProgress,META_CATALOG,hardModeUnlocked} from "../src/meta.js";
test("hard mode requires original archive; hard victory unlocks hidden weapon",()=>{const m=new MetaProgress();assert.equal(hardModeUnlocked(m.profile),false);m.profile.unlocked=META_CATALOG.filter(x=>!x.hardReward).map(x=>x.id);assert.equal(hardModeUnlocked(m.profile),true);assert.equal(m.discover("polyrhythm"),false);m.labyrinthVictory();assert.ok(!m.profile.unlocked.includes("polyrhythm"));m.labyrinthVictory(true);assert.ok(m.profile.unlocked.includes("polyrhythm"));});
test("only three snare backbeats summon colonies, independent of kick",()=>{
 const bar=steps=>Array.from({length:16},(_,i)=>Number(steps.includes(i)));
 for(const [style,steps] of [["heavy",[8]],["hybrid",[4,12]],["rapid",[2,6,10,14]],["heavy",[8,10]],["hybrid",[4,7,12]],["rapid",[2,3,6,10,13,14]]])for(const kicks of [[0],[0,3,6,9,12,15],[]])assert.equal(analyzePattern(bar(kicks),bar(steps)).style,style);
 for(const steps of [[],[3,10,15],[0,4,8,12],[2,6,14]])assert.equal(analyzePattern(bar([0]),bar(steps)).fallback,true);assert.equal(analyzePattern(bar([]),bar([9])).fallback,false);
});
test("half-time colony plays quarter notes, not recorded kick pattern, with nine emitters",()=>{const poly=newPolyState(),g={poly,player:{weaponId:"polyrhythm",x:0,y:0},critters:[{x:100,y:0,r:10,mass:100}],shots:[],music:{},_lineClear:()=>true},stats={reach:650,count:9,effectRate:3,damage:85,pierce:0};polyStep(g,{id:1,step:0},stats);assert.ok(recordPolyHit(poly,{id:9,step:8},"snare",.9));assert.equal(recordPolyHit(poly,{id:2,step:1},"snare",.1),false);polyStep(g,{id:17,step:0},stats);assert.equal(poly.turrets.length,1);assert.equal(g.shots.length,9);polyStep(g,{id:18,step:1},stats);assert.equal(g.shots.length,9);for(let i=19;i<=81;i++)polyStep(g,{id:i,step:(i-1)%16},stats);assert.equal(poly.turrets.length,1);assert.equal(poly.turrets[0].fallback,true);});
test("waves hit once and layout persists separately",()=>{const g={player:{x:0,y:0},poly:newPolyState(),critters:[{x:25,y:0,r:5,mass:100}],_lineClear:()=>true,_weaponHit(e,d){e.mass-=d;}};polyWave(g,"kick",{reach:100,damage:10});updatePolyWaves(g,.1);updatePolyWaves(g,.1);assert.equal(g.critters[0].mass,92);const l=normalizePadLayout({portrait:{kick:{x:.2,y:.3},opacity:.5}});assert.equal(l.portrait.kick.x,.2);assert.notEqual(l.landscape.kick.x,.2);});

test("colonies play their musical rhythm even without nearby targets",()=>{const poly=newPolyState(),sounds=[],g={poly,player:{weaponId:"polyrhythm",x:0,y:0},critters:[],shots:[],music:{polyVoice(style,e){sounds.push([style,e.step]);}},_lineClear:()=>true},stats={reach:650,count:1,effectRate:1,damage:85,pierce:0};polyStep(g,{id:1,step:0},stats);recordPolyHit(poly,{id:9,step:8},"snare",1);polyStep(g,{id:17,step:0},stats);assert.equal(poly.turrets.length,1);assert.deepEqual(sounds,[["heavy",0]]);assert.equal(g.shots.length,0);});

test("Polyrhythm is a mode exclusive organ, never an ordinary weapon choice",async()=>{const {availableWeapons,mutationOffer,startingWeapons}=await import("../src/game.js");const profile={labyrinthVisited:true,unlocked:META_CATALOG.map(x=>x.id)};assert.ok(hardModeUnlocked(profile));assert.ok(!availableWeapons(profile).some(w=>w.id==="polyrhythm"));assert.ok(!startingWeapons(profile).some(w=>w.id==="polyrhythm"));for(let i=0;i<20;i++)assert.ok(mutationOffer({weaponId:"polyrhythm",weaponSlots:["polyrhythm"],nodes:4,muts:[]},Math.random,profile).every(x=>!x.weapon));});
test("on-time and slightly late taps keep the nearest audible subdivision despite rendering latency",async()=>{
 const {FluxMusic}=await import("../src/audio.js");const m=new FluxMusic(),played=[],cancelled=[];
 m.ctx={currentTime:1.04};m.setPolyrhythmMode(true);let heard=1.008;m.resonatorAudibleTime=()=>heard;
 m.polyDrum=(pad,t)=>{played.push([pad,t]);return ()=>cancelled.push(pad);};
 m.resonatorGrid=[{id:1,step:0,t:1,period:.4},{id:2,step:1,t:1.1,period:.4},{id:3,step:2,t:1.2,period:.4}];
 m.queuePolyDrum("kick");m.queuePolyDrum("snare");assert.deepEqual(played,[["kick",1.043],["snare",1.043]]);
 const due=m.takePolyDrums(heard);assert.equal(due.length,2);assert.ok(due.every(e=>e.id===1&&e.t===1));
 m.queuePolyDrum("kick");assert.equal(played.length,2);
 heard=1.078;m.queuePolyDrum("kick");assert.deepEqual(played.at(-1),["kick",1.1]);assert.equal(m.takePolyDrums(1.09).length,0);
 assert.equal(m.takePolyDrums(1.1)[0].id,2);
 m.ctx.currentTime=1.23;heard=1.217;m.queuePolyDrum("snare");assert.equal(m.takePolyDrums(heard)[0].id,3);
 m.ctx.currentTime=1.5;heard=1.47;m.queuePolyDrum("kick");assert.equal(m.polyPendingPads.size,1);
 m._queuePendingPolyDrums({id:6,step:5,t:1.52,period:.4});assert.deepEqual(played.at(-1),["kick",1.52]);
 m.clearPolyDrums();assert.deepEqual(cancelled,["kick"]);assert.equal(m.takePolyDrums(1.6).length,0);
});

test("turret mutation geometry stays circular and centered without rotating appendages",()=>{
 for(let count=1;count<=9;count++){
  const q={style:"heavy",x:120,y:90,age:12,phase:0,stats:{count,damage:900,effectRate:5,reach:2400,pierce:99},firedAt:2};
  const a=polyOrganGeometry(q,2.03),b=polyOrganGeometry({...q,phase:15},2.03);
  assert.deepEqual(a,b);assert.equal(a.pores.length,count);assert.ok(a.pool>a.core);
  assert.ok(a.pores.every(p=>Math.hypot(p.x,p.y)+p.r<a.core*.8));
  assert.ok(Math.abs(a.pores.reduce((s,p)=>s+p.x,0))<1e-8);
  assert.ok(Math.abs(a.pores.reduce((s,p)=>s+p.y,0))<1e-8);
  assert.ok(a.flash>0);assert.equal(polyOrganGeometry(q,2.5).flash,0);
 }
 const base={stats:{count:1,damage:85,reach:650,effectRate:1},age:1};
 const up={stats:{count:9,damage:850,reach:1950,effectRate:4},age:1};
 assert.ok(polyOrganGeometry(up).core>polyOrganGeometry(base).core);
 assert.ok(polyOrganGeometry(up).pool>polyOrganGeometry(base).pool);
});
test("all three colony styles render using circular geometry only",()=>{
 const calls=[];const c={save(){},restore(){},translate(x,y){assert.ok(Number.isFinite(x+y));},beginPath(){},arc(x,y,r,a,b){assert.ok([x,y,r,a,b].every(Number.isFinite));assert.ok(r>=0);calls.push([x,y,r]);},fill(){},stroke(){},createRadialGradient(...args){assert.ok(args.every(Number.isFinite));return {addColorStop(){}};}};
 const state=newPolyState();
 for(const style of ["heavy","rapid","hybrid"])state.turrets.push({style,x:100,y:100,age:5,stats:{count:9,damage:1000,effectRate:4,reach:2400,pierce:99,poison:.3,slow:.5,drain:.1,resonance:.2,crit:.5},firedAt:1});
 drawPoly(c,state,1.05);assert.ok(calls.length>60);
});

test("radial swimmer keeps six flagella and symmetric internal mutation chambers",()=>{
 const p={x:0,y:0,r:20,vx:0,vy:0,face:0,bodyRig:{angle:0,swimPhase:1,swimAmplitude:.2,swimBurst:1}};
 const base=polyPlayerGeometry(p,{count:1},0,0,0),up=polyPlayerGeometry(p,{count:9,damage:850,reach:2000},0,0,0);
 assert.equal(base.flagella.length,6);assert.equal(up.flagella.length,6);assert.equal(base.pods.length,6);assert.equal(up.pods.length,22);
 assert.ok(Math.abs(up.pods.reduce((a,b)=>a+b.x,0))<1e-8);assert.ok(Math.abs(up.pods.reduce((a,b)=>a+b.y,0))<1e-8);
 for(let i=0;i<3;i++)for(let n=0;n<=10;n++){assert.ok(Math.abs(base.flagella[i][n].x-base.flagella[i+3][n].x)<1e-8);assert.ok(Math.abs(base.flagella[i][n].y+base.flagella[i+3][n].y)<1e-8);}
 p.vx=200;const moving=polyPlayerGeometry(p,{count:1},0,0,0);assert.ok(moving.flagella[0].at(-1).x<base.flagella[0].at(-1).x);
 markPolyPulse(p,{id:2,pad:"kick"},1);assert.equal(polyPlayerGeometry(p,{},1).kick,1);markPolyPulse(p,{id:2,pad:"snare"},1.01);assert.equal(polyPlayerGeometry(p,{},1.01).both,1);assert.equal(polyPlayerGeometry(p,{},2).both,0);
 markPolyPulse(p,{id:3,pad:"snare"},2);assert.equal(polyPlayerGeometry(p,{},2).kick,0);
});
test("radial swimmer renders every theme with finite geometry and no directional weapon structure",()=>{
 const calls=[];const c={save(){},restore(){},translate(){},scale(){},beginPath(){},moveTo(...v){assert.ok(v.every(Number.isFinite));},lineTo(...v){assert.ok(v.every(Number.isFinite));},arc(...v){assert.ok(v.every(Number.isFinite));calls.push(v);},fill(){},stroke(){},createRadialGradient(){return {addColorStop(){}};}};
 const p={x:30,y:20,r:18,vx:120,vy:40,bodyRig:{angle:.3,swimAmplitude:.2,swimPhase:1},forms:["serpentine","serpentine","carapace","medusoid","raptorial","colonial","colonial","carapace"],muts:[{id:"fins"}],bioSignals:{hit:.5,heal:.4,dna:.5}};
 markPolyPulse(p,{id:1,pad:"kick"},1);markPolyPulse(p,{id:1,pad:"snare"},1);
 for(const theme of ["original","metal","jazz","alternative","industrial"])drawPolyPlayer(c,p,{count:9,damage:400,reach:1500,effectRate:3,pierce:99,poison:.2,slow:.4,drain:.1,resonance:.2,crit:.5},1.02,1.02,.6,theme);
 assert.ok(calls.length>100);
});

test("guardian forms accumulate while retaining six symmetric flagella and radial layers",()=>{const p={x:0,y:0,r:20,vx:0,vy:0,forms:[]};const base=polyPlayerGeometry(p);p.forms=["serpentine","carapace","medusoid","raptorial","colonial"];const one=polyPlayerGeometry(p);p.forms.push(...p.forms);const two=polyPlayerGeometry(p);assert.equal(two.flagella.length,6);assert.ok(two.flagella[0].length>one.flagella[0].length&&one.flagella[0].length>base.flagella[0].length);assert.ok(two.body>one.body&&one.body>base.body);for(const k of ["armorPlates","sensoryLobes","colonySacs","percussionRidges"]){assert.equal(base[k].length,0);assert.equal(one[k].length,1);assert.equal(two[k].length,2);for(const layer of two[k]){assert.ok(Math.abs(layer.reduce((n,q)=>n+q.x,0))<1e-8);assert.ok(Math.abs(layer.reduce((n,q)=>n+q.y,0))<1e-8);}}for(let i=0;i<3;i++)for(let j=0;j<two.flagella[i].length;j++){assert.ok(Math.abs(two.flagella[i][j].x-two.flagella[i+3][j].x)<1e-8);assert.ok(Math.abs(two.flagella[i][j].y+two.flagella[i+3][j].y)<1e-8);}});

test("three colonies cover every enabled subdivision exactly once, with assigned pitch and component",async()=>{const {newSequence,placeComponent}=await import("../src/sequence.js");const {SLOT_ACHIEVEMENTS}=await import("../src/meta.js");const poly=newPolyState(),seq=newSequence(),notes=[],profile={achievements:SLOT_ACHIEVEMENTS.map(a=>a.id)},g={poly,meta:{profile},player:{weaponId:"polyrhythm",sequence:seq,x:0,y:0},critters:[{x:100,y:0,r:10,mass:100}],shots:[],music:{polyVoice:(style,e,pitch,component)=>notes.push({style,step:e.step,pitch,component})},_lineClear:()=>true},stats={reach:650,count:1,effectRate:5,damage:85,pierce:0};seq.forEach((n,i)=>{n.enabled=true;n.pitch=i%7;});placeComponent(seq,2,"acid",Array.from({length:32},(_,i)=>i));for(const style of ["heavy","hybrid","rapid"])poly.turrets.push({style,x:0,y:0,age:0,accuracy:1,stats});for(let i=0;i<16;i++)polyStep(g,{id:i+1,step:i,bar:0},stats);assert.equal(notes.length,16);assert.equal(g.shots.length,16);assert.deepEqual(notes.map(n=>n.step),Array.from({length:16},(_,i)=>i));assert.deepEqual(notes.map(n=>n.style),Array.from({length:16},(_,i)=>i%4===0?"heavy":i%2===0?"hybrid":"rapid"));assert.equal(notes[2].pitch,2);assert.equal(notes[2].component.venom,1);assert.ok(g.shots[2].stats.poison>0);assert.ok(!g.shots[1].stats.poison);});
test("re-summoning a colony refreshes its type without stacking notes",()=>{const poly=newPolyState(),g={poly,player:{weaponId:"polyrhythm",x:0,y:0},critters:[],shots:[],music:{},_lineClear:()=>true},stats={reach:650,count:1,damage:85,pierce:0};for(let bar=0;bar<3;bar++){polyStep(g,{id:bar*16+1,step:0},stats);recordPolyHit(poly,{id:bar*16+9,step:8},"snare",1);}polyStep(g,{id:49,step:0},stats);assert.equal(poly.turrets.length,1);assert.equal(poly.turrets[0].age,1);});

test("empty measures always summon a weak half-time colony, correct backbeat upgrades it",()=>{const poly=newPolyState(),g={poly,player:{weaponId:"polyrhythm",x:0,y:0},critters:[{x:10,y:0,r:5,mass:100}],shots:[],music:{},_lineClear:()=>true},stats={reach:650,count:1,damage:85,pierce:0};polyStep(g,{id:1,step:0},stats);polyStep(g,{id:17,step:0},stats);assert.equal(poly.turrets[0].fallback,true);const weak=g.shots.at(-1).dmg;recordPolyHit(poly,{id:25,step:8},"snare",1);polyStep(g,{id:33,step:0},stats);assert.equal(poly.turrets.length,1);assert.equal(poly.turrets[0].fallback,false);assert.ok(g.shots.at(-1).dmg>weak*2);});

test("persistent colonies survive indefinitely and relocate only their own layer",async()=>{const {carryPolyState,polyProximityVolume}=await import("../src/polyrhythm.js");const poly=newPolyState(),g={poly,player:{weaponId:"polyrhythm",x:0,y:0},critters:[],shots:[],music:{},_lineClear:()=>true},stats={reach:650,count:1,damage:85,pierce:0};polyStep(g,{id:1,step:0},stats);for(const step of [2,6,10,14])recordPolyHit(poly,{id:step+1,step},"snare",1);polyStep(g,{id:17,step:0},stats);const ride=poly.turrets[0];for(let j=18;j<=160;j++)polyStep(g,{id:j,step:(j-1)%16},stats);assert.ok(poly.turrets.includes(ride));assert.equal(ride.age,144);assert.equal(polyOrganGeometry(ride,20).fade,1);assert.equal(ride.x,0);g.player.x=400;for(const step of [2,6,10,14])recordPolyHit(poly,{id:161+step,step},"snare",1);polyStep(g,{id:161,step:0},stats);polyStep(g,{id:177,step:0},stats);assert.equal(poly.turrets.filter(q=>q.style==="rapid").length,1);assert.equal(poly.turrets.find(q=>q.style==="rapid").x,400);assert.equal(polyProximityVolume(g.player,{x:0,y:0}),.5);assert.equal(polyProximityVolume(g.player,{x:400,y:0}),1);assert.ok(polyProximityVolume(g.player,{x:-400,y:0})<.5);const carried=carryPolyState(poly,{weaponId:"polyrhythm",x:125,y:75});assert.equal(carried.turrets.length,poly.turrets.length);assert.ok(carried.turrets.every(q=>q.x===125&&q.y===75));assert.equal(carried.waves.length,0);});
test("cymbals are distinct cached unpitched samples with proximity and component processing",async()=>{const {FluxMusic}=await import("../src/audio.js");const param=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.peak=v;},exponentialRampToValueAtTime(v){this.value=v;}}),node=()=>({gain:param(),frequency:param(),Q:param(),playbackRate:param(),connect(){},start(){},stop(){}});let sources=[],gains=[],filters=[],shapers=[];const m=new FluxMusic();m.ctx={currentTime:1,sampleRate:24000,createBuffer(ch,n){const data=new Float32Array(n);return {length:n,getChannelData(){return data;}};},createBufferSource(){const v=node();sources.push(v);return v;},createGain(){const v=node();gains.push(v);return v;},createBiquadFilter(){const v=node();filters.push(v);return v;},createWaveShaper(){const v=node();shapers.push(v);return v;},createOscillator(){throw Error("cymbal should not use pitched oscillator");}};m.weaponInstrumentBus=node();const crash=m._polyCymbalBuffer("heavy"),hat=m._polyCymbalBuffer("hybrid"),ride=m._polyCymbalBuffer("rapid");assert.ok(crash.length>ride.length&&ride.length>hat.length);assert.equal(m._polyCymbalBuffer("heavy"),crash);assert.ok(crash.getChannelData(0).some(x=>x!==0));m.polyVoice("heavy",{id:1},0,null,1);const full=gains[0].gain.peak;assert.equal(sources[0].buffer,crash);m.polyVoice("heavy",{id:2},6,null,.5);assert.equal(gains[2].gain.peak,full*.5);assert.equal(sources[1].buffer,crash);m.polyVoice("rapid",{id:3},2,{inferno:1,fission:1},1);assert.equal(shapers.length,1);assert.equal(sources.length,4);assert.equal(sources[2].buffer,ride);assert.equal(sources[3].buffer,ride);assert.notEqual(sources[2].playbackRate.value,sources[3].playbackRate.value);assert.ok(!m.polyCymbalError);});

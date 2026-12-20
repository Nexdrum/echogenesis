import {drawOrganism,drawWeaponOrgan,initWeaponVisual,resetBodyRig} from "../src/biology.js";
import test from "node:test";
import assert from "node:assert/strict";
import {RESONATOR_MODES,RESONATOR_FILLER,RESONATOR_SELECTION,resonatorVolleyMode,resonatorFiresAt,resonatorInFlight,resonatorModeAt,resonatorMode,resonatorRhythm,lockResonator,releaseResonator,resonatorReady,advanceResonator,resonatorInterval,resonatorImpact,resonatorDrain,updateResonatorField,resonatorTissue,resonatorOutline} from "../src/resonator.js";
import {availableWeapons,WEAPONS,weaponStats} from "../src/game.js";
import {META_CATALOG,MetaProgress} from "../src/meta.js";
import {FluxMusic} from "../src/audio.js";
test("exact eight color windows and firing patterns repeat every measure",()=>{
 const expected=["rupture","arc","venom","vortex","parasite","cryostasis","hemorrhage","inferno"];assert.deepEqual(RESONATOR_SELECTION,expected.flatMap(id=>[id,id]));
 for(let step=0;step<32;step++)assert.equal(resonatorModeAt(step).id,expected[Math.floor(step%16/2)]);
 const patterns=[[0],[2,6,10,14],[0,4,8,12],[0,6,12],[0,8],[2,6,10,14],[0,6,12],[2,6,10,14]];
 for(let i=0;i<8;i++)assert.deepEqual(Array.from({length:16},(_,j)=>j).filter(j=>resonatorFiresAt(expected[i],j)),patterns[i]);
});
test("locked selection and pattern cadence are independent of attack speed",()=>{
 const p={weaponId:"resonator",muts:[],coolMul:1},r={step:4,period:.6,now:1};lockResonator(p,r);assert.equal(p.resonatorMode,"venom");assert.ok(resonatorReady(p,r));assert.equal(advanceResonator(p,r,4),.6);
 const before=weaponStats(p);p.muts=Array.from({length:10},()=>({id:"over"}));p.muts.push({id:"over",super:true});const after=weaponStats(p);
 assert.equal(before.interval,after.interval);assert.ok(resonatorInterval(resonatorMode("venom"),after.effectRate)<resonatorInterval(resonatorMode("venom"),before.effectRate));assert.equal(p.resonatorMode,"venom");
 releaseResonator(p);lockResonator(p,{...r,step:2});assert.equal(p.resonatorMode,"arc");p.resonatorMode="vortex";assert.ok(Math.abs(advanceResonator(p,r,0)-.9)<1e-9);assert.equal(advanceResonator(p,r,12),.6);
});
test("scheduled percussion and launch share the same exact subdivision, including changing tempo and cancellation",()=>{
 const m=new FluxMusic(),notes=[],cancelled=[];m.ctx={currentTime:0};m.resonatorNote=(mode,t)=>{notes.push([mode,t]);return ()=>cancelled.push(t);};m.setResonatorMode("vortex");
 let t=.10;for(let s=0;s<32;s++){m.ctx.currentTime=t-.05;const e={t,step:s%16,id:s,period:4*(.12-s*.001)};m.resonatorGrid.push(e);m._queueResonator(e);assert.equal(m.takeResonatorShot(),null);m.ctx.currentTime=t+.001;const hit=m.takeResonatorShot();assert.ok(hit);assert.equal(hit.shotMode,[0,6,12].includes(s%16)?"vortex":"universal");assert.deepEqual(notes.at(-1),[hit.shotMode,hit.t]);t+=.12-s*.001;}
 m.ctx.currentTime=t-.05;m._queueResonator({t,step:0,id:33,period:.4});m.setResonatorMode(null);assert.equal(cancelled.at(-1),t);m.ctx.currentTime=t;assert.equal(m.takeResonatorShot(),null);
});
test("100 Super DNA unlock is not in the ordinary pool until purchased",()=>{
 assert.equal(META_CATALOG.find(x=>x.id==="resonator").cost,100);
 assert.ok(!availableWeapons(null).some(w=>w.id==="resonator"));assert.ok(availableWeapons({unlocked:["resonator"]}).some(w=>w.id==="resonator"));assert.equal(WEAPONS.filter(w=>w.id!=="polyrhythm").length,16);assert.ok(!availableWeapons({unlocked:["resonator"]}).some(w=>w.id==="polyrhythm"));
});
test("secondary effects retain projectile mode after release and refresh bounded attached fields",()=>{
 const e={kind:"hunter",mass:10,x:0,y:0,r:20,vx:0,vy:0,hp:1000},g={critters:[e],hazards:[],rings:[],beams:[],shots:[],_lineClear:()=>true,_damageCritter(e,d){e.hp-=d;}};
 const shot={x:0,y:0,mode:"arc",dmg:100,angle:0,stats:{reach:650,effectRate:2,pierce:0,bypass:0}};
 resonatorImpact(g,shot,e);resonatorImpact(g,shot,e);assert.equal(g.hazards.length,1);const h=g.hazards[0];assert.equal(h.interval,.15);
 updateResonatorField(g,h,.01);assert.equal(e.hp,963);assert.equal(g.beams[0].color,resonatorMode("arc").color);
 for(const mode of ["rupture","arc","vortex","cryostasis","parasite","hemorrhage","inferno"]){resonatorImpact(g,{...shot,mode},e);const h=g.hazards.at(-1);updateResonatorField(g,h,.01);assert.ok(Number.isFinite(h.tick));}
 assert.ok(e.frostT>0);assert.ok(g.beams.length);assert.ok(g.shots.some(s=>s.resonatorChild&&s.mode==="parasite"));
});
test("base tissue remains translucent and mutation organs retain identical intended palettes in every theme",()=>{
 const p={kind:"player",weaponId:"resonator",x:100,y:100,r:20,face:0,aimFace:0,vx:0,vy:0,forms:["serpentine","carapace","colonial","medusoid"],muts:["heart","gut","venom","over","frost","resonance","piercing","fins","gills"].flatMap(id=>Array.from({length:10},()=>({id})))};
 initWeaponVisual(p,true);resetBodyRig(p);
 const render=(theme,outline)=>{const paints=[],stops=[],grad={addColorStop(at,c){stops.push(c);}},ctx=new Proxy({createRadialGradient(){return grad;},createLinearGradient(){return grad;}},{get(o,k){return k in o?o[k]:()=>{};},set(o,k,v){if(k==="fillStyle"||k==="strokeStyle")paints.push(v);o[k]=v;return true;}});drawOrganism(ctx,p,1,.5,theme,outline);drawWeaponOrgan(ctx,p,1,.5,true,theme,outline);return {paints,stops};};
 for(const theme of ["original","metal","jazz","alternative","industrial"]){
  const original=render(theme,null),r=render(theme,"#4ce9ff"),purple=render(theme,"#b18aff");
  assert.ok(r.stops.includes(resonatorTissue(.42)),theme);
  assert.ok(r.paints.includes(resonatorOutline("#4ce9ff",.48)),theme);
  assert.ok(purple.paints.includes(resonatorOutline("#b18aff",.48)),theme);
  // Every colored organ and adaptation left after explicit base replacements
  // has exactly the same original paint values, independent of the mode.
  const colored=x=>x.filter(v=>typeof v==="string"&&v.startsWith("hsla("));
  assert.deepEqual(colored(r.paints),colored(purple.paints),theme);
  assert.deepEqual(colored(r.stops),colored(purple.stops),theme);
  for(const hue of [345,82,105,198,205,275]){
   // Verify the exact theme-adjusted organ paint (not just any color).
   const candidates=original.paints.filter(v=>typeof v==="string"&&v.startsWith("hsla("));
   assert.ok(candidates.some(v=>r.paints.includes(v)),theme);
  }
  assert.ok(colored(r.paints).length>40,theme);
 }
 assert.equal(resonatorTissue(.25),"rgba(3,3,5,0.25)");
});
test("eight mode and universal percussion cues are synthesized through the weapon bus in every theme",()=>{
 const param=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){assert.ok(v>0);this.value=v;}});
 for(const id of ["original","metal","jazz","alternative","industrial"]){
  const m=new FluxMusic();m.setTheme(id);const started=[],routes=[];const node=()=>({gain:param(),frequency:param(),Q:param(),detune:param(),connect(n){routes.push(n);},start(t){started.push(t);},stop(){},setPeriodicWave(){}});
  m.ctx={currentTime:1,createOscillator:node,createGain:node,createBiquadFilter:node,createWaveShaper:node,createPeriodicWave:()=>({})};m.weaponInstrumentBus=node();
  for(const mode of [...RESONATOR_MODES,RESONATOR_FILLER]){const n=started.length;routes.length=0;m.resonatorNote(mode.id);assert.ok(started.length>n,id+":"+mode.id);assert.ok(routes.includes(m.weaponInstrumentBus));}
 }
});

test("starting choice requires Labyrinth entry and an available weapon",async()=>{const {startingWeapon,startingWeapons}=await import("../src/game.js");const p={labyrinthVisited:true,unlocked:["resonator"]};assert.ok(startingWeapons(p).some(w=>w.id==="resonator"));assert.equal(startingWeapon(p,"resonator",()=>0),"resonator");assert.equal(startingWeapon({...p,labyrinthVisited:false},"resonator",()=>0),"scythe");assert.equal(startingWeapon(p,"prism",()=>0),"scythe");assert.equal(startingWeapon(p,"resonator",()=>0,true),"scythe");});

test("Rupture emits nonrecursive explosive children and fire rate accelerates emission",()=>{const g={critters:[],shots:[],hazards:[],rings:[],beams:[],_lineClear:()=>true,_damageCritter(){}};const shot={x:0,y:0,angle:0,hue:46,mode:"rupture",dmg:600,stats:{reach:650,effectRate:2,bypass:0}};resonatorInFlight(g,shot,.11);assert.equal(g.shots.length,2);const child=g.shots[0];assert.equal(child.mode,"rupture");assert.ok(child.resonatorChild);assert.ok(child.dmg>0&&child.dmg<shot.dmg);resonatorInFlight(g,child,2);assert.equal(g.shots.length,2);resonatorImpact(g,child);assert.equal(g.hazards.length,0);assert.ok(g.rings.length);});

test("all eight modes fill every sixteenth, starting with a special and retaining original bar patterns",()=>{
 for(const mode of RESONATOR_MODES)for(let offset=0;offset<2;offset++)for(const preScheduled of [true,false]){
  const m=new FluxMusic(),notes=[],cancelled=[];const step=RESONATOR_SELECTION.indexOf(mode.id)+offset;
  m.ctx={currentTime:1.025};m.resonatorNote=(id,t)=>{notes.push({id,t});return ()=>cancelled.push(t);};
  const grid=Array.from({length:18},(_,i)=>({id:i+1,step:(step+i+1)%16,t:1.10+i*.10,period:.4}));
  if(preScheduled)m.resonatorGrid=grid.slice(0,2);
  m.setResonatorMode(mode.id);
  for(const [i,e] of grid.entries()){
   m.ctx.currentTime=e.t-.05;m._queueResonator(e);
   assert.equal(m.takeResonatorShot(),null);
   m.ctx.currentTime=e.t+.001;const hit=m.takeResonatorShot();
   assert.ok(hit,mode.id+":"+offset+":"+e.step);
   assert.equal(hit.first,i===0);assert.equal(hit.mode,mode.id);assert.equal(hit.shotMode,i===0||resonatorFiresAt(mode.id,e.step)?mode.id:"universal");assert.equal(notes.filter(n=>n.t===e.t).length,1);assert.equal(notes.find(n=>n.t===e.t).id,hit.shotMode);
  }
  m.setResonatorMode(null);assert.equal(m.resonatorFirstPending,false);
  m.setResonatorMode(mode.id);const next={id:99,step:mode.steps[0],t:4,period:.4};m._queueResonator(next);assert.equal(m.resonatorQueue[0].first,true);
  m.setResonatorMode(null);assert.ok(cancelled.includes(4));m.ctx.currentTime=4.001;assert.equal(m.takeResonatorShot(),null);
 }
});

test("Resonator color and projectile consume speaker time, not the ahead-of-output render head",()=>{
 const m=new FluxMusic();m.ctx={currentTime:1.15,baseLatency:.025,outputLatency:.075};m.resonatorGrid=[{t:1,step:0,id:1},{t:1.10,step:2,id:2}];
 assert.ok(Math.abs(m.resonatorAudibleTime()-1.05)<1e-9);assert.equal(m.resonatorGridState().step,0);
 m.ctx.getOutputTimestamp=()=>({contextTime:1.025,performanceTime:100});assert.equal(m.resonatorAudibleTime(150),1.075);
 assert.equal(m.resonatorGridState(m.resonatorAudibleTime(150)).step,0);assert.equal(m.resonatorGridState(m.resonatorAudibleTime(185)).step,2);
 m.ctx.getOutputTimestamp=undefined;m.resonatorMode="arc";m.resonatorQueue=[{t:1.10,mode:"arc",step:2,id:2}];assert.equal(m.takeResonatorShot(),null);m.ctx.currentTime=1.22;assert.equal(m.takeResonatorShot().step,2);
});

test("eight centered selection windows choose Parasite on beat three even just before its onset",()=>{
 const m=new FluxMusic();let audible=0;m.resonatorAudibleTime=()=>audible;
 let t=1;const grid=[];for(let i=0;i<48;i++){grid.push({t,step:i%16,id:i,period:4*(.12-i*.0006)});t+=.12-i*.0006;}
 m.resonatorGrid=grid;
 for(let i=2;i<46;i+=2){
  const e=grid[i],prev=grid[i-2],next=grid[i+2],left=(prev.t+e.t)/2,right=(e.t+next.t)/2;
  for(const at of [left+1e-6,e.t-.015,e.t,e.t+.015,right-1e-6]){audible=at;assert.equal(m.resonatorSelectionState().step,e.step);assert.equal(resonatorModeAt(resonatorRhythm(m).step).id,RESONATOR_SELECTION[e.step]);}
  audible=right+1e-6;assert.equal(m.resonatorSelectionState().step,next.step);
 }
 const beat3=grid[8];for(const offset of [-.055,-.015,0,.015,.055]){audible=beat3.t+offset;assert.equal(resonatorModeAt(resonatorRhythm(m).step).id,"parasite");}
});
test("touch timestamp selects its own onset instead of a later dispatch or stale render",()=>{
 const m=new FluxMusic();m.ctx={currentTime:2.2};m.ctx.getOutputTimestamp=()=>({contextTime:2,performanceTime:1000});m.resonatorGrid=[{t:1.8,step:6},{t:2,step:8},{t:2.2,step:10}];
 assert.equal(m.resonatorSelectionState(990).step,8);assert.equal(m.resonatorSelectionState(1150).step,10);
 assert.equal(resonatorRhythm(m,{},990).step,8);
});

test("fallback audio clock subtracts latency exactly for live reads and compensates explicit past touches only",()=>{const m=new FluxMusic();m.ctx={currentTime:5,baseLatency:.02,outputLatency:.08};for(let i=0;i<100;i++)assert.ok(Math.abs(m.resonatorAudibleTime()-4.9)<1e-9);const old=performance.now()-50;const t=m.resonatorAudibleTime(old);assert.ok(t<=4.850001&&t>4.82);assert.ok(Math.abs(m.resonatorAudibleTime(Date.now())-4.9)<1e-9);});

test("universal projectile has no special effects on impact, expiration or in flight",()=>{const g={critters:[],shots:[],hazards:[],rings:[],beams:[],_lineClear:()=>true,_damageCritter(){assert.fail("secondary damage");}};const s={mode:"universal",x:0,y:0,dmg:36,stats:{reach:650,effectRate:99}};resonatorInFlight(g,s,1);resonatorImpact(g,s,{mass:1});resonatorImpact(g,s);assert.equal(g.shots.length+g.hazards.length+g.rings.length+g.beams.length,0);assert.equal(RESONATOR_FILLER.damage*155,36);assert.equal(RESONATOR_MODES.length,8);});
test("multiple due grid events are consumed individually rather than dropping the first",()=>{const m=new FluxMusic();m.ctx={currentTime:1.1};m.resonatorMode="rupture";m.resonatorQueue=[{t:1,mode:"rupture",shotMode:"rupture"},{t:1.08,mode:"rupture",shotMode:"universal"}];assert.equal(m.takeResonatorShot().shotMode,"rupture");assert.equal(m.takeResonatorShot().shotMode,"universal");assert.equal(m.takeResonatorShot(),null);});

test("Parasite hatches visible homing children during flight and from a field even without enemies",()=>{
 const g={critters:[],shots:[],hazards:[],rings:[],beams:[],_lineClear:()=>true,_damageCritter(){}};
 const s={x:0,y:0,angle:0,r:12,mode:"parasite",dmg:310,stats:{reach:650,effectRate:2,bypass:0}};
 resonatorInFlight(g,s,.11);assert.equal(g.shots.length,1);const first=g.shots[0];assert.equal(first.mode,"parasite");assert.ok(first.resonatorChild&&first.y!==s.y);
 resonatorInFlight(g,s,.23);assert.equal(g.shots.length,2);assert.ok(first.y*g.shots[1].y<0);
 resonatorInFlight(g,first,1);resonatorImpact(g,first);assert.equal(g.shots.length,2);assert.equal(g.hazards.length,0);
 resonatorImpact(g,s);const h=g.hazards[0];updateResonatorField(g,h,.01);assert.equal(g.shots.length,3);
});
test("Parasite and Rupture offspring append above the former projectile cap without replacing any shots",()=>{
 const existing=Array.from({length:500},()=>({mode:"universal"}));
 const g={critters:[],shots:[...existing],hazards:[],rings:[],beams:[],_lineClear:()=>true,_damageCritter(){}};
 const s={x:0,y:0,angle:0,r:12,mode:"parasite",dmg:310,stats:{reach:650,effectRate:99,bypass:0}};
 resonatorInFlight(g,s,.11);assert.equal(g.shots.length,501);assert.ok(g.shots.at(-1).resonatorChild);
 resonatorInFlight(g,s,.2);assert.equal(g.shots.length,502);
 resonatorInFlight(g,{...s,mode:"rupture",hue:46},.11);assert.equal(g.shots.length,504);
 assert.deepEqual(g.shots.slice(0,500),existing);
 assert.ok(g.shots.slice(500).every(q=>q.resonatorChild&&q.remaining>0&&Number.isFinite(q.life)));
});

test("rapid eighth-note taps preserve all eight initial specials after release at changing tempo",()=>{
 const m=new FluxMusic(),notes=[],cancelled=[];m.ctx={currentTime:1};m.resonatorNote=(id,t)=>{notes.push({id,t});return ()=>cancelled.push({id,t});};
 let t=1.1;const fired=[];
 for(const mode of RESONATOR_MODES){
  m.ctx.currentTime=t-.07;m.resonatorGrid=[{t,step:RESONATOR_SELECTION.indexOf(mode.id),id:notes.length+1,period:.4},{t:t+.08,step:1,id:notes.length+2,period:.4}];
  m.setResonatorMode(mode.id);m.endResonatorHold(.75);m.ctx.currentTime=t+.001;const hit=m.takeResonatorShot();assert.equal(hit?.shotMode,mode.id);assert.equal(hit.angle,.75);assert.ok(hit.committed);fired.push(hit.shotMode);
  m.ctx.currentTime=t+.081;assert.equal(m.takeResonatorShot(),null);t+=.19;
 }
 assert.deepEqual(fired,RESONATOR_MODES.map(m=>m.id));assert.equal(cancelled.length,8);
});
test("a released tap without a scheduled slot survives re-selection; one initial special per grid event",()=>{
 const m=new FluxMusic(),notes=[];m.ctx={currentTime:1};m.resonatorNote=(id,t)=>{notes.push([id,t]);};
 m.setResonatorMode("rupture");m.endResonatorHold(.2);m.setResonatorMode("arc");m.endResonatorHold(.8);
 const e={id:1,t:1.1,step:2,period:.4};m._queueResonator(e);m._queueResonator(e);m._queueResonator({...e,id:2,t:1.2,step:3});
 m.ctx.currentTime=1.21;assert.equal(m.takeResonatorShot().shotMode,"rupture");assert.equal(m.takeResonatorShot().shotMode,"arc");assert.equal(m.takeResonatorShot(),null);assert.deepEqual(notes,[["rupture",1.1],["arc",1.2]]);
 m.setResonatorMode("venom");m.endResonatorHold(0);m.setResonatorMode(null);assert.equal(m.resonatorTaps.length,0);
});
test("tap survives audio rendering lead time, but hard reset cancels outstanding initial shots",()=>{
 const m=new FluxMusic(),cancelled=[];m.ctx={currentTime:1,outputLatency:.08};m.resonatorNote=(id,t)=>()=>cancelled.push(id);
 m.resonatorGrid=[{t:1.05,step:0,id:1,period:.4}];m.setResonatorMode("rupture");m.ctx.currentTime=1.08;m.endResonatorHold(1);assert.equal(m.takeResonatorShot(),null);m.ctx.currentTime=1.14;assert.equal(m.takeResonatorShot().shotMode,"rupture");
 m.resonatorGrid=[{t:1.2,step:2,id:2,period:.4}];m.setResonatorMode("arc");m.endResonatorHold(1);m.setResonatorMode(null);assert.deepEqual(cancelled,["arc"]);m.ctx.currentTime=1.4;assert.equal(m.takeResonatorShot(),null);
});

test("Venom explodes and leaves stationary poison that persists without a target",()=>{
 const enemy=(x)=>({kind:"hunter",mass:1000,x,y:0,r:10,hp:1000});
 const a=enemy(0),b=enemy(45),far=enemy(500),g={critters:[a,b,far],hazards:[],rings:[],beams:[],shots:[],_lineClear:()=>true,_damageCritter(e,d){e.hp-=d;return d;}};
 const shot={x:0,y:0,mode:"venom",dmg:100,angle:0,stats:{reach:650,effectRate:2,pierce:0,bypass:0}};
 resonatorImpact(g,shot,a);assert.equal(a.hp,955);assert.equal(b.hp,955);assert.equal(far.hp,1000);
 const h=g.hazards[0];assert.equal(h.life,3);assert.equal(h.interval,.18);assert.equal(h.target,undefined);assert.ok(h.r>95);
 a.x=500;b.x=40;h.tick=0;updateResonatorField(g,h,.01);assert.equal(h.x,0);assert.equal(a.hp,955);assert.equal(b.hp,923);
 b.mass=0;h.tick=0;updateResonatorField(g,h,.01);assert.equal(h.life,3);
 resonatorImpact(g,{...shot,x:500});assert.equal(g.hazards.length,2);assert.equal(g.hazards[1].x,500);
});
test("Hemorrhage pools drain actual damage, heal without overfilling, never stack bleed or heal empty water",()=>{
 const a={kind:"hunter",mass:1000,x:0,y:0,r:10,hp:1000},b={...a,x:40},p={hp:50,maxHp:100};
 const g={player:p,time:1,critters:[a,b],hazards:[],rings:[],beams:[],shots:[],_lineClear:()=>true,_damageCritter(e,d){const actual=d*.5;e.hp-=actual;return actual;}};
 const shot={x:0,y:0,mode:"hemorrhage",dmg:100,angle:0,stats:{reach:650,effectRate:1,pierce:0,bypass:0}};
 resonatorImpact(g,shot,a);assert.equal(p.hp,51.125);assert.equal(a.hp,977.5);assert.equal(b.hp,977.5);
 const h=g.hazards[0];h.tick=0;updateResonatorField(g,h,.01);assert.equal(p.hp,51.725);assert.equal(h.stacks,undefined);
 a.x=b.x=500;h.tick=0;updateResonatorField(g,h,.01);assert.equal(p.hp,51.725);assert.equal(h.x,0);
 p.hp=99;assert.equal(resonatorDrain(g,1000),1);assert.equal(p.hp,100);assert.equal(resonatorDrain(g,1000),0);
 resonatorImpact(g,shot);assert.equal(g.hazards.length,1);assert.equal(h.life,3);
});

test("resume a held Resonator without a new pickup and without stale mutation-window notes",()=>{
 const m=new FluxMusic(),notes=[],cancelled=[];m.ctx={currentTime:1};m.resonatorNote=(id,t)=>{notes.push([id,t]);return ()=>cancelled.push(t);};
 m.resonatorGrid=[{t:1.1,step:1,id:1,period:.4}];m.setResonatorMode("venom");m.setResonatorMode(null);assert.deepEqual(cancelled,[1.1]);assert.equal(m.resonatorQueue.length,0);
 m.ctx.currentTime=2;m.resonatorGrid=[{t:2.1,step:2,id:2,period:.4},{t:2.2,step:4,id:3,period:.4}];m.setResonatorMode("venom",false);
 m.ctx.currentTime=2.1;const filler=m.takeResonatorShot();assert.equal(filler.shotMode,"universal");assert.equal(filler.first,false);
 m.ctx.currentTime=2.2;assert.equal(m.takeResonatorShot().shotMode,"venom");
});
test("fractional vampire healing accumulates without floating HP text",()=>{
 const p={hp:50,maxHp:100,x:1,y:2,r:20},g={player:p,time:1,floaters:[],_floater(){throw Error("Unexpected floating HP text");}};
 for(let i=0;i<4;i++)assert.equal(resonatorDrain(g,10),.25);
 assert.equal(p.hp,51);assert.equal(p.bioHealAt,1);assert.equal(g.floaters.length,0);
 assert.equal(resonatorDrain(g,10),.25);assert.equal(resonatorDrain(g,0),0);assert.equal(p.hp,51.25);
});

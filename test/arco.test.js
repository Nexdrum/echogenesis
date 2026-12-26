import test from "node:test";import assert from "node:assert/strict";
import {ARCO_STROKE_DISTANCE,newArcoState,steerArco,advanceArco,arcoGeometry,setArcoHeld,releaseArco,arcoCombat,updateArcoWaves,updateArcoAudio,stopArcoAudio,drawArcoPlayer,drawArcoField,ARCO_FIELD_REACH,ARCO_FIELD_DAMAGE,ARCO_SEQUENCE_DAMAGE} from "../src/arco.js";
test("head priority, 180 reversal without rotation and no shaft reset",()=>{const s=newArcoState();s.bow=.4;steerArco(s,1,0,.01);assert.equal(s.lead,1);s.axis=-Math.PI/2;steerArco(s,0,1,.1);assert.equal(s.lead,-1);assert.ok(Math.abs(s.axis+Math.PI/2)<1e-9);steerArco(s,1,0,.01);assert.equal(s.lead,-1);assert.equal(s.bow,.4);});
test("physical displacement spends bow, reversal restores it, stationary holds are silent",()=>{const s=newArcoState();s.held=[true,false,true];advanceArco(s,0,-1,0,-ARCO_STROKE_DISTANCE/2,2);assert.equal(s.bow,-1);assert.deepEqual(s.sounding,[true,false,true]);advanceArco(s,0,-1,0,-20,.1);assert.equal(s.level,0);advanceArco(s,0,1,0,ARCO_STROKE_DISTANCE/4,1);assert.equal(s.lead,-1);assert.equal(s.bow,-.5);assert.ok(s.sounding[0]);advanceArco(s,0,0,0,0,.1);assert.equal(s.level,0);assert.ok(s.held[0]);releaseArco(s);assert.deepEqual(s.held,[false,false,false]);});
test("wing waves mirror while anchors and shaft length stay fixed",()=>{const s=newArcoState(),a=arcoGeometry(s);s.wingAmplitude=.2;s.wingPhase=2;s.bow=1;const b=arcoGeometry(s,1);assert.deepEqual(a.strings,b.strings);assert.equal(a.bowHalf,b.bowHalf);assert.notEqual(a.bowY,b.bowY);assert.notDeepEqual(a.wings,b.wings);for(let i=0;i<25;i++){assert.equal(b.wings[0][i].x,-b.wings[1][i].x);assert.equal(b.wings[0][i].y,b.wings[1][i].y);}});
test("combat emits only sounding strings, combos layer",()=>{const s=newArcoState(),g={player:{x:0,y:0},music:{},critters:[],shots:[],rings:[]},st={damage:85,reach:650,count:2,pierce:0,effectRate:1};arcoCombat(g,s,st,.01);assert.equal(g.shots.length,0);s.held.fill(true);advanceArco(s,0,-1,0,-10,.05);for(const [id,step] of [[1,0],[2,2],[3,1]])arcoCombat(g,s,st,.05,{id,step});assert.equal(g.shots.length,0);assert.equal(g.rings.length,0);assert.equal(s.waves.length,3);assert.deepEqual(s.waves.map(w=>w.string),[0,1,2]);});
test("bowed voices stay bounded during rapid reversals, release, and chord changes",()=>{
 const param=()=>({value:0,setTargetAtTime(v){assert.ok(Number.isFinite(v));this.value=v;},cancelScheduledValues(){}}),node=()=>({frequency:param(),gain:param(),Q:param(),connect(){},start(){},stop(){this.stopped=true;}});let made=0,root=48;
 const m={ctx:{currentTime:1,createOscillator(){made++;return node();},createGain:node,createBiquadFilter:node},weaponInstrumentBus:node(),score:()=>({root,pad:[[0,4,7]]})};
 updateArcoAudio(m,[true,true,true],.8);const voices=[...m.arcoVoices];for(let i=0;i<1000;i++){m.ctx.currentTime+=.016;root=48+i%3;updateArcoAudio(m,[i%2===0,i%3===0,i%5===0],i%7===0?0:.6);}
 assert.equal(made,3);assert.deepEqual(m.arcoVoices,voices);stopArcoAudio(m);assert.ok(voices.every(v=>!v.active&&v.gain.gain.value===0&&!v.o.stopped));stopArcoAudio(m,true);assert.ok(voices.every(v=>v.o.stopped));assert.deepEqual(m.arcoVoices,[null,null,null]);
});
test("a Web Audio exception cannot interrupt Arco combat",()=>{
 const m={ctx:{currentTime:1,createOscillator(){throw Error("unsupported audio");}},weaponInstrumentBus:{},score:()=>({root:48,pad:[[0,4,7]]})};
 const s=newArcoState();s.held.fill(true);advanceArco(s,0,-1,0,-20,.1);
 const g={player:{x:0,y:0},music:{updateArcoVoice:(active,level)=>updateArcoAudio(m,active,level)},critters:[],shots:[],rings:[]};
 assert.doesNotThrow(()=>{for(const [id,step] of [[1,0],[2,1]])arcoCombat(g,s,{damage:85,reach:650,count:1,pierce:0,effectRate:1},.1,{id,step});});assert.equal(g.shots.length,0);assert.equal(s.waves.length,2);assert.ok(m.arcoAudioError);
});
test("all themes draw with fixed anchors and finite coordinates",()=>{const c={save(){},restore(){},translate(){},rotate(){},scale(){},beginPath(){},closePath(){},fill(){},stroke(){},createRadialGradient(){return {addColorStop(){}};}};for(const key of ["moveTo","lineTo","arc","ellipse","quadraticCurveTo","bezierCurveTo"])c[key]=(...v)=>assert.ok(v.every(Number.isFinite));const s=newArcoState();s.held.fill(true);advanceArco(s,0,-1,0,-20,.1);for(const theme of ["original","metal","jazz","alternative","industrial"])drawArcoPlayer(c,{x:0,y:0,r:20,forms:["serpentine","serpentine","carapace","medusoid","raptorial","colonial","colonial","carapace"]},s,{count:9,damage:900,reach:1900,pierce:99},1,theme);});

test("real Game movement and string combat survives repeated bow reversals",async()=>{globalThis.innerWidth=800;globalThis.innerHeight=600;const {Game}=await import("../src/game.js");const {FluxMusic}=await import("../src/audio.js");const music=new FluxMusic();music.muted=true;const game=new Game({getContext:()=>({})},music,{toast(){},hurt(){},hud(){}});game.world=2600;game.running=true;game.mode="arco";game.arco=newArcoState();game.motionScale=1;game.rhythm={valid:false};game.player={kind:"player",weaponId:"arco",x:1300,y:1300,vx:0,vy:0,r:20,mass:28,muts:[],forms:[],synergies:[],speedMul:1,coolMul:1,trail:[],face:0,iframes:0,hp:100,maxHp:100};game.critters=[];game.shots=[];game.rings=[];for(let i=0;i<3;i++)assert.equal(game.setArcoString(i,true),true);const observed=new Set();for(let i=0;i<180;i++){game.setMoveVector(0,i%60<30?-1:1);game._movePlayer(1/60);for(const w of game.arco.waves)if(!w.pizzicato)observed.add(w.string);}assert.deepEqual([...observed].sort(),[0,1,2]);assert.equal(game.shots.length,0);assert.ok(Number.isFinite(game.arco.bow));game.releaseArcoStrings();assert.ok(game.arco.held.every(x=>!x));});

test("Arco mid string kills enemies and renders valid reward food",async()=>{globalThis.innerWidth=800;globalThis.innerHeight=600;const {Game,weaponStats}=await import("../src/game.js");const music=new Proxy({},{get:()=>()=>{}});const game=new Game({getContext:()=>({})},music,{toast(){},hurt(){},hud(){}});game.player={kind:"player",weaponId:"arco",x:1400,y:1400,vx:0,vy:0,r:20,mass:28,muts:[],speedMul:1,coolMul:1};game.rhythm={valid:false};game.arco=newArcoState();game.arco.held[1]=true;advanceArco(game.arco,0,-1,0,-20,.1);const e=game._mkCritter("hunter");Object.assign(e,{x:1400,y:1430,mass:8});game.critters=[e];arcoCombat(game,game.arco,weaponStats(game.player),.1,{id:1,step:2,period:.5});updateArcoWaves(game,game.arco,.12);assert.equal(e.mass,0);assert.equal(game.foods.length,3);const ctx={createRadialGradient(...v){assert.ok(v.every(Number.isFinite));return {addColorStop(o,c){assert.ok(!c.includes("NaN"));}};},beginPath(){},arc(...v){assert.ok(v.every(Number.isFinite));assert.ok(v[2]>=0);},fill(){}};for(const food of game.foods)game._drawFood(ctx,food);assert.doesNotThrow(()=>game._drawFood(ctx,{x:NaN,y:0,r:8}));});

test("engaged strings slow turning fourfold without slowing head reversal",()=>{const free=newArcoState(),held=newArcoState();held.held[0]=true;steerArco(free,1,0,.1);steerArco(held,1,0,.1);assert.ok(Math.abs(free.axis+Math.PI/2-.8)<1e-9);assert.ok(Math.abs(held.axis+Math.PI/2-.2)<1e-9);const angle=held.axis;steerArco(held,-Math.cos(angle),-Math.sin(angle),.1);assert.equal(held.lead,-1);assert.ok(Math.abs(held.axis-angle)<1e-9);held.held.fill(false);steerArco(held,Math.cos(angle+Math.PI/2),Math.sin(angle+Math.PI/2),.1);assert.ok(Math.abs(Math.abs(held.axis-angle)-.8)<1e-9);});
test("longer physical stroke retains sound at the former endpoint",()=>{const s=newArcoState();s.held[1]=true;advanceArco(s,0,-1,0,-100,.5);assert.equal(s.bow,-.125);assert.ok(s.sounding[1]);advanceArco(s,0,-1,0,-700,3.5);assert.equal(s.bow,-1);advanceArco(s,0,-1,0,-1,.02);assert.equal(s.level,0);});
test("high string hits radially, once per target per wave, with no projectiles",()=>{const s=newArcoState();s.held[2]=true;advanceArco(s,0,-1,0,-10,.05);const enemies=[{x:100,y:0,r:10,mass:100,kind:"hunter"},{x:-100,y:0,r:10,mass:100,kind:"hunter"},{x:0,y:100,r:10,mass:100,kind:"grazer"}],hits=[];const g={player:{x:0,y:0},music:{},critters:enemies,shots:[],rings:[],_lineClear:()=>true,_weaponHit(e){hits.push(e);}};arcoCombat(g,s,{damage:85,reach:650,count:1,pierce:0,effectRate:1},.05,{id:1,step:1,period:.5});assert.equal(g.shots.length,0);assert.equal(s.waves[0].string,2);for(let j=0;j<12;j++)updateArcoWaves(g,s,.05);assert.deepEqual(hits,enemies.slice(0,2));});

test("Arco layout persists independent positions, size and opacity for each orientation",async()=>{const {normalizeArcoLayout,loadArcoLayout,saveArcoLayout,ARCO_LAYOUT_KEY}=await import("../src/arco.js");const data=new Map([["echogenesis.pads.v1","unchanged"]]),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};const layout=loadArcoLayout(storage);layout.portrait.low={x:.23,y:.45};layout.portrait.mid={x:.71,y:.67};layout.landscape.high={x:.88,y:.35};layout.portrait.size=91;layout.landscape.opacity=.42;assert.ok(saveArcoLayout(storage,layout));assert.deepEqual(loadArcoLayout(storage),layout);assert.equal(data.get("echogenesis.pads.v1"),"unchanged");const bad=normalizeArcoLayout({portrait:{low:{x:-5,y:7},size:1000,opacity:0},landscape:{high:{x:NaN,y:"bad"}}});assert.deepEqual(bad.portrait.low,{x:0,y:1});assert.equal(bad.portrait.size,110);assert.equal(bad.portrait.opacity,.3);assert.deepEqual(bad.landscape.high,normalizeArcoLayout(null).landscape.high);data.set(ARCO_LAYOUT_KEY,"bad JSON");assert.deepEqual(loadArcoLayout(storage),normalizeArcoLayout(null));assert.equal(saveArcoLayout(null,layout),false);});

test("Arco guardian anatomy stacks, mirrors both axes and never changes bow or string geometry",()=>{const s=newArcoState();s.bow=.8;s.held=[true,false,true];const p={forms:[]};const base=arcoGeometry(s,1,p);p.forms=["serpentine","carapace","medusoid","raptorial","colonial"];const one=arcoGeometry(s,1,p);p.forms.push(...p.forms);const two=arcoGeometry(s,1,p);for(const q of [one,two]){assert.deepEqual(q.strings,base.strings);assert.equal(q.bowY,base.bowY);assert.equal(q.bowHalf,base.bowHalf);for(let i=0;i<q.wings[0].length;i++){assert.equal(q.wings[0][i].x,-q.wings[1][i].x);assert.equal(q.wings[0][i].y,q.wings[1][i].y);}}assert.ok(two.wingRibs.length>one.wingRibs.length&&one.wingRibs.length>base.wingRibs.length);assert.ok(Math.max(...two.wings[1].map(q=>q.x))>Math.max(...one.wings[1].map(q=>q.x)));for(const k of ["armorPlates","colonySacs","jaws"]){assert.equal(base[k].length,0);assert.equal(one[k].length,1);assert.equal(two[k].length,2);for(const layer of two[k]){assert.equal(layer.length,4);assert.equal(layer.reduce((n,q)=>n+q.x,0),0);assert.equal(layer.reduce((n,q)=>n+q.y,0),0);}}});

test("moving presses never pluck; exhausted presses retain genuine pizzicato",()=>{
 const s=newArcoState(),notes=[],g={player:{x:0,y:0},music:{arcoPizzicato:i=>notes.push(i)},critters:[],waves:[],rings:[],shots:[]},st={damage:85,reach:650,count:1,effectRate:1};
 advanceArco(s,0,-1,0,-20,.1);setArcoHeld(s,0,true);setArcoHeld(s,0,false);arcoCombat(g,s,st,.01);assert.equal(s.waves.length,0);assert.deepEqual(notes,[]);assert.equal(s.pluckFlash[0],0);
 s.bow=-1;setArcoHeld(s,0,true);setArcoHeld(s,0,true);setArcoHeld(s,1,true);setArcoHeld(s,1,false);arcoCombat(g,s,st,.01);
 assert.deepEqual(notes,[0,1]);assert.equal(s.waves.length,2);assert.ok(s.waves.every(w=>w.pizzicato&&w.dmg===85*.16&&w.max===130/3));
 for(let n=0;n<60;n++){advanceArco(s,0,-1,0,-4,.016);arcoCombat(g,s,st,.016);}assert.deepEqual(notes,[0,1]);
 setArcoHeld(s,0,false);setArcoHeld(s,0,true);arcoCombat(g,s,st,.01);assert.deepEqual(notes,[0,1,0]);
 advanceArco(s,0,1,0,20,.1);arcoCombat(g,s,st,.1,{id:100,step:0});assert.ok(s.sounding[0]);assert.ok(s.waves.some(w=>!w.pizzicato));
 releaseArco(s);s.bow=1;setArcoHeld(s,2,true);arcoCombat(g,s,st,.01);assert.deepEqual(notes,[0,1,0,2]);setArcoHeld(s,1,true);releaseArco(s);arcoCombat(g,s,st,.01);assert.deepEqual(notes,[0,1,0,2]);
});
test("a held string that runs out of bow never automatically plucks",()=>{const s=newArcoState();advanceArco(s,0,-1,0,-20,.1);setArcoHeld(s,2,true);assert.deepEqual(s.plucks,[{string:2,bowed:true}]);s.plucks.splice(0);advanceArco(s,0,-1,0,-800,4);advanceArco(s,0,-1,0,-10,.05);assert.equal(s.bow,-1);assert.deepEqual(s.plucks,[]);assert.equal(s.level,0);});
test("plucked audio voices are reused and stop separately from bowed audio",async()=>{const {playArcoPizzicato,stopArcoPizzicato}=await import("../src/arco.js");const param=()=>({value:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;}}),node=()=>({frequency:param(),gain:param(),Q:param(),connect(){},start(){},stop(){this.stopped=true;}});let count=0;const m={ctx:{currentTime:1,createOscillator(){count++;return node();},createBiquadFilter:node,createGain:node},weaponInstrumentBus:node(),score:()=>({root:48,pad:[[0,4,7]]})};for(let n=0;n<120;n++){m.ctx.currentTime+=.05;playArcoPizzicato(m,n%3);}assert.equal(count,3);const v=m.arcoPluckVoices[0];stopArcoAudio(m);assert.equal(m.arcoPluckVoices[0],v);stopArcoPizzicato(m,true);assert.ok(v.o.stopped);assert.deepEqual(m.arcoPluckVoices,[null,null,null]);});

test("stationary pizzicato works anywhere on the bow, once per press, without moving the shaft",()=>{
 const s=newArcoState(),notes=[],g={player:{x:0,y:0},music:{arcoPizzicato:i=>notes.push(i)},critters:[],rings:[],shots:[]},st={damage:85,reach:650,count:1,effectRate:1};
 for(const bow of [-.65,0,.7]){
  releaseArco(s);s.bow=bow;advanceArco(s,0,0,0,0,.016);
  for(let i=0;i<3;i++){setArcoHeld(s,i,true);setArcoHeld(s,i,true);}
  const before=notes.length;arcoCombat(g,s,st,.016);assert.equal(notes.length,before+3);
  for(let i=0;i<60;i++){advanceArco(s,0,0,0,0,.016);arcoCombat(g,s,st,.016);}
  assert.equal(notes.length,before+3);assert.equal(s.bow,bow);assert.ok(s.sounding.every(x=>!x));
  setArcoHeld(s,1,false);setArcoHeld(s,1,true);arcoCombat(g,s,st,.016);assert.equal(notes.length,before+4);
  advanceArco(s,0,-1,0,-10,.05);arcoCombat(g,s,st,.05);assert.ok(s.sounding.every(Boolean));assert.equal(notes.length,before+4);
  advanceArco(s,0,0,0,0,.016);arcoCombat(g,s,st,.016);assert.equal(notes.length,before+4);
 }
 assert.ok(g.shots.length===0);
});

test("Arco components apply only to the matching string and once per musical slot",async()=>{
 const {newSequence,placeComponent}=await import("../src/sequence.js"),{SLOT_ACHIEVEMENTS}=await import("../src/meta.js"),s=newArcoState(),seq=newSequence(),notes=[],hits=[],profile={achievements:SLOT_ACHIEVEMENTS.map(a=>a.id)},g={player:{x:0,y:0,sequence:seq,weaponId:"arco"},meta:{profile},music:{updateArcoVoice:(active,level,mods)=>{if(mods)for(let i=0;i<3;i++)if(mods[i])notes.push(i);}},critters:[{x:20,y:0,r:10,mass:100}],rings:[],shots:[],_lineClear:()=>true,_weaponHit(e,d,st){if(!st.arcoField)hits.push(st.component||null);}},st={damage:85,reach:650,count:1,effectRate:1};
 const positions=Array.from({length:32},(_,i)=>i);for(const i of [0,1,2])placeComponent(seq,i,"acid",positions);
 s.sounding.fill(true);s.level=1;
 seq.forEach(n=>n.enabled=true);
 arcoCombat(g,s,st,.2,{id:1,step:0,bar:0});assert.equal(s.waves[0].stats.component.venom,1);assert.equal(s.waves.length,1);assert.equal(hits.length,0);
 arcoCombat(g,s,st,.2,{id:2,step:2,bar:0});assert.equal(s.waves[1].stats.component.venom,1);assert.equal(s.waves.length,2);assert.equal(hits.length,0);
 arcoCombat(g,s,st,.2,{id:3,step:1,bar:0});assert.equal(s.waves[2].stats.component.venom,1);
 arcoCombat(g,s,st,.2,{id:3,step:1,bar:0});assert.equal(s.waves.length,3);assert.equal(hits.length,0);assert.deepEqual(notes,[0,1,2,2]);
});

test("the sustained bowed voice itself changes filter saturation and chorus then resets",()=>{const param=()=>({value:0,setTargetAtTime(v){this.value=v;},cancelScheduledValues(){}}),node=()=>({frequency:param(),gain:param(),Q:param(),connect(){},start(){},stop(){this.stopped=true;}});let count=0;const m={ctx:{currentTime:1,createOscillator(){count++;return node();},createGain:node,createBiquadFilter:node,createWaveShaper:node},weaponInstrumentBus:node(),score:()=>({root:48,pad:[[0,4,7]]})};updateArcoAudio(m,[true,false,false],.7);const v=m.arcoVoices[0],cut=v.f.frequency.value;updateArcoAudio(m,[true,false,false],.7,[{inferno:1,fission:1}]);assert.equal(m.arcoVoices[0],v);assert.ok(v.wet.gain.value>0&&v.chorusGain.gain.value>0);assert.notEqual(v.f.frequency.value,cut);updateArcoAudio(m,[true,false,false],.7);assert.equal(v.wet.gain.value,0);assert.equal(v.chorusGain.gain.value,0);assert.equal(count,2);stopArcoAudio(m,true);assert.ok(v.chorusOsc.stopped);});

test("moving presses have no onset shockwave; sequenced accents and the shared field remain separate",()=>{
 const st={damage:45,reach:650,count:1,propagation:1},s=newArcoState(),notes=[],hits=[],g={player:{x:0,y:0},music:{ctx:{},currentBpm:120,arcoPizzicato:i=>notes.push(i)},critters:[{x:20,y:0,r:5,mass:100}],rings:[],shots:[],_lineClear:()=>true,_weaponHit(e,d,st){hits.push({d,field:!!st.arcoField});}};
 advanceArco(s,0,-1,0,-20,.1);
 for(let i=0;i<3;i++){setArcoHeld(s,i,true);setArcoHeld(s,i,true);}
 advanceArco(s,0,-1,0,-20,.1);
 arcoCombat(g,s,st,.01,{id:1,step:1,period:.5});
 assert.deepEqual(s.waves.map(w=>w.string),[2]);assert.ok(!s.waves[0].pizzicato);assert.deepEqual(notes,[]);assert.equal(g.rings.length,0);assert.equal(hits.length,1);assert.equal(hits[0].d,45*.25);
 for(let n=0;n<10;n++)arcoCombat(g,s,st,.01,{id:1,step:1,period:.5});
 assert.equal(s.waves.length,1);assert.equal(hits.length,1);
 arcoCombat(g,s,st,.01,{id:2,step:2,period:.5});assert.equal(g.rings.length,0);assert.equal(s.waves.length,2);assert.equal(s.waves[1].string,1);
 arcoCombat(g,s,st,.01,{id:3,step:3,period:.5});assert.equal(s.waves.length,3);
 arcoCombat(g,s,st,.01,{id:4,step:4,period:.5});assert.equal(s.waves.length,4);assert.equal(s.waves[3].string,0);
 assert.equal(hits.filter(h=>h.field).length,4);
});
test("field follows the organism, hits all valid close targets once, ignores rests and does not stack by string",()=>{
 const s=newArcoState(),st={damage:45,reach:650,count:9},hits=[],near={x:22,y:0,r:5,mass:100},far={x:75,y:0,r:5,mass:100},grazer={x:10,y:0,r:5,mass:100,kind:"grazer"},blocked={x:0,y:20,r:5,mass:100};
 const g={player:{x:0,y:0,sequence:Array.from({length:32},()=>({enabled:false}))},music:{ctx:{}},critters:[near,far,grazer,blocked],rings:[],_lineClear:(x,y,ex,ey)=>ey===0,_weaponHit(e,d,st){hits.push({e,d,st});}};
 s.held[0]=true;advanceArco(s,0,-1,0,-20,.1);arcoCombat(g,s,st,.01,{id:1,step:0,period:.5});
 assert.equal(hits.length,1);assert.equal(hits[0].e,near);assert.equal(hits[0].d,45*.25*3);assert.ok(hits[0].st.arcoField);assert.equal(s.field.radius,650*ARCO_FIELD_REACH);assert.equal(s.waves.length,0);
 s.held.fill(true);advanceArco(s,0,-1,0,-20,.1);arcoCombat(g,s,st,.01,{id:2,step:1,period:.5});assert.equal(hits.length,2);
 g.player.x=75;arcoCombat(g,s,st,.01,{id:3,step:2,period:.5});assert.equal(s.field.x,75);assert.equal(hits.length,3);assert.equal(hits[2].e,far);
 advanceArco(s,0,0,0,0,.01);arcoCombat(g,s,st,.01,{id:4,step:3,period:.5});assert.equal(s.field,null);assert.equal(hits.length,3);
});
test("field onset forgives a just-missed sixteenth but never repeats a slot after release",()=>{
 const s=newArcoState(),st={damage:45,reach:650,count:1},hits=[];let heard=1.025;
 const g={player:{x:0,y:0},music:{ctx:{},resonatorAudibleTime:()=>heard,_gridTapWindow:()=>.06},critters:[{x:10,y:0,r:5,mass:100}],rings:[],_lineClear:()=>true,_weaponHit(e,d,st){if(st.arcoField)hits.push(d);}};
 const entry={id:1,step:1,t:1,period:.5};
 arcoCombat(g,s,st,.01,entry);advanceArco(s,0,-1,0,-10,.05);setArcoHeld(s,0,true);advanceArco(s,0,-1,0,-10,.05);arcoCombat(g,s,st,.01,entry);assert.equal(hits.length,1);
 setArcoHeld(s,0,false);setArcoHeld(s,0,true);advanceArco(s,0,-1,0,-10,.05);arcoCombat(g,s,st,.01,entry);assert.equal(hits.length,1);
 releaseArco(s);heard=2.06;const late={id:2,step:1,t:2,period:.5};arcoCombat(g,s,st,.01,late);advanceArco(s,0,-1,0,-10,.05);setArcoHeld(s,0,true);advanceArco(s,0,-1,0,-10,.05);arcoCombat(g,s,st,.01,late);assert.equal(hits.length,1);
 heard=2.125;arcoCombat(g,s,st,.01,{id:3,step:2,t:2.125,period:.5});assert.equal(hits.length,2);
});
test("rapid moving taps do not produce attack waves or reset the field clock",()=>{
 const s=newArcoState(),st={damage:45,reach:650,count:9},g={player:{x:0,y:0},music:{ctx:{}},critters:[],rings:[],shots:[]};
 for(let n=0;n<24;n++){const i=n%3;advanceArco(s,0,-1,0,-4,.016);setArcoHeld(s,i,true);setArcoHeld(s,i,false);arcoCombat(g,s,st,.016,null);}
 assert.equal(s.waves.length,0);assert.equal(g.rings.length,0);assert.equal(s.field,null);
});
test("same-frame bow onset uses only its bowed voice; stationary tap still plucks",()=>{
 const s=newArcoState(),st={damage:45,reach:650,count:1},plucks=[],voices=[],g={player:{x:0,y:0},music:{ctx:{},arcoPizzicato:i=>plucks.push(i),updateArcoVoice:active=>voices.push([...active])},critters:[],rings:[],shots:[]};
 setArcoHeld(s,0,true);advanceArco(s,0,-1,0,-10,.05);arcoCombat(g,s,st,.05,null);
 assert.equal(s.waves.length,0);assert.ok(s.field);assert.deepEqual(plucks,[]);assert.deepEqual(voices.at(-1),[true,false,false]);
 setArcoHeld(s,0,false);advanceArco(s,0,0,0,0,.016);setArcoHeld(s,1,true);setArcoHeld(s,1,false);arcoCombat(g,s,st,.016,null);
 assert.equal(s.waves.length,1);assert.deepEqual(plucks,[1]);assert.ok(s.pluckFlash[1]>0);assert.equal(s.field,null);
});
test("neutral field draws three faint traveling rings without new waves",()=>{
 const s=newArcoState(),arcs=[],colors=[],c={save(){},restore(){},beginPath(){},stroke(){colors.push(this.strokeStyle);},arc(...a){arcs.push(a);}};
 drawArcoField(c,{x:10,y:20,radius:46,level:1,period:.5},.05);assert.equal(arcs.length,3);assert.ok(arcs.every(a=>a[0]===10&&a[1]===20&&a[2]<=46&&a.every(Number.isFinite)));assert.ok(colors.every(x=>x==="#e2eef2"));drawArcoField(c,null,1);assert.equal(arcs.length,3);
});

test("middle string travels outward, retains its radius and damage, and hits each enemy once",()=>{
 const s=newArcoState(),hits=[],st={damage:45,reach:650,count:1,propagation:1},near={x:65,y:0,r:5,mass:100},far={x:110,y:0,r:5,mass:100},blocked={x:-65,y:0,r:5,mass:100};
 const g={player:{x:0,y:0},music:{ctx:{}},critters:[near,far,blocked],rings:[],_lineClear:(x,y,ex)=>ex>=0,_weaponHit(e,d,st){if(!st.arcoField)hits.push({e,d});}};
 s.held[1]=true;advanceArco(s,0,-1,0,-26,.1);arcoCombat(g,s,st,.01,{id:1,step:2,period:.5});
 assert.equal(g.rings.length,0);assert.equal(s.waves.length,1);const w=s.waves[0];assert.equal(w.string,1);assert.equal(w.r,0);assert.ok(Math.abs(w.max-650*.43/3)<1e-9);assert.equal(w.speed,775);assert.ok(Math.abs(w.dmg-45*.58*.5/.18*11/12)<1e-9);assert.equal(hits.length,0);
 updateArcoWaves(g,s,.04);assert.equal(hits.length,0);updateArcoWaves(g,s,.05);assert.equal(hits.length,1);assert.equal(hits[0].e,near);updateArcoWaves(g,s,.1);assert.equal(hits.length,1);assert.equal(s.waves.length,0);
});

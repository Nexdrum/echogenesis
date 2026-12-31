import test from "node:test";import assert from "node:assert/strict";
import {ARCO_STROKE_DISTANCE,newArcoState,steerArco,advanceArco,arcoGeometry,setArcoHeld,releaseArco,arcoCombat,updateArcoWaves,updateArcoAudio,stopArcoAudio,drawArcoPlayer,drawArcoWaves,arcoWaveShape,arcoWaveFactor,ARCO_NOTE_DAMAGE,ARCO_PLUCK_FACTOR,ARCO_RECOVERY_SECONDS,ARCO_IMPALE_DAMAGE,arcoRecoveryHit,arcoTailGeometry,advanceArcoTails,resetArcoTails,arcoJawPath,ARCO_PITCH_GLIDE} from "../src/arco.js";
test("wing waves mirror while anchors and shaft length stay fixed",()=>{const s=newArcoState(),a=arcoGeometry(s);s.wingAmplitude=.2;s.wingPhase=2;s.bow=-1;const b=arcoGeometry(s,1);assert.deepEqual(a.strings,b.strings);assert.equal(a.bowHalf,b.bowHalf);assert.notEqual(a.bowY,b.bowY);assert.notDeepEqual(a.wings,b.wings);for(let i=0;i<25;i++){assert.equal(b.wings[0][i].x,-b.wings[1][i].x);assert.equal(b.wings[0][i].y,b.wings[1][i].y);}});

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


test("real Game movement and string combat survives repeated bow reversals",async()=>{globalThis.innerWidth=800;globalThis.innerHeight=600;const {Game}=await import("../src/game.js");const {FluxMusic}=await import("../src/audio.js");const music=new FluxMusic();music.muted=true;const game=new Game({getContext:()=>({})},music,{toast(){},hurt(){},hud(){}});game.world=2600;game.running=true;game.mode="arco";game.arco=newArcoState();game.motionScale=1;game.rhythm={valid:false};game.player={kind:"player",weaponId:"arco",x:1300,y:1300,vx:0,vy:0,r:20,mass:28,muts:[],forms:[],synergies:[],speedMul:1,coolMul:1,trail:[],face:0,iframes:0,hp:100,maxHp:100};game.critters=[];game.shots=[];game.rings=[];for(let i=0;i<3;i++)assert.equal(game.setArcoString(i,true),true);const observed=new Set();for(let i=0;i<180;i++){game.setMoveVector(0,i%60<30?-1:1);game._movePlayer(1/60);for(const w of game.arco.waves)if(!w.pizzicato)for(const i of w.strings)observed.add(i);}assert.deepEqual([...observed].sort(),[0,1,2]);assert.equal(game.shots.length,0);assert.ok(Number.isFinite(game.arco.bow));game.releaseArcoStrings();assert.ok(game.arco.held.every(x=>!x));});


test("Arco mid string kills enemies and renders valid reward food",async()=>{globalThis.innerWidth=800;globalThis.innerHeight=600;const {Game,weaponStats}=await import("../src/game.js");const music=new Proxy({},{get:()=>()=>{}});const game=new Game({getContext:()=>({})},music,{toast(){},hurt(){},hud(){}});game.player={kind:"player",weaponId:"arco",x:1400,y:1400,vx:0,vy:0,r:20,mass:28,muts:[],speedMul:1,coolMul:1};game.rhythm={valid:false};game.arco=newArcoState();game.arco.held[1]=true;advanceArco(game.arco,0,-1,0,-20,.1);const e=game._mkCritter("hunter");Object.assign(e,{x:1400,y:1430,mass:8});game.critters=[e];arcoCombat(game,game.arco,weaponStats(game.player),.1,{id:1,step:2,period:.5});updateArcoWaves(game,game.arco,.12);assert.equal(e.mass,0);assert.equal(game.foods.length,3);const ctx={createRadialGradient(...v){assert.ok(v.every(Number.isFinite));return {addColorStop(o,c){assert.ok(!c.includes("NaN"));}};},beginPath(){},arc(...v){assert.ok(v.every(Number.isFinite));assert.ok(v[2]>=0);},fill(){}};for(const food of game.foods)game._drawFood(ctx,food);assert.doesNotThrow(()=>game._drawFood(ctx,{x:NaN,y:0,r:8}));});


test("Arco layout persists independent positions, size and opacity for each orientation",async()=>{const {normalizeArcoLayout,loadArcoLayout,saveArcoLayout,ARCO_LAYOUT_KEY}=await import("../src/arco.js");const data=new Map([["echogenesis.pads.v1","unchanged"]]),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};const layout=loadArcoLayout(storage);layout.portrait.low={x:.23,y:.45};layout.portrait.mid={x:.71,y:.67};layout.landscape.high={x:.88,y:.35};layout.portrait.size=91;layout.landscape.opacity=.42;assert.ok(saveArcoLayout(storage,layout));assert.deepEqual(loadArcoLayout(storage),layout);assert.equal(data.get("echogenesis.pads.v1"),"unchanged");const bad=normalizeArcoLayout({portrait:{low:{x:-5,y:7},size:1000,opacity:0},landscape:{high:{x:NaN,y:"bad"}}});assert.deepEqual(bad.portrait.low,{x:0,y:1});assert.equal(bad.portrait.size,110);assert.equal(bad.portrait.opacity,.3);assert.deepEqual(bad.landscape.high,normalizeArcoLayout(null).landscape.high);data.set(ARCO_LAYOUT_KEY,"bad JSON");assert.deepEqual(loadArcoLayout(storage),normalizeArcoLayout(null));assert.equal(saveArcoLayout(null,layout),false);});


test("Arco guardian anatomy stacks, mirrors left and right and never changes bow or string geometry",()=>{const s=newArcoState();s.bow=.8;s.held=[true,false,true];const p={forms:[]};const base=arcoGeometry(s,1,p);p.forms=["serpentine","carapace","medusoid","raptorial","colonial"];const one=arcoGeometry(s,1,p);p.forms.push(...p.forms);const two=arcoGeometry(s,1,p);for(const q of [one,two]){assert.deepEqual(q.strings,base.strings);assert.equal(q.bowY,base.bowY);assert.equal(q.bowHalf,base.bowHalf);for(let i=0;i<q.wings[0].length;i++){assert.equal(q.wings[0][i].x,-q.wings[1][i].x);assert.equal(q.wings[0][i].y,q.wings[1][i].y);}}assert.ok(two.wingRibs.length>one.wingRibs.length&&one.wingRibs.length>base.wingRibs.length);assert.ok(Math.max(...two.wings[1].map(q=>q.x))>Math.max(...one.wings[1].map(q=>q.x)));for(const k of ["armorPlates","colonySacs","jaws"]){assert.equal(base[k].length,0);assert.equal(one[k].length,1);assert.equal(two[k].length,2);for(const layer of two[k]){assert.equal(layer.length,2);assert.equal(layer.reduce((n,q)=>n+q.x,0),0);assert.equal(layer[0].y,layer[1].y);}}});


test("plucked audio voices are reused and stop separately from bowed audio",async()=>{const {playArcoPizzicato,stopArcoPizzicato}=await import("../src/arco.js");const param=()=>({value:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;}}),node=()=>({frequency:param(),gain:param(),Q:param(),connect(){},start(){},stop(){this.stopped=true;}});let count=0;const m={ctx:{currentTime:1,createOscillator(){count++;return node();},createBiquadFilter:node,createGain:node},weaponInstrumentBus:node(),score:()=>({root:48,pad:[[0,4,7]]})};for(let n=0;n<120;n++){m.ctx.currentTime+=.05;playArcoPizzicato(m,n%3);}assert.equal(count,3);const v=m.arcoPluckVoices[0];stopArcoAudio(m);assert.equal(m.arcoPluckVoices[0],v);stopArcoPizzicato(m,true);assert.ok(v.o.stopped);assert.deepEqual(m.arcoPluckVoices,[null,null,null]);});


test("the sustained bowed voice itself changes filter saturation and chorus then resets",()=>{const param=()=>({value:0,setTargetAtTime(v){this.value=v;},cancelScheduledValues(){}}),node=()=>({frequency:param(),gain:param(),Q:param(),connect(){},start(){},stop(){this.stopped=true;}});let count=0;const m={ctx:{currentTime:1,createOscillator(){count++;return node();},createGain:node,createBiquadFilter:node,createWaveShaper:node},weaponInstrumentBus:node(),score:()=>({root:48,pad:[[0,4,7]]})};updateArcoAudio(m,[true,false,false],.7);const v=m.arcoVoices[0],cut=v.f.frequency.value;updateArcoAudio(m,[true,false,false],.7,[{inferno:1,fission:1}]);assert.equal(m.arcoVoices[0],v);assert.ok(v.wet.gain.value>0&&v.chorusGain.gain.value>0);assert.notEqual(v.f.frequency.value,cut);updateArcoAudio(m,[true,false,false],.7);assert.equal(v.wet.gain.value,0);assert.equal(v.chorusGain.gain.value,0);assert.equal(count,2);stopArcoAudio(m,true);assert.ok(v.chorusOsc.stopped);});


const stats={damage:45,reach:845,count:1,propagation:1},close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+" != "+b);
test("held and free turning are identical, reversal turns the entire organism, and bow recovers only on movement release",()=>{
 const a=newArcoState(),b=newArcoState();b.held.fill(true);steerArco(a,1,0,.1);steerArco(b,1,0,.1);assert.equal(a.axis,b.axis);
 advanceArco(b,0,-1,0,-ARCO_STROKE_DISTANCE/2,3);close(b.bow,0);advanceArco(b,0,1,0,ARCO_STROKE_DISTANCE/2,3);close(b.bow,-1);assert.equal(b.lead,1);close(Math.cos(b.axis-Math.PI/2),1);
 advanceArco(b,0,1,0,50,.1);assert.equal(b.level,0);advanceArco(b,0,0,0,20,ARCO_RECOVERY_SECONDS);close(b.bow,1);assert.equal(b.level,0);
});
test("all seven combinations preserve the same damage and area and lose bias as strings combine",()=>{
 for(let mask=1;mask<8;mask++){const s=newArcoState(),g={player:{x:0,y:0},music:{ctx:{}},critters:[]};const strings=[0,1,2].filter(i=>mask&(1<<i));strings.forEach(i=>setArcoHeld(s,i,true));advanceArco(s,1,0,20,0,.1);arcoCombat(g,s,stats,.01,{id:1,step:0,period:.5});assert.equal(s.waves.length,1);const w=s.waves[0];assert.deepEqual(w.strings,strings);close(w.dmg,45*ARCO_NOTE_DAMAGE);close(w.shares.reduce((a,b)=>a+b,0),w.dmg);assert.ok(w.shares.every(v=>v===w.dmg/strings.length));const q=arcoWaveShape(strings,0),front=arcoWaveFactor(q,0),rear=arcoWaveFactor(q,Math.PI),side=arcoWaveFactor(q,Math.PI/2);if(mask===1)assert.ok(rear>side&&side>front);if(mask===2)assert.ok(side>front&&side>rear);if(mask===4)assert.ok(front>side&&side>rear);if(mask===7){close(front,1);close(side,1);close(rear,1);}let area=0;for(let j=0;j<360;j++)area+=arcoWaveFactor(q,j*Math.PI/180)**2/360;close(area,1);}
});
test("sequenced melody, rests, automatic exhausted and stationary plucks, and no duplicate slot",async()=>{
 const {newSequence}=await import("../src/sequence.js"),seq=newSequence(),s=newArcoState(),voices=[],plucks=[],g={player:{x:0,y:0,sequence:seq},music:{ctx:{},updateArcoVoice:(active,level,components,e,pitch)=>voices.push({active:[...active],pitch}),arcoPizzicato:(i,c,e,pitch)=>plucks.push({i,pitch})},critters:[]};
 seq[0].enabled=true;seq[0].pitch=4;seq[1].enabled=false;seq[2].enabled=true;seq[2].pitch=6;seq[3].enabled=true;seq[3].pitch=2;s.held.fill(true);advanceArco(s,1,0,20,0,.1);
 arcoCombat(g,s,stats,.01,{id:1,step:0});assert.equal(s.waves.length,1);assert.deepEqual(voices.at(-1),{active:[true,true,true],pitch:4});
 arcoCombat(g,s,stats,.01,{id:1,step:0});assert.equal(s.waves.length,1);arcoCombat(g,s,stats,.01,{id:2,step:1});assert.equal(s.waves.length,1);assert.ok(voices.at(-1).active.every(v=>!v));assert.equal(plucks.length,0);
 s.bow=-1;advanceArco(s,1,0,20,0,.1);arcoCombat(g,s,stats,.01,{id:3,step:2});assert.ok(s.waves[1].pizzicato);close(s.waves[1].dmg,s.waves[0].dmg*ARCO_PLUCK_FACTOR);close(s.waves[1].max,s.waves[0].max*ARCO_PLUCK_FACTOR);assert.deepEqual(plucks,[0,1,2].map(i=>({i,pitch:6})));
 advanceArco(s,0,0,0,0,.4);arcoCombat(g,s,stats,.01,{id:4,step:3});assert.ok(s.waves[2].pizzicato);assert.equal(plucks.length,6);assert.equal(s.bow,1);
});
test("initial late forgiveness never duplicates a note after release",()=>{
 const s=newArcoState(),g={player:{x:0,y:0},music:{ctx:{},resonatorAudibleTime:()=>1.03,_gridTapWindow:()=>.05},critters:[]};const e={id:1,step:0,t:1,period:.5};arcoCombat(g,s,stats,.01,e);setArcoHeld(s,0,true);arcoCombat(g,s,stats,.01,e);assert.equal(s.waves.length,1);releaseArco(s);setArcoHeld(s,0,true);arcoCombat(g,s,stats,.01,e);assert.equal(s.waves.length,1);
 const q=newArcoState();g.music.resonatorAudibleTime=()=>1.08;setArcoHeld(q,0,true);arcoCombat(g,q,stats,.01,e);assert.equal(q.waves.length,0);
});
test("directional collision matches wave outline, respects walls and hits only once",()=>{
 const s=newArcoState();s.axis=0;s.held[2]=true;s.level=1;const front={x:190,y:0,r:2,mass:100},back={x:-190,y:0,r:2,mass:100},blocked={x:100,y:0,r:2,mass:100},hits=[],g={player:{x:0,y:0},music:{ctx:{}},critters:[front,back,blocked],_lineClear:(x,y,ex)=>ex!==100,_weaponHit(e){hits.push(e);}};
 arcoCombat(g,s,stats,.01,{id:1,step:0});updateArcoWaves(g,s,.1);assert.equal(hits.length,0);updateArcoWaves(g,s,.1);updateArcoWaves(g,s,.2);assert.deepEqual(hits,[front]);
});
test("melodic transposition crosses octaves rather than clamping the high string",async()=>{const {sequencePitch}=await import("../src/audio.js");for(const scale of [[0,2,4,7,9],[0,2,4,6,8,10],[0,2,4,5,7,9,11]]){const z={scale,root:48,pad:[[0,4,7]]};for(let pitch=0;pitch<7;pitch++){const notes=[0,2,4].map(n=>sequencePitch(null,z,pitch,0,n));assert.ok(notes[0]<notes[1]&&notes[1]<notes[2]);assert.equal(sequencePitch(null,z,pitch,0,scale.length),notes[0]+12);}}});
test("rendered shaped wave uses the identical normalized geometry",()=>{const s=newArcoState(),g={player:{x:0,y:0},music:{ctx:{}},critters:[]};s.held[0]=true;s.level=1;arcoCombat(g,s,stats,.01,{id:1,step:0});const w=s.waves[0];w.r=60;const pts=[],c={save(){},restore(){},beginPath(){},closePath(){},stroke(){},moveTo(x,y){pts.push([x,y]);},lineTo(x,y){pts.push([x,y]);}};drawArcoWaves(c,s);assert.equal(pts.length,65);for(const [x,y] of pts)close(Math.hypot(x,y),w.r*arcoWaveFactor(w.shape,Math.atan2(y,x)));});
test("combined notes inherit components once instead of stacking three independent impacts",async()=>{const {newSequence,placeComponent}=await import("../src/sequence.js"),seq=newSequence(),s=newArcoState(),g={player:{x:0,y:0,sequence:seq},music:{ctx:{}},critters:[]};placeComponent(seq,0,"acid",[0]);s.held.fill(true);s.level=1;arcoCombat(g,s,stats,.01,{id:1,step:0});assert.equal(s.waves.length,1);assert.equal(s.waves[0].stats.component.venom,1);});

test("longer bow lasts 2400 units and recovery impales only exposed forward tip",()=>{
 const s=newArcoState(),p={x:0,y:0,r:20},front={x:40,y:0,r:3,mass:100},back={x:-40,y:0,r:3,mass:100},side={x:40,y:14,r:3,mass:100},wall={x:33,y:0,r:3,mass:100},hits=[],g={player:p,critters:[front,back,side,wall],_lineClear:(x,y,ex)=>ex!==33,_weaponHit(e,d,st){hits.push({e,d,st});}};
 const st={damage:45,count:4};s.axis=0;advanceArco(s,1,0,1600,0,5);assert.ok(s.bow>-1);assert.equal(arcoRecoveryHit(g,s,st),0);advanceArco(s,1,0,800,0,3);close(s.bow,-1);
 for(let i=0;i<4;i++){advanceArco(s,0,0,0,0,ARCO_RECOVERY_SECONDS/4);arcoRecoveryHit(g,s,st);arcoRecoveryHit(g,s,st);}
 assert.equal(hits.length,1);assert.equal(hits[0].e,front);close(hits[0].d,45*ARCO_NOTE_DAMAGE*ARCO_IMPALE_DAMAGE*2);assert.equal(hits[0].st.component,null);
 advanceArco(s,0,0,0,0,1);assert.equal(arcoRecoveryHit(g,s,st),0);
 advanceArco(s,1,0,24,0,.1);advanceArco(s,0,0,0,0,.32);const tip={x:48,y:0,r:2,mass:100};g.critters=[tip];arcoRecoveryHit(g,s,st);assert.equal(hits.length,2);close(hits[1].d,hits[0].d*.01);
});
test("two slender world-space tails retain momentum, stay anchored and recover after teleport",()=>{
 const s=newArcoState(),p={x:0,y:0,r:20,vx:0,vy:-200};resetArcoTails(s,p);
 const a=arcoTailGeometry(s,0,p);assert.equal(a.length,2);assert.deepEqual(a.map(q=>q[0]),[{x:-.28,y:1.24},{x:.28,y:1.24}]);for(const q of a){assert.equal(q.length,17);for(let i=1;i<q.length;i++)close(Math.hypot(q[i].x-q[i-1].x,q[i].y-q[i-1].y),.25);}
 const oldTip={...s.tailRig.tails[0].nodes.at(-1)};s.axis=0;p.vx=200;p.vy=0;p.x=2;advanceArcoTails(s,p,.016);
 const q=s.tailRig.tails[0],b=arcoTailGeometry(s,0,p);assert.notDeepEqual(b,a);assert.deepEqual(b.map(q=>q[0]),a.map(q=>q[0]));assert.ok(Math.hypot(q.nodes.at(-1).x-oldTip.x,q.nodes.at(-1).y-oldTip.y)<35);
 for(let i=0;i<60;i++){p.x+=3;advanceArcoTails(s,p,.016);for(const tail of s.tailRig.tails){let last=tail.root;for(const n of tail.nodes){assert.ok(Math.hypot(n.x-last.x,n.y-last.y)<=5+1e-8);last=n;}}}
 p.x+=1000;advanceArcoTails(s,p,.016);assert.ok(s.tailRig.tails.every(t=>Math.hypot(t.root.x-p.x,t.root.y-p.y)<p.r*1.4));assert.ok(arcoTailGeometry(s,1,p).flat().every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)));
});

test("Raptorial jawlets sweep aft from the front head with mirrored coordinates",()=>{
 const s=newArcoState(),q=arcoGeometry(s,0,{forms:["raptorial","raptorial","raptorial"]});
 for(const layer of q.jaws){const paths=layer.map(arcoJawPath);for(const k of ["start","outer","inner"])for(let i=0;i<paths[0][k].length;i+=2){close(paths[0][k][i],-paths[1][k][i]);close(paths[0][k][i+1],paths[1][k][i+1]);assert.ok(Number.isFinite(paths[0][k][i+1]));}}
});
test("slack Arco tails do not rotate with a stationary body turn",()=>{
 const s=newArcoState(),p={x:0,y:0,r:20,vx:0,vy:0};resetArcoTails(s,p);
 for(const tail of s.tailRig.tails){for(let i=0;i<tail.nodes.length;i++){const q=tail.nodes[i];q.x=tail.root.x+(i+1)*.4;q.y=tail.root.y+(i+1)*2;q.vx=q.vy=0;}}
 const tips=s.tailRig.tails.map(t=>({...t.nodes.at(-1)}));s.axis+=Math.PI/2;advanceArcoTails(s,p,.016);
 for(let i=0;i<2;i++){const q=s.tailRig.tails[i].nodes.at(-1);close(q.x,tips[i].x);close(q.y,tips[i].y);}
 const local=arcoTailGeometry(s,0,p),a=s.axis+Math.PI/2;for(let i=0;i<2;i++)for(let j=1;j<local[i].length;j++){const q=local[i][j],n=s.tailRig.tails[i].nodes[j-1];close((q.x*Math.cos(a)-q.y*Math.sin(a))*p.r+p.x,n.x);close((q.x*Math.sin(a)+q.y*Math.cos(a))*p.r+p.y,n.y);}
});

test("Arco harmonizes five-note collections with consecutive degrees and other collections with alternating degrees",async()=>{
 const {arcoMelodyPitch,sequencePitch}=await import("../src/audio.js");
 for(const scale of [[0,2,4,7,9],[0,3,5,7,10],[0,2,4,6,8,10],[0,2,4,5,7,9,11]]){
  const score={scale,root:48,pad:[[0,scale[2],7]]};
  for(const root of [0,scale[1],scale[scale.length-1]])for(let pitch=0;pitch<7;pitch++){
   const entry={scale,chord:[root,root+3,root+7],root:48},offsets=scale.length===5?[0,1,2]:[0,2,4];
   const notes=[0,1,2].map(i=>arcoMelodyPitch(entry,score,pitch,i));
   assert.deepEqual(notes,offsets.map(n=>sequencePitch(entry,score,pitch,0,n)));
   assert.ok(notes[0]<notes[1]&&notes[1]<notes[2]);
  }
 }
 const score={scale:[0,2,4,7,9],root:48,pad:[[0,4,7]]};
 assert.deepEqual([0,1,2].map(i=>arcoMelodyPitch(null,score,0,i)),[48,50,52]);
 const entry={scale:[0,2,4,5,7,9,11],root:48,chord:[0,4,7]};
 assert.deepEqual([0,1,2].map(i=>arcoMelodyPitch(entry,score,0,i)),[48,52,55]);
 assert.deepEqual([0,1,2].map(i=>arcoMelodyPitch(null,score,4,i)),[57,60,62]);
});
test("normal bowed pitch changes use a three millisecond time constant",()=>{
 const param=()=>({value:0,calls:[],setTargetAtTime(v,t,k){this.value=v;this.calls.push([v,t,k]);},cancelScheduledValues(){}}),node=()=>({frequency:param(),gain:param(),Q:param(),connect(){},start(){},stop(){}});
 const m={ctx:{currentTime:1,createOscillator:node,createGain:node,createBiquadFilter:node},weaponInstrumentBus:node(),score:()=>({root:48,pad:[[0,4,7]]})};
 updateArcoAudio(m,[true,false,false],.8,[],[48,50,52]);
 m.ctx.currentTime+=.1;updateArcoAudio(m,[true,false,false],.8,[],[50,52,55]);
 assert.equal(ARCO_PITCH_GLIDE,.003);assert.equal(m.arcoVoices[0].o.frequency.calls.at(-1)[2],.003);
 stopArcoAudio(m,true);
});

test("idle filaments gently extend and sway, without turning or movement steering them",()=>{
 const s=newArcoState(),p={x:0,y:0,r:20,vx:0,vy:0};resetArcoTails(s,p);
 for(const tail of s.tailRig.tails){for(let i=0;i<tail.nodes.length;i++){const q=tail.nodes[i];q.x=tail.root.x+(i+1)*.5;q.y=tail.root.y+(i+1)*1.5;q.vx=q.vy=0;}}
 const distance=()=>s.tailRig.tails.reduce((n,t)=>n+t.nodes.at(-1).y-t.root.y,0)/2;
 const initial=distance();for(let i=0;i<15;i++)advanceArcoTails(s,p,.016);close(distance(),initial);
 for(let i=0;i<500;i++)advanceArcoTails(s,p,.016);
 assert.ok(distance()>70&&distance()<=80);
 const tip=s.tailRig.tails[0].nodes.at(-1).x;for(let i=0;i<70;i++)advanceArcoTails(s,p,.016);
 assert.ok(Math.abs(s.tailRig.tails[0].nodes.at(-1).x-tip)>.05);
 p.x+=3;advanceArcoTails(s,p,.016);assert.equal(s.tailRig.idle,0);
});

test("Arco respects explicit diminished and augmented fifths in chord-relative harmony",async()=>{
 const {arcoMelodyPitch,sequencePitch}=await import("../src/audio.js");
 const scale=[0,2,4,5,7,9,11],score={scale,root:48,pad:[[0,4,7]]};
 for(const [chord,expected] of [[[0,3,6],[48,51,54]],[[0,4,8],[48,52,56]],[[0,4,7],[48,52,55]],[[2,5,8],[50,53,56]]]){
  const entry={scale,root:48,chord};assert.deepEqual([0,1,2].map(i=>arcoMelodyPitch(entry,score,0,i)),expected);
 }
 const locrian={scale:[0,1,3,5,6,8,10],root:40,chord:[0,3,6]};
 assert.deepEqual([0,1,2].map(i=>arcoMelodyPitch(locrian,score,0,i)),[40,43,46]);
 const pent={scale:[0,2,4,7,9],root:48,chord:[0,3,6]};
 assert.equal(sequencePitch(pent,score,3,0),54);assert.deepEqual([0,1,2].map(i=>arcoMelodyPitch(pent,score,2,i)),[51,54,57]);
});
test("scheduled Arco waves use the audible note snapshot and never trigger frame-based audio",()=>{
 const s=newArcoState(),seq=Array.from({length:32},()=>({enabled:true,pitch:0})),stats={damage:45,reach:845,count:1,propagation:1};
 s.held.fill(true);s.level=1;let due=[],syncs=0;
 const g={player:{x:0,y:0,sequence:seq},music:{ctx:{},syncArcoHold(){syncs++;},takeArcoNotes(){return due.splice(0);},updateArcoVoice(){throw Error("duplicate audio");},arcoPizzicato(){throw Error("duplicate pluck");}},critters:[]};
 const e={id:1,step:0,period:.5,strings:[0,2],bowed:true,note:{pitch:2,enabled:true}};arcoCombat(g,s,stats,.016,e);assert.equal(s.waves.length,0);
 due.push(e);arcoCombat(g,s,stats,.016,e);assert.equal(s.waves.length,1);assert.deepEqual(s.waves[0].strings,[0,2]);close(s.waves[0].dmg,45*ARCO_NOTE_DAMAGE);
 due.push(e);arcoCombat(g,s,stats,.016,e);assert.equal(s.waves.length,1);
 const q={...e,id:2,step:1,strings:[1],bowed:false};due.push(q);arcoCombat(g,s,stats,.016,q);assert.equal(s.waves.length,2);assert.ok(s.waves[1].pizzicato);close(s.waves[1].dmg,45*ARCO_NOTE_DAMAGE*ARCO_PLUCK_FACTOR);assert.equal(syncs,4);
});

test("Arco anatomy uses normal blending in gameplay and travel without altering luminous wave blending",()=>{
 const s=newArcoState(),p={x:0,y:0,r:20,forms:[]},stats={count:1,damage:45,reach:845};
 const stack=[],modes=[],c={globalCompositeOperation:"lighter",save(){stack.push(this.globalCompositeOperation);},restore(){this.globalCompositeOperation=stack.pop();},translate(){},rotate(){},scale(){},beginPath(){},closePath(){},fill(){modes.push(this.globalCompositeOperation);},stroke(){modes.push(this.globalCompositeOperation);},createRadialGradient(){return {addColorStop(){}};}};
 for(const key of ["moveTo","lineTo","arc","ellipse","quadraticCurveTo","bezierCurveTo"])c[key]=()=>{};
 for(const initial of ["lighter","source-over"]){
  c.globalCompositeOperation=initial;modes.length=0;drawArcoPlayer(c,p,s,stats,1,"original");
  assert.ok(modes.length>0);assert.ok(modes.every(mode=>mode==="source-over"));assert.equal(c.globalCompositeOperation,initial);assert.equal(stack.length,0);
 }
 c.globalCompositeOperation="lighter";modes.length=0;s.waves=[{x:0,y:0,r:20,max:100,strings:[0],stats:{}}];drawArcoWaves(c,s);
 assert.ok(modes.length>0);assert.ok(modes.every(mode=>mode==="lighter"));assert.equal(c.globalCompositeOperation,"lighter");assert.equal(stack.length,0);
});

test("low string is rearward, high string forward, and both retain their own input state",()=>{
 const s=newArcoState();s.held[0]=true;s.sounding[2]=true;s.pluckFlash[1]=.14;
 const q=arcoGeometry(s).strings;assert.deepEqual(q.map(v=>v.y),[.32,0,-.32]);assert.deepEqual(q.map(v=>v.held),[true,false,false]);assert.deepEqual(q.map(v=>v.sounding),[false,false,true]);assert.equal(q[1].pluck,1);
});
test("recovering bow emits full strength sequenced waves until the bow reaches the front",()=>{
 const s=newArcoState(),g={player:{x:0,y:0},music:{ctx:{}},critters:[]};s.held[0]=true;s.bow=-1;
 advanceArco(s,0,0,0,0,.08);assert.ok(s.level>0);assert.ok(s.bow>-1&&s.bow<1);
 arcoCombat(g,s,stats,.01,{id:1,step:0});assert.equal(s.waves.length,1);assert.equal(s.waves[0].pizzicato,false);close(s.waves[0].dmg,45*ARCO_NOTE_DAMAGE);
 advanceArco(s,0,0,0,0,.25);assert.equal(s.bow,1);assert.equal(s.level,0);
 arcoCombat(g,s,stats,.01,{id:2,step:1});assert.equal(s.waves.length,2);assert.equal(s.waves[1].pizzicato,true);close(s.waves[1].dmg,s.waves[0].dmg*ARCO_PLUCK_FACTOR);
});

test("Arco grows longitudinal fins and bounded predatory layers without moving its weapon",()=>{
 const s=newArcoState(),base=arcoGeometry(s,0,{}),p={forms:Array.from({length:48},()=>["raptorial","medusoid","serpentine","carapace","colonial"]).flat()},q=arcoGeometry(s,0,p);
 const width=a=>Math.max(...a.wings[1].map(v=>v.x)),length=a=>a.rear+1.24;
 assert.ok(length(base)>2*width(base));assert.ok(length(q)-length(base)>2*(width(q)-width(base)));
 assert.deepEqual(q.strings,base.strings);assert.equal(q.bowHalf,base.bowHalf);assert.equal(q.bowY,base.bowY);
 assert.ok(q.jaws.length<=10&&q.armorPlates.length<=12&&q.colonySacs.length<=12);
 assert.ok(q.jaws.at(-1)[0].y>q.jaws[0][0].y);assert.ok(q.jaws.every(layer=>layer.every(v=>v.width<.2&&v.length<.4)));
 for(const points of q.wings)assert.ok(points.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.y)));
});
test("Arco's full evolved anatomy renders in all twelve themes without altering physics",()=>{
 const s=newArcoState(),p={x:0,y:0,r:20,forms:Array.from({length:40},()=>["raptorial","medusoid","serpentine","carapace","colonial"]).flat(),muts:Array.from({length:10},()=>["fins","damage","membrane","regen","gut","crit","gills","reach","multi","hp","poison","sonar"].map(id=>({id}))).flat(),apexSkin:true},st={count:9,damage:45,reach:845,pierce:1};
 const c={save(){},restore(){},translate(){},rotate(){},scale(){},beginPath(){},closePath(){},fill(){},stroke(){},createRadialGradient(){return {addColorStop(){}};}};
 for(const key of ["moveTo","lineTo","arc","ellipse","quadraticCurveTo","bezierCurveTo"])c[key]=(...v)=>assert.ok(v.every(Number.isFinite));
 const before=JSON.stringify(s);for(const theme of ["original","metal","jazz","alternative","industrial","primordial","neoclassical","spectral","chiptune","dub","funk","flamenco"])drawArcoPlayer(c,p,s,st,1,theme);assert.equal(JSON.stringify(s),before);
});

test("Arco string ribs originate behind the head and support all six fixed anchors through evolution and wing motion",()=>{
 const s=newArcoState(),base=arcoGeometry(s,0),p={forms:Array(30).fill("medusoid"),muts:[{id:"fins",super:true}]};
 for(let i=0;i<12;i++){
  s.wingPhase=i*.5;s.wingAmplitude=.25;s.bow=1-i/6;
  const q=arcoGeometry(s,i,p);
  assert.deepEqual(q.stringRibs,base.stringRibs);
  assert.equal(q.stringRibs.length,2);
  for(let k=0;k<2;k++){
   const rib=q.stringRibs[k];assert.ok(rib[0].y> -1.08&&rib[0].y<-.32);assert.ok(Math.abs(rib[0].x)<.21);
   for(let j=0;j<3;j++){const string=q.strings[2-j];assert.deepEqual(rib[j+1],{x:k?string.right:string.left,y:string.y});}
   assert.ok(rib.at(-1).y>.32&&Math.abs(rib.at(-1).x)<.5);
  }
  for(let j=0;j<q.stringRibs[0].length;j++){assert.equal(q.stringRibs[0][j].x,-q.stringRibs[1][j].x);assert.equal(q.stringRibs[0][j].y,q.stringRibs[1][j].y);}
 }
});
test("Arco renders solid curved ribs through the anchor coordinates",()=>{
 const s=newArcoState(),p={x:0,y:0,r:20},q=arcoGeometry(s,0,p),strokes=[],c={save(){},restore(){},translate(){},rotate(){},scale(){},beginPath(){this.points=[];},closePath(){},fill(){},stroke(){strokes.push({width:this.lineWidth,style:this.strokeStyle,points:[...this.points]});},moveTo(x,y){this.points.push([x,y]);},lineTo(){},bezierCurveTo(a,b,d,e,x,y){this.points.push([x,y]);},arc(){},ellipse(){},quadraticCurveTo(){},createRadialGradient(){return {addColorStop(){}};}};
 drawArcoPlayer(c,p,s,{count:1},0,"original");
 const ribs=strokes.filter(x=>x.width===.205);assert.equal(ribs.length,2);
 for(let k=0;k<2;k++)assert.deepEqual(ribs[k].points,q.stringRibs[k].map(v=>[v.x,v.y]));
 const layers=strokes.filter(x=>[.205,.148,.045].includes(x.width)&&q.stringRibs.some(r=>JSON.stringify(x.points)===JSON.stringify(r.map(v=>[v.x,v.y]))));assert.equal(layers.length,6);const alpha=x=>Number(x.style.slice(x.style.lastIndexOf(',')+1,-1));assert.ok(layers.every(x=>alpha(x)>0&&alpha(x)<=.42));for(let k=0;k<2;k++)assert.ok(1-layers.slice(k*3,k*3+3).reduce((transmission,x)=>transmission*(1-alpha(x)),1)<.62);
});

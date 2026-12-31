import test from "node:test";import assert from "node:assert/strict";
import {newSequence,THEME_SEQUENCE_PATTERNS,sequencePositions,sequenceCapacity,initializeSequence,selectSequencePattern,toggleSequenceNote,newComponent,fuseComponents,describeComponent,placeComponent,swapNotes,noteAt,componentStats,componentForEntry,componentImpact,fireCornu} from "../src/sequence.js";
import {instrumentUnlocked,normalizeProfile,META_CATALOG,SLOT_ACHIEVEMENTS,parseBackup} from "../src/meta.js";
import {cornuApertures,drawCornuApertures} from "../src/biology.js";
test("old progression remains valid and unlocked bonus modes remain playable",()=>{const old=META_CATALOG.filter(x=>!x.hardReward&&x.kind!=="character"&&x.id!=="hemorrhage").map(x=>x.id),p=normalizeProfile({unlocked:old,superDNA:83,achievements:["flawless-0"]});assert.ok(instrumentUnlocked("arco",p)&&instrumentUnlocked("polyrhythm",p));assert.equal(p.superDNA,83);assert.deepEqual(parseBackup(JSON.stringify(p)),p);assert.ok(instrumentUnlocked("cornu",{}));assert.ok(instrumentUnlocked("arco",{}));assert.ok(instrumentUnlocked("polyrhythm",{}));assert.ok(!instrumentUnlocked("unknown",{}));assert.ok(instrumentUnlocked("arco",{unlocked:["character-arco"]}));});
test("achievements never expand the sequencer; paid upgrades govern note capacity",()=>{for(let n=0;n<=12;n++){const profile={achievements:SLOT_ACHIEVEMENTS.slice(0,n).map(a=>a.id)};assert.equal(sequenceCapacity(profile),8);assert.equal(sequencePositions(profile).length,16);}for(const [unlocked,capacity,positions] of [[[],8,16],[["sequence-16"],16,16],[["sequence-16","sequence-32"],32,32],[["sequence-32"],8,16]]){assert.equal(sequenceCapacity({unlocked}),capacity);assert.equal(sequencePositions({unlocked}).length,positions);}});
test("one component per note with recursive fusion, reinforcement, moving and locked note rejection",()=>{const s=newSequence(),open=sequencePositions({});assert.equal(placeComponent(s,5,"acid",open,8),false);assert.equal(placeComponent(s,16,"acid",open,8),false);assert.ok(placeComponent(s,0,"mortar",open));assert.ok(placeComponent(s,0,"acid",open));assert.equal(describeComponent(s[0].component).name,"Toxic Flame");placeComponent(s,0,"acid",open);placeComponent(s,0,"chorusfan",open);assert.deepEqual(s[0].component,{venom:2,inferno:1,fission:1});assert.ok(swapNotes(s,0,4,open));assert.equal(s[0].component,null);assert.equal(s[4].component.venom,2);assert.deepEqual(fuseComponents(newComponent("acid"),newComponent("acid")),{venom:2});});
test("two measures use actual music bar index, not a random clock",()=>{const s=newSequence(),positions=Array.from({length:32},(_,i)=>i);s[16].pitch=6;assert.equal(noteAt(s,{step:0,bar:1},positions).pitch,6);assert.equal(noteAt(s,{step:0,bar:2},positions).pitch,0);});
test("Cornu fires on enabled note from apertures, honors pitch and fusion, rests are silent",()=>{const p={x:0,y:0,r:20,sequence:newSequence()},notes=[],g={player:p,aim:{x:1,y:0},music:{cornuNote:(e,n)=>notes.push(n)},shots:[],time:1,_lineClear:()=>true},st={count:2,damage:85,reach:650,pierce:0,force:100};const roots=[{x:10,y:0,id:0},{x:8,y:8,id:1}];assert.ok(!fireCornu(g,{step:5,bar:0},st,roots));placeComponent(p.sequence,0,"chorusfan",[0]);placeComponent(p.sequence,0,"acid",[0]);p.sequence[0].pitch=3;assert.ok(fireCornu(g,{step:0,bar:0},st,roots));assert.equal(g.shots.length,6);assert.equal(notes[0],3);assert.ok(g.shots.every(s=>s.stats.poison>0&&s.stats.component.fission===1&&Number.isFinite(s.dmg)));});
test("manual instruments retain their attacks when no component is assigned",()=>{const p={sequence:newSequence()},g={player:p},st={damage:85,reach:650};assert.equal(componentForEntry(g,st,{step:1}),st);placeComponent(p.sequence,0,"acid",[0]);assert.ok(componentForEntry(g,st,{step:0}).poison>0);});
test("component effects produce bounded nonrecursive secondary impacts",()=>{const p={x:0,y:0,weaponId:"arco"},e={x:10,y:0,mass:50,r:10,vx:0,vy:0},other={x:40,y:0,mass:50,r:10,vx:0,vy:0},hits=[],g={player:p,critters:[e,other],rings:[],hazards:[],_lineClear:()=>true,_weaponHit(q,d,s){assert.equal(s.component,null);hits.push(q);}};const st=componentStats({damage:100,reach:650},{inferno:1,venom:1,chain:1,echo:1,rupture:1,fission:1,vortex:1,parasite:1});componentImpact(g,e,100,st,0);assert.ok(e.burnDps>0&&e.parasiteDps>0&&hits.length>0);assert.equal(g.hazards.length,1);assert.equal(g.hazards[0].stats.component,null);});
test("Cornu has nine finite permanent apertures and renders without limbs",()=>{const p={x:0,y:0,r:20,face:0,weaponId:"cornu",forms:["serpentine","carapace"],muts:[],cornuFlash:{time:1,hue:43,ids:[0]}};const roots=cornuApertures(p,1,0,0);assert.equal(roots.length,9);assert.equal(roots[0].id,0);const c={save(){},restore(){},translate(){},rotate(){},beginPath(){},ellipse(...v){assert.ok(v.every(Number.isFinite));},fill(){},stroke(){}};for(const theme of ["original","metal","jazz","alternative","industrial"])drawCornuApertures(c,p,1,0,1,theme);});

test("pattern one keeps edits, pattern two starts full, and a later measure mirrors the starter rest mask",async()=>{
 const {syncSequenceUnlocks}=await import("../src/sequence.js"),p={weaponId:"cornu"};
 initializeSequence(p,{},"original");const first=p.sequence;
 assert.equal(selectSequencePattern(p,{},2),false);
 assert.equal(toggleSequenceNote(first,1,sequencePositions({}),8),false);
 assert.ok(toggleSequenceNote(first,0,sequencePositions({}),8));assert.ok(toggleSequenceNote(first,1,sequencePositions({}),8));first[1].pitch=4;
 const one={unlocked:["sequence-16"]},two={unlocked:["sequence-16","sequence-32"]};syncSequenceUnlocks(p,one);assert.equal(first[0].enabled,false);assert.equal(first[1].pitch,4);assert.ok(selectSequencePattern(p,one,2));const second=p.sequence;
 assert.equal(second.filter(n=>n.enabled).length,16);assert.notEqual(second,first);
 second[0].pitch=6;placeComponent(second,0,"acid",sequencePositions(one),16);second[3].enabled=false;
 selectSequencePattern(p,one,1);assert.equal(p.sequence,first);assert.equal(first[0].component,null);assert.equal(first[1].pitch,4);
 syncSequenceUnlocks(p,two);assert.equal(first.slice(16).map(n=>+n.enabled).join(""),"1010101010101010");
 selectSequencePattern(p,two,2);assert.equal(p.sequence,second);assert.equal(second[0].pitch,6);assert.equal(second[0].component.venom,1);assert.equal(second[3].enabled,false);assert.ok(second.slice(16).every(n=>n.enabled));p.secondMeasureEnabled=false;
 selectSequencePattern(p,two,1);assert.equal(p.secondMeasureEnabled,true);selectSequencePattern(p,two,2);assert.equal(p.secondMeasureEnabled,false);
});
test("instrument passives exclude component duplicates and keep musical timing fixed",async()=>{const {passivesFor,weaponStats}=await import("../src/game.js");const p={weaponId:"cornu",sequence:newSequence(),muts:[{id:"over"},{id:"over"},{id:"offbeat"}],coolMul:.82};const list=passivesFor(p),st=weaponStats(p);for(const id of ["venom","frost","resonance","vampire","piercing","force"])assert.ok(!list.some(x=>x.id===id));assert.equal(st.effectRate,1);assert.ok(Math.abs(st.propagation-1.36)<1e-9);assert.equal(st.offbeatPower,.04);assert.equal(list.find(x=>x.id==="over").name,"Pressure Conduits");});
test("component timbres are distinct, bounded and blend recursively",async()=>{const {componentTimbre,rhythmLayer}=await import("../src/sequence.js");assert.deepEqual(Array.from({length:16},(_,i)=>rhythmLayer(i)),[0,2,1,2,0,2,1,2,0,2,1,2,0,2,1,2]);assert.notDeepEqual(componentTimbre({inferno:1}),componentTimbre({frost:1}));const f=componentTimbre({inferno:2,frost:1,echo:5});assert.ok(f.brightness>0&&f.chorus<=1&&f.drive<=1&&f.tail>0);});

test("Cornu resting bell outlines are thin and translucent, with a separate firing flash",()=>{
 const p={x:0,y:0,r:20,face:0,weaponId:"cornu",forms:[],muts:[]},strokes=[],fills=[],c={save(){},restore(){},translate(){},rotate(){},beginPath(){},ellipse(){},fill(){fills.push(this.fillStyle);},stroke(){strokes.push([this.strokeStyle,this.lineWidth]);}};
 const alpha=str=>Number(str.slice(str.lastIndexOf(",")+1,-1));
 drawCornuApertures(c,p,0,0,1,"original");assert.equal(strokes.length,18);assert.ok(strokes.every(([color,w])=>alpha(color)<=.19&&w<=p.r*.027));assert.ok(fills.every(color=>alpha(color)<=.12));
 p.cornuFlash={time:1,hue:43,ids:[0]};strokes.length=0;fills.length=0;drawCornuApertures(c,p,0,0,1,"original");assert.ok(strokes.some(([color])=>alpha(color)>.5));assert.ok(fills.some(color=>alpha(color)===1));
});

test("all starter instruments are free on a fresh save without granting archive completion",async()=>{
 const {MetaProgress,hardModeUnlocked}=await import("../src/meta.js");
 const meta=new MetaProgress();meta.profile.superDNA=50;
 for(const id of ["cornu","arco","polyrhythm"])assert.equal(instrumentUnlocked(id,meta.profile),true);
 assert.equal(hardModeUnlocked(meta.profile),false);
 assert.equal(meta.purchase("character-arco"),false);assert.equal(meta.purchase("character-polyrhythm"),false);assert.equal(meta.profile.superDNA,50);
 const legacy=normalizeProfile({superDNA:34,unlocked:["character-arco","character-polyrhythm","polyrhythm"]});
 assert.deepEqual(parseBackup(JSON.stringify(legacy)),legacy);
 const completed=normalizeProfile({unlocked:META_CATALOG.filter(x=>!x.hardReward&&x.kind!=="character"&&x.id!=="hemorrhage").map(x=>x.id)});
 assert.equal(hardModeUnlocked(completed),true);
});

test("second measure toggle repeats the first measure without deleting notes or diluting Cornu damage",async()=>{
 const {activeSequencePositions,playableNote}=await import("../src/sequence.js"),profile={unlocked:["sequence-16","sequence-32"]},p={weaponId:"cornu",x:0,y:0,sequence:newSequence(profile,"original","cornu",2)},g={player:p,meta:{profile},aim:{x:1,y:0},music:{},shots:[],time:1,_lineClear:()=>true},st={damage:85,count:1,reach:650,pierce:0};
 placeComponent(p.sequence,16,"acid",sequencePositions(profile));p.sequence[16].pitch=6;const original=JSON.stringify(p.sequence);
 const e={id:17,step:0,bar:1};assert.equal(playableNote(g,e).component.venom,1);p.secondMeasureEnabled=false;assert.equal(activeSequencePositions(p,profile).length,16);assert.equal(playableNote(g,e),p.sequence[0]);
 assert.ok(fireCornu(g,e,st,[{x:10,y:0,id:0}]));const single=g.shots.at(-1).dmg;assert.equal(g.shots.at(-1).stats.component,undefined);
 p.secondMeasureEnabled=true;assert.equal(activeSequencePositions(p,profile).length,32);assert.ok(fireCornu(g,e,st,[{x:10,y:0,id:0}]));assert.equal(g.shots.at(-1).dmg,single);assert.equal(g.shots.at(-1).stats.component.venom,1);assert.equal(JSON.stringify(p.sequence),original);
});
test("preview uses actual transport, loops, preserves rests, and stops without firing combat",async()=>{
 const {FluxMusic}=await import("../src/audio.js"),m=new FluxMusic(),profile={unlocked:["sequence-16","sequence-32"]},p={weaponId:"cornu",sequence:newSequence(profile,"original","cornu",2)},calls=[];
 const bus={gain:{value:0,setTargetAtTime(v){this.value=v;}},connect(){},disconnect(){}};m.ctx={currentTime:0,createGain:()=>bus};m.weaponInstrumentBus={};m.sequenceVoice=(entry,pitch,component,kind,volume,at,out)=>calls.push({entry,pitch,component,kind,at,out});
 p.sequence[0].pitch=3;p.sequence[1].enabled=false;placeComponent(p.sequence,16,"acid",sequencePositions(profile));p.sequence[16].pitch=6;
 assert.ok(m.startSequencePreview(p,profile));const entry=(id,step,bar)=>({id,step,bar,t:id*.1,root:48,chord:[0,4,7],period:.4});
 m._scheduleSequencePreview(entry(10,9,0));assert.equal(calls.length,0);
 for(let i=0;i<32;i++)m._scheduleSequencePreview(entry(17+i,i%16,1+Math.floor(i/16)));
 assert.equal(calls.length,31);assert.equal(calls[0].pitch,3);assert.equal(calls[0].at,1.7000000000000002);assert.equal(calls[0].out,bus);assert.equal(calls.find(c=>c.entry.id===33).component.venom,1);assert.equal(m.sequencePreviewIndex(3.35),16);
 p.secondMeasureEnabled=false;m._scheduleSequencePreview(entry(49,0,3));assert.equal(calls.at(-1).pitch,3);assert.equal(m.sequencePreviewIndex(4.95),0);
 m.stopSequencePreview();assert.equal(bus.gain.value,0);assert.equal(m.sequencePreviewIndex(5),null);const n=calls.length;m._scheduleSequencePreview(entry(50,1,3));assert.equal(calls.length,n);
});
test("preview dispatches percussion layers and only Arco’s low bowed string",async()=>{const {FluxMusic}=await import("../src/audio.js"),m=new FluxMusic(),profile={unlocked:["sequence-16","sequence-32"]},p={weaponId:"polyrhythm",sequence:newSequence(profile,"original","cornu",2)},calls=[];m.ctx={currentTime:0,createGain:()=>({gain:{value:1},connect(){}})};m.weaponInstrumentBus={};m.polyCymbal=(style,c,v,t)=>calls.push(style);m.sequenceVoice=(e,p,c,kind)=>calls.push(kind);m.startSequencePreview(p,profile);for(let i=0;i<4;i++)m._scheduleSequencePreview({id:i+1,step:i,bar:0,t:1+i*.1});assert.deepEqual(calls,["heavy","rapid","hybrid","rapid"]);p.weaponId="arco";for(let i=4;i<8;i++)m._scheduleSequencePreview({id:i+1,step:i,bar:0,t:1+i*.1});assert.deepEqual(calls.slice(4),Array(4).fill("previewLow"));p.sequence[8].enabled=false;m._scheduleSequencePreview({id:9,step:8,bar:0,t:1.8});assert.equal(calls.length,8);});

test("Cornu hold schedules subsequent audio exactly on grid, only first late note is forgiven, and release cancels unheard future notes",async()=>{
 const {FluxMusic}=await import("../src/audio.js"),m=new FluxMusic(),profile={unlocked:["sequence-16","sequence-32"]},p={weaponId:"cornu",sequence:newSequence(profile,"original","cornu",2)},calls=[],cancelled=[];
 m.ctx={currentTime:1.03};m.resonatorAudibleTime=()=>m.ctx.currentTime-.02;m.sequenceVoice=(e,p,c,k,v,at)=>{calls.push({id:e.id,at,p});return ()=>cancelled.push(e.id);};
 const e=(id,step,t)=>({id,step,t,bar:0,period:.5,swing:0,root:48,chord:[0,4,7]});
 m.resonatorGrid=[e(1,0,1),e(2,1,1.125),e(3,2,1.25)];p.sequence[2].enabled=false;
 assert.ok(m.startCornuHold(p,profile));assert.deepEqual(calls.map(x=>x.id),[1,2]);assert.ok(Math.abs(calls[0].at-1.034)<1e-9);assert.equal(calls[1].at,1.125);
 assert.equal(m.takeCornuShots().length,1);assert.equal(m.takeCornuShots().length,0);m._scheduleCornu(e(2,1,1.125));assert.equal(calls.length,2);
 m.ctx.currentTime=1.15;assert.equal(m.takeCornuShots()[0].id,2);m._scheduleCornu(e(4,3,1.375));assert.equal(calls.at(-1).at,1.375);m.stopCornuHold();assert.deepEqual(cancelled,[4]);assert.deepEqual(m.takeCornuShots(),[]);
 m.ctx.currentTime=1.16;assert.ok(m.startCornuHold(p,profile));assert.equal(calls.filter(c=>c.id===2).length,1);m.stopCornuHold();
});
test("scheduled Cornu projectiles do not retrigger audio on simulation frames",()=>{
 const p={x:0,y:0,sequence:newSequence()},notes=[],g={player:p,aim:{x:1,y:0},music:{cornuNote:()=>notes.push(1)},shots:[],time:1,_lineClear:()=>true};
 assert.ok(fireCornu(g,{id:1,step:0,bar:0,audioScheduled:true},{count:1,damage:85,reach:650,pierce:0},[{x:10,y:0,id:0}]));assert.equal(g.shots.length,1);assert.equal(notes.length,0);
});
test("Cornu and all three colony projectile styles keep open directional wave fronts even with fused traits",async()=>{
 const {drawDirectionalWave}=await import("../src/sequence.js");let ellipses=[],paths=0;const c={save(){},restore(){},translate(){},rotate(){},beginPath(){},ellipse(...args){assert.ok(args.every(Number.isFinite));ellipses.push(args);},moveTo(...v){assert.ok(v.every(Number.isFinite));},lineTo(...v){assert.ok(v.every(Number.isFinite));},quadraticCurveTo(...v){assert.ok(v.every(Number.isFinite));paths++;},stroke(){},fill(){},closePath(){},arc(){throw Error("directional wave must not use circles");}};
 for(const [style,r] of [[undefined,10],["heavy",12],["hybrid",8],["rapid",5]]){ellipses=[];drawDirectionalWave(c,{x:2,y:3,r,angle:1,polyStyle:style,stats:{component:{inferno:1,venom:1,frost:1,echo:1,vortex:1,chain:1}}},32,1);assert.ok(ellipses.length>=5);assert.ok(ellipses.every(e=>Math.abs(e[6]-e[5]-Math.PI)<1e-9));}assert.ok(paths>0);
});

test("new runs start on Pattern 1 before expansion and Pattern 2 after either upgrade",()=>{
 for(const theme of Object.keys(THEME_SEQUENCE_PATTERNS))for(const weaponId of ["cornu","arco","polyrhythm","vox"]){
  for(const [unlocked,id,notes] of [[[],1,8],[["sequence-16"],2,16],[["sequence-16","sequence-32"],2,32]]){
   const p={weaponId},profile={unlocked};initializeSequence(p,profile,theme);
   assert.equal(p.sequencePattern,id);assert.equal(p.sequence,p.sequencePatterns[id-1]);assert.equal(p.sequence.filter(n=>n.enabled).length,notes);
   if(id===2){const full=p.sequence;full[0].enabled=false;assert.ok(selectSequencePattern(p,profile,1));assert.equal(p.sequence.filter(n=>n.enabled).length,notes/2);assert.ok(selectSequencePattern(p,profile,2));assert.equal(p.sequence,full);assert.equal(full[0].enabled,false);}
  }
 }
});

test("Arco lookahead shares grid timing, skips rests, reschedules unheard mode changes, and cancels on release",async()=>{
 const {FluxMusic}=await import("../src/audio.js"),m=new FluxMusic(),profile={unlocked:["sequence-16","sequence-32"]},p={weaponId:"arco",sequence:newSequence(profile,"original","arco",2)},calls=[],cancelled=[];
 m.ctx={currentTime:1.03};m.resonatorAudibleTime=()=>m.ctx.currentTime-.02;m.sequenceVoice=(e,p,c,k,v,at,out,options)=>{calls.push({id:e.id,at,...options});return ()=>cancelled.push(e.id);};
 const e=(id,step,t)=>({id,step,t,bar:0,period:.5,swing:0,root:48,chord:[0,3,6],scale:[0,1,3,5,6,8,10]});
 m.resonatorGrid=[e(1,0,1),e(2,1,1.125),e(3,2,1.25)];p.sequence[2].enabled=false;
 const s={held:[true,false,false],level:.8,bow:.8};assert.ok(m.syncArcoHold(p,profile,s));assert.deepEqual(calls.map(x=>x.id),[1,2]);assert.ok(Math.abs(calls[0].at-1.034)<1e-9);assert.equal(calls[1].at,1.125);
 assert.deepEqual(m.takeArcoNotes(),[]);m.ctx.currentTime=1.06;assert.equal(m.takeArcoNotes()[0].id,1);assert.equal(m.takeArcoNotes().length,0);
 s.held=[true,true,false];s.level=0;m.syncArcoHold(p,profile,s);assert.deepEqual(cancelled,[2]);assert.deepEqual(calls.slice(-2).map(x=>[x.id,x.at,x.string,x.bowed]),[[2,1.125,0,false],[2,1.125,1,false]]);
 m.ctx.currentTime=1.15;const notes=m.takeArcoNotes();assert.equal(notes.length,1);assert.deepEqual(notes[0].strings,[0,1]);assert.equal(notes[0].bowed,false);
 m._scheduleArco(e(4,3,1.375));assert.equal(calls.at(-1).at,1.375);m.stopArcoHold();assert.ok(cancelled.includes(4));assert.deepEqual(m.takeArcoNotes(),[]);
 m.ctx.currentTime=1.16;m.syncArcoHold(p,profile,s);assert.equal(calls.filter(c=>c.id===2).length,3);m.stopArcoHold();
});

test("Arco reschedules future plucks as bowed notes while the bow recovers, then returns to plucking at rest",async()=>{
 const {FluxMusic}=await import("../src/audio.js"),{newArcoState,advanceArco}=await import("../src/arco.js"),m=new FluxMusic(),profile={unlocked:["sequence-16","sequence-32"]},p={weaponId:"arco",sequence:newSequence(profile,"original","arco",2)},calls=[],cancelled=[];
 m.ctx={currentTime:1};m.resonatorAudibleTime=()=>m.ctx.currentTime;m.sequenceVoice=(e,p,c,k,v,at,out,opt)=>{calls.push({id:e.id,at,bowed:opt.bowed});return ()=>cancelled.push(e.id);};
 const s=newArcoState();s.held[0]=true;s.bow=-1;m.resonatorGrid=[{id:1,step:0,bar:0,t:1.125,period:.5}];
 m.syncArcoHold(p,profile,s);assert.equal(calls.at(-1).bowed,false);
 advanceArco(s,0,0,0,0,.08);m.syncArcoHold(p,profile,s);assert.equal(calls.at(-1).bowed,true);assert.deepEqual(cancelled,[1]);assert.equal(calls.at(-1).at,1.125);
 m.ctx.currentTime=1.13;assert.equal(m.takeArcoNotes()[0].bowed,true);
 advanceArco(s,0,0,0,0,.25);m.resonatorGrid.push({id:2,step:1,bar:0,t:1.25,period:.5});m.syncArcoHold(p,profile,s);assert.equal(calls.at(-1).bowed,false);assert.equal(calls.at(-1).id,2);
});

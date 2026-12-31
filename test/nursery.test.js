import {Game} from "../src/game.js";
import test from "node:test";import assert from "node:assert/strict";
import {nurseryAction,residentIdlePose,NURSERY_RESIDENTS,NURSERY_THEMES,NURSERY_SEQUENCE,NURSERY_WORLD,NURSERY_VORTEX,NURSERY_START,captureNurseryDraft,restoreNurseryDraft,constrainNurserySanctuary,NURSERY_SANCTUARY} from "../src/nursery.js";
import {initializeSequence} from "../src/sequence.js";
import {SANCTUARY_ROOMS,ORGANISM_ROOM,MUSIC_ROOM,activeSanctuaryRoom,sanctuaryCamera,constrainChamberWalls,drawSanctuaryChambers,drawSanctuaryGarden,SANCTUARY_GARDEN,SANCTUARY_VASCULATURE,gardenSiteClear} from "../src/sanctuary.js";
test("nursery touch targets are accessible only nearby and respect Vox unlock",()=>{
 const r=NURSERY_RESIDENTS.find(x=>x.id==="vox"),p={...ORGANISM_ROOM.plate,weaponId:"cornu"};assert.equal(nurseryAction(p,r.x,r.y,()=>false),null);assert.deepEqual(nurseryAction(p,r.x,r.y,()=>true),{kind:"instrument",id:"vox"});assert.equal(nurseryAction({...NURSERY_START,weaponId:"cornu"},r.x,r.y,()=>true),null);
 for(const t of NURSERY_THEMES)assert.deepEqual(nurseryAction(MUSIC_ROOM.plate,t.x,t.y,()=>true),{kind:"theme",id:t.id});const q=NURSERY_SEQUENCE;assert.equal(nurseryAction(MUSIC_ROOM.plate,q.x,q.y+8,()=>true,32).index,24);
 for(const q of [...NURSERY_THEMES,...NURSERY_RESIDENTS,NURSERY_VORTEX])assert.ok(Math.hypot(q.x-NURSERY_WORLD/2,q.y-NURSERY_WORLD/2)<NURSERY_WORLD/2-80);
});
test("drafts retain independent patterns and cannot import combat components or extra notes",()=>{
 const profile={unlocked:["sequence-16","sequence-32"]},a={weaponId:"cornu"},b={weaponId:"cornu"};initializeSequence(a,profile,"metal");a.sequencePatterns[0][0].pitch=5;a.sequencePatterns[1][0].pitch=3;a.sequencePatterns[0][0].component={parasite:10};a.secondMeasureEnabled=false;const d=captureNurseryDraft(a);initializeSequence(b,profile,"metal");assert.ok(restoreNurseryDraft(b,profile,d));assert.equal(b.sequencePatterns[0][0].pitch,5);assert.equal(b.sequencePatterns[1][0].pitch,3);assert.equal(b.sequencePatterns[0][0].component,null);assert.equal(b.secondMeasureEnabled,false);const low={weaponId:"cornu"};initializeSequence(low,{unlocked:[]},"metal");restoreNurseryDraft(low,{unlocked:[]},d);assert.ok(low.sequence.filter(n=>n.enabled).length<=8);assert.equal(low.sequencePattern,1);
});
test("sanctuary wall blocks passage except at the entrance",()=>{const q=NURSERY_SANCTUARY,side={x:q.x+q.rx-3,y:q.y,r:15,vx:-10,vy:0};constrainNurserySanctuary(side,q.x+q.rx+25,q.y);assert.ok(side.x>q.x+q.rx);const b=q.y+q.ry,gap={x:q.x,y:b-3,r:15,vx:0,vy:-10};constrainNurserySanctuary(gap,gap.x,b+20);assert.equal(gap.y,b-3);});

test("safe surface simulation preserves the player and sequence through first descent",()=>{
 const before={window:globalThis.window,innerWidth:globalThis.innerWidth,innerHeight:globalThis.innerHeight,requestAnimationFrame:globalThis.requestAnimationFrame};
 Object.assign(globalThis,{window:{devicePixelRatio:1},innerWidth:800,innerHeight:600,requestAnimationFrame:()=>1});
 try{
 const music=new Proxy({theme:{id:"original"}},{get:(o,k)=>k in o?o[k]:()=>{}}),events=[],ui={toast(){},hud(){},nurseryDepart(){events.push("depart")},nurseryEnteredDepth(){events.push("depth")},nurseryTravelDone(){events.push("done")}},g=new Game({getContext:()=>({})},music,ui,{profile:{wins:0,achievements:[],unlocked:[]}});
 g._hudState=()=>({});g.setVisualTheme({id:"original",visual:"original"});g.start(0,false,"cornu",false,false,true);assert.ok(g.nursery);assert.equal(g.foods.length,0);assert.equal(g.critters.length,0);assert.equal(g.gates.length,1);assert.equal(g.gates[0].x,NURSERY_WORLD/2);assert.equal(g.gates[0].y,2220);
 g._nurseryTick(.1);assert.ok(g._selectNurseryInstrument("arco"));assert.equal(g._selectNurseryInstrument("vox"),false);const p=g.player,seq=p.sequence;p.sequence[0].pitch=4;Object.assign(p,{x:NURSERY_VORTEX.x,y:NURSERY_VORTEX.y});g._nurseryTick(.1);assert.ok(g.descent);
 g._advanceDescent(1.7);assert.equal(g.nursery,false);assert.equal(g.zone,0);assert.equal(g.player,p);assert.equal(p.sequence,seq);assert.equal(p.sequence[0].pitch,4);assert.ok(g.critters.length>0);g._advanceDescent(1.6);assert.equal(g.descent,null);assert.deepEqual(events,["depart","depth","done"]);
 }finally{for(const [k,v] of Object.entries(before)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});

test("all six chambers fit both orientations when their biological plates activate",()=>{
 assert.equal(NURSERY_WORLD,2600);assert.equal(SANCTUARY_ROOMS.length,6);
 for(const r of SANCTUARY_ROOMS){assert.equal(activeSanctuaryRoom(r.plate).id,r.id);assert.ok(Math.hypot(r.x-1300,r.y-1300)+Math.max(r.rx,r.ry)<1300);
 for(const [w,h] of [[360,640],[640,360],[480,920],[920,480]]){const q=sanctuaryCamera(r,w,h);assert.ok(q.zoom*(r.w+100)<=w&&q.zoom*(r.h+100)<=h);assert.equal(q.x,r.x);assert.equal(q.y,r.y);}}
 assert.equal(activeSanctuaryRoom(NURSERY_START),null);
 assert.equal(NURSERY_VORTEX.x,NURSERY_WORLD/2);for(const r of SANCTUARY_ROOMS)assert.ok(!((NURSERY_VORTEX.x-r.x)**2/(r.rx+NURSERY_VORTEX.r*1.8)**2+(NURSERY_VORTEX.y-r.y)**2/(r.ry+NURSERY_VORTEX.r*1.8)**2<=1));
});

test("all organic chamber entrances and their activated renderers are valid",()=>{
 let depth=0,ops=0;const grad={addColorStop(){}};const c=new Proxy({save(){depth++},restore(){depth--},createRadialGradient(){return grad}},{get(o,k){return k in o?o[k]:(...args)=>{ops++;assert.ok(args.filter(v=>typeof v==="number").every(Number.isFinite));}}});
 for(const room of SANCTUARY_ROOMS){const p={x:room.x+Math.cos(room.entry)*room.rx*.75,y:room.y+Math.sin(room.entry)*room.ry*.75,r:18,vx:0,vy:0},initial={...p};constrainChamberWalls(p,room.x+Math.cos(room.entry)*room.rx*1.12,room.y+Math.sin(room.entry)*room.ry*1.12);assert.deepEqual(p,initial);drawSanctuaryChambers(c,room.id,{[room.id]:1},1,162,{x:room.x,y:room.y},700,700);}
 assert.equal(depth,0);assert.ok(ops>0);
});

test("resident idle pose stays inside the selection cell and supplies actual motion",()=>{
 for(const r of NURSERY_RESIDENTS)for(let t=0;t<6;t+=.05){const p=residentIdlePose(r,t),q=residentIdlePose(r,t+.0001);assert.ok(Math.abs(p.x-r.x)<=7.000001&&Math.abs(p.y-r.y)<=5.000001);assert.ok(Math.abs((q.x-p.x)/.0001-p.vx)<.01);assert.ok(Math.abs((q.y-p.y)/.0001-p.vy)<.01);}
});
test("selection residents have independent primitive vitality and update their tail anchors each simulation step",()=>{
 const before={window:globalThis.window,innerWidth:globalThis.innerWidth,innerHeight:globalThis.innerHeight,requestAnimationFrame:globalThis.requestAnimationFrame};
 Object.assign(globalThis,{window:{devicePixelRatio:1},innerWidth:800,innerHeight:600,requestAnimationFrame:()=>1});
 try{
 const music=new Proxy({theme:{id:"original"}},{get:(o,k)=>k in o?o[k]:()=>{}}),g=new Game({getContext:()=>({})},music,{toast(){},hud(){}},{profile:{wins:1,achievements:[],unlocked:[]}});
 g._hudState=()=>({});g.setVisualTheme({id:"original",visual:"original"});g.start(0,false,"cornu",false,false,true);g.player.hp=9;g.player.maxHp=240;g.player.dnaXP=70;
 for(const p of Object.values(g.nurseryResidents)){assert.equal(p.hp,100);assert.equal(p.maxHp,100);assert.equal(p.dnaXP,0);assert.notEqual(p.sequence,g.player.sequence);assert.notEqual(p.bodyRig,g.player.bodyRig);}
 const p=g.nurseryResidents.cornu,old={...p.bodyRig.nodes.at(-1)};for(let i=0;i<60;i++){g.motionTime+=.05;g._advanceNurseryResidents(.05);for(const q of Object.values(g.nurseryResidents)){assert.equal(q.bodyRig.x,q.x);assert.equal(q.bodyRig.y,q.y);if(q.vox){assert.equal(q.vox.tailRig.x,q.x);assert.equal(q.vox.tailRig.y,q.y);}if(q.weaponId==="arco"){assert.ok(Math.abs(Math.sin(q.face))<.20);assert.equal(g.nurseryArco.tailRig,null);}}}assert.ok(Math.hypot(p.bodyRig.nodes.at(-1).x-old.x,p.bodyRig.nodes.at(-1).y-old.y)>1);
 }finally{for(const [k,v] of Object.entries(before)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});

test("approved layout keeps lifecycle chambers north and preparation chambers near return spawn",()=>{
 const expected={music:[1290,1025],evolution:[695,1575],archive:[1940,1565],options:[560,955],organisms:[2065,955],hatchery:[1300,265]};
 for(const r of SANCTUARY_ROOMS){assert.deepEqual([r.x,r.y],expected[r.id]);assert.ok(Math.hypot(r.x-NURSERY_START.x,r.y-NURSERY_START.y)>Math.max(r.rx,r.ry)+60);for(const q of SANCTUARY_ROOMS){if(q!==r)assert.ok(Math.hypot(r.x-q.x,r.y-q.y)>Math.max(r.rx,r.ry)*1.064+Math.max(q.rx,q.ry)*1.064+32);}}
 assert.deepEqual(NURSERY_START,{x:1295,y:1600});assert.equal(NURSERY_VORTEX.x,1300);assert.equal(NURSERY_VORTEX.y,2220);
 for(const path of SANCTUARY_VASCULATURE.filter(v=>v.major)){const a=path.points[0],b=path.points[1];const p={...a,r:26,vx:0,vy:0};for(let i=1;i<=100;i++){const old={...p},x=a.x+(b.x-a.x)*i/100,y=a.y+(b.y-a.y)*i/100;Object.assign(p,{x,y});constrainChamberWalls(p,old.x,old.y);assert.ok(Math.hypot(p.x-x,p.y-y)<.001);}}
});
test("garden colonies stay outside room, entrance and travel clearances; drawing is finite and balanced",()=>{
 assert.ok(SANCTUARY_GARDEN.length>=60&&SANCTUARY_GARDEN.length<=200);
 for(const p of SANCTUARY_GARDEN)assert.ok(gardenSiteClear(p,p.size+12));
 let depth=0,ops=0;const c=new Proxy({save(){depth++},restore(){depth--},createRadialGradient(){return {addColorStop(){}}}},{get(o,k){return k in o?o[k]:(...args)=>{ops++;assert.ok(args.filter(v=>typeof v==="number").every(Number.isFinite));}}});
 for(const time of [0,.4,8,47])for(const hue of [28,172,320])drawSanctuaryGarden(c,time,hue,{x:1295,y:1600},700,900);
 assert.equal(depth,0);assert.ok(ops>0&&ops<50000);
});

test("unlocked Apex controls are separate from inhabiting a specimen",()=>{const r=NURSERY_RESIDENTS.find(q=>q.id==="cornu"),p={...ORGANISM_ROOM.plate,weaponId:"cornu"};assert.deepEqual(nurseryAction(p,r.x,r.y+70,()=>true,8,null,id=>id==="cornu"),{kind:"apex",id:"cornu"});assert.equal(nurseryAction(p,r.x,r.y+70,()=>true,8),null);});

test("a cosmetic drawing failure cannot stop Sanctuary simulation or the next animation frame",()=>{
 const before={window:globalThis.window,innerWidth:globalThis.innerWidth,innerHeight:globalThis.innerHeight,requestAnimationFrame:globalThis.requestAnimationFrame};let frames=0;
 Object.assign(globalThis,{window:{devicePixelRatio:1},innerWidth:800,innerHeight:600,requestAnimationFrame:()=>++frames});
 try{
 const music=new Proxy({theme:{id:"original"},pulseState:()=>({pulse:0,motion:1,valid:false})},{get:(o,k)=>k in o?o[k]:()=>{}}),g=new Game({getContext:()=>({})},music,{toast(){},hud(){}},{profile:{wins:0,achievements:[],unlocked:[],apexForms:["cornu"],apexEquipped:["cornu"]}});
 g._hudState=()=>({});g.setVisualTheme({id:"original",visual:"original"});g.start(0,false,"cornu",false,false,true);
 assert.ok(g.player&&g.running);const startFrames=frames;
 let stepped=0,rendered=0;g._step=()=>{stepped++;};g._followCamera=()=>{};g._render=()=>{if(!rendered++){g.arcoRenderStage="resident-apex:arco";throw Error("test cosmetic failure");}};
 g._frame(g.loopT+16);assert.ok(g.running&&!g.paused);assert.ok(g.arcoRenderFaults.has("resident-apex:arco"));assert.equal(frames,startFrames+1);
 g._frame(g.loopT+16);assert.equal(stepped,2);assert.equal(rendered,2);assert.equal(frames,startFrames+2);assert.deepEqual(g.meta.profile.apexEquipped,["cornu"]);
 g.player.apexSkin=true;g._render=()=>{g.arcoRenderStage="player";throw Error("Cornu Apex failure");};g._frame(g.loopT+16);
 assert.ok(g.arcoRenderFaults.has("player-apex:cornu"));assert.ok(!g.arcoRenderFaults.has("player-apex"));assert.ok(!g.arcoRenderFaults.has("player-apex:arco"));assert.equal(frames,startFrames+3);
 g.player.weaponId="arco";g.player.apexSkin=true;g._frame(g.loopT+16);assert.ok(g.arcoRenderFaults.has("player-apex:arco"));assert.ok(!g.arcoRenderFaults.has("player:arco"));assert.equal(frames,startFrames+4);
 }finally{for(const [k,v] of Object.entries(before)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});

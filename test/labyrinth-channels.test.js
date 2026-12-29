import test from "node:test";
import assert from "node:assert/strict";
import {Game} from "../src/game.js";
import {generateContinuousMaze,recordResident,openMazeGate,mazeContains} from "../src/continuous-maze.js";
import {captureExpedition,parseExpedition} from "../src/expedition-save.js";
import {SURFACE_CHANNEL,mazeChannels,channelInside,channelContact,captureMaze,validateMazeCheckpoint,restoreMazeProgress,restoreMazeInhabitants,newChannelTravel,channelProgress,channelFlow,drawChannelMouth,drawChannelJourney} from "../src/labyrinth-channels.js";
test("all three exits remain reachable and fixed when the final lair opens across 100 mazes",()=>{
 for(let seed=0;seed<100;seed++){
 const lab=generateContinuousMaze(seed),mouths=mazeChannels(lab);assert.equal(mouths.length,3);
 for(const m of mouths){const p=channelInside(m,50);assert.ok(mazeContains(lab.maze,p.x,p.y,35));assert.ok(channelContact(m,{...p,r:20,vx:m.nx*100,vy:m.ny*100}));assert.equal(channelContact(m,{...channelInside(m,180),r:20}),false);}
 for(const r of lab.residents)recordResident(lab,r.id);openMazeGate(lab);assert.deepEqual(mazeChannels(lab),mouths);
 }
});
function snapshot(seed=23,all=false){
 const lab=generateContinuousMaze(seed),m=mazeChannels(lab)[1];
 for(const r of lab.residents.slice(0,all?5:1))recordResident(lab,r.id);openMazeGate(lab);lab.rooms[lab.residents[0].region].claimed=true;lab.rooms[m.id].visited=true;lab.visitedTiles.add("0,0");
 const critters=lab.residents.filter(r=>!lab.defeated.has(r.id)).map(r=>({...r,residentId:r.id,labResident:true,hp:40,maxHp:100,mass:380,r:90,face:0}));
 critters.push({...lab.rooms[lab.boss].center,architect:true,labResident:true,hp:all?170000:240000,labPhase:all?2:0,mass:450,r:124,face:0,phaseHp:[240000,320000,440000]});
 return {lab,m,critters};
}
test("saved maze reconstructs defeated residents, injuries, claimed rewards, discovery and Architect phase",()=>{
 for(const all of [false,true]){
 const {lab,m,critters}=snapshot(23,all),v=validateMazeCheckpoint(JSON.parse(JSON.stringify(captureMaze(lab,critters,[],m.id))));assert.ok(v);
 const copy=generateContinuousMaze(v.seed);restoreMazeProgress(copy,v);const restored=restoreMazeInhabitants(copy,[...critters,{...lab.residents[0],residentId:0,labResident:true,hp:100,maxHp:100,mass:380,r:90}],v);
 assert.ok(!restored.some(x=>x.residentId===0));assert.ok(copy.rooms[lab.residents[0].region].claimed);assert.equal(copy.maze.open,all);assert.equal(copy.defeated.size,all?5:1);assert.equal(restored.find(x=>x.architect).labPhase,all?2:0);assert.equal(restored.find(x=>x.architect).hp,all?170000:240000);assert.equal(validateMazeCheckpoint({...v,channelId:999}),null);
 }
});
test("channel rendering and timing preserve canvas state",()=>{
 const {m}=snapshot();let depth=0,draws=0;const c=new Proxy({save(){depth++},restore(){depth--}},{get(o,k){return k in o?o[k]:(...a)=>assert.ok(a.filter(v=>typeof v==="number").every(Number.isFinite));}});
 drawChannelMouth(c,m,1,170,"Sanctuary");const q=newChannelTravel(m,true,channelInside(m,50));q.age=q.duration*.5;assert.equal(channelProgress(q).swap,true);drawChannelJourney(c,360,640,q,170,()=>draws++);assert.equal(draws,1);assert.equal(depth,0);q.swapped=true;q.age=q.duration;assert.equal(channelProgress(q).done,true);assert.equal(channelProgress(q).swap,false);
});
test("actual round trip and checkpoint restoration preserve the player and return to the same maze passage",()=>{
 const before={window:globalThis.window,innerWidth:globalThis.innerWidth,innerHeight:globalThis.innerHeight,requestAnimationFrame:globalThis.requestAnimationFrame};
 Object.assign(globalThis,{window:{devicePixelRatio:1},innerWidth:800,innerHeight:600,requestAnimationFrame:()=>1});
 try{
 const profile={wins:1,unlocked:[],achievements:[]},music=new Proxy({theme:{id:"original"}},{get:(o,k)=>k in o?o[k]:()=>{}}),ui={toast(){},hud(){},nurseryArrived(){},nurseryEnteredDepth(){},sanctuaryCheckpoint(){}};
 const meta={profile,visitLabyrinth(){},guardian(){return 1;}};const make=()=>{const g=new Game({getContext:()=>({})},music,ui,meta);g._hudState=()=>({});g.setVisualTheme({id:"original",visual:"original"});return g;};
 const g=make();g.start(7,false,"cornu");g.won=g.endingShown=g.labyrinthEligible=true;assert.ok(g.enterLabyrinth(23));const p=g.player,lab=g.labyrinth,m=mazeChannels(lab)[1];const dead=g.critters.find(e=>e.residentId===0),injured=g.critters.find(e=>e.residentId===1);g._damageCritter(dead,1e9,0,0);injured.hp/=2;const hp=injured.hp;lab.rooms[lab.residents[0].region].claimed=true;g.bankedMutationCount=3;
 Object.assign(p,channelInside(m,50));assert.ok(g._beginLabyrinthChannel(m,true));g._advanceLabyrinthChannel(1.4);g._advanceLabyrinthChannel(1.4);assert.ok(g.nursery&&!g.labyrinth&&!g.channelTravel);assert.equal(g.player,p);assert.equal(g.expeditionReturn.maze.channelId,m.id);assert.equal(g.bankedMutationCount,3);assert.equal(g.beginNurseryDescent(),false);const v=parseExpedition(JSON.stringify(captureExpedition(g)));assert.ok(v);
 const fresh=make();fresh.start(0,false,"cornu",false,false,true);assert.ok(fresh.restoreSanctuaryExpedition(v));assert.equal(fresh.expeditionReturn.maze.channelId,m.id);
 for(const game of [g,fresh]){const player=game.player;Object.assign(player,channelInside(SURFACE_CHANNEL,50));assert.ok(game._beginLabyrinthChannel(SURFACE_CHANNEL,false));game._advanceLabyrinthChannel(1.4);game._advanceLabyrinthChannel(1.4);assert.ok(game.labyrinth&&!game.nursery&&!game.channelTravel);assert.equal(game.player,player);assert.equal(game.labyrinth.seed,23);assert.equal(game.bankedMutationCount,3);assert.ok(!game.critters.some(e=>e.residentId===0));assert.equal(game.critters.find(e=>e.residentId===1).hp,hp);assert.ok(game.labyrinth.rooms[lab.residents[0].region].claimed);assert.deepEqual({x:player.x,y:player.y},channelInside(m,180));}
 }finally{for(const [k,v] of Object.entries(before)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
test("Labyrinth ascent reverses channel flow without changing return travel",()=>{const m=SURFACE_CHANNEL,a=newChannelTravel(m,true,channelInside(m,50)),b=newChannelTravel(m,false,channelInside(m,50));a.age=b.age=a.duration*.4;assert.equal(channelFlow(a),-.4);assert.equal(channelFlow(b),.4);assert.equal(channelProgress(a).u,channelProgress(b).u);});

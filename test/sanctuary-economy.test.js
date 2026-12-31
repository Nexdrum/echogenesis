import test from "node:test";
import assert from "node:assert/strict";
import {Game,mutationLevel,mutationInventory,arenaContains} from "../src/game.js";
import {initializeSequence,sequenceCapacity,sequencePositions} from "../src/sequence.js";
import {SANCTUARY_ROOMS,sanctuaryCamera} from "../src/sanctuary.js";
import {newChamberState,chamberInterface,chamberHit} from "../src/sanctuary-ui.js";
function economyFixture(){
 globalThis.innerWidth=800;globalThis.innerHeight=600;
 const music=new Proxy({},{get:()=>()=>{}}),events=[];
 const game=new Game({getContext:()=>({})},music,{toast(){},hurt(){},hud(){},evolve(){events.push("evolve")},win(){},nurseryArrived(){events.push("surface")},nurseryEnteredDepth(){events.push("depth")}},{profile:{wins:0,unlocked:[],achievements:[]},guardian(){return 1;}});
 game._burst=()=>{};game._floater=()=>{};game.running=true;game.instrumentRun=true;game.mode="cornu";game.zone=0;game.world=2600;game.time=20;game.bankedMutationCount=0;game.formCredits=0;game.secretCredits={};game.depthNodes=0;game.bossesSpawned=0;game.bossesDefeated=0;game.formRewardPending=false;game.formRewardClaimed=false;
 game.player={kind:"player",weaponId:"cornu",x:1300,y:1300,vx:0,vy:0,r:20,hp:100,maxHp:100,mass:28,stage:1,iframes:0,shieldCd:0,shieldT:0,arsenal:{},coolMul:1,pulseCd:0,railCd:0,needler:0,nodes:0,dnaXP:0,muts:[],forms:[],synergies:[],speedMul:1,mawMul:1,dashCdMul:1,spines:0,lure:0,stealth:0,form:"Primitive",trail:[],componentHistory:[],weaponSlots:["cornu"],weaponHistory:["cornu"]};
 initializeSequence(game.player,game.meta.profile);game._hudState=()=>({});return {g:game,p:game.player,events};
}
const evolutionRoom=SANCTUARY_ROOMS.find(r=>r.id==="evolution"),musicRoom=SANCTUARY_ROOMS.find(r=>r.id==="music");
function shop(g,room=evolutionRoom){g.nursery=true;g.descent=null;g.sanctuaryActive=room.id;Object.assign(g.player,room.plate);}
test("growth banks DNA, summons one guardian on four credits and never opens a campaign mutation window",()=>{
 const {g,p,events}=economyFixture();for(let i=0;i<5;i++){p.dnaXP+=g._nextDnaCost();assert.equal(g._earnDnaMutation(),true);assert.equal(g.bankedMutationCount,i+1);assert.equal(p.nodes,0);assert.equal(g.pendingEvolve,false);}
 assert.equal(g.depthNodes,4);assert.equal(g.bossesSpawned,1);assert.ok(g.boss);assert.equal(events.length,0);assert.equal(g.openBankedMutation(),false);
 const e=g.boss;g._killCritter(e,true);assert.equal(g.gates.length,2);assert.ok(g.gates.some(q=>q.sanctuaryReturn));assert.ok(g.gates.every(q=>arenaContains(g.world,q.x,q.y,q.r)));assert.ok(g._offerFormReward());assert.equal(g.formCredits,1);assert.equal(g._gateReady(),true);assert.equal(g.pendingEvolve,false);assert.equal(events.length,0);assert.equal(g._offerFormReward(),false);
});
test("shop purchases consume only earned credits, preserve cost curve, and never count extra growth",()=>{
 const {g,p}=economyFixture();g.bankedMutationCount=12;g.depthNodes=4;const cost=g._nextDnaCost();assert.equal(g.buySanctuaryMutation("passive","damage"),false);shop(g);assert.equal(g.buySanctuaryMutation("passive","not-real"),false);assert.equal(g.buySanctuaryMutation("passive","prism"),false);
 for(let i=0;i<10;i++)assert.ok(g.buySanctuaryMutation("passive","damage"));assert.equal(mutationLevel(p,"damage"),10);assert.ok(g.evolutionStock().find(x=>x.id==="damage").super);assert.ok(g.buySanctuaryMutation("passive","damage"));assert.equal(mutationInventory(p.muts).find(q=>q.id==="damage").super,true);assert.ok(!g.evolutionStock().some(x=>x.id==="damage"));assert.equal(g.buySanctuaryMutation("passive","damage"),false);
 assert.equal(g.bankedMutationCount,1);assert.equal(g._nextDnaCost(),cost);assert.equal(g.depthNodes,4);assert.equal(g.buySanctuaryMutation("passive","vitality"),false);p.hp=50;assert.ok(g.buySanctuaryMutation("passive","heart"));assert.equal(p.maxHp,120);assert.equal(p.hp,50);assert.equal(g.bankedMutationCount,0);assert.equal(g.buySanctuaryMutation("passive","fins"),false);
});
test("components can be placed and fused, free discoveries consume no ordinary credits, forms use their own currency",()=>{
 const {g,p}=economyFixture();shop(g);g.bankedMutationCount=2;g.formCredits=2;const i=sequencePositions(g.meta.profile).find(i=>p.sequence[i].enabled);
 assert.equal(g.buySanctuaryMutation("component","scythe",i),false);shop(g,musicRoom);assert.equal(g.buySanctuaryMutation("passive","damage"),false);assert.equal(g.buySanctuaryMutation("form","serpentine"),false);assert.equal(g.buySanctuaryMutation("component","scythe",99),false);assert.equal(g.buySanctuaryMutation("component","scythe",String(i)),false);assert.equal(g.bankedMutationCount,2);assert.ok(g.buySanctuaryMutation("component","scythe",i));assert.ok(g.buySanctuaryMutation("component","scythe",i));assert.equal(p.sequence[i].component.rupture,2);assert.equal(g.bankedMutationCount,0);g.secretCredits.scythe=1;assert.ok(g.buySanctuaryMutation("component","scythe",i));assert.equal(p.sequence[i].component.rupture,3);assert.equal(p.nodes,2);assert.equal(g.secretCredits.scythe,0);
 shop(g);assert.equal(g.evolutionStock("form").length,5);assert.ok(g.buySanctuaryMutation("form","serpentine"));assert.ok(g.buySanctuaryMutation("form","serpentine"));assert.equal(p.forms.length,2);assert.equal(p.stage,3);assert.equal(g.formCredits,0);assert.equal(g.buySanctuaryMutation("form","carapace"),false);
});
test("return to Sanctuary retains player, credits and run record, then resumes at the next depth",()=>{
 const {g,p,events}=economyFixture();g.bankedMutationCount=5;g.formCredits=1;g.zone=2;g.world=3300;g.runRecord={peakPressure:2,maxPressureSeconds:0,startedAtZero:true};const record=g.runRecord;const seq=p.sequence;p.hp=4;g._returnExpeditionToSanctuary(null);assert.ok(g.nursery);assert.equal(g.player,p);assert.equal(p.hp,p.maxHp);assert.equal(g.expeditionReturn.nextZone,3);assert.equal(g.bankedMutationCount,5);assert.equal(g.formCredits,1);assert.equal(g._selectNurseryInstrument("arco"),false);g._commitNurseryDescent();assert.equal(g.zone,3);assert.equal(g.player,p);assert.equal(p.sequence,seq);assert.equal(g.runRecord,record);assert.equal(g.bankedMutationCount,5);assert.equal(g.formCredits,1);assert.equal(g.depthNodes,0);assert.equal(g.expeditionReturn,null);assert.deepEqual(events,["surface","depth"]);
});
test("passive and form shop controls fit portrait and landscape without attack controls",()=>{
 const {g,p}=economyFixture();shop(g);g.bankedMutationCount=1;g.formCredits=1;const state=newChamberState();for(const tab of ["passive","form"]){state.evolutionTab=tab;const stock=g.evolutionStock(tab);for(let page=0;page<Math.ceil(stock.length/6);page++){state.evolutionPage=page;state.evolutionItem=stock[page*6].id;const model=chamberInterface(evolutionRoom,p,g.meta.profile,state,{evolutionStock:stock,mutationCredits:1,formCredits:1});assert.ok(!model.items.some(q=>q.id==="evolution-tab:component"||q.id.startsWith("evolution-note:")));for(const q of model.items){if(!q.disabled)assert.equal(chamberHit(model,q.x,q.y).id,q.id);for(const [w,h] of [[360,640],[640,360]]){const cam=sanctuaryCamera(evolutionRoom,w,h);assert.ok((Math.abs(q.x-cam.x)+q.w/2)*cam.zoom<=w/2);assert.ok((Math.abs(q.y-cam.y)+q.h/2)*cam.zoom<=h/2);}}}}
});
test("Maw return preserves earned forms and reopens refuge without a second victory",()=>{
 const {g,p}=economyFixture();g.zone=7;g.world=5050;g.won=true;g.postAscension=true;g.endingShown=true;g.labyrinthEligible=true;g.bankedMutationCount=4;g.formCredits=1;let wins=0;g.meta.victory=()=>wins++;g._returnExpeditionToSanctuary(null);assert.equal(g.nursery,true);assert.equal(g.won,false);assert.equal(g.expeditionReturn.nextZone,7);assert.equal(g.expeditionReturn.final,true);assert.equal(g.player,p);g._commitNurseryDescent();assert.equal(g.zone,7);assert.ok(g.won&&g.postAscension&&g.endingShown);assert.equal(g.critters.length,0);assert.ok(g.gates.some(q=>q.ascending));assert.ok(g.gates.some(q=>q.wallBreach));assert.equal(g.formCredits,1);assert.equal(wins,0);
});

test("completed Labyrinth returns an evolved lineage to Depth 1 without rebirth",()=>{const {g,p}=economyFixture();g.zone=7;g.labyrinth={finished:true,bossDefeated:true};g.won=true;g.endingShown=true;g.bankedMutationCount=6;g.formCredits=2;p.maxHp=320;p.hp=5;p.muts=[{id:"heart"}];p.forms=["carapace"];const seq=p.sequence;assert.ok(g.returnCompletedLabyrinth());assert.equal(g.player,p);assert.equal(g.ngPlus,1);assert.equal(g.expeditionReturn.nextZone,0);assert.equal(g.expeditionReturn.final,false);assert.equal(p.hp,320);assert.equal(p.sequence,seq);assert.equal(g.bankedMutationCount,6);assert.equal(g.formCredits,2);assert.equal(g.returnCompletedLabyrinth(),false);g._commitNurseryDescent();assert.equal(g.zone,0);assert.equal(g.player,p);assert.equal(p.muts.length,1);assert.equal(p.forms.length,1);assert.equal(g.won,false);});

test("Architect victory freezes combat, checkpoints immediately and delays credits exactly once",()=>{
 const {g,p}=economyFixture();g.nursery=false;g.zone=7;g.labyrinth={bossDefeated:true,finished:false,cleared:5,discovered:2};g.won=false;g.endingShown=false;
 let credits=0,saves=0,bursts=0;g.ui.labyrinthWin=()=>credits++;g.ui.labyrinthVictoryCheckpoint=()=>saves++;g.music=new Proxy({architectRupture:()=>bursts++},{get:(o,k)=>o[k]||(()=>{})});
 const e={x:p.x+120,y:p.y,r:124,mass:0,architect:true};assert.ok(g._beginArchitectFinale(e));assert.equal(g._beginArchitectFinale(e),false);assert.equal(saves,1);assert.equal(g.won,true);assert.equal(g._damagePlayer(999,p.x,p.y),false);
 for(let i=0;i<80;i++)g._step(.05);assert.equal(credits,0);assert.equal(bursts,1);assert.equal(g.labyrinth.finished,false);for(let i=0;i<20;i++)g._step(.05);assert.equal(credits,1);assert.equal(g.labyrinth.finished,true);g._step(1);assert.equal(credits,1);
});

test("depth economy freezes DNA rewards, makes surplus credits costly, and carries fractional progress",()=>{
 const {g,p}=economyFixture();p.nodes=192;g.ngPlus=6;g._resetDnaEconomy("depth");
 const reward=g._dnaRewardMultiplier(),anchor=g.dnaEntryNodes;assert.equal(anchor,192);
 for(let i=0;i<8;i++){p.dnaXP+=g._nextDnaCost();assert.ok(g._earnDnaMutation());assert.equal(g._dnaRewardMultiplier(),reward);}
 assert.equal(g.bankedMutationCount,8);assert.equal(g.depthNodes,4);p.dnaXP=g._nextDnaCost()*.4;
 g._resetDnaEconomy(null);assert.ok(Math.abs(p.dnaXP/g._nextDnaCost()-.4)<1e-9);
 g._resetDnaEconomy("labyrinth");const labAnchor=g.dnaEntryNodes;g.bankedMutationCount+=8;p.dnaXP=g._nextDnaCost()*.5;const before=g._nextDnaCost();
 g._resetDnaEconomy(null);g._resetDnaEconomy("labyrinth",labAnchor);assert.equal(g._nextDnaCost(),before);assert.ok(Math.abs(p.dnaXP/before-.5)<1e-9);
});

import test from "node:test";import assert from "node:assert/strict";
import {debugProfile,enterDebugProfile,isolatedDebugStorage,DEBUG_BANK} from "../src/debug-arena.js";
import {META_CATALOG,SLOT_ACHIEVEMENTS} from "../src/meta.js";
import {Game,guardianHP} from "../src/game.js";
import {initializeSequence} from "../src/sequence.js";
import {newArcoState} from "../src/arco.js";
import {newPolyState} from "../src/polyrhythm.js";
import {DEBUG_CHARACTERS,debugSettings} from "../src/debug-arena.js";
test("sandbox profile unlocks all content without changing campaign storage",()=>{
 const storage=new Map([["echogenesis.meta.v1","campaign"]]),raw={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},isolated=isolatedDebugStorage(raw);
 isolated.setItem("echogenesis.meta.v1","debug campaign");assert.equal(storage.get("echogenesis.meta.v1"),"campaign");
 const original={unlocked:[]},meta={profile:original,storage:isolated,saved:true},restore=enterDebugProfile(meta);
 assert.equal(meta.profile.unlocked.length,META_CATALOG.length);assert.equal(meta.profile.achievements.length,SLOT_ACHIEVEMENTS.length);assert.equal(meta.storage,null);restore();assert.equal(meta.profile,original);assert.equal(meta.storage,isolated);assert.equal(meta.saved,true);assert.equal(DEBUG_BANK,999);
});
test("debug health, progression, and exact component selection are isolated",()=>{
 const g=Object.create(Game.prototype);g.debug={infiniteHealth:true};g.player={hp:1,maxHp:100,iframes:0};g.bankedMutationCount=999;g.depthNodes=0;g.ui={evolve(){}};g.meta={achievement(){throw Error("campaign achievement");}};
 assert.equal(g._damagePlayer(1000,0,0),false);assert.equal(g.player.hp,100);g._recordDepthNode();assert.equal(g.depthNodes,0);assert.equal(g._gateReady(),false);assert.equal(g._awardSlot("flawless-0"),false);
 assert.ok(g.debugComponent("resonator"));assert.equal(g.pendingChoices[0].component,true);assert.equal(g.pendingChoices[0].id,"resonator");assert.equal(g.bankedMutationCount,999);g._consumeBankedMutation();assert.equal(g.bankedMutationCount,998);
});

function fixture(){
 globalThis.innerWidth=800;globalThis.innerHeight=600;
 const music=new Proxy({},{get:()=>()=>{}});
 const game=new Game({getContext:()=>({})},music,{toast(){},hurt(){},hud(){},over(){},evolve(){},win(){}});
 game._burst=()=>{};game._floater=()=>{};game.running=true;
 game.player={kind:"player",x:500,y:500,vx:0,vy:0,r:20,hp:100,maxHp:100,mass:28,stage:1,iframes:0,shieldCd:0,shieldT:0,arsenal:{},coolMul:1,pulseCd:0,railCd:0,needler:0,nodes:0,dnaXP:0,muts:[],forms:[],synergies:[],speedMul:1,mawMul:1,dashCdMul:1,spines:0,lure:0,stealth:0,form:"Primitive",trail:[]};
 game.depthNodes=0;game.formRewardPending=false;game.formRewardClaimed=false;game.bossesDefeated=0;game.bossesSpawned=0;game.enemyShots=[];game.overpressure=0;game._stressWarning=false;game._hudState=()=>({});
 return game;
}

test("all eight debug guardians give real repeatable form rewards without ending the run",()=>{
 const g=fixture(),p=g.player;g.meta={profile:debugProfile(),guardian(){throw Error("campaign currency")}};g.debug=debugSettings();p.weaponId="cornu";p.componentHistory=[];initializeSequence(p,g.meta.profile);g.instrumentRun=true;g.arco=newArcoState();g.poly=newPolyState();g._buildWorld();g.debugClearArena();assert.equal(g.critters.length,0);
 assert.equal(g.debugSpawn("hunter",4),4);assert.equal(g.critters.length,4);g.debugClearArena();assert.equal(g.critters.length,0);
 const seq=p.sequence;for(const id of DEBUG_CHARACTERS){assert.ok(g.debugSwitchCharacter(id));assert.equal(p.sequence,seq);assert.equal(p.weaponId,id);}
 for(let z=0;z<8;z++){assert.ok(g.debugSpawnBoss(z));assert.equal(g.boss.maxHp,guardianHP(z));g._damageCritter(g.boss,1e10,0,0);assert.ok(g._offerFormReward());g.chooseMutation(g.pendingChoices[0]);assert.equal(g.formRewardPending,false);assert.equal(g._gateReady(),false);assert.ok(!g.won);}
 assert.equal(p.forms.length,8);
});

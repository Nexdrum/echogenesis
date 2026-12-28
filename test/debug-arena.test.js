import test from "node:test";import assert from "node:assert/strict";
import {debugProfile,enterDebugProfile,isolatedDebugStorage,DEBUG_BANK} from "../src/debug-arena.js";
import {META_CATALOG,SLOT_ACHIEVEMENTS} from "../src/meta.js";
import {Game} from "../src/game.js";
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

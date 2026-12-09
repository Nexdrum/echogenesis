import test from "node:test";
import assert from "node:assert/strict";
import {Game,MUTATIONS} from "../src/game.js";
function fixture(){
 globalThis.innerWidth=800;globalThis.innerHeight=600;
 const music=new Proxy({},{get:()=>()=>{}});
 const game=new Game({getContext:()=>({})},music,{toast(){},hurt(){},hud(){},over(){}});
 game._burst=()=>{};game._floater=()=>{};game.running=true;
 game.player={x:500,y:500,vx:0,vy:0,r:20,hp:100,maxHp:100,mass:28,stage:2,iframes:0,shieldCd:0,shieldT:0,arsenal:{pulse:1},coolMul:1,pulseCd:0,railCd:0,needler:0};
 game.bossQueue=0;game.bossesDefeated=0;game.bossesSpawned=0;game.enemyShots=[];
 return game;
}
test("shield blocks damage; health independent of mass",()=>{const g=fixture(),p=g.player;g.tryShield();assert.equal(p.shieldT,1.6);g._damagePlayer(20,0,0);assert.equal(p.hp,100);p.shieldT=0;g._damagePlayer(20,0,0);assert.equal(p.hp,80);assert.equal(p.mass,28);});
test("guardian locks gate until all queued bosses are defeated",()=>{const g=fixture();assert.equal(g._gateReady(),false);g._queueBoss();assert.ok(g.boss);g._queueBoss();assert.equal(g.bossQueue,1);g._damageCritter(g.boss,1e4,0,0);assert.equal(g._gateReady(),false);g._spawnBoss();assert.ok(g.boss);g._damageCritter(g.boss,1e4,0,0);assert.equal(g._gateReady(),true);});
test("mutations keep independent automatic weapon organs",()=>{const g=fixture(),p=g.player;MUTATIONS.find(m=>m.id==="rail").apply(p);MUTATIONS.find(m=>m.id==="pulse").apply(p);assert.equal(p.arsenal.rail,1);assert.equal(p.arsenal.pulse,2);});

test("overkill always drops edible rewards exactly once",()=>{const g=fixture();const e=g._mkCritter("hunter");e.mass=12;g._damageCritter(e,100,0,0);assert.equal(e.mass,0);assert.equal(g.foods.length,3);g._damageCritter(e,100,0,0);assert.equal(g.foods.length,3);});

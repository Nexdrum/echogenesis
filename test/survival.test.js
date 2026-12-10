import test from "node:test";
import assert from "node:assert/strict";
import {Game,MUTATIONS,pressureProfile,sonarProfile,ambientFoodTarget,mutationInventory,guardianHP,mutationLevel,mutationOffer,SUPER_MUTATIONS,BOSS_SPECIALS,WEAPONS,availableWeapons,weaponStats,randomWeapon,arenaPoint,arenaContains,constrainArena} from "../src/game.js";
function fixture(){
 globalThis.innerWidth=800;globalThis.innerHeight=600;
 const music=new Proxy({},{get:()=>()=>{}});
 const game=new Game({getContext:()=>({})},music,{toast(){},hurt(){},hud(){},over(){},evolve(){}});
 game._burst=()=>{};game._floater=()=>{};game.running=true;
 game.player={kind:"player",x:500,y:500,vx:0,vy:0,r:20,hp:100,maxHp:100,mass:28,stage:1,iframes:0,shieldCd:0,shieldT:0,arsenal:{},coolMul:1,pulseCd:0,railCd:0,needler:0,nodes:0,dnaXP:0,muts:[],forms:[],synergies:[],speedMul:1,mawMul:1,dashCdMul:1,spines:0,lure:0,stealth:0,form:"Primitive"};
 game.depthNodes=0;game.formRewardPending=false;game.formRewardClaimed=false;game.bossesDefeated=0;game.bossesSpawned=0;game.enemyShots=[];game.overpressure=0;game._stressWarning=false;game._hudState=()=>({});
 return game;
}
test("one guardian per depth, metamorphosis only after victory, extra mutations retain full nodes",()=>{
 const g=fixture(),p=g.player,mut=MUTATIONS.find(m=>m.id==="fins");
 const select=()=>{g.pendingEvolve=true;g.pendingChoices=[mut];g.chooseMutation(mut);};
 for(let i=0;i<3;i++)select();
 assert.equal(g.depthNodes,3);assert.equal(g.bossesSpawned,0);assert.equal(p.stage,1);
 select();assert.equal(g.depthNodes,4);assert.ok(g.boss);assert.equal(p.stage,1);assert.equal(g._gateReady(),false);
 select();assert.equal(g.depthNodes,4);assert.equal(g.bossesSpawned,1);assert.equal(p.nodes,5);
 g._damageCritter(g.boss,1e8,0,0);assert.equal(g.formRewardPending,true);assert.equal(g._gateReady(),false);
 assert.ok(g._offerFormReward());g.chooseMutation(g.pendingChoices[0]);assert.equal(p.stage,2);assert.equal(g._gateReady(),true);
 for(let i=0;i<5;i++)select();
 assert.equal(g.depthNodes,4);assert.equal(g.bossesSpawned,1);assert.equal(g._gateReady(),true);assert.equal(p.nodes,10);
 g.zone=1;g._buildWorld();assert.equal(g.depthNodes,0);assert.equal(g._gateReady(),false);assert.equal(p.nodes,10);assert.equal(p.stage,2);assert.equal(g.bossesSpawned,0);
});

test("overkill always drops edible rewards exactly once",()=>{const g=fixture();const e=g._mkCritter("hunter");e.mass=12;g._damageCritter(e,100,0,0);assert.equal(e.mass,0);assert.equal(g.foods.length,3);g._damageCritter(e,100,0,0);assert.equal(g.foods.length,3);});

test("critical pressure escalates beyond enemy cap and ignores shield",()=>{const g=fixture(),p=g.player;g.depthTime=g.pressGraceSec+g.maxPressure*g.pressTickSec+40;g._applyOverpressure(1);const first=100-p.hp;const prev=p.hp;g.depthTime+=20;g._applyOverpressure(1);assert.ok(prev-p.hp>first);assert.ok(p.hp<100);});

test("player radius remains small and guardian has a much larger collision body",()=>{const g=fixture();const p=g.player;p.mass=10000;g._syncR(p);assert.ok(p.r<26);assert.ok(p.mass<=180);for(let i=0;i<4;i++)g._recordDepthNode();assert.ok(g.boss.r>=p.r*3);});

test("slower pressure clock and sharply escalating late threats",()=>{const g=fixture();assert.equal(g.pressGraceSec+g.maxPressure*g.pressTickSec,360);const early=pressureProfile(0,0),late=pressureProfile(6,0);assert.ok(late.frenzy>early.frenzy*2);assert.ok(late.cap>early.cap*7);assert.ok(late.interval<early.interval/10);assert.ok(late.damage>pressureProfile(5,0).damage);assert.ok(pressureProfile(0,7).cap>early.cap);});
test("sonar has gentle, bounded attraction even with stacked synergies",()=>{const one=sonarProfile({lure:1}),many=sonarProfile({lure:100,lureRange:100});assert.equal(one.range,100);assert.equal(one.speed,24);assert.equal(many.range,155);assert.equal(many.speed,54);assert.equal(sonarProfile({lure:0}).range,0);});

test("ambient DNA declines and final depth starts with zero food and no grazers",()=>{const g=fixture();for(let z=1;z<8;z++)assert.ok(ambientFoodTarget(z)<ambientFoodTarget(z-1));g.zone=7;g._buildWorld();assert.equal(g.foods.length,0);assert.equal(g.critters.filter(e=>e.kind==="grazer").length,0);});
test("mutation icons group duplicate selections and retain levels",()=>{const a=MUTATIONS[0],b=MUTATIONS[1],inv=mutationInventory([a,b,a]);assert.equal(inv.length,2);assert.equal(inv[0].level,2);assert.equal(inv[1].level,1);});
test("guardian has increased HP and more than one attack",()=>{const g=fixture();for(let i=0;i<4;i++)g._recordDepthNode();assert.equal(g.boss.maxHp,2400);const e=g.boss;e.attackAngle=0;e.pattern="ring";g._bossAttack(e);assert.equal(g.enemyShots.length,12);e.pattern="fan";g._bossAttack(e);assert.equal(g.enemyShots.length,19);});
test("new predators use their own stats",()=>{const g=fixture();for(const kind of ["skitter","burster","leech","bulwark","harrier","brood","mimic"]){const e=g._mkCritter(kind);assert.ok(e.mass>0);assert.ok(Number.isFinite(e.specialT));}assert.ok(g._mkCritter("bulwark").thorned);});
test("nearby enemy density is maintained even at the global cap",()=>{const g=fixture(),p=g.player;g.critters=[];for(let i=0;i<18;i++){const e=g._mkCritter("hunter");e.x=p.x+1700;e.y=p.y;g.critters.push(e);}g.spawnClock=0;const profile=pressureProfile(0,0);g._maintainEnemyDensity(profile.interval,profile);assert.equal(g.critters.length,18);assert.ok(g.critters.filter(e=>Math.hypot(e.x-p.x,e.y-p.y)<650).length>=2);});
test("guardian health rises steeply by depth without scaling to player mutations",()=>{const hp=Array.from({length:8},(_,z)=>guardianHP(z));assert.equal(hp[0],2400);assert.equal(hp[7],175000);assert.ok(hp.slice(1).every((v,i)=>v>hp[i]*1.5));const g=fixture();g.zone=7;g.player.nodes=80;g.player.stage=8;g._buildWorld();for(let i=0;i<4;i++)g._recordDepthNode();assert.equal(g.boss.maxHp,175000);});

test("level ten becomes super on next duplicate and disappears from offers",()=>{const g=fixture(),p=g.player;for(let i=0;i<10;i++){const m=MUTATIONS.find(x=>x.id==="damage");g.pendingEvolve=true;g.pendingChoices=[m];g.chooseMutation(m);}assert.equal(mutationLevel(p,"damage"),10);const pick=mutationOffer(p,()=>.5).find(m=>m.id==="damage");assert.ok(pick.super);g.pendingEvolve=true;g.pendingChoices=[pick];g.chooseMutation(pick);assert.equal(mutationLevel(p,'damage'),10);assert.equal(mutationInventory(p.muts)[0].super,true);assert.ok(!mutationOffer(p,()=>.5).some(m=>m.id==="damage"));assert.equal(Object.keys(SUPER_MUTATIONS).length,MUTATIONS.length);});
test("skip heals and advances local growth but cannot skip metamorphosis",()=>{const g=fixture(),p=g.player;p.hp=5;g.pendingEvolve=true;g.pendingChoices=[];assert.equal(g.skipMutation(),true);assert.equal(p.hp,115);assert.equal(p.maxHp,115);assert.equal(p.nodes,1);assert.equal(g.depthNodes,1);g.pendingEvolve=true;g.formRewardPending=true;assert.equal(g.skipMutation(),false);});
test("final form automatically starts and completes ascension exactly once",()=>{const g=fixture();g.zone=7;g._buildWorld();let wins=0;g.ui.win=()=>wins++;for(let i=0;i<4;i++)g._recordDepthNode();g._damageCritter(g.boss,1e8,0,0);g._offerFormReward();g.chooseMutation(g.pendingChoices[0]);assert.equal(g.won,true);g._advanceAscension(3);g._advanceAscension(3);assert.equal(wins,1);});

test("each guardian has its own signature attack and warning",()=>{
 for(let z=0;z<8;z++){const g=fixture();g.zone=z;g._buildWorld();for(let i=0;i<4;i++)g._recordDepthNode();const e=g.boss,p=g.player;e.x=p.x+150;e.y=p.y;e.specialCd=0;assert.ok(g._bossSpecial(e,.02));assert.equal(e.special.kind,z);assert.ok(BOSS_SPECIALS[z][1]);g._bossSpecial(e,3);assert.equal(e.special,null);
 if(z===0)assert.ok(e.chargeT>0);
 if(z===1)assert.ok(e.recovery>0);
 if(z===2){assert.equal(g.critters.filter(c=>c.guardianBrood).length,3);e.hp=e.maxHp*.5;const child=g.critters.find(c=>c.guardianBrood);const hp=e.hp;g._ai(child,1);assert.ok(e.hp>hp);}
 if(z===3)assert.ok(g.rings.length>0);
 if(z===4)assert.equal(g.beams.length,4);
 if(z===5)assert.equal(g.rings.length,5);
 if(z===6){assert.ok(e.shellT>0);const before=e.hp;g._damageCritter(e,100,0,0);assert.equal(before-e.hp,22);g._weaponHit(e,e.maxHp*.03,weaponStats(p),0);assert.equal(e.shellT,0);}
 if(z===7)assert.ok(g.rings.some(r=>r.color==="#85ffca"));
 }
});
test("last guardian refuge prevents extinction pulse damage",()=>{const g=fixture();g.zone=7;g._buildWorld();for(let i=0;i<4;i++)g._recordDepthNode();const p=g.player,e=g.boss;p.hp=100;g._resolveBossSpecial(e,{kind:7,x:p.x,y:p.y});assert.equal(p.hp,100);g._resolveBossSpecial(e,{kind:7,x:p.x+200,y:p.y});assert.equal(p.hp,25);});

test("movement release preserves glide",()=>{const g=fixture(),p=g.player;p.trail=[];g.setMoveVector(1,0);g._movePlayer(.05);assert.ok(p.x>500);const v=p.vx;g.releaseSteering();const x=p.x;g._movePlayer(.05);assert.ok(p.x>x&&p.vx<v);for(let j=0;j<60;j++)g._movePlayer(.02);assert.equal(p.vx,0);});
test("guardian signature warning controls the drone filter during its windup and execution",()=>{const g=fixture();const tells=[];g.music={...g.music,setBossTell:v=>tells.push(v),setBoss(){},alarm(){}};g._buildWorld();for(let i=0;i<4;i++)g._recordDepthNode();const e=g.boss,p=g.player;e.x=p.x+150;e.y=p.y;e.specialCd=0;g._bossAI(e,.02);assert.ok(tells.some(v=>v>0));g._bossAI(e,.4);g._bossAI(e,.7);assert.ok(tells.includes(1));});

test("camera tracks tightly and caps screen drift even after huge dash and resize",()=>{const g=fixture(),p=g.player;g.canvas.width=360;g.canvas.height=780;g.dpr=1;g.cam={x:0,y:0,zoom:1};g._followCamera(.016);let s=g._worldToScreen(p.x,p.y);assert.ok(Math.abs(s.x-180)<=32.4+.0001);assert.ok(Math.abs(s.y-390)<=40+.0001);p.x+=900;p.y-=800;g._followCamera(.016);s=g._worldToScreen(p.x,p.y);assert.ok(Math.abs(s.x-180)<=32.4+.0001);assert.ok(Math.abs(s.y-390)<=40+.0001);g.canvas.width=780;g.canvas.height=360;g._followCamera(0);s=g._worldToScreen(p.x,p.y);assert.ok(Math.abs(s.x-390)<=40+.0001);assert.ok(Math.abs(s.y-180)<=32.4+.0001);});
test("dive guide points at closest gate only after guardian dies and hides on arrival",()=>{const g=fixture(),p=g.player;g.gates=[{x:p.x+100,y:p.y,r:52},{x:p.x,y:p.y+400,r:52}];assert.equal(g._diveGuide(),null);g.bossesDefeated=1;const guide=g._diveGuide();assert.equal(guide.gate,g.gates[0]);assert.equal(guide.angle,0);p.x+=100;assert.equal(g._diveGuide(),null);p.x-=100;g.zone=7;assert.equal(g._diveGuide(),null);});

test("released swim drag is frame-rate independent",()=>{const simulate=n=>{const g=fixture(),p=g.player;p.trail=[];p.dashT=0;p.dashCd=0;p.vx=295;p.vy=-100;g._screenToWorld=(x,y)=>({x,y});g.releaseSteering();for(let i=0;i<n;i++)g._movePlayer(.3/n);return p;};const a=simulate(6),b=simulate(30);assert.ok(Math.abs(a.x-b.x)<1e-8);assert.ok(Math.abs(a.y-b.y)<1e-8);assert.ok(Math.abs(a.vx-b.vx)<1e-8);});
test("release glide cannot push past world walls and hard resets clear momentum",()=>{const g=fixture(),p=g.player;p.trail=[];p.dashT=0;p.dashCd=0;p.x=g.world-41;p.y=g.world/2;p.vx=300;p.vy=100;g._screenToWorld=(x,y)=>({x,y});g.releaseSteering();g._movePlayer(.05);assert.ok(arenaContains(g.world,p.x,p.y,40));assert.ok(Math.abs(p.vx)<1);assert.ok(p.vy>0);g.releaseSteering(true);assert.equal(p.vy,0);});

test("beat motion slows player displacement without slowing invulnerability timer",()=>{const run=scale=>{const g=fixture(),p=g.player;p.trail=[];p.iframes=2;p.vx=295;g.setMoveVector(1,0);g.motionScale=scale;g._movePlayer(.05);return {x:p.x,cd:p.iframes};};const slow=run(.4),normal=run(1),fast=run(1.5);assert.ok(slow.x<normal.x&&fast.x>normal.x);assert.equal(slow.cd,normal.cd);assert.equal(fast.cd,normal.cd);});

test("all weapons can start a run, and replacement preserves universal mutations",()=>{const g=fixture(),p=g.player;const pool=availableWeapons(null);for(let j=0;j<pool.length;j++)assert.equal(randomWeapon(()=> (j+.5)/pool.length).id,pool[j].id);p.weaponId="needle";p.muts=[MUTATIONS[0]];const old=weaponStats(p);assert.ok(g.equipWeapon("scythe"));assert.equal(p.muts.length,1);assert.ok(weaponStats(p).damage>old.damage);assert.equal(p.weaponId,"scythe");});
test("aim must be active before weapon fires; scythe hits only its aimed sector",()=>{const g=fixture(),p=g.player;p.weaponId="scythe";const front=g._mkCritter("hunter"),back=g._mkCritter("hunter");front.x=p.x+90;front.y=p.y;front.mass=300;back.x=p.x-90;back.y=p.y;back.mass=300;g.critters=[front,back];g._attackWeapon(.1);assert.equal(front.mass,300);g.setAim(1,0);g._attackWeapon(.1);assert.ok(front.mass<300);assert.equal(back.mass,300);g.releaseAim();});
test("passives modify each weapon and weapon offers are replacements",()=>{const g=fixture(),p=g.player;p.nodes=4;p.weaponId="needle";const picks=mutationOffer(p,()=>.5);assert.ok(picks.some(m=>m.weapon&&m.id!==p.weaponId));const damage=MUTATIONS.find(m=>m.id==="damage");p.muts=[damage];for(const w of WEAPONS){p.weaponId=w.id;assert.ok(weaponStats(p).damage>w.damage);}});
test("health remains independent of mass without a shield",()=>{const g=fixture(),p=g.player;g._damagePlayer(20,0,0);assert.equal(p.hp,80);assert.equal(p.mass,28);});

test("needle and acid launch from the animated organ, retaining original attack range and stats",()=>{for(const id of ["needle","acid"]){const g=fixture(),p=g.player;p.weaponId=id;g.setAim(1,0);g._attackWeapon(.01);assert.ok(g.shots.length);const s=g.shots[0],st=weaponStats(p);assert.ok(s.x>p.x+p.r);assert.equal(s.dmg,st.damage);assert.ok(s.remaining<st.reach);assert.ok(Math.abs(s.launchX-p.x)<=p.r+.001);}});

test("circular terrain clips radial motion but preserves tangential velocity",()=>{const e={x:1900,y:1900,vx:300,vy:0};assert.ok(constrainArena(2000,e,40));assert.ok(arenaContains(2000,e.x,e.y,40));assert.ok(Math.abs(e.vx+e.vy)<1e-6);assert.ok(e.vx>0&&e.vy<0);});
test("all eight circular habitats spawn food, predators, gates and guardians within the boundary",()=>{for(let z=0;z<8;z++){const g=fixture();g.zone=z;g.world=2600+z*350;g.player.x=g.world-55;g.player.y=g.world/2;g._buildWorld();for(const f of g.foods)assert.ok(arenaContains(g.world,f.x,f.y,20));for(const e of g.critters)assert.ok(arenaContains(g.world,e.x,e.y,Math.max(40,e.r)));for(const gate of g.gates)assert.ok(arenaContains(g.world,gate.x,gate.y,gate.r+30));for(let n=0;n<4;n++)g._recordDepthNode();assert.ok(arenaContains(g.world,g.boss.x,g.boss.y,g.boss.r+8));assert.ok(Math.hypot(g.boss.x-g.player.x,g.boss.y-g.player.y)>=270);}});
test("guardian refuge and thermal warning positions remain reachable near circular wall",()=>{for(const z of [1,5,7]){const g=fixture();g.zone=z;g.world=2600+z*350;g.player.x=g.world-41;g.player.y=g.world/2;g._buildWorld();for(let n=0;n<4;n++)g._recordDepthNode();const e=g.boss;e.specialCd=0;e.aimT=0;e.chargeT=0;assert.ok(g._bossSpecial(e,.01));const q=e.special;if(z===5){for(const v of q.circles)assert.ok(arenaContains(g.world,v.x,v.y,v.r));}else assert.ok(arenaContains(g.world,q.x,q.y,z===7?100:e.r+8));}});

test("guided tutorial uses live actions, four choices, guardian reward and dive completion",()=>{
 const g=fixture(),p=g.player,seen=[];g.ui.tutorial=s=>seen.push(s.step);let completed=0;g.ui.tutorialComplete=()=>completed++;
 g._buildWorld();g._startTutorial();assert.equal(g.tutorial.phase,"move");assert.equal(g.foods.length,0);assert.equal(g.critters.length,0);
 g._tutorialTick();assert.equal(g.tutorial.phase,"move");p.x+=80;g._tutorialTick();assert.equal(g.tutorial.phase,"aim");const target=g.tutorial.target;g._damageCritter(target,1e6,0,0);g._tutorialTick();assert.equal(g.tutorial.phase,"collect");
 for(const f of g.foods)g._eatFood(f);g.foods=[];assert.ok(p.dnaXP>=32);
 const choose=()=>{p.dnaXP=0;g.pendingEvolve=true;g.pendingChoices=g._tutorialOffers();g.chooseMutation(g.pendingChoices[0]);g._tutorialTick();};
 choose();assert.equal(g.tutorial.phase,"grow");
 for(let j=0;j<3;j++){assert.ok(g.foods.length>0);for(const f of g.foods)g._eatFood(f);g.foods=[];choose();}
 assert.equal(g.depthNodes,4);assert.equal(g.tutorial.phase,"guardian");assert.equal(g.boss.maxHp,480);g._damageCritter(g.boss,1e8,0,0);g._tutorialTick();assert.equal(g.tutorial.phase,"form");assert.ok(g._offerFormReward());g.chooseMutation(g.pendingChoices[0]);g._tutorialTick();assert.equal(g.tutorial.phase,"dive");assert.ok(g._gateReady());assert.equal(g.gates.length,1);g.dive();assert.equal(completed,1);assert.equal(g.running,false);assert.equal(g.zone,0);assert.deepEqual(seen,[1,2,3,4,5,6,7]);
});
test("tutorial damage cannot kill and normal game health remains unchanged",()=>{const g=fixture();g._startTutorial();g._damagePlayer(10000,0,0);assert.equal(g.player.hp,1);assert.equal(g.over,false);g.tutorial=null;g.player.hp=100;g.player.iframes=0;g._damagePlayer(20,0,0);assert.equal(g.player.hp,80);});

test("locked content cannot appear or equip until permanent unlock",()=>{const g=fixture(),p=g.player;assert.equal(availableWeapons(null).length,6);assert.equal(g.equipWeapon("whip"),false);g.meta={profile:{unlocked:["whip","beatfiber"]}};assert.equal(availableWeapons(g.meta.profile).length,7);assert.ok(g.equipWeapon("whip"));for(let i=0;i<50;i++){const picks=mutationOffer(p,Math.random,g.meta.profile);assert.ok(picks.every(x=>!["prism","gravity","broodshot","crown","mortar","renewal"].includes(x.id)));}});
test("guardian currency is recorded once per kill and never from practice",()=>{const g=fixture();let points=0,wins=0;g.meta={guardian(){points++;return 1;},victory(){wins++;},profile:{wins:0,unlocked:[]}};for(let j=0;j<4;j++)g._recordDepthNode();const boss=g.boss;g._killCritter(boss,true);g._killCritter(boss,true);assert.equal(points,1);g._beginAscension();g._beginAscension();assert.equal(wins,1);const tutorial=fixture();tutorial.meta=g.meta;tutorial._startTutorial();for(let j=0;j<4;j++)tutorial._recordDepthNode();tutorial._killCritter(tutorial.boss,true);assert.equal(points,1);});
test("new weapons produce functional directed attacks or living projectiles",()=>{for(const id of ["whip","broodshot","crown","mortar","prism","gravity"]){const g=fixture(),p=g.player;g.meta={profile:{unlocked:[id]}};assert.ok(g.equipWeapon(id));const e=g._mkCritter("hunter");Object.assign(e,{x:p.x+100,y:p.y,mass:300,vx:0,vy:0});g.critters=[e];g.setAim(1,0);g._attackWeapon(.01);if(["whip","prism"].includes(id)){assert.ok(e.mass<300);assert.ok(g.beams.length);}else{assert.ok(g.shots.length);assert.equal(g.shots[0].organ,id);}}});

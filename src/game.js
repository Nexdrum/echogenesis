import {SURFACE_CHANNEL,mazeChannels,mazeChannelMap,channelInside,channelContact,newChannelTravel,channelProgress,captureMaze,restoreMazeProgress,restoreMazeInhabitants,drawChannelMouth,drawChannelJourney} from "./labyrinth-channels.js";
import {newDeath,newHatch,advanceDeath,advanceHatch,deathFade,hatchVisual,drawHatch,drawRebirthFade} from "./rebirth.js";
import {restoreExpeditionPlayer} from "./expedition-save.js";
import {biologicalState,drawPlayerVitalOrgans,drawGuardianVitalOrgans} from "./biological-hud.js";
import {drawChamberInterface,chamberHit} from "./sanctuary-ui.js";
import {SANCTUARY_ROOMS,activeSanctuaryRoom,sanctuaryCamera,sanctuaryRoomContains} from "./sanctuary.js";
import {NURSERY_WORLD,NURSERY_START,NURSERY_VORTEX,NURSERY_RESIDENTS,residentIdlePose,nurseryAction,drawNurseryStations,constrainNurserySanctuary} from "./nursery.js";
import {newThemeMorph,requestThemeMorph,advanceThemeMorph,themeLayers,mixThemeArt,mixHue,drawThemeLayers} from "./theme-morph.js";
import {generateContinuousMaze,MAZE_WORLD,recordResident,openMazeGate,exploreMaze,localMazeRegion,mazeMap} from "./continuous-maze.js";
import {makeBreach,beginMawRupture,ruptureShake,breachContact,drawBreach,drawMawRupture,drawPassage,BREACH_TRAVEL_SECONDS,ASCENT_SECONDS,beginArchitectFinale,advanceArchitectFinale,architectFinaleShake,drawArchitectFinale,drawArchitectFinaleFade} from "./maw-breach.js";
import {deathWhirlpool,vortexPull,pullVortexFood,newDescent,advanceDescent,descentVisual,drawWhirlpool,drawDescentShaft} from "./descent.js";
import {environmentMode,drawDepthHabitat,drawGround,drawWellDepth,drawBioluminescence} from "./environment.js";
import {createAmbientSwimmers,drawAmbientSwimmers,beginArrival,advanceArrival,arenaWallSite,roomWallSite,drawArrival,enemyArrivalMode,arrivalFallback} from "./ecosystem.js";
import {drawEnemyHitEffects,markEnemyHit,pressureTankHP,pressureTankLimit,advancePressureTank,PRESSURE_TANKS,pressureTankContact,pressureTankReach,pressureTankAttack,drawPressureTankTell,splitBroodmass,canHitEnemy} from "./enemy-effects.js";
import {VOX_WEAPON,newVoxState,setVoxShape,voxCanSwallow,voxHeal,leaveVoxPrey,updateVoxPrey,advanceVoxMotion,advanceVoxTail,advanceVoxFins,resetVoxTail,advanceVoxBreath,fireVox,updateVoxWaves,drawVoxWaves,drawVoxPlayer} from "./vox.js";
import {CORNU_WEAPON,COMPONENTS,initializeSequence,sequenceCapacity,sequencePositions,syncSequenceUnlocks,placeComponent,componentForEntry,componentImpact,fireCornu,instrumentBeatStats,drawComponentEffect,drawDirectionalWave} from "./sequence.js";
import {ARCO_WEAPON,newArcoState,advanceArco,advanceArcoTails,setArcoHeld,releaseArco,arcoCombat,arcoRecoveryHit,updateArcoWaves,drawArcoWaves,drawArcoPlayer} from "./arco.js";
import {newPolyState,carryPolyState,recordPolyHit,polyStep,polyWave,updatePolyWaves,polyImpact,drawPoly,drawPolyPlayer,markPolyPulse} from "./polyrhythm.js";
import {resonatorMode,resonatorModeAt,resonatorRhythm,lockResonator,releaseResonator,resonatorReady,resonatorVolleyMode,resonatorImpact,resonatorDrain,drawResonatorPool,updateResonatorField,resonatorInFlight,drawResonatorProjectile} from "./resonator.js";
/* FLUX game core — flow-like eat / evolve / dive. Canvas 2D, additive glow. */
import { ZONE_SCORES } from "./audio.js";
import { METAL_ART,METAL_LAB_ART,themedHue } from "./metal.js";
import { JAZZ_ART,JAZZ_LAB_ART } from "./jazz.js";
import { ALT_ART,ALT_LAB_ART } from "./alternative.js";
import { IND_ART,IND_LAB_ART } from "./industrial.js";
import { PRIM_ART,PRIM_LAB_ART } from "./primordial.js";
import { NEO_ART,NEO_LAB_ART } from "./neoclassical.js";
import { SPEC_ART,SPEC_LAB_ART } from "./spectral.js";
import { CHIP_ART,CHIP_LAB_ART } from "./chiptune.js";
import { DUB_ART,DUB_LAB_ART } from "./dub.js";
import { FUNK_ART,FUNK_LAB_ART } from "./funk.js";
import { FLAMENCO_ART,FLAMENCO_LAB_ART } from "./flamenco.js";
import { availableContent, hardModeUnlocked, instrumentUnlocked, weaponSlotCapacity, SLOT_ACHIEVEMENTS, apexEquipped, apexUnlocked } from "./meta.js";
import { LAB_WORLD, generateLabyrinth, seededRandom as seededRoomRandom, roomContains, roomPoint, constrainRoom, roomLineClear, roomRayEnd, roomPathTarget, randomRoomPoint, revealPassage, drawRoomPath, drawRoomWalls, drawOrganicPortal, labyrinthMap } from "./labyrinth.js";
import { ROW_SIZE, dnaCost, formMultiplier, formLevels, formsFor, synergies, drawOrganism, buildHabitat, drawHabitat, drawHabitatBoundary, initWeaponVisual, advanceWeaponVisual, triggerWeaponVisual, weaponPose, weaponTip, drawWeaponOrgan, drawWeaponSweep, formSummary, advanceBodyRig, resetBodyRig, crownCount, weaponAnatomy, releaseWeaponVisual, crownContactSpikes, spikeTouches, cornuApertures, drawCornuApertures } from "./biology.js";

export const ZONE_ART = [
  { sky: ["#0b3b5e", "#061a30", "#02060f"], fog: "rgba(90,200,255,0.05)", mote: "#9fdcff", food: [0.42, 0.5, 0.13], gate: "#5df2c8" },
  { sky: ["#1b2a6b", "#0d1540", "#030512"], fog: "rgba(140,140,255,0.06)", mote: "#b9b9ff", food: [0.62, 0.78, 0.85], gate: "#9f8fff" },
  { sky: ["#3a1a5e", "#170b33", "#05030f"], fog: "rgba(200,120,255,0.07)", mote: "#e0b3ff", food: [0.78, 0.86, 0.55], gate: "#ff9ff3" },
  { sky: ["#4a0f24", "#1c0716", "#070208"], fog: "rgba(255,90,120,0.06)", mote: "#ff9db1", food: [0.0, 0.07, 0.95], gate: "#ff6b81" },
  { sky: ["#0c4a44", "#072a33", "#020a10"], fog: "rgba(93,242,200,0.07)", mote: "#a8ffe9", food: [0.35, 0.5, 0.12], gate: "#ffd479" },
  { sky: ["#5e1a0b", "#2a0d08", "#070203"], fog: "rgba(255,120,40,0.07)", mote: "#ffb37a", food: [0.02, 0.09, 0.55], gate: "#ffb347" },
  { sky: ["#274b63", "#12293d", "#040a12"], fog: "rgba(190,240,255,0.07)", mote: "#cdeffb", food: [0.52, 0.58, 0.13], gate: "#bdf3ff" },
  { sky: ["#160a24", "#0a0512", "#020104"], fog: "rgba(160,60,220,0.08)", mote: "#c99aff", food: [0.75, 0.85, 0.95], gate: "#ff4d6d" },
];

// One weapon organ; all mutations are intrinsic to the organism, never to its weapon.
export const WEAPONS=[
 {id:"scythe",name:"Scythe Arm",glyph:"☽",desc:"Wide melee sweep · high damage",damage:105,interval:.63,range:135,arc:1.25,hue:166},
 {id:"needle",name:"Needle Cannon",glyph:"➤",desc:"Fast directional needles",damage:36,interval:.19,range:620,speed:760,hue:50},
 {id:"arc",name:"Arc Tendril",glyph:"ϟ",desc:"Electrical beam with chaining",damage:38,interval:.24,range:300,hue:195},
 {id:"acid",name:"Acid Gland",glyph:"●",desc:"Corrosive spray and lingering pools",damage:22,interval:.30,range:320,speed:440,hue:105},
 {id:"lance",name:"Bone Lance",glyph:"⟫",desc:"Powerful piercing melee thrust",damage:165,interval:.88,range:235,arc:.24,hue:42},
 {id:"rail",name:"Rail Spike",glyph:"↟",desc:"Long piercing energy beam",damage:125,interval:.83,range:720,hue:275},
 {id:"whip",name:"Neural Whip",glyph:"∿",desc:"Long sweeping lash · pulls prey closer",damage:86,interval:.54,range:250,arc:.69,hue:312},
 {id:"broodshot",name:"Brood Launcher",glyph:"◈",desc:"Guided living projectiles",damage:52,interval:.33,range:510,speed:380,hue:222},
 {id:"crown",name:"Resonance Crown",glyph:"◎",desc:"Expanding penetrating waves",damage:65,interval:.43,range:490,speed:410,hue:352},
 {id:"mortar",name:"Spore Mortar",glyph:"✹",desc:"Explosive spore capsules",damage:91,interval:.68,range:455,speed:340,hue:30},
 {id:"prism",name:"Prismatic Organ",glyph:"✧",desc:"Focused beam gains power on sustained targets",damage:26,interval:.13,range:540,hue:188},
 {id:"gravity",name:"Gravity Maw",glyph:"◉",desc:"Gravity seed pulls prey before collapsing",damage:110,interval:.86,range:390,speed:290,hue:268},
 {id:"chorusfan",name:"Chorus Fan",glyph:"≋",desc:"Three angled piercing sonic beams",damage:62,interval:.48,range:420,hue:156},
 {id:"cryospike",name:"Cryo Spike",glyph:"❄",desc:"Piercing ice shards with innate slowing",damage:48,interval:.29,range:590,speed:570,hue:207},
 {id:"echobud",name:"Echo Bud",glyph:"◌",desc:"Seed bursts on impact, then echoes twice",damage:47,interval:.56,range:460,speed:390,hue:326},
 {id:"resonator",name:"Resonator",glyph:"✺",desc:"Super weapon · eight beat-locked special attacks with silver sixteenth-note needles between them. Fire Rate accelerates secondary effects.",damage:155,interval:.25,range:650,speed:540,hue:46},
 {id:"polyrhythm",name:"Pulsus",glyph:"♫",desc:"Drum pads summon rhythmic autonomous colonies · no directional aiming",damage:56,interval:.25,range:650,speed:590,hue:165}
];
// One endemic species per depth, including its own silhouette and attack style.
export const DEPTH_SPECIES=[
 {id:"sunskater",name:"Sun Skater",mass:56,hue:.13,speed:192,lobes:2},
 {id:"veilfin",name:"Veilfin",mass:115,hue:.67,speed:155,lobes:3},
 {id:"bloomspore",name:"Bloom Spore",mass:205,hue:.83,speed:105,lobes:6},
 {id:"tidebell",name:"Tide Bell",mass:320,hue:.94,speed:92,lobes:8},
 {id:"choralisk",name:"Choralisk",mass:430,hue:.44,speed:135,lobes:5},
 {id:"ventwyrm",name:"Vent Wyrm",mass:570,hue:.06,speed:175,lobes:4},
 {id:"prismback",name:"Prismback",mass:820,hue:.53,speed:83,lobes:7},
 {id:"voidsnare",name:"Void Snare",mass:1050,hue:.76,speed:125,lobes:9}
];
export const availableWeapons=profile=>WEAPONS.filter(w=>w.id!=="polyrhythm"&&availableContent(w.id,profile));
export const startingWeapons=profile=>profile?.labyrinthVisited?availableWeapons(profile):[];
export const startingWeapon=(profile,id,rng=Math.random,tutorial=false)=>!tutorial&&startingWeapons(profile).some(w=>w.id===id)?id:randomWeapon(rng,tutorial?null:profile).id;
export const randomWeapon=(rng=Math.random,profile=null)=>{const pool=availableWeapons(profile);return pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))];};
const stat=(id,glyph,name,desc,superName,superDesc,apply=()=>{},superApply=()=>{})=>({id,glyph,name,desc,superName,superDesc,apply,superApply});
export const MUTATIONS=[
 stat("damage","✦","Dense Myofibers","+32% base weapon damage","Titan Strike","Weapon damage ×1.65"),
 stat("over","ϟ","Fast Synapses","+18% attack rate","Perpetual Current","Attack rate ×1.5"),
 stat("reach","↔","Extended Nerves","+10% weapon reach and area","Infinite Reach","Another +50% reach"),
 stat("multi","✳","Multistrike","Awaken one more firing tendril every two levels","Polyphonic Assault","All nine crown tendrils attack"),
 stat("crit","✴","Precision Cells","+5% critical chance","Perfect Predator","Critical hits deal triple damage"),
 stat("venom","☣","Venom","Hits inflict stacking poison","Living Toxin","Poison damage doubles"),
 stat("frost","❄","Cryogenic Cells","Hits slow targets","Absolute Chill","Stronger, longer slow"),
 stat("resonance","◎","Resonance","Hits release damaging shockwaves","Harmonic Collapse","Larger, stronger shockwaves"),
 stat("vampire","♥","Vampiric Tissue","Hits restore health","Crimson Symbiosis","Double life drain"),
 stat("piercing","➵","Piercing Tissue","More penetration or armor bypass","Phase Piercer","Unlimited penetration and armor bypass · Defensive crown spikes damage on contact"),
 stat("force","»","Impact Fibers","Stronger knockback and stagger","Seismic Force","Triple knockback"),
 stat("fins","≋","Swift Fins","+9% swim speed","Slipstream Fins","+30% swim speed",p=>{p.speedMul*=1.09;},p=>{p.speedMul*=1.3;}),
 stat("heart","♥","Deep Heart","+20 max HP","Titan Heart","+150 max HP",p=>{p.maxHp+=20;},p=>{p.maxHp+=150;}),
 stat("membrane","⬡","Thick Membrane","8% less damage","Diamond Membrane","Halve remaining combat damage",p=>{p.damageTaken=(p.damageTaken||1)*.92;},p=>{p.damageTaken=(p.damageTaken||1)*.5;}),
 stat("regen","✚","Regenerative Core","+0.65 HP/s outside combat","Immortal Core","Full regeneration during combat",p=>{p.regen=(p.regen||0)+.65;},p=>{p.regen*=1.8;p.livingBastion=true;}),
 stat("sonar","♫","Chorus Sonar","Attract nearby DNA","Singularity Sonar","Much stronger, wider attraction",p=>{p.lure++;}),
 stat("gut","◉","Hollow Gut","+12% base kill DNA per level","Infinite Gut","Another +30% kill DNA",p=>{const n=mutationLevel(p,"gut");p.killNutrition=(p.killNutrition||1)*(1+.12*(n+1))/(1+.12*n);},p=>{p.killNutrition*=1.3;}),
 stat("scent","✧","Predator Scent","+0.2 average DNA drops per kill per level","Apex Scent","One additional DNA drop per kill",p=>{p.extraDrops=(mutationLevel(p,"scent")+1)*.2;},p=>{p.extraDrops=(p.extraDrops||0)+1;}),
 stat("maw","◌","Wide Maw","+12% feeding reach","Devouring Maw","More reach and +50% direct prey DNA",p=>{p.mawMul*=1.12;},p=>{p.mawMul*=1.35;}),
 stat("gills","≈","Pressure Gills","Reduce pressure damage","Abyssal Gills","Ignore pressure bonus contact damage",p=>{p.gills=Math.min(.6,(p.gills||0)+.06);},p=>{p.gills=1;}),
 stat("choir","♪","Blood Choir","Kills empower attacks","Eternal Choir","12-second double damage surge",p=>{p.choir=Math.min(5,(p.choir||0)+.5);}),
 stat("ghost","◇","Ghost Veil","Enemies detect you later","Phase Veil","Periodically evade an incoming hit",p=>{p.stealth++;}),
 stat("adhesion","◍","Adhesion Pads","Slow nearby hostiles","Gravitic Adhesion","Wider 75% slowing field",p=>{p.adhesion=Math.min(.55,(p.adhesion||0)+.055);},p=>{p.adhesion=.75;}),
 stat("beatfiber","♫","Rhythmic Fibers","+5% damage at the peak of the kick","Pulse Incarnate","Double kick damage bonus"),
 stat("motionfiber","≋","Kinetic Cells","+3% damage at full swim speed","Momentum Core","Double moving damage bonus"),
 stat("recovery","◇","Recovery Sheath","+0.05 s hit invulnerability","Resilient Sheath","+0.35 s additional invulnerability",p=>{p.hitGuard=(p.hitGuard||0)+.05;},p=>{p.hitGuard+=.35;}),
 stat("nutrition","✧","Nutrient Veins","+5% base DNA per level from every source","Nutrient Singularity","Another +20% DNA",p=>{const n=mutationLevel(p,"nutrition");p.dnaYield=(p.dnaYield||1)*(1+.05*(n+1))/(1+.05*n);},p=>{p.dnaYield*=1.2;}),
 stat("renewal","✚","Renewal Tissue","Heal 0.6 HP per enemy kill","Rebirth Tissue","Double kill healing",p=>{p.killHeal=(p.killHeal||0)+.6;},p=>{p.killHeal*=2;}),
 stat("criticalcore","✴","Critical Core","+0.1 critical damage multiplier","Fracture Core","+1 critical damage multiplier"),
 stat("kickguard","⬡","Kick Membrane","Up to 3% less damage per level on the kick","Downbeat Bastion","Double kick protection, capped at 60%"),
 stat("offbeat","♫","Offbeat Synapses","+4% attack speed per level around the offbeat","Syncopated Current","Double offbeat attack-speed bonus"),
 stat("downcrit","✴","Downbeat Precision","+3% critical chance per level on the first beat of a measure","Measure Breaker","Double downbeat critical bonus"),
 stat("melodyyield","♪","Melodic Metabolism","+2% DNA per level at a 5-note combo (scales up to 10 notes)","Endless Motif","Double combo DNA bonus"),
 stat("backbeatheal","♥","Backbeat Heart","Restore 0.15 HP per level on beats 2 and 4","Living Backbeat","Double backbeat healing"),
 stat("harmonicreach","◎","Harmonic Aperture","+4% reach per level near the offbeat","Open Harmonics","Double offbeat reach bonus")
];
// Instrument runs and practice use non-duplicating passive adaptations.
const COMPONENT_ONLY=new Set(["venom","frost","resonance","vampire","piercing","force"]);
export function passivesFor(p){if(!p.sequence)return MUTATIONS;return MUTATIONS.filter(m=>!COMPONENT_ONLY.has(m.id)).map(m=>m.id==="over"?{...m,name:"Pressure Conduits",desc:"+18% sound-wave travel speed per level",superName:"Supersonic Conduits",superDesc:"Sound-wave travel speed ×1.5"}:m.id==="offbeat"?{...m,name:"Offbeat Amplifier",desc:"+4% damage per level on offbeat eighth notes",superName:"Syncopated Current",superDesc:"Double offbeat damage bonus"}:m.id==="multi"?{...m,desc:"Every two levels add an emitter; total attack damage scales with the square root of emitter count",superDesc:"Nine emitters; all attacks deal 3× total damage"}:m);}
export const SUPER_MUTATIONS=Object.fromEntries(MUTATIONS.map(m=>[m.id,[m.superName,m.superDesc,m.superApply]]));
export const mutationLevel=(p,id)=>p.muts.filter(m=>m.id===id&&!m.super).length;
const mastery=(p,id)=>p.muts.some(m=>m.id===id&&m.super);
export function musicAdaptations(p,rhythm={},combo=0){
 const n=id=>mutationLevel(p,id)*(mastery(p,id)?2:1),valid=rhythm.valid===true,pulse=valid?Math.max(0,Math.min(1,rhythm.pulse||0)):0,off=valid?Math.max(0,1-Math.abs((rhythm.phase||0)-.5)*4):0,down=valid&&rhythm.beat===0?pulse:0;
 return {guard:Math.min(.60,.03*n('kickguard')*pulse*(p.kickGuardMul||1)),speed:1+.04*n('offbeat')*off*(p.offbeatMul||1),crit:.03*n('downcrit')*down*(p.downCritMul||1),dna:1+.02*n('melodyyield')*Math.min(2,Math.max(0,combo)/5)*(combo>=5?1:0)*(p.melodyMul||1),heal:.15*n('backbeatheal')*(p.backbeatMul||1),reach:1+.04*n('harmonicreach')*off*(p.harmonicMul||1)};
}
export function weaponStats(p){
 const n=id=>mutationLevel(p,id),s=id=>mastery(p,id);
 const w=p.weaponId==="vox"?VOX_WEAPON:p.weaponId==="cornu"?CORNU_WEAPON:p.weaponId==="arco"?ARCO_WEAPON:WEAPONS.find(w=>w.id===p.weaponId)||WEAPONS[0];
 const legacyRate=(1+.18*n("over"))*(s("over")?1.5:1)/(p.coolMul||1),effectRate=p.sequence?1:legacyRate;
 const propagation=p.sequence?(1+.18*n("over"))*(s("over")?1.5:1)*(p.waveSpeed||1):1,offbeatPower=p.sequence?.04*n("offbeat")*(s("offbeat")?2:1)*(p.offbeatMul||1):0;
 return {w,effectRate,propagation,offbeatPower,damage:w.damage*(1+.32*n("damage"))*(s("damage")?1.65:1)*(p.weaponDamage||1),
 interval:w.id==="resonator"?w.interval:Math.max(.075,w.interval/effectRate),
 reach:w.range*(1+.10*n("reach"))*(s("reach")?1.5:1)*(p.weaponReach||1),
 count:crownCount(p),
 crit:.05*n("crit"),critMul:(s("crit")?3:2)+.1*n("criticalcore")+(s("criticalcore")?1:0),
 poison:n("venom")*.035*(s("venom")?2:1)*(p.poisonMul||1),slow:Math.min(.75,n("frost")*.055+(s("frost")?.2:0)),
 resonance:n("resonance")*.045*(s("resonance")?2:1)*(p.resonanceMul||1),
 drain:n("vampire")*.007*(s("vampire")?2:1),pierce:s("piercing")?99:Math.floor(n("piercing")/2),
 bypass:s("piercing")?1:Math.min(.65,n("piercing")*.065),force:100*(1+.22*n("force"))*(s("force")?3:1)};
}
export function mutationOffer(p,rng=Math.random,profile=null){
 const pool=passivesFor(p).filter(m=>availableContent(m.id,profile)&&!mastery(p,m.id)).map(m=>{
 const level=mutationLevel(p,m.id);return level===10?{...m,name:m.superName,desc:m.superDesc,apply:m.superApply,super:true,level:10}:{...m,level:level+1};});
 for(let j=pool.length-1;j>0;j--){const k=Math.floor(rng()*(j+1));[pool[j],pool[k]]=[pool[k],pool[j]];}
 const picks=pool.slice(0,p.sequence?2:3),owned=pool.filter(m=>mutationLevel(p,m.id)>0).sort((a,b)=>mutationLevel(p,b.id)-mutationLevel(p,a.id));
 if(owned.length&&!picks.includes(owned[0]))picks[Math.max(0,picks.length-1)]=owned[0];
 // Instrument runs always reserve the first card for an unlocked attack
 // component. Remaining cards are distinct eligible passive adaptations.
 // Once passives are exhausted, show fewer cards instead of invalid choices.
 if(p.sequence){
 const options=COMPONENTS.filter(c=>availableContent(c.id,profile)),w=options[Math.floor(rng()*options.length)];if(w)picks.unshift({...w,component:true,desc:w.desc+" · Place on a note or fuse into an existing component"});
 }else if(!p.sequence&&!["polyrhythm","arco"].includes(p.weaponId)&&((p.nodes+1)%5===0||rng()<.16||!picks.length)){
 const held=p.weaponSlots||[p.weaponId],options=availableWeapons(profile).filter(w=>!held.includes(w.id)),unseen=options.filter(w=>!(p.weaponHistory||[]).includes(w.id)),eligible=unseen.length?unseen:options,w=eligible[Math.floor(rng()*eligible.length)];
 if(w){const offer={...w,weapon:true,desc:"Acquire weapon · "+w.desc+" · All mutations retained"};
 if(picks.length<3)picks.push(offer);else picks[picks.findIndex(m=>m!==owned[0])]=offer;}
 }return picks;
}
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };

// A circular arena, with radial collision and tangential sliding.
export function arenaPoint(world,x,y,margin=0){
 const c=world*.5,R=Math.max(0,c-margin),dx=x-c,dy=y-c,d=Math.hypot(dx,dy);
 return d<=R||d===0?{x,y}:{x:c+dx*R/d,y:c+dy*R/d};
}
export function arenaContains(world,x,y,margin=0){return Math.hypot(x-world*.5,y-world*.5)<=Math.max(0,world*.5-margin)+1e-7;}
export function constrainArena(world,e,margin=0,bounce=0){
 const q=arenaPoint(world,e.x,e.y,margin),dx=e.x-q.x,dy=e.y-q.y,d=Math.hypot(dx,dy);
 if(d<1e-8)return false;
 e.x=q.x;e.y=q.y;const nx=dx/d,ny=dy/d,normal=(e.vx||0)*nx+(e.vy||0)*ny;
 if(normal>0){e.vx=(e.vx||0)-(1+bounce)*normal*nx;e.vy=(e.vy||0)-(1+bounce)*normal*ny;}return true;
}
function randomArenaPoint(world,margin=0){const a=Math.random()*TAU,r=Math.sqrt(Math.random())*Math.max(0,world*.5-margin);return {x:world*.5+Math.cos(a)*r,y:world*.5+Math.sin(a)*r};}
export function massToR(mass) { return Math.min(48,10 + Math.sqrt(Math.max(1, mass)) * 1.8); }
export const playerRadius=mass=>17+9*(1-Math.exp(-Math.max(0,mass-28)/90));
export const guardianRadius=zone=>82+zone*4;
// Fixed depth curve: don't punish a player for acquiring powerful mutations.
export const guardianHP=zone=>[2400,6000,12000,23000,40000,68000,110000,175000][zone];
export const ambientFoodTarget=zone=>Math.round((88+zone*12)*[1,.8,.65,.5,.35,.2,.1,0][zone]);
export function mutationInventory(muts){
 const byId=new Map();for(const m of muts){const entry=byId.get(m.id)||{id:m.id,name:m.name,glyph:m.glyph,desc:m.desc,level:0,super:false};if(m.super){entry.super=true;entry.name=m.name;entry.desc=m.desc;}else entry.level=Math.min(10,entry.level+1);byId.set(m.id,entry);}return [...byId.values()];
}
export const BOSS_SPECIALS=[
 ["Feeding Frenzy","Sidestep the lunge, then strike while it recovers."],
 ["Shadow Ambush","Leave the marked ambush circle before the guardian strikes."],
 ["Brood Symbiosis","Kill the glowing brood before they restore the guardian."],
 ["Crushing Tide","Escape the marked crushing zone before it collapses."],
 ["Resonance Lattice","Swim between the marked rays before they fire."],
 ["Thermal Eruption","Leave the glowing vent circles before they erupt."],
 ["Crystal Shell","Attack the shell to shatter it, or wait for it to fade."],
 ["Extinction Pulse","Enter the green refuge before the pulse."]
];
const BOSS_KITS=[
 ["charge","fan","ring"],["fan","charge","summon"],["ring","spiral","summon"],["charge","spiral","pull"],["ring","fan","pull"],["spiral","ring","charge"],["fan","spiral","summon"],["pull","summon","spiral","charge","ring"]
];
// Pressure deliberately accelerates near the end of a depth rather than linearly.
export const NG_PLUS_MAX=6;
export function ngPlusTier(cycle){return Math.min(NG_PLUS_MAX,Math.max(0,Math.floor(Number(cycle)||0)));}
export function depthDnaMultiplier(cycle,zone,entryNodes){
 const tier=ngPlusTier(cycle),z=Math.max(0,Math.min(7,Math.floor(Number(zone)||0))),n=Math.max(0,Math.floor(Number(entryNodes)||0));
 if(!tier&&!z)return 1;
 const total=Array.from({length:ROW_SIZE},(_,i)=>dnaCost({nodes:n+i})).reduce((a,b)=>a+b,0);
 return total/(16.2*(1+z*.30)*(1+z*.55)*(12+2*tier)*(1+.4*tier));
}
export function surplusDnaCost(nodes,entryNodes,free=ROW_SIZE){
 const extra=Math.max(0,nodes-entryNodes-free);return dnaCost({nodes})*(1+2*extra*extra);
}
export function ngPlusProfile(cycle,zone=0,entryNodes=null){
 const tier=ngPlusTier(cycle),z=Math.max(0,Math.min(7,Math.floor(Number(zone)||0)));
 return {tier,health:Math.pow(1.4,tier),damage:Math.pow(1.25,tier),dna:depthDnaMultiplier(tier,z,entryNodes??(32*tier+4*z))};
}
// Guardians need a steeper curve than ordinary enemies once mutations compound.
export const guardianNgHealth=cycle=>Math.pow(2.25,ngPlusTier(cycle));
export function migrateBalanceStats(p){
 const n=k=>mutationLevel(p,k),m=k=>mastery(p,k),forms=formLevels(p),has=k=>p.synergies?.includes(k);
 p.killNutrition=(1+.12*n("gut"))*(m("gut")?1.3:1)*(has("Feast Cycle")?1.15:1);
 p.dnaYield=(1+.05*n("nutrition"))*(m("nutrition")?1.2:1);
 p.extraDrops=.2*n("scent")+(m("scent")?1:0);
 p.gills=m("gills")?1:.06*n("gills");p.adhesion=m("adhesion")?.75:.055*n("adhesion");p.choir=.5*n("choir");
 // Remove just the legacy form factor, preserving every other acquired bonus.
 const ratio=(id,old,amount)=>formMultiplier(forms[id],amount)/Math.pow(old,forms[id]);
 p.speedMul=(p.speedMul||1)*ratio("serpentine",1.18,.18);
 p.damageTaken=(p.damageTaken||1)/(formMultiplier(forms.carapace,.25)*Math.pow(.8,forms.carapace));
 p.weaponReach=(p.weaponReach||1)*ratio("medusoid",1.22,.22);
 p.lureRange=(p.lureRange||1)*ratio("medusoid",1.1,.10);
 p.weaponDamage=(p.weaponDamage||1)*ratio("raptorial",1.2,.20);
 if(p.sequence)p.waveSpeed=(p.waveSpeed||1)*ratio("colonial",1.18,.18);
 else p.coolMul=(p.coolMul||1)/(formMultiplier(forms.colonial,1/.82-1)*Math.pow(.82,forms.colonial));
 return p;
}
export function expeditionPressure(cycle,elapsed,grace=60,tick=50,max=6){
 const start=Math.min(max,ngPlusTier(cycle));return Math.min(max,start+Math.floor(Math.max(0,elapsed-grace)/tick));
}
export function membraneDeadline(cycle,grace=60,tick=50,max=6){
 const start=Math.min(max,ngPlusTier(cycle));return start===max?15:grace+(max-start)*tick+15;
}
export function pressureProfile(level,zone){
 const i=clamp(level,0,6),z=Math.max(0,zone);
 return {
  cap:[18,24,32,46,65,95,132][i]+z*5,
  interval:Math.max(.24,[3.4,2.9,2.3,1.7,1.1,.55,.28][i]-z*.08),
  localTarget:[6,8,10,14,19,27,40][i]+Math.floor(z*.7),
  frenzy:[1,1.05,1.12,1.23,1.42,1.78,2.25][i]+z*.035,
  damage:[0,1,2,4,7,13,22][i],
  massScale:[1,1.03,1.07,1.14,1.25,1.48,1.8][i]
 };
}
export function difficultyPressure(level,zone,hard=false){const p=pressureProfile(level,zone);return hard?{...p,cap:Math.ceil(p.cap*1.25),localTarget:Math.ceil(p.localTarget*1.25),interval:p.interval*.78}:p;}
export function sonarProfile(p){
 const level=Math.min(10,Math.max(0,p.lure||0));
 if(p.muts&&mastery(p,'sonar'))return {range:300,speed:110};
 const synergy=1+.15*(1-1/Math.max(1,p.lureRange||1));
 return {range:level?(88+12*level)*synergy:0,speed:level?18+6*level:0};
}

export class Game {
  constructor(canvas, music, ui, meta=null) {
    this.meta=meta;this.runSuperDNA=0;this.labyrinthEligible=false;this.runRecord={peakPressure:0,maxPressureSeconds:0,startedAtZero:true};this.nextMutationAt=0;
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.music = music;
    this.ui = ui; // {hud, toast, evolve, over, win}
    this.running = false;
    this.paused = false;
    this.time = 0;
    this.zone = 0;
    this.score = 0;
    this.eatenMass = 0;
    this.combo = 0;
    this.comboT = 0;
    this.maxCombo = 0;
    this.beatPulse = 0;this.motionScale=1;this.motionTime=0;
    this.over = false;
    this.won = false;
    this.ascendT = 0;

    this.pointer = { x: innerWidth / 2, y: innerHeight / 2, down: false };this.moveVector=null;this.aim={x:1,y:0,active:false};
    this.keys = {};
    this.cam = { x: 0, y: 0, zoom: 1 };

    this.player = null;
    this.foods = []; this.critters = []; this.particles = [];
    this.floaters = []; this.motes = []; this.gates = [];
    this.shots = []; this.rings = []; this.beams = [];this.swings=[];this.hazards=[];
    this.world = 2800;
    this.evolveAt = []; // DNA replaces mass thresholds
    this.apexMass = 800;
    this.pendingEvolve = false;
    // depth pressure: lingering draws teeth. Diving resets the clock.
    this.depthTime = 0;
    this.pressure = 0;
    this.pressGraceSec = 60;
    this.pressTickSec = 50;
    this.maxPressure = 6;
    this._trickleT = 0;
    this._apexToast = false;
    this._smallToastCd = 0;
  }

  setVisualTheme(theme){
    const id=theme?.visual||"original";if(!this.visualMorph||!this.running)this.visualMorph=newThemeMorph(id);
    else requestThemeMorph(this.visualMorph,id);
    this.theme=theme;
  }
  _visualLayers(){return themeLayers(this.visualMorph,this.theme?.visual||"original");}
  resize() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(innerWidth * dpr);
    this.canvas.height = Math.floor(innerHeight * dpr);
    this.dpr = dpr;
  }

  start(zone = 0, tutorial=false, initialWeapon=null, hard=false, debug=false, nursery=false, transit=null, freshSequence=false) {
    this.deathTransition=null;this.hatch=null;this.channelTravel=null;this.dnaEntryNodes=null;this.dnaBudgetKind=null;this.ngPlus=0;this.nursery=!!nursery;this.expeditionReturn=null;this.formCredits=0;this.secretCredits={};this.nurseryEditing=false;this.nurseryResidents={};this.sanctuaryActive=null;this.sanctuaryLights={};
    this.visualMorph=newThemeMorph(this.theme?.visual||"original");this.ecosystemAtmosphere=true;this.descent=null;this.mawRupture=null;this.breach=null;this.debug=null;
    this.instrumentRun=!!tutorial||["cornu","arco","polyrhythm","vox"].includes(initialWeapon);const instrument=this.instrumentRun&&instrumentUnlocked(initialWeapon,this.meta?.profile)?initialWeapon:"cornu";this.hard=!!(!this.instrumentRun&&!tutorial&&hard&&hardModeUnlocked(this.meta?.profile));this.mode=this.instrumentRun?instrument:this.hard?(hard==="arco"?"arco":"polyrhythm"):"normal";this.arco=newArcoState();this.arcoRenderFaults=new Set();this.arcoLastError=null;this.ui.runtimeError?.(null);this.music.stopArcoVoice?.(true);this.pressGraceSec=this.hard?35:60;this.pressTickSec=this.hard?32:50;this.music.hardMode=this.hard;this.music.setPolyrhythmMode?.(this.mode==="polyrhythm");this.poly=newPolyState();
    this.tutorial=null;this.labyrinth=null;this.postAscension=false;this.runSuperDNA=0;this.runRecord={peakPressure:0,maxPressureSeconds:0,startedAtZero:zone===0&&!tutorial};this.nextMutationAt=0;this.pendingSecret=false;this.bankedMutationCount=0;this.bankedMutationChoices=null;this.bankedMutationOpen=false;this.labyrinthEligible=!tutorial&&(this.hard||!!this.meta?.profile.wins);this.resize();
    this.zone = zone;
    this.pendingEvolve = false; this.pendingChoices = null; this.shots = []; this.rings = []; this.beams = [];
    this.score = 0; this.eatenMass = 0;
    this.combo = 0; this.maxCombo = 0;
    this.over = false; this.won = false; this.ascendT = 0;this.endingShown=false;
    this.time = 0;this.motionTime=0;this.motionScale=1;this.beatPulse=0;
    this.depthTime = 0; this.pressure = 0; this._trickleT = 0;
    this._apexToast = false; this._smallToastCd = 0;
    this.world = this.nursery?NURSERY_WORLD:2600 + zone * 350;
    this.player = {
      kind: "player", x: this.world / 2, y: this.world / 2, vx: 0, vy: 0,
      mass: 28, r: playerRadius(28), face: 0, trail: [],
      dashT: 0, dashCd: 0, iframes: 0, hp: 100, maxHp: 100, shieldT: 0, shieldCd: 0,
      speedMul: 1, mawMul: 1, dashCdMul: 1, spines: 0, lure: 0, stealth: 0,
      stage: 1, dnaXP: 0, nodes: 0, form: "Primitive", forms: [], synergies: [], muts: [], wob: Math.random() * 10,
      dashing: 0,
      arsenal: {}, coolMul: 1, weaponId:this.instrumentRun||this.hard?this.mode:startingWeapon(this.meta?.profile,initialWeapon,Math.random,tutorial), weaponCd:0, aimFace:0, attackT:0,
    };
    if(this.instrumentRun){initializeSequence(this.player,this.meta?.profile,this.music.theme?.id||this.theme?.id||"original");this.player.componentHistory=[];this.cornuLastGrid=null;if(this.mode==="vox")this.player.vox=newVoxState();}
    this.player.weaponSlots=[this.player.weaponId];this.player.weaponHistory=[this.player.weaponId];
    initWeaponVisual(this.player,true);this.releaseSteering(true);this.releaseAim();
    this._syncR(this.player);resetBodyRig(this.player);if(this.player.vox)resetVoxTail(this.player);
    this.cam.x = this.player.x; this.cam.y = this.player.y;
    this._buildWorld();
    if(this.nursery){this._setupNursery(transit);if(!freshSequence)this.ui.loadNurseryDraft?.(this.player);}else if(tutorial)this._startTutorial();
    if(this.nursery){this.music.setPolyrhythmMode?.(false);this.music.setMenu();}else this.music.setZone(zone);this.music.setPressure(0);this.music.setBoss(false);
    this.running = true; this.paused = false;
    this._runId = (this._runId || 0) + 1;
    const myRun = this._runId;
    this.loopT = performance.now();
    const tick = (t) => { if (myRun === this._runId) this._frame(t); };
    requestAnimationFrame(tick);
  }

  _setupNursery(transit=null){
    const p=this.player;
    this.foods=[];this.critters=[];this.gates=[{...NURSERY_VORTEX}];this.enemyShots=[];this.particles=[];this.floaters=[];this.shots=[];this.rings=[];this.beams=[];this.swings=[];this.hazards=[];this.boss=null;
    Object.assign(p,NURSERY_START,{vx:0,vy:0,trail:[]});resetBodyRig(p);if(p.vox)resetVoxTail(p);
    this.habitat=this.habitat.filter(q=>!SANCTUARY_ROOMS.some(r=>sanctuaryRoomContains(r,q.x,q.y,q.s+35))&&!this.gates.some(r=>Math.hypot(q.x-r.x,q.y-r.y)<r.r*2+q.s));this.motes=this.motes.slice(0,100);
    this.cam.x=p.x;this.cam.y=p.y;this.cam.zoom=.94;this.descent=transit;
    this._refreshNurseryResidents();if(transit)this.cam.zoom=descentVisual(transit).zoom;
  }
  _refreshNurseryResidents(){
    for(const r of NURSERY_RESIDENTS){if(!instrumentUnlocked(r.id,this.meta?.profile)||this.nurseryResidents[r.id])continue;
      const p={kind:"player",...residentIdlePose(r,this.motionTime),mass:28,r:playerRadius(28),hp:100,maxHp:100,dnaXP:0,nodes:0,stage:1,muts:[],forms:[],synergies:[],trail:[],iframes:0,wob:r.hue,weaponId:r.id,vox:r.id==="vox"?newVoxState():null};
      p.aimFace=p.face;initializeSequence(p,this.meta?.profile,this.theme?.id||"original");
      initWeaponVisual(p,true);resetBodyRig(p);if(p.vox)resetVoxTail(p);this.nurseryResidents[r.id]=p;
    }this.nurseryArco=newArcoState();
  }
  _advanceNurseryResidents(dt){
    for(const r of NURSERY_RESIDENTS){const p=this.nurseryResidents?.[r.id];if(!p)continue;Object.assign(p,residentIdlePose(r,this.motionTime));p.aimFace=p.face;advanceBodyRig(p,dt);advanceWeaponVisual(p,dt);if(p.vox){advanceVoxTail(p,dt);advanceVoxFins(p,dt);}}
  }
  nurseryTouch(sx,sy){
    if(!this.nursery||this.channelTravel||this.hatch||this.descent||this.paused||this.nurseryEditing)return false;const q=this._screenToWorld(sx,sy),room=activeSanctuaryRoom(this.player,this.sanctuaryActive);if(this.ui.sanctuaryModel&&room&&room.id!=="organisms"){const item=chamberHit(this.ui.sanctuaryModel(room),q.x,q.y);if(!item)return false;this.releaseSteering(true);this.releaseAim();this.ui.sanctuaryInteract?.(item,q);return true;}const a=nurseryAction(this.player,q.x,q.y,id=>instrumentUnlocked(id,this.meta?.profile),sequenceCapacity(this.meta?.profile),this.sanctuaryActive,id=>apexUnlocked(id,this.meta?.profile));if(!a)return false;
    this.releaseSteering(true);this.releaseAim();
    if(a.kind==="apex"){if(this.meta?.toggleApex?.(a.id)){this.arcoRenderFaults?.delete("player-apex:"+a.id);this.arcoRenderFaults?.delete("resident-apex:"+a.id);this.ui.metaChanged?.();}return true;}
    if(a.kind==="instrument"){if(this.expeditionReturn)return true;this.ui.saveNurseryDraft?.(this.player);if(this._selectNurseryInstrument(a.id))this.ui.nurserySelected?.(a.id);}
    else if(a.kind==="theme"){this.ui.saveNurseryDraft?.(this.player);this.ui.nurseryTheme?.(a.id);}
    else if(a.kind==="sequence")this.ui.nurserySequence?.(a.index);
    else this.ui.sanctuaryControl?.(a.id);
    return true;
  }
  _selectNurseryInstrument(id){
    if(!this.nursery||this.hatch||this.expeditionReturn||!instrumentUnlocked(id,this.meta?.profile)||this.descent)return false;
    const p=this.player;this.releaseAim();this.releaseArcoStrings();this.music.stopArcoVoice?.(true);this.music.stopPolyTurrets?.();
    this.arco=newArcoState();this.poly=newPolyState();this.cornuLastGrid=null;
    Object.assign(p,{weaponId:id,weaponSlots:[id],weaponHistory:[id],weaponCd:0,attackT:0,trail:[],vox:id==="vox"?newVoxState():null});this.mode=id;
    initializeSequence(p,this.meta?.profile,this.theme?.id||"original");this.ui.loadNurseryDraft?.(p);
    initWeaponVisual(p,true);resetBodyRig(p);if(p.vox)resetVoxTail(p);this.music.setPolyrhythmMode?.(false);return true;
  }
  nurseryChangeTheme(id){
    if(!this.nursery||!this.player||this.player.sequenceTheme===id)return;
    if(this.expeditionReturn){this.player.sequenceTheme=id;return;}initializeSequence(this.player,this.meta?.profile,id);this.ui.loadNurseryDraft?.(this.player);
  }
  _nurseryTick(dt){
    if(this.hatch){this._advanceHatchery(dt);return;}
    this.motionTime+=dt;this._advanceNurseryResidents(dt);for(const q of this.particles){q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=Math.exp(-dt*2);q.vy*=Math.exp(-dt*2);}this.particles=this.particles.filter(q=>q.life>0);
    if(!this.nurseryEditing)this._movePlayer(dt);const p=this.player;
    if(this.nurseryEditing)return;
    const previous=this.sanctuaryActive;this.sanctuaryActive=activeSanctuaryRoom(p,previous)?.id||null;if(previous!==this.sanctuaryActive)this.ui.sanctuaryRoomChanged?.(this.sanctuaryActive,previous);
    for(const r of SANCTUARY_ROOMS){const v=this.sanctuaryLights[r.id]||0;this.sanctuaryLights[r.id]=v+((r.id===this.sanctuaryActive?1:0)-v)*(1-Math.exp(-dt*4));}
    if(this.expeditionReturn?.maze){if(channelContact(SURFACE_CHANNEL,p))this._beginLabyrinthChannel(SURFACE_CHANNEL,false);return;}
    const gate=this.gates[0];if(gate&&vortexPull(gate,p,dt,this.time,true)){this.beginNurseryDescent();return;}
  }
  beginNurseryDescent(){
    if(!this.nursery||this.channelTravel||this.expeditionReturn?.maze||this.hatch||this.descent||this.nurseryEditing)return false;
    this.ui.saveNurseryDraft?.(this.player);this.ui.sanctuaryCheckpoint?.();this.descent=newDescent(this.gates[0],this.player,this.cam);this.descent.fromZone=this.expeditionReturn?Math.max(0,this.expeditionReturn.nextZone-1):0;this.descent.fromNursery=true;this.descent.resumeZone=this.expeditionReturn?.nextZone;this.releaseSteering(true);this.releaseAim();this.releaseArcoStrings();this.music.chime("dive");this.ui.nurseryDepart?.();return true;
  }
  _returnExpeditionToSanctuary(transit){
    const final=this.zone===ZONE_SCORES.length-1;this.expeditionReturn={nextZone:final?this.zone:this.zone+1,final};this.won=false;this.endingShown=false;this.postAscension=false;this.nursery=true;this.nurseryEditing=false;this.sanctuaryActive=null;this.sanctuaryLights={};this.nurseryResidents={};this.zone=0;this.world=NURSERY_WORLD;this.depthTime=0;this.pressure=0;this.combo=0;
    this.player.hp=this.player.maxHp;this.player.iframes=0;this._buildWorld();this._setupNursery(transit);this._configureExpeditionGate();
    this.music.setPolyrhythmMode?.(false);this.music.setMenu();this.music.setPressure(0);this.music.setBoss(false);this.ui.nurseryArrived?.();
  }
  returnCompletedLabyrinth(){
    if(!this.labyrinth?.finished||!this.labyrinth.bossDefeated||!this.won||!this.sanctuaryEconomy())return false;
    this.labyrinth=null;this.ngPlus=ngPlusTier((this.ngPlus||0)+1);this.shots=[];this.rings=[];this.beams=[];this._returnExpeditionToSanctuary(null);this.expeditionReturn={nextZone:0,final:false};this.labyrinthEligible=true;this.runRecord={peakPressure:0,maxPressureSeconds:0,startedAtZero:true};this._configureExpeditionGate();this.ui.sanctuaryCheckpoint?.();return true;
  }
  _configureExpeditionGate(){if(!this.expeditionReturn)return;if(this.expeditionReturn.maze){this.gates=[];return;}if(this.gates[0])this.gates[0].resumeLabel=this.expeditionReturn.final?"RETURN TO MAW":(this.ngPlus&&this.expeditionReturn.nextZone===0?"NG+ "+this.ngPlus+" · DEPTH 1":"DEPTH "+(this.expeditionReturn.nextZone+1));}
  restoreSanctuaryExpedition(v){
    if(!this.nursery||!v||!instrumentUnlocked(v.weaponId,this.meta?.profile)||!restoreExpeditionPlayer(this.player,v,this.meta?.profile,passivesFor(this.player)))return false;
    const p=this.player;if((v.balanceRevision||0)<1)migrateBalanceStats(p);p.form=formSummary(p);this.bankedMutationCount=v.credits;this.formCredits=v.formCredits;this.secretCredits={...v.secretCredits};this.runSuperDNA=v.runSuperDNA;this.ngPlus=ngPlusTier(v.ngPlus);this.runRecord={...v.runRecord};this.eatenMass=v.eatenMass;this.maxCombo=v.maxCombo;this.time=v.time;this.labyrinthEligible=!!v.labyrinthEligible;this.expeditionReturn={nextZone:v.nextZone,final:v.final,...(v.maze?{maze:v.maze}:{})};
    p.r=playerRadius(p.mass);p.hp=p.maxHp;initWeaponVisual(p,true);resetBodyRig(p);if(p.vox)resetVoxTail(p);this.nurseryResidents={};this._refreshNurseryResidents();this._configureExpeditionGate();return true;
  }
  _beginLabyrinthChannel(mouth,toSurface){
    if(this.channelTravel||this.descent||this.hatch||this.over||this.won||!this.sanctuaryEconomy())return false;
    if(toSurface){if(!this.labyrinth||this.labyrinth.bossDefeated||!mazeChannels(this.labyrinth).some(q=>q.id===mouth.id))return false;}
    else if(!this.nursery||!this.expeditionReturn?.maze)return false;
    if(!toSurface)this.ui.sanctuaryCheckpoint?.();
    this.channelTravel=newChannelTravel(mouth,toSurface,this.player);this.releaseSteering(true);this.releaseAim();this.releaseArcoStrings();this.music.stopSequencePreview?.();this.music.setBossTell?.(0);this.ui.nurseryDepart?.();return true;
  }
  _advanceLabyrinthChannel(dt){
    const q=this.channelTravel,p=this.player;if(!q)return;this.motionTime+=dt;q.age=Math.min(q.duration,q.age+dt);const v=channelProgress(q);
    if(!q.swapped){const u=Math.min(1,v.u/.5);p.x=q.fromX+(q.source.wallX+q.source.nx*60-q.fromX)*u;p.y=q.fromY+(q.source.wallY+q.source.ny*60-q.fromY)*u;p.face=Math.atan2(q.source.ny,q.source.nx);}
    if(v.swap){q.swapped=true;
      if(q.toSurface){
        const maze=captureMaze(this.labyrinth,this.critters,this.foods,q.source.id);maze.dnaEntryNodes=this.dnaEntryNodes??this._totalDnaNodes();
        this.labyrinth=null;this._returnExpeditionToSanctuary(null);this.expeditionReturn.maze=maze;this._configureExpeditionGate();q.destination=SURFACE_CHANNEL;
      }else{
        const saved=this.expeditionReturn.maze;this.expeditionReturn=null;this.nursery=false;this.nurseryEditing=false;this.nurseryResidents={};this.sanctuaryActive=null;this.zone=7;this.world=MAZE_WORLD;this.won=false;this.endingShown=false;this.postAscension=false;this.breach=null;this.mawRupture=null;this.pressure=0;this.depthTime=0;
        this.labyrinth=generateContinuousMaze(saved.seed);restoreMazeProgress(this.labyrinth,saved);this._initializeMaze(saved.dnaEntryNodes??null);this.critters=restoreMazeInhabitants(this.labyrinth,this.critters,saved);this.foods=saved.foods.map(f=>({...f,kind:"food",...this._point(f.x,f.y,Math.max(4,f.r))}));q.destination=mazeChannels(this.labyrinth).find(m=>m.id===saved.channelId);this.music.setPolyrhythmMode?.(p.weaponId==="polyrhythm");this.music.setLabyrinth?.(0,1);this.ui.nurseryEnteredDepth?.();
      }
      p.trail=[];p.vx=p.vy=0;resetBodyRig(p);if(p.vox)resetVoxTail(p);
    }
    if(q.swapped){const m=q.destination,u=Math.max(0,(v.u-.5)*2),offset=-60+240*u;Object.assign(p,channelInside(m,offset),{vx:0,vy:0,face:Math.atan2(-m.ny,-m.nx)});}
    advanceBodyRig(p,dt);if(p.vox){advanceVoxTail(p,dt);advanceVoxFins(p,dt);}
    this.cam.x=p.x;this.cam.y=p.y;
    if(v.done){this.channelTravel=null;this.releaseSteering(true);p.iframes=Math.max(p.iframes||0,1.3);this.cam.zoom=this.nursery?.94:1.05;if(this.nursery){this.ui.nurseryArrived?.();this.ui.sanctuaryCheckpoint?.();}else{exploreMaze(this.labyrinth,p);this.ui.hud(this._hudState());}}
  }
  _commitNurseryDescent(){
    const resume=this.expeditionReturn;this.expeditionReturn=null;
    this.nursery=false;this.nurseryEditing=false;this.nurseryResidents={};this.zone=resume?resume.nextZone:0;this.world=2600+this.zone*350;if(!resume||resume.nextZone===0){if(!this.ngPlus)this.time=0;this.runRecord={peakPressure:0,maxPressureSeconds:0,startedAtZero:true};}this.depthTime=0;this.pressure=ngPlusTier(this.ngPlus);
    const p=this.player;p.x=p.y=this.world/2;p.vx=p.vy=0;p.trail=[];p.iframes=1.3;if(resume&&resume.nextZone>0&&!resume.final){p.mass+=5;this._syncR(p);}this._buildWorld();resetBodyRig(p);if(p.vox)resetVoxTail(p);this.cam.x=p.x;this.cam.y=p.y;
    if(resume?.final){this.won=true;this.endingShown=true;this.postAscension=true;this.bossesDefeated=1;this.formRewardClaimed=true;this.critters=[];this.foods=[];this.gates=[{...deathWhirlpool(p,this.time-2),r:125,ascending:true,exitDepths:true}];this.breach=makeBreach(this.world);this.breach.opened=true;this.breach.age=2;this.breach.eligible=!!this.labyrinthEligible;if(this.labyrinthEligible)this.gates.push(this.breach);p.x+=240;this.cam.x=p.x;resetBodyRig(p);if(p.vox)resetVoxTail(p);}
    this.music.setPolyrhythmMode?.(p.weaponId==="polyrhythm");this.music.setZone(this.zone);this.music.setPressure(this.pressure);this.music.setBoss(false);this.ui.nurseryEnteredDepth?.();this.ui.hud(this._hudState());this.ui.toast("<b>"+ZONE_SCORES[this.zone].name+"</b> · "+ZONE_SCORES[this.zone].sub);
  }
  _drawNurseryResident(c,r){
    const p=this.nurseryResidents[r.id];if(!p)return;
    const previousStage=this.arcoRenderStage,faults=this.arcoRenderFaults,normalStage="resident:"+r.id,apexStage="resident-apex:"+r.id;
    // Decorative specimens must never prevent the active player from rendering.
    if(faults?.has(normalStage)){c.save();c.fillStyle="rgba(140,220,206,.45)";c.beginPath();c.arc(p.x,p.y,p.r*.65,0,TAU);c.fill();c.restore();return;}
    p.apexSkin=apexEquipped(r.id,this.meta?.profile)&&!faults?.has(apexStage);this.arcoRenderStage=p.apexSkin?apexStage:normalStage;
    const layers=this._visualLayers(),t=this.motionTime;
    // Use a body-local display pose, not a second combat rope simulation in startup.
    const arco=r.id==="arco";
    if(arco){const a=this.nurseryArco;a.axis=p.face;a.wingPhase=t*2.4;a.wingAmplitude=.075;a.tailRig=null;c.save();c.translate(r.x+Math.cos(p.face)*22,r.y);c.scale(.70,.70);c.translate(-r.x,-r.y);}
    drawThemeLayers(c,layers,(x,v)=>{
      if(r.id==="arco")drawArcoPlayer(x,p,this.nurseryArco,weaponStats(p),t,v);
      else if(r.id==="polyrhythm")drawPolyPlayer(x,p,weaponStats(p),t,t,this.beatPulse,v);
      else if(r.id==="vox")drawVoxPlayer(x,p,weaponStats(p),t,v);
      else{drawOrganism(x,p,t,this.beatPulse,v);drawCornuApertures(x,p,t,this.beatPulse,t,v);}
    });
    drawPlayerVitalOrgans(c,p,biologicalState(p,{cost:dnaCost(p),stages:ROW_SIZE}),t,this.nurseryArco?.axis,this.beatPulse);if(arco)c.restore();this.arcoRenderStage=previousStage;
  }

  // A self-contained practice session uses the same collision, weapon, DNA,
  // mutation, guardian, and gate systems as the campaign.
  _startTutorial(){
    this.tutorial={phase:"move",step:1,total:["polyrhythm","vox"].includes(this.player.weaponId)?9:8,anchor:{x:this.player.x,y:this.player.y},target:null,foodNode:-1,sequenceVisited:false,fed:false,beat:null};
    this.foods=[];this.critters=[];this.gates=[];this.enemyShots=[];this.shots=[];this.hazards=[];this.beams=[];this.swings=[];
    // Normally start() has already initialized the selected instrument.
    // A direct practice entry also defaults to Cornu, never a legacy weapon.
    if(!this.player.sequence){this.instrumentRun=true;this.mode="cornu";this.player.weaponId="cornu";this.player.weaponSlots=["cornu"];this.player.weaponHistory=["cornu"];initializeSequence(this.player,this.meta?.profile,this.music.theme?.id||this.theme?.id||"original");this.player.componentHistory=[];initWeaponVisual(this.player,true);}
    this._tutorialMessage("Swim","Touch the left half and drag. Swim away from your starting point. The stick moves you relative to its center; release to glide.");
  }
  _tutorialMessage(title,body){
    if(this.ui.tutorial)this.ui.tutorial({step:this.tutorial.step,total:this.tutorial.total,title,body});
  }
  _tutorialPoint(distance=120,angle=0){
    const p=this.player;let q=arenaPoint(this.world,p.x+Math.cos(angle)*distance,p.y+Math.sin(angle)*distance,100);
    if(Math.hypot(q.x-p.x,q.y-p.y)<distance*.65){const a=Math.atan2(this.world*.5-p.y,this.world*.5-p.x);q=arenaPoint(this.world,p.x+Math.cos(a)*distance,p.y+Math.sin(a)*distance,100);}
    return q;
  }
  _tutorialFood(){
    const p=this.player,need=Math.max(1,dnaCost(p)-p.dnaXP),q=this._tutorialPoint(105,-.4);
    const f=this._mkFood();Object.assign(f,q,{vx:0,vy:0,mass:6,r:12,energyScale:(need+.1)/(6*.9),ambient:false,training:true});
    this.foods.push(f);this.tutorial.foodNode=p.nodes;
  }
  _tutorialOffers(){
    const p=this.player,ids=p.nodes===0?["damage","fins","heart"]:p.nodes===1?["over","reach","membrane"]:p.nodes===2?["multi","reach","regen"]:["damage","crit","regen"];
    const pool=passivesFor(p);
    const picks=ids.map(id=>{const m=pool.find(m=>m.id===id);return {...m,level:mutationLevel(p,id)+1};});
    // Free starter components are practice-only and use the real note editor.
    if(p.nodes<2){const w=COMPONENTS.find(w=>w.id===(p.nodes===0?"acid":"scythe"));picks[0]={...w,component:true};}
    return picks;
  }
  _tutorialAdvance(phase,title,body){
    const q=this.tutorial;q.phase=phase;q.step++;this._tutorialMessage(title,body);
  }
  _tutorialCollect(){
    const p=this.player;
    if(p.dnaXP<dnaCost(p)){
      if(!this.foods.length)this._tutorialFood();
      else{const total=this.foods.reduce((n,f)=>n+f.mass*.9,0),scale=(dnaCost(p)-p.dnaXP+.2)/Math.max(1,total);for(const f of this.foods){f.energyScale=Math.max(1,scale);f.training=true;}}
    }
    this._tutorialAdvance("collect","Collect DNA","Collect the glowing DNA to fill the bar. Choose Venom and place it on an enabled note to learn attack components, or choose a passive. Adaptations fill growth nodes.");
  }
  _tutorialTick(){
    const q=this.tutorial,p=this.player;if(!q||q.phase==="complete"||this.pendingEvolve)return;
    const id=p.weaponId;
    if(q.phase==="move"&&Math.hypot(p.x-q.anchor.x,p.y-q.anchor.y)>=75){
      const e=this._mkCritter("hunter");Object.assign(e,this._tutorialPoint(id==="arco"?85:id==="polyrhythm"?90:145,0),{mass:65,training:true,vx:0,vy:0});this._syncR(e);this.critters=[e];q.target=e;
      const instructions={
        cornu:["Play your horn","Drag and hold the right stick toward the marked target. Cornu fires on enabled sequencer notes. Swim and aim independently; rest slots produce no shot."],
        polyrhythm:["Play the drums","Swim near the marked target and tap KICK or SNARE. Each pad emits a radial wave on the beat. Kick reaches farther; snare travels faster. The Amp mirrors your attacks at half strength."],
        arco:["Bow your strings","Swim near the target while holding LOW, MID or HIGH. Reverse your swimming direction when the bow runs out. The short vibration field deals damage while bowing; enabled notes add longer waves. Tap a string at rest to pluck."],
        vox:["Sing and breathe","Swim to face the target. Hold the right stick to sing; up opens the mouth, down narrows it, left/right shape the vowel. Rest slots inhale and store damage for the next note. Released stick slowly stores up to four units."]
      }[id];
      this._tutorialAdvance("aim",...instructions);
    }else if(q.phase==="aim"&&q.target.mass<=0){
      if(id==="polyrhythm"){
        this._tutorialAdvance("rhythm","Grow a colony","Follow the live beat count below. For a half-time colony, tap SNARE on beat 3 only, then wait for the next measure. Normal: beats 2 and 4. Double: the & of every beat. Each colony stays until its next replacement.");
      }else if(id==="vox"){
        const prey=this._mkCritter("grazer");Object.assign(prey,this._tutorialPoint(85,0),{mass:10,practicePrey:true,vx:0,vy:0});this._syncR(prey);this.critters.push(prey);q.prey=prey;
        this._tutorialAdvance("feed","Swallow prey","Hold the right stick up to open your mouth and swim directly into the small marked prey. Swallowing restores health. In combat, defeated prey can linger briefly; inhaling draws it toward your mouth. Pattern 1 has rests for breathing.");
      }else this._tutorialCollect();
    }else if(q.phase==="rhythm"){
      const entry=this.music.resonatorGridState?.();if(entry&&entry.step!==q.beat){q.beat=entry.step;this.ui.tutorialBeat?.(entry.step);}
      if(this.poly?.turrets.some(colony=>!colony.fallback))this._tutorialCollect();
    }else if(q.phase==="feed"&&q.fed){
      this._tutorialCollect();
    }else if(q.phase==="collect"&&p.nodes>=1){
      this.foods=[];this._tutorialAdvance("sequence","Shape your sequence","Tap the musical-note button to open your sequence. Select a note, change it or move it, and try Play to hear the rhythm. Return when ready. Before expansion you can enable any eight of the sixteen positions.");
    }else if(q.phase==="sequence"&&q.sequenceVisited){
      this.foods=[];this._tutorialFood();this._tutorialAdvance("grow","Grow and adapt","Collect the marked practice DNA and choose adaptations until four growth nodes are full. Passives affect the whole organism; components belong to individual notes. Skip a choice for +10 max HP and restore 15 HP.");
    }else if(q.phase==="grow"){
      if(this.depthNodes>=4&&this.boss){
        this.foods=[];this.shots=[];this.hazards=[];p.hp=p.maxHp;
        const tactic={cornu:"Aim your horn at",polyrhythm:"Swim near and drum at",arco:"Bow your strings close to",vox:"Face and sing at"}[id];
        this._tutorialAdvance("guardian","Defeat the guardian",tactic+" the practice guardian while dodging its attacks. Watch warning shapes and listen to the changing drone. Real guardians are much tougher.");
      }else if(q.foodNode!==p.nodes&&!this.boss&&p.dnaXP<dnaCost(p)){this.foods=[];this._tutorialFood();}
    }else if(q.phase==="guardian"&&this.bossesDefeated>0){
      this._tutorialAdvance("form","Metamorphosis","Choose a new body plan. Defeating a guardian and claiming its form unlocks the next depth.");
    }
    if((q.phase==="form"||q.phase==="guardian")&&this.formRewardClaimed){
      this.foods=[];this.critters=[];this.shots=[];this.enemyShots=[];this.hazards=[];
      this.gates=[{...this._tutorialPoint(170,.45),r:52,chan:0,seed:1}];
      this._tutorialAdvance("dive","Descend","Follow the golden DIVE arrow and stay inside the gate until it opens. In the real game, pressure rises if you linger, increasing tempo and danger.");
    }
  }
  _tutorialGuide(){
    const q=this.tutorial;if(!q||q.phase==="complete"||q.phase==="move"||q.phase==="dive"||q.phase==="form")return null;
    if(q.phase==="aim"&&q.target?.mass>0)return {entity:q.target,label:"TARGET"};
    if(q.phase==="feed"&&!q.fed&&q.prey)return {entity:q.prey,label:"SWALLOW"};
    if(q.phase==="guardian"&&this.boss)return {entity:this.boss,label:"GUARDIAN"};
    if(q.phase==="collect"||q.phase==="grow"){const p=this.player,e=this.foods.reduce((best,f)=>!best||dist2(p.x,p.y,f.x,f.y)<dist2(p.x,p.y,best.x,best.y)?f:best,null);if(e)return {entity:e,label:"DNA"};}
    return null;
  }
  _drawTutorialGuide(ctx,w,h){
    if(this.pendingEvolve)return;const guide=this._tutorialGuide();if(!guide)return;
    const e=guide.entity,s=this._worldToScreen(e.x,e.y),p=this._worldToScreen(this.player.x,this.player.y);
    const rr=Math.max(15,e.r*this.cam.zoom+10),visible=s.x>=24&&s.x<=w-24&&s.y>=90&&s.y<=h-55;
    ctx.save();ctx.strokeStyle="#a6ffe1";ctx.fillStyle="#a6ffe1";ctx.lineWidth=1.6;ctx.font="700 10px system-ui";ctx.textAlign="center";
    if(visible){ctx.setLineDash([4,5]);ctx.beginPath();ctx.arc(s.x,s.y,rr+3*Math.sin(this.motionTime*5),0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.fillText(guide.label,s.x,s.y-rr-9);}
    else{const a=Math.atan2(s.y-p.y,s.x-p.x),x=p.x+Math.cos(a)*62,y=p.y+Math.sin(a)*62;ctx.translate(x,y);ctx.rotate(a);ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-6,-6);ctx.lineTo(-6,6);ctx.closePath();ctx.fill();}
    ctx.restore();
  }
  _completeTutorial(){
    this.tutorial.phase="complete";this.running=false;this.paused=false;this.releaseSteering(true);this.releaseAim();this.releaseArcoStrings();this.music.setPolyrhythmMode?.(false);this.music.setBoss(false);this.music.chime("dive");
    this.ui.tutorialComplete?.();
  }

  _buildWorld() {
    this._resetDnaEconomy(this.nursery?null:"depth");
    this.ambientSwimmers=createAmbientSwimmers(113+this.zone*97);
    if(this.player?.vox){this.player.vox.waves=[];this.player.vox.prey=[];}
    this.poly=carryPolyState(this.poly,this.player);
    if(this.runRecord)this.runRecord.maxPressureSeconds=0;
    const z = this.zone;
    this.depthNodes=0;this.bossesSpawned=0;this.bossesDefeated=0;this.formRewardPending=false;this.formRewardClaimed=false;this.boss=null;this.enemyShots=[];this.spawnClock=0;this.overpressure=0;this._stressWarning=false;this._apexToast=false;
    this.foods = []; this.critters = []; this.particles = []; this.floaters = [];
    this.ambientClock=0;this.habitat=buildHabitat(z,this.world);this.hazards=[];this.swings=[];this.motes = [];
    for (let i = 0; i < 130; i++) this.motes.push({ ...randomArenaPoint(this.world), s: rand(1, 3), p: rand(0, 9), z: rand(0.2, 0.6) });
    if(this.nursery){this.gates=[];this.mawRupture=null;this.breach=null;return;}
    const foodN = this._ambientFoodTarget(z);
    for (let i = 0; i < foodN; i++) this.foods.push(this._mkFood(true));
    // starter cluster so the first seconds feel rewarding (flow-like)
    if (this.player && foodN>0) {
      for (let i = 0; i < Math.min(12,Math.ceil(foodN*.12)); i++) {
        const f = this._mkFood(true);
        f.x = clamp(this.player.x + rand(-320, 320), 60, this.world - 60);
        f.y = clamp(this.player.y + rand(-320, 320), 60, this.world - 60);
        constrainArena(this.world,f,Math.max(20,f.r));this.foods.push(f);
      }
    }
    const comp = [
      ["grazer", z===7?0:Math.max(2,Math.round((10+z*2)*[1,.8,.65,.5,.35,.2,.1,0][z]))],
      ["pressuretank",1],["sporebastion",z>=1?1:0],["pulsemaw",z>=4?1:0],["broodmass",z>=5?1:0],
      [DEPTH_SPECIES[z].id,3+Math.floor(z/2)],
      ["hunter", 9 + z * 3-Math.floor(z/2)],
      ["lancer", z >= 1 ? Math.min(18, z + 4) : 0],
      ["urchin", z >= 2 ? Math.min(8, 2 + Math.floor(z / 2)) : 0],
      ["mite", z >= 2 ? 9 + z : 0],
      ["leviathan", z >= 3 ? (z >= 5 ? 2 : 1) : 0],
      ...["skitter","burster","leech","bulwark","harrier","brood","mimic"].map((kind,i)=>[kind,z>=Math.min(5,i)?2+Math.floor(z/2):0]),
    ];
    for (const [kind, baseN] of comp) {const n=this.hard&&kind!=="grazer"&&!PRESSURE_TANKS[kind]?Math.ceil(baseN*1.25):baseN;
      if (kind === "mite") {
        // mites arrive as a choir pack clustered together
        const cx = rand(this.world * 0.25, this.world * 0.75), cy = rand(this.world * 0.25, this.world * 0.75);
        for (let i = 0; i < n; i++) {
          const m = this._mkCritter("mite");
          m.x = clamp(cx + rand(-160, 160), 60, this.world - 60);
          m.y = clamp(cy + rand(-160, 160), 60, this.world - 60);
          constrainArena(this.world,m,Math.max(40,m.r));this.critters.push(m);
        }
      } else {
        for (let i = 0; i < n; i++) this.critters.push(this._mkCritter(kind));
      }
    }
    // Populate the nearby ecosystem immediately instead of scattering all enemies across the world.
    const initial=difficultyPressure(this.pressure,z,this.hard).localTarget;
    const local=this.critters.filter(e=>e.kind!=="grazer");
    for(let i=0;i<Math.min(initial,local.length);i++){this._placeThreatNearPlayer(local[i],this.hard);if(this.hard||this.pressure>0)local[i].aggressive=true;}
    if(this.ngPlus&&this.pressure>0)for(let i=local.length;i<initial;i++)this._spawnPressureBeast();
    // Descent currents are created by guardian deaths, never pre-placed.
    this.gates=[];this.mawRupture=null;this.breach=z===ZONE_SCORES.length-1?makeBreach(this.world):null;
  }

  _ambientFoodTarget(zone){return Math.round(ambientFoodTarget(zone)*(1+.15*ngPlusTier(this.ngPlus)));}
  _mkFood(anywhere = false) {
    const art = ZONE_ART[this.zone];
    const palette = art.food;
    const huePick = palette[Math.floor(Math.random() * palette.length)];
    const mass = rand(2, 7); // physical size; nutrition increases independently with depth
    return {
      kind: "food", ambient:true, ...randomArenaPoint(this.world,60),
      vx: rand(-14, 14), vy: rand(-14, 14),
      mass, r: 5 + Math.sqrt(mass) * 2.2,
      hue: (huePick + rand(-0.03, 0.03) + 1) % 1,
      pulse: rand(0, 9), wob: rand(0, 9),
      born: this.time,
    };
  }

  _mkCritter(kind) {
    const spawn=randomArenaPoint(this.world,200),target=randomArenaPoint(this.world,80);
    let mass;
    if (kind === "grazer") mass = rand(14, 60 + this.zone * 22);
    else if (kind === "hunter") mass = this.zone === 0 ? rand(30, 72) : rand(50, 130 + this.zone * 55);
    else if (kind === "lancer") mass = rand(40, 95 + this.zone * 22);
    else if (kind === "urchin") mass = rand(60, 150 + this.zone * 28);
    else if (kind === "mite") mass = rand(5, 12);
    else if(kind==='leviathan')mass=rand(700,1100+this.zone*60);
    else if(PRESSURE_TANKS[kind])mass=550+this.zone*45;
    else mass=({skitter:36,burster:48,leech:52,bulwark:105,harrier:68,brood:140,mimic:74}[kind]||60)+this.zone*9;
    const e = {
      kind, ...spawn, vx: 0, vy: 0,
      mass, r: massToR(mass), face: rand(0, TAU),
      seed: rand(0, 100), wob: rand(0, 9),
      stateT: 0, tx: target.x, ty: target.y, biteCd: 0, flash: 0,
      mode: "stalk", modeT: 0, lungeCd: rand(1, 2), lx: 1, ly: 0,
      biteThresh: kind === "urchin" ? 0.7 : kind === "lancer" ? 1.0 : 1.04,
      biteMul: kind === "urchin" ? 2.0 : kind === "lancer" ? 1.25 : 1,
      hue: kind === "grazer" ? rand(0.3, 0.55)
        : kind === "hunter" ? rand(0.95, 1.05) % 1
        : kind === "lancer" ? rand(0.55, 0.65)
        : kind === "urchin" ? rand(0.0, 0.08)
        : kind === "mite" ? rand(0.12, 0.2)
        : rand(0.55, 0.7),
    };
    const extra={skitter:[.16,1.05],burster:[.08,1],leech:[.82,.8],bulwark:[.51,1.5],harrier:[.61,.85],brood:[.29,1.2],mimic:[.34,1.3]}[kind];
    if(extra){e.hue=extra[0];e.biteMul=extra[1];e.specialT=rand(1,3);e.thorned=kind==='bulwark';e.aggressive=true;}
    if(PRESSURE_TANKS[kind]){const def=PRESSURE_TANKS[kind];e.name=def.name;e.tank=true;e.maxHp=Math.round(pressureTankHP(this.zone)*def.hp);e.hp=e.maxHp;e.hue=def.hue;e.aggressive=true;e.tankCd=rand(1.4,2.3);e.tankTell=0;}
    const endemic=DEPTH_SPECIES.find(s=>s.id===kind);if(endemic){Object.assign(e,{mass:endemic.mass,hue:endemic.hue,endemic,aggressive:true,specialT:rand(1.5,3),tell:0,biteMul:1.1});}
    this._syncR(e);
    // ensure not spawning on top of player
    if (this.player && dist2(e.x, e.y, this.player.x, this.player.y) < 500 * 500) { e.x = this.world - e.x; e.y = this.world - e.y; }
    // hostiles shouldn't start much bigger than a new player (fair entry)
    if ((kind === "hunter" || kind === "lancer" || kind === "urchin") && this.player && e.mass > this.player.mass * 4.5) { e.mass = this.player.mass * rand(1.6, 3.2); this._syncR(e); }
    if(this.player&&Math.hypot(e.x-this.player.x,e.y-this.player.y)<250)this._placeThreatNearPlayer(e);
    const strength=ngPlusProfile(this.ngPlus,this.zone).health;
    if(kind!=="grazer"){if(e.tank){e.maxHp=Math.round(e.maxHp*strength);e.hp=e.maxHp;}else e.mass*=strength;this._syncR(e);}
    constrainArena(this.world,e,Math.max(40,e.r));return e;
  }
  _syncR(e) {
    if(e.boss){e.r=guardianRadius(this.zone);return;}
    if(e.tank){e.r=54+Math.min(7,this.zone)*2;return;}
    if(e.kind==="player"){e.mass=Math.min(e.mass,180+(this.ngPlus?7:this.nursery&&this.expeditionReturn?Math.max(0,this.expeditionReturn.nextZone-(this.expeditionReturn.final?0:1)):this.zone)*12);e.r=playerRadius(e.mass);return;}
    e.r=massToR(e.mass);
  }

  setSteering(x,y){this.pointer.x=x;this.pointer.y=y;this.pointer.down=true;this.moveVector=null;}
  setMoveVector(x,y){this.moveVector={x,y};this.pointer.down=true;}
  releaseSteering(hard=false){this.pointer.down=false;this.moveVector=null;if(hard&&this.player){this.player.vx=0;this.player.vy=0;}}
  // Resolve the actual touch timestamp against the same centered selection
  // clock as the outline, never an earlier frame or previous locked color.
  beginAim(at){if(this.descent||this.nursery)return;const p=this.player;if(p?.weaponId==="vox"){this.setAim(0,0);return;}if(!p||p.weaponId!=="resonator"||this.aim.active)return;lockResonator(p,resonatorRhythm(this.music,this.rhythm,at));this.aim.active=true;this.music.setResonatorMode?.(p.resonatorMode);}
  setAim(x,y){if(this.descent||this.nursery)return;if(this.player?.weaponId==="vox"){if(!this.running||this.paused||this.pendingEvolve||this.over||(this.won&&!this.postAscension))return;const start=!this.aim.active;this.aim.active=true;const shape=setVoxShape(this.player,x,y);this.music.retargetVox?.(shape);if(start)this.music.startCornuHold?.(this.player,this.meta?.profile);return;}const d=Math.hypot(x,y);if(d>.01){const start=!this.aim.active;this.aim={x:x/d,y:y/d,active:true};if(this.player){this.player.aimFace=Math.atan2(y,x);if(start&&this.player.weaponId==="cornu")this.music.startCornuHold?.(this.player,this.meta?.profile);if(start&&this.player.weaponId==="resonator"){lockResonator(this.player,resonatorRhythm(this.music,this.rhythm));this.music.setResonatorMode?.(this.player.resonatorMode);}}}/* Neutral stick retains the last valid direction and active trigger. Only releaseAim ends the hold. */}
  suspendMutationAim(){const p=this.player;if(!this.aim.active||p?.weaponId!=="resonator"||!p.resonatorMode)return false;if(!this.mutationAimSuspended){this.mutationAimSuspended=true;this.music.setResonatorMode?.(null);releaseWeaponVisual(p);}return true;}
  resumeMutationAim(){if(!this.mutationAimSuspended)return false;this.mutationAimSuspended=false;const p=this.player;if(!this.aim.active||p?.weaponId!=="resonator"||!p.resonatorMode)return false;this.music.setResonatorMode?.(p.resonatorMode,false);p.resonatorFallbackStep=resonatorRhythm(this.music,this.rhythm).step;p.resonatorFallbackFirst=false;p.weaponCd=0;return true;}
  releaseAim(commit=false){if(this.player?.weaponId==="vox")setVoxShape(this.player,0,0,false);this.music.stopCornuHold?.();this.mutationAimSuspended=false;if(commit&&this.aim.active&&this.player?.weaponId==="resonator"&&this.music.endResonatorHold)this.music.endResonatorHold(Math.atan2(this.aim.y,this.aim.x));else this.music.setResonatorMode?.(null);this.aim.active=false;releaseResonator(this.player);releaseWeaponVisual(this.player);}
  slotCapacity(){return this.tutorial||this.hard?1:weaponSlotCapacity(this.meta?.profile);}
  loadout(){const p=this.player;if(!p)return [];if(!Array.isArray(p.weaponSlots))p.weaponSlots=p.weaponId?[p.weaponId]:[];return p.weaponSlots;}
  needsReplacement(id){const slots=this.loadout();return !this.tutorial&&!slots.includes(id)&&slots.length>=this.slotCapacity();}
  _awardSlot(id){
    if(this.debug||this.tutorial||!this.meta?.achievement?.(id))return false;
    syncSequenceUnlocks(this.player,this.meta?.profile);this.ui.metaChanged?.();const name=SLOT_ACHIEVEMENTS.find(a=>a.id===id)?.name||id;
    if(!this.hard)this.ui.slotUnlocked?.(name,this.slotCapacity());return true;
  }
  _checkCollection(){
    const p=this.player;if(!p||this.tutorial||this.meta?.profile?.achievements?.includes("complete-collection"))return;
    if(passivesFor(p).every(m=>p.muts.some(n=>n.id===m.id))&&WEAPONS.filter(w=>!["resonator","polyrhythm"].includes(w.id)).every(w=>(p.sequence?p.componentHistory:p.weaponHistory||[]).includes(w.id)))this._awardSlot("complete-collection");
  }
  _activateWeapon(id){
    if(this.hard||this.instrumentRun)return false;
    const p=this.player;if(!availableWeapons(this.tutorial?null:this.meta?.profile).some(w=>w.id===id))return false;
    if(this.mutationAimSuspended){if(id===p.weaponId){initWeaponVisual(p);return true;}this.releaseAim();}
    if(p.weaponId==="polyrhythm"&&id!==p.weaponId&&this.poly){this.poly.bars.clear();this.poly.last=null;}if(id==="polyrhythm"&&p.weaponId!==id)this.releaseAim();
    const cooldown=p.weaponCd||0;p.weaponId=id;p.weaponCd=cooldown;p.attackT=0;p.prismTarget=null;p.prismCharge=0;p.prismNodes={};releaseResonator(p);this.music.setResonatorMode?.(null);if(id==="resonator"&&this.aim.active){lockResonator(p,resonatorRhythm(this.music,this.rhythm));this.music.setResonatorMode?.(p.resonatorMode);}initWeaponVisual(p);
    p.weaponHistory=[...new Set([...(p.weaponHistory||[]),id])];this._checkCollection();return true;
  }
  equipWeapon(id){ // Existing direct equip API replaces the active slot.
    if(this.hard||this.instrumentRun)return false;
    const p=this.player;if(!availableWeapons(this.tutorial?null:this.meta?.profile).some(w=>w.id===id))return false;
    const slots=this.loadout(),held=slots.indexOf(id),index=Math.max(0,slots.indexOf(p.weaponId));
    if(held<0){if(slots.length)slots[index]=id;else slots.push(id);}
    return this._activateWeapon(id);
  }
  acquireWeapon(id,replaceIndex=null){
    if(this.hard||this.instrumentRun)return false;
    if(!availableWeapons(this.tutorial?null:this.meta?.profile).some(w=>w.id===id))return false;
    const slots=this.loadout();if(slots.includes(id))return this._activateWeapon(id);
    if(slots.length<this.slotCapacity())slots.push(id);
    else{const i=this.tutorial&&slots.length===1?0:replaceIndex;if(!Number.isInteger(i)||i<0||i>=slots.length)return false;slots[i]=id;}
    return this._activateWeapon(id);
  }
  switchWeapon(index){
    if(this.hard||this.instrumentRun)return false;
    if(!this.running||this.paused||this.pendingEvolve||this.over||(this.won&&!this.postAscension))return false;
    const id=this.loadout()[index];if(!id||id===this.player.weaponId)return false;
    if(!this._activateWeapon(id))return false;this.ui.hud(this._hudState());return true;
  }
  declineSecret(){if(!this.pendingSecret||!this.pendingEvolve)return false;this.pendingSecret=false;this.pendingEvolve=false;this.pendingChoices=null;return true;}
  _weaponHit(e,damage,stats,angle=0){
    if(!canHitEnemy(e,stats))return;
    const p=this.player,crit=Math.random()<Math.min(1,stats.crit+musicAdaptations(p,this.rhythm).crit);
    let hit=damage*(crit?stats.critMul:1);
    hit*=1+.05*mutationLevel(p,"beatfiber")*(mastery(p,"beatfiber")?2:1)*(this.beatPulse||0);
    hit*=1+.03*mutationLevel(p,"motionfiber")*(mastery(p,"motionfiber")?2:1)*Math.min(1,Math.hypot(p.vx,p.vy)/Math.max(1,310*p.speedMul));
    if(e.boss&&e.shellT>0){e.shellDamage=(e.shellDamage||0)+hit;if(e.shellDamage>=e.maxHp*.025){e.shellT=0;e.recovery=1.5;this.ui.toast("Crystal shell shattered!");}}
    const dealt=this._damageCritter(e,hit,Math.cos(angle)*stats.force,Math.sin(angle)*stats.force,stats.bypass);
    if(stats.drain){p.hp=Math.min(p.maxHp,p.hp+Math.min(4,hit*stats.drain));p.bioHitAt=this.time;}
    if(e.mass>0){
      if(stats.poison){e.poisonDps=Math.min(hit*stats.poison*6,(e.poisonDps||0)+hit*stats.poison);e.poisonT=3;}
      if(stats.slow){e.frostT=mastery(p,"frost")?2.5:1.5;e.frostSlow=stats.slow*(e.boss?.4:1);}
      if(stats.force>210&&!e.boss)e.stunT=Math.max(e.stunT||0,.14);
    }
    if(stats.resonance){const rad=55+stats.reach*.12;for(const other of this.critters)if(other!==e&&other.mass>0&&!other.arrival&&other.kind!=="grazer"&&dist2(e.x,e.y,other.x,other.y)<(rad+other.r*.5)**2&&this._lineClear(e.x,e.y,other.x,other.y)){this._damageCritter(other,hit*stats.resonance,0,0,stats.bypass);if(stats.component?.resonance)markEnemyHit(other,{resonance:1},this.time,Math.atan2(other.y-e.y,other.x-e.x));}if(this.rings.length<70)this.rings.push({x:e.x,y:e.y,r:12,grow:rad*3,life:.3,max:.3,color:"#c2a0ff"});}
    if(stats.component)componentImpact(this,e,hit,stats,angle);
    return dealt||0;
  }
  setArcoString(i,held){if(!Number.isInteger(i)||i<0||i>2||!this.arco||this.player?.weaponId!=="arco")return false;if(held&&(!this.running||this.nursery||this.descent||this.paused||this.pendingEvolve||this.over||this.won))return false;setArcoHeld(this.arco,i,held);if(!held&&!this.arco.held.some(Boolean)){this.music.stopArcoVoice?.();}else this.music.syncArcoHold?.(this.player,this.meta?.profile,this.arco);return true;}
  releaseArcoStrings(){releaseArco(this.arco);this.music.stopArcoVoice?.();}
  drumTap(pad,at){if(!this.running||this.nursery||this.descent||this.paused||this.pendingEvolve||this.over||this.won||this.player?.weaponId!=="polyrhythm"||!["kick","snare"].includes(pad))return false;return this.music.queuePolyDrum?.(pad,at)??false;}
  _playPolyDrums(){const st=weaponStats(this.player);st.reach*=musicAdaptations(this.player,this.rhythm).reach;const events=this.music.takePolyDrums?.()||[];for(const entry of events)recordPolyHit(this.poly,entry,entry.pad,1);polyStep(this,this.music.resonatorGridState?.(),st);for(const entry of events){markPolyPulse(this.player,entry,this.time);polyWave(this,entry.pad,this.player.sequence?instrumentBeatStats(st,entry):componentForEntry(this,st,entry));}}
  _attackWeapon(dt){
    if(this.pendingEvolve||this.mutationAimSuspended||["polyrhythm","arco"].includes(this.player?.weaponId))return;
    const p=this.player;if(p.weaponId==="vox"){
      const profile=this.meta?.profile,clocked=!!(this.music.ctx&&this.music.takeCornuShots);
      const slot=this.music.resonatorGridState?.()||(!clocked?{id:Math.floor(this.time/.125),step:Math.floor(this.time/.125)%16,bar:Math.floor(this.time/2)%2}:null);
      if(!this.aim.active){advanceVoxBreath(p,slot,false,profile);return;}
      let entries=[];
      if(clocked){this.music.startCornuHold(p,profile);entries=this.music.takeCornuShots();}
      else if(slot&&this.cornuLastGrid!==slot.id){this.cornuLastGrid=slot.id;entries=[slot];}
      if(entries.length){const st=weaponStats(p);st.reach*=musicAdaptations(p,this.rhythm).reach;for(const entry of entries)fireVox(this,entry,st);}
      advanceVoxBreath(p,slot,true,profile);return;
    }
    if(p.weaponId==="cornu"){if(!this.aim.active)return;let entries;if(this.music.ctx&&this.music.takeCornuShots){this.music.startCornuHold(p,this.meta?.profile);entries=this.music.takeCornuShots();}else{const entry=this.music.resonatorGridState?.()||{id:Math.floor(this.time/.125),step:Math.floor(this.time/.125)%16,bar:Math.floor(this.time/2)%2};if(this.cornuLastGrid===entry.id)return;this.cornuLastGrid=entry.id;entries=[entry];}if(!entries.length)return;const st=weaponStats(p);st.reach*=musicAdaptations(p,this.rhythm).reach;const aim=Math.atan2(this.aim.y,this.aim.x);p.aimFace=aim;for(const entry of entries)fireCornu(this,entry,st,cornuApertures(p,this.motionTime,this.beatPulse,aim));return;}
    p.weaponCd=Math.max(0,(p.weaponCd||0)-dt);p.attackT=Math.max(0,(p.attackT||0)-dt);
    const resonating=p.weaponId==="resonator",rr=resonating?resonatorRhythm(this.music,this.rhythm):null;let volley=null;
    if(!this.aim.active){releaseWeaponVisual(p);releaseResonator(p);p.prismTarget=null;p.prismCharge=0;p.prismNodes={};if(resonating&&rr.clocked)volley=this.music.takeResonatorShot();if(!volley)return;}
    else if(resonating){if(!p.resonatorMode)lockResonator(p,rr);if(rr.clocked){this.music.setResonatorMode?.(p.resonatorMode);volley=this.music.takeResonatorShot();if(!volley)return;}else{if(!resonatorReady(p,rr))return;const step=p.resonatorFallbackStep??rr.step;volley={step,period:rr.period,shotMode:resonatorVolleyMode(p.resonatorMode,step,p.resonatorFallbackFirst)};p.resonatorFallbackFirst=false;p.resonatorFallbackStep=(step+1)%16;}}else if(p.weaponCd>0)return;
    const shotMode=resonating?(volley?.shotMode||p.resonatorMode):null,st=weaponStats(p),mus=musicAdaptations(p,this.rhythm,this.combo);if(resonating){st.interval=Math.max(.025,(volley?.period||rr.period)/4);st.effectRate*=mus.speed;}else st.interval=Math.max(.075,st.interval/mus.speed);st.reach*=mus.reach;const w=st.w,a=Number.isFinite(volley?.angle)?volley.angle:Math.atan2(this.aim.y,this.aim.x);p.aimFace=a;p.attackT=Math.min(.24,st.interval);p.weaponCd=st.interval;
    triggerWeaponVisual(p,st,a);
    const crown=weaponAnatomy(p,this.motionTime,this.beatPulse,a,p.visual.crownPlan);
    const active=crown.parts.filter(q=>q.active).sort((u,v)=>Number(v.primary)-Number(u.primary)||u.root.id-v.root.id);
    const targets=this.critters.filter(e=>e.mass>0&&!e.arrival&&e.kind!=="grazer"&&this._lineClear(p.x,p.y,e.x,e.y));
    const endpoint=(tip,angle,range)=>{
      const x=tip.x+Math.cos(angle)*range,y=tip.y+Math.sin(angle)*range;
      return this.labyrinth?roomRayEnd(this._room(),tip.x,tip.y,x,y,0):{x,y};
    };
    const beam=(tip,end,color,life=.14,node=-1)=>this.beams.push({x1:tip.x,y1:tip.y,x2:end.x,y2:end.y,life,max:life,color,weapon:w.id,node});
    const lineTargets=(tip,angle,range,width)=>targets.filter(e=>e.mass>0&&this._lineClear(tip.x,tip.y,e.x,e.y)).map(e=>{const dx=e.x-tip.x,dy=e.y-tip.y,along=dx*Math.cos(angle)+dy*Math.sin(angle),side=Math.abs(dx*Math.sin(angle)-dy*Math.cos(angle));return {e,along,side};}).filter(({e,along,side})=>along>=-e.r*.75&&along<=range+e.r*.65&&side<width+e.r*.7).sort((a,b)=>a.along-b.along).map(q=>q.e);
    if(w.id==="cryospike")st.slow=Math.max(.28,st.slow);
    if(w.id==="prism")p.prismNodes=p.prismNodes||{};
    const activeIds=new Set(active.map(n=>n.root.id));if(p.prismNodes)for(const id of Object.keys(p.prismNodes))if(!activeIds.has(Number(id)))delete p.prismNodes[id];
    for(const n of active){
      const angle=n.angle,node=n.root.id,primary=n.primary;let tip=n.tip;if(this.labyrinth&&!this._lineClear(p.x,p.y,tip.x,tip.y))tip=roomRayEnd(this._room(),p.x,p.y,tip.x,tip.y,1);
      // Keep the original range measured from the collision body, not the added visual length.
      // A node behind the aim may fire forward from its own offset, but no extra reach is granted.
      const offset=Math.max(0,(tip.x-p.x)*Math.cos(angle)+(tip.y-p.y)*Math.sin(angle)),range=Math.max(1,st.reach-offset);
      const end=endpoint(tip,angle,range);
      if(resonating){const mode=resonatorMode(shotMode);if(this._lineClear(p.x,p.y,tip.x,tip.y)){const back=Math.max(0,Math.min(p.r*.65,offset-p.r*.75));this.shots.push({x:tip.x,y:tip.y,launchX:tip.x-Math.cos(angle)*back,launchY:tip.y-Math.sin(angle)*back,vx:Math.cos(angle)*mode.speed,vy:Math.sin(angle)*mode.speed,r:mode.r,hue:mode.hue,mode:mode.id,dmg:st.damage*mode.damage,stats:{...st},angle,organ:w.id,node,pierceLeft:st.pierce,hit:new Set(),life:range/mode.speed,remaining:range});}}
      else if(w.id==="scythe"||w.id==="whip"){
        for(const e of targets){if(e.mass<=0)continue;const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy),da=Math.atan2(Math.sin(Math.atan2(dy,dx)-angle),Math.cos(Math.atan2(dy,dx)-angle));if(d<=st.reach+e.r*.65&&Math.abs(da)<w.arc+(w.id==="scythe"?Math.min(.5,e.r/Math.max(1,d)):0))this._weaponHit(e,st.damage*(primary?1:.72),st,angle+(w.id==="whip"?Math.PI:0));}
        if(w.id==="scythe")this.swings.push({x:p.x,y:p.y,a:angle,r:st.reach,arc:w.arc,t:p.visual.duration,max:p.visual.duration,hue:w.hue,dir:p.visual.dir,node});
        else beam(tip,end,"#d88acb",.19,node);
      }else if(w.id==="lance"||w.id==="rail"){
        const hits=lineTargets(tip,angle,range,w.id==="lance"?18:10);for(const e of hits.slice(0,(w.id==="lance"?2:3)+st.pierce))this._weaponHit(e,st.damage*(w.id==="lance"&&!primary?.72:1),st,angle);
        beam(tip,end,w.id==="lance"?"#ffe2a0":"#d3a3ff",.14,node);
      }else if(w.id==="prism"){
        const e=lineTargets(tip,angle,range,13)[0],old=p.prismNodes[node];
        if(e){const charge=old?.target===e?Math.min(2,old.charge+st.interval):0;p.prismNodes[node]={target:e,charge};this._weaponHit(e,st.damage*(1+charge*.65)/Math.sqrt(st.count),st,angle);beam(tip,e,"#c8f5f5",.14,node);}
        else{delete p.prismNodes[node];beam(tip,end,"#91c7d2",.14,node);}
      }else if(w.id==="arc"){
        let e=lineTargets(tip,angle,range,36)[0],from=tip;
        if(e){const seen=new Set();const limit=3+Math.min(6,st.pierce)+(primary?st.count-1:0);
          for(let j=0;j<limit&&e;j++){seen.add(e);beam(from,e,"#84eeff",.14,node);this._weaponHit(e,st.damage*(j===0?1:.72),st,Math.atan2(e.y-from.y,e.x-from.x));from=e;e=targets.filter(o=>o.mass>0&&!seen.has(o)&&dist2(o.x,o.y,from.x,from.y)<(st.reach*.65)**2&&this._lineClear(from.x,from.y,o.x,o.y)).sort((u,v)=>dist2(u.x,u.y,from.x,from.y)-dist2(v.x,v.y,from.x,from.y))[0];}}
        else beam(tip,endpoint(tip,angle,range*.55),"#558fa8",.14,node);
      }else if(w.id==="chorusfan"){
        // Primary emitter produces its signature three-note fan; each extra
        // tendril adds a beam, rather than duplicating the entire fan.
        for(const shift of primary?[-.24,0,.24]:[0]){const aa=angle+shift,rr=Math.max(1,st.reach-Math.max(0,(tip.x-p.x)*Math.cos(aa)+(tip.y-p.y)*Math.sin(aa)));for(const e of lineTargets(tip,aa,rr,12).slice(0,2+st.pierce))this._weaponHit(e,st.damage,st,aa);beam(tip,endpoint(tip,aa,rr),"#8ae4c9",.14,node);}
      }else{
        // Acid keeps its original triple spray on the main tendril.
        const shifts=w.id==="acid"&&primary?[-.17,0,.17]:[0];
        for(const shift of shifts){const aa=angle+shift,speed=w.speed,forward=Math.max(0,(tip.x-p.x)*Math.cos(aa)+(tip.y-p.y)*Math.sin(aa)),remaining=Math.max(1,st.reach-forward);
          // Start the swept collision at the actual muzzle (including a short
          // backward segment along the firing direction for point-blank hits).
          const back=Math.max(0,Math.min(p.r*.65,forward-p.r*.75)),x0=tip.x-Math.cos(aa)*back,y0=tip.y-Math.sin(aa)*back;
          if(!this._lineClear(p.x,p.y,tip.x,tip.y))continue;
          this.shots.push({x:tip.x,y:tip.y,launchX:x0,launchY:y0,vx:Math.cos(aa)*speed,vy:Math.sin(aa)*speed,r:({acid:8,broodshot:8,crown:20,mortar:11,gravity:13,cryospike:6,echobud:10}[w.id]||4),hue:w.hue,dmg:st.damage,stats:st,angle:aa,acid:w.id==="acid",organ:w.id,node,pierceLeft:w.id==="crown"?99:st.pierce+(w.id==="cryospike"?1:0),hit:new Set(),life:remaining/speed,remaining});
        }
      }
      if(w.id!=="scythe"&&w.id!=="lance")this._burst(tip.x,tip.y,resonating?resonatorMode(shotMode).color:"hsla("+w.hue+" 76% 68% / .42)",primary?3:1,w.id==="acid"?100:145);
    }
    if(resonating){if(!rr.clocked)this.music.resonatorNote?.(shotMode);}else this.music.weaponNote(w.id);
  }

  _sporeBurst(s){const rad=72+s.stats.reach*.10;for(const e of this.critters)if(e.mass>0&&e.kind!=="grazer"&&dist2(s.x,s.y,e.x,e.y)<(rad+e.r*.5)**2&&this._lineClear(s.x,s.y,e.x,e.y)){const angle=Math.atan2(e.y-s.y,e.x-s.x);this._weaponHit(e,s.dmg,s.stats,angle);if(s.visualTrait)markEnemyHit(e,s.visualTrait,this.time,angle);}this.rings.push({x:s.x,y:s.y,r:8,grow:rad*4,life:.25,max:.25,color:"#e7af79"});}
  _updateEffects(dt){
    for(const e of this.critters){if(e.mass<=0)continue;e.frostT=Math.max(0,(e.frostT||0)-dt);if(e.poisonT>0){const active=Math.min(dt,e.poisonT);e.poisonT-=active;this._damageCritter(e,e.poisonDps*active,0,0);if(e.poisonT<=0)e.poisonDps=0;}for(const [timer,dps] of [["burnT","burnDps"],["parasiteT","parasiteDps"]])if(e.mass>0&&e[timer]>0){const active=Math.min(dt,e[timer]);e[timer]-=active;this._damageCritter(e,e[dps]*active,0,0);if(e[timer]<=0)e[dps]=0;}}
    for(let j=this.hazards.length-1;j>=0;j--){const h=this.hazards[j];h.life-=dt;h.tick-=dt;if(h.kind==="resonator"){updateResonatorField(this,h,dt);if(h.life<=0)this.hazards.splice(j,1);continue;}if(h.kind==="echo"){if(h.tick<=0&&h.repeats>0){this._sporeBurst(h);h.repeats--;h.tick+=.39;}if(h.repeats<=0||h.life<=0)this.hazards.splice(j,1);continue;}if(h.kind==="gravity"){for(const e of this.critters){const d=Math.hypot(h.x-e.x,h.y-e.y);if(e.mass>0&&!e.arrival&&!e.boss&&e.kind!=="grazer"&&d<h.r&&d>1&&this._lineClear(h.x,h.y,e.x,e.y)){e.vx+=(h.x-e.x)/d*dt*440;e.vy+=(h.y-e.y)/d*dt*440;}}if(h.life<=0){this._sporeBurst({...h,stats:h.stats});this.hazards.splice(j,1);}continue;}if(h.life<=0){this.hazards.splice(j,1);continue;}if(h.tick<=0){h.tick=.35;for(const e of this.critters)if(e.mass>0&&e.kind!=="grazer"&&dist2(e.x,e.y,h.x,h.y)<(h.r+e.r*.5)**2&&this._lineClear(h.x,h.y,e.x,e.y))this._weaponHit(e,h.dmg,h.stats,h.angle);}}
    if(this.hazards.length>40)this.hazards.splice(0,this.hazards.length-40);
    this.swings=this.swings.filter(s=>(s.t-=dt)>0);
  }
  _damagePlayer(dmg,x,y) {
    const p=this.player;
    if(this.over||this.won||p.iframes>0)return false;
    if(this.tutorial)dmg=Math.min(dmg*.25,Math.max(0,p.hp-1));
    dmg*=ngPlusProfile(this.ngPlus,this.zone).damage*(1-musicAdaptations(p,this.rhythm).guard);
    const d=Math.hypot(p.x-x,p.y-y)||1;
    if(mastery(p,'ghost')&&(p.phaseReady??0)<=this.time){p.phaseReady=this.time+8;p.bioPhaseAt=this.time;p.iframes=1.4;this._floater(p.x,p.y,'PHASE','#bdf3ff');return false;}
    const hpBefore=p.hp;p.hp=Math.max(0,p.hp-dmg*(p.damageTaken||1));if(p.hp<hpBefore&&this.boss&&!this.labyrinth)this.boss.flawless=false;p.iframes=.85+(p.hitGuard||0);p.lastHurt=this.time;
    p.vx+=(p.x-x)/d*220;p.vy+=(p.y-y)/d*220;
    this.combo=0;this.music.setCombo(0);this.music.hurt();this.ui.hurt();
    this._burst(p.x,p.y,"#ff6b81",16,270);this._floater(p.x,p.y-20,"-"+Math.round(dmg*(p.damageTaken||1))+" HP","#ff6b81");
    if(p.hp<=0)this._die();return true;
  }
  sanctuaryEconomy(){return this.instrumentRun&&!this.debug&&!this.tutorial;}
  evolutionStock(category="passive"){
    const p=this.player,profile=this.meta?.profile;if(!p)return [];
    if(category==="form")return formsFor(p,true).map(q=>({...q,price:1,disabled:!(this.formCredits>0)}));
    if(category==="component")return COMPONENTS.filter(q=>availableContent(q.id,profile)).map(q=>({...q,component:true,price:(this.secretCredits?.[q.id]||0)>0?0:1,disabled:!(this.bankedMutationCount>0||(this.secretCredits?.[q.id]||0)>0)}));
    return passivesFor(p).filter(q=>availableContent(q.id,profile)&&!mastery(p,q.id)).map(q=>{const level=mutationLevel(p,q.id);return {...q,...(level===10?{name:q.superName,desc:q.superDesc,apply:q.superApply,super:true,level:10}:{level:level+1}),price:1,disabled:!(this.bankedMutationCount>0)};});
  }
  buySanctuaryMutation(category,id,index=null){
    if(!this.nursery||this.descent||this.channelTravel||this.hatch||this.over||!this.sanctuaryEconomy()||!["passive","component","form"].includes(category))return false;
    if(activeSanctuaryRoom(this.player,this.sanctuaryActive)?.id!==(category==="component"?"music":"evolution"))return false;
    const p=this.player,q=this.evolutionStock(category).find(x=>x.id===id);
    if(!q||q.disabled)return false;
    if(category==="form"){q.apply(p);p.forms.push(q.id);p.form=formSummary(p);p.stage++;this.formCredits--;}
    else{
      if(category==="component"){
        if(!Number.isInteger(index)||!p.sequence||!placeComponent(p.sequence,index,q.id,sequencePositions(this.meta?.profile),sequenceCapacity(this.meta?.profile)))return false;
        p.componentHistory=[...new Set([...(p.componentHistory||[]),q.id])];
      }else {q.apply(p);p.muts.push(q);synergies(p);}
      if(q.price===0){this.secretCredits[q.id]--;}
      else{this.bankedMutationCount--;p.nodes++;}
      this._checkCollection();
    }
    this._syncR(p);this.music.chime("evolve");this._burst(p.x,p.y,"#c9ffeb",18,100);return true;
  }
  _recordDepthNode(){
    if(this.debug||this.labyrinth)return;
    this.depthNodes=Math.min(ROW_SIZE,this.depthNodes+1);
    if(this.depthNodes===ROW_SIZE&&!this.bossesSpawned)this._spawnBoss();
  }
  _spawnBoss() {
    if(this.depthNodes<ROW_SIZE||this.bossesSpawned||this.boss)return;
    this.bossesSpawned++;
    const p=this.player,z=this.zone,e=this._mkCritter("leviathan"),a=Math.random()*TAU;
    e.boss=true;e.flawless=true;e.depthIndex=z;e.thorned=z>=2;e.name=["The First Hunger","Twilight Fang","Bloom Colossus","Abyssal Warden","Chorus Titan","Ember Devourer","Crystal Sovereign","The Maw Incarnate"][z];
    e.x=clamp(p.x+Math.cos(a)*500,130,this.world-130);e.y=clamp(p.y+Math.sin(a)*500,130,this.world-130);
    e.mass=200+z*45;this._syncR(e);constrainArena(this.world,e,e.r+8);if(Math.hypot(e.x-p.x,e.y-p.y)<300)this._placeThreatNearPlayer(e);e.maxHp=this.tutorial?480:Math.round(guardianHP(z)*guardianNgHealth(this.ngPlus));e.hp=e.maxHp;if(this.tutorial){Object.assign(e,this._tutorialPoint(210,0));e.specialCd=2;}
    e.attackT=2.2;e.chargeT=0;e.aimT=0;e.attackIndex=0;e.pattern=null;e.specialCd=this.tutorial?2:6;e.special=null;e.recovery=0;e.shellT=0;e.hue=[.06,.72,.84,.96,.45,.04,.56,.92][z];this.boss=e;this._beginEnemyArrival(e,"sac");this.critters.push(e);
    this.music.setBoss(true);this.music.alarm();this.ui.toast("<b>"+e.name+"</b> · "+BOSS_SPECIALS[z][1]);
  }
  _gateReady(){if(this.descent||this.labyrinth||(this.debug&&!this.debug.travel))return false;return this.bossesDefeated>0&&this.formRewardClaimed&&!this.boss;}
  _offerFormReward(){
    if(this.labyrinth||!this.formRewardPending||this.pendingEvolve||this.over||this.won||(this.ecosystemAtmosphere&&this.mawRupture&&this.mawRupture.age<this.mawRupture.duration))return false;
    if(this.sanctuaryEconomy()){this.formCredits=(this.formCredits||0)+1;this.formRewardPending=false;this.formRewardClaimed=true;if(this.zone===ZONE_SCORES.length-1)this._beginAscension();return true;}
    this.pendingEvolve=true;this.pendingChoices=formsFor(this.player);this.ui.evolve(this.pendingChoices,"form");return true;
  }
  _applyOverpressure(dt){
    const p=this.player;
    this.overpressure=Math.max(0,this.depthTime-membraneDeadline(this.ngPlus,this.pressGraceSec,this.pressTickSec,this.maxPressure));
    if(this.overpressure<=0)return false;
    if(!this._stressWarning){this._stressWarning=true;this.music.alarm();this.ui.toast("<b>CRITICAL PRESSURE</b> · membrane failing — dive urgently");}
    // Environmental stress is not a hit: dash, shield and armor cannot stop it.
    // Rate increases without bound, as a percentage of maximum vitality, so camping cannot last forever.
    const rate=.012+.0012*this.overpressure;
    const before=p.hp;p.hp=Math.max(0,p.hp-p.maxHp*rate*dt);if(p.hp<before&&this.boss&&!this.labyrinth)this.boss.flawless=false;
    if(p.hp<=0){this._die();return true;}return false;
  }
  _bossAI(e,dt) {
    const p=this.player,z=this.zone,dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;
    const phase=e.hp/e.maxHp<.45,kit=BOSS_KITS[z];
    e.tellT=Math.max(0,(e.tellT||0)-dt);
    const tell=e.special?.total ? .22+.78*(1-Math.max(0,e.special.t)/e.special.total) : e.recoverAfterCharge&&e.chargeT>0?1:e.tellT>0?1:e.shellT>0?.55:0;
    this.music.setBossTell(tell);
    if(this._bossSpecial(e,dt))return;
    e.attackT-=dt;
    if(e.aimT>0){
      e.aimT-=dt;e.vx*=Math.max(0,1-dt*6);e.vy*=Math.max(0,1-dt*6);e.flash=.8;
      if(e.aimT<=0)this._bossAttack(e);
      return;
    }
    if(e.chargeT>0){e.chargeT-=dt;e.vx=e.lx*(350+z*18)*(e.recoverAfterCharge?1.35:1);e.vy=e.ly*(350+z*18)*(e.recoverAfterCharge?1.35:1);if(e.chargeT<=0&&e.recoverAfterCharge){e.recoverAfterCharge=false;e.recovery=1.8;}return;}
    const speed=(105+z*13+pressureProfile(this.pressure,z).damage*2)*(phase?1.18:1);
    e.vx+=(dx/d*speed-e.vx)*dt*2;e.vy+=(dy/d*speed-e.vy)*dt*2;
    if(e.attackT<=0&&d<850){
      e.pattern=kit[e.attackIndex++%kit.length];e.attackAngle=Math.atan2(dy,dx);e.aimT=phase?.53:.8;
      e.attackT=Math.max(1.65,(3.3-z*.12)*(phase?.75:1));
      this._floater(e.x,e.y-e.r-25,{charge:"CHARGE",fan:"VOLLEY",ring:"BURST",spiral:"SPIRAL",summon:"BROOD",pull:"GRAVITY"}[e.pattern],"#ffd479");
    }
  }
  _bossSpecial(e,dt){
    const p=this.player,z=this.zone;
    e.shellT=Math.max(0,(e.shellT||0)-dt);
    e.recovery=Math.max(0,(e.recovery||0)-dt);
    if(e.recovery>0){e.vx*=Math.max(0,1-dt*6);e.vy*=Math.max(0,1-dt*6);return true;}
    if(e.special){
      const q=e.special;q.t-=dt;e.vx*=Math.max(0,1-dt*7);e.vy*=Math.max(0,1-dt*7);
      if(q.t>0)return true;
      e.special=null;this._resolveBossSpecial(e,q);return true;
    }
    e.specialCd=(e.specialCd??6)-dt;
    if(e.specialCd>0||e.aimT>0||e.chargeT>0||Math.hypot(p.x-e.x,p.y-e.y)>800)return false;
    e.specialCd=[9,10,13,11,10,10,12,12][z]*(e.hp/e.maxHp<.45?.8:1);
    const a=Math.atan2(p.y-e.y,p.x-e.x),q={kind:z,t:[.9,1.15,1.1,1.35,1.1,1.35,.9,1.8][z],x:p.x,y:p.y,a};
    if(z===4)q.a=a+Math.PI/4;
    if(z===1)Object.assign(q,arenaPoint(this.world,q.x,q.y,e.r+8));
    if(z===5)q.circles=Array.from({length:5},(_,i)=>({...arenaPoint(this.world,p.x+Math.cos(a+i*TAU/4)*160*(i!==0),p.y+Math.sin(a+i*TAU/4)*160*(i!==0),78),r:78}));
    if(z===7)Object.assign(q,arenaPoint(this.world,p.x+Math.cos(a+Math.PI*.5)*210,p.y+Math.sin(a+Math.PI*.5)*210,100));
    if(z===7){q.t=2.1;}q.total=q.t;e.special=q;e.flash=1;this.music.setBossTell(.22);this.ui.toast("<b>"+BOSS_SPECIALS[z][0].toUpperCase()+"</b> · "+BOSS_SPECIALS[z][1]);return true;
  }
  _resolveBossSpecial(e,q){
    const p=this.player,z=q.kind,dist=(x,y)=>Math.hypot(p.x-x,p.y-y);
    e.tellT=.45;this.music.setBossTell(1);
    const ring=(x,y,r,color)=>this.rings.push({x,y,r,grow:40,life:.65,max:.65,color});
    const hit=(dmg,x,y)=>this._damagePlayer(dmg,x,y);
    if(z===0){e.chargeT=.85;e.lx=Math.cos(q.a);e.ly=Math.sin(q.a);e.recoverAfterCharge=true;}
    if(z===1){Object.assign(e,arenaPoint(this.world,q.x,q.y,e.r+8));ring(e.x,e.y,115,"#d8a4ff");if(dist(e.x,e.y)<125)hit(24,e.x,e.y);e.recovery=1.35;}
    if(z===2){const existing=this.critters.filter(c=>c.guardianBrood&&c.mass>0).length;for(let i=0;i<Math.min(3,6-existing);i++){const child=this._mkCritter("brood");child.x=clamp(e.x+Math.cos(i*TAU/3)*145,60,this.world-60);child.y=clamp(e.y+Math.sin(i*TAU/3)*145,60,this.world-60);child.guardianBrood=true;child.mass=(55+this.zone*10)*ngPlusProfile(this.ngPlus,this.zone).health;child.hue=.16;this._syncR(child);constrainArena(this.world,child,Math.max(40,child.r));this._beginEnemyArrival(child,"brood",e);this.critters.push(child);}e.recovery=1;}
    if(z===3){ring(q.x,q.y,145,"#ff7795");if(dist(q.x,q.y)<145)hit(42,q.x,q.y);e.recovery=1.1;}
    if(z===4){for(let i=0;i<4;i++){const a=q.a+i*TAU/4,dx=Math.cos(a),dy=Math.sin(a),px=p.x-e.x,py=p.y-e.y,along=px*dx+py*dy;this.beams.push({x1:e.x,y1:e.y,x2:e.x+dx*650,y2:e.y+dy*650,life:.35,max:.35,color:"#8cfff2"});if(along>0&&along<650&&Math.abs(px*dy-py*dx)<42)hit(48,e.x,e.y);}e.recovery=.9;}
    if(z===5){for(const v of q.circles){ring(v.x,v.y,v.r,"#ff8d40");if(dist(v.x,v.y)<v.r)hit(55,v.x,v.y);}e.recovery=1.1;}
    if(z===6){e.shellT=4;e.shellDamage=0;ring(e.x,e.y,e.r*1.3,"#c9f5ff");}
    if(z===7){ring(q.x,q.y,90,"#85ffca");if(dist(q.x,q.y)>90)hit(75,e.x,e.y);e.recovery=1.2;}
  }
  _bossAttack(e){
    const p=this.player,z=this.zone,a=e.attackAngle||0,kind=e.pattern,phase=e.hp/e.maxHp<.45;
    const bullet=(ang,speed=260,offset=0)=>{if(this.enemyShots.length>=160)return;this.enemyShots.push({x:e.x+Math.cos(ang)*offset,y:e.y+Math.sin(ang)*offset,vx:Math.cos(ang)*speed,vy:Math.sin(ang)*speed,r:7,life:4,dmg:13+z*1.8});};
    if(kind==="charge"){e.chargeT=.62;e.lx=Math.cos(a);e.ly=Math.sin(a);for(let i=-1;i<=1;i++)bullet(a+i*.25,245+z*10);}
    else if(kind==="fan"){for(let i=-3;i<=3;i++)bullet(a+i*.19,290+z*10);}
    else if(kind==="ring"){const n=phase?16:12;for(let i=0;i<n;i++)bullet(a+i*TAU/n,225+z*12);}
    else if(kind==="spiral"){const n=phase?16:12;for(let i=0;i<n;i++)bullet(a+i*TAU/n,170+i*15+z*8,e.r*.55);}
    else if(kind==="summon"){const n=phase?5:3;for(let i=0;i<n&&this.critters.length<pressureProfile(this.pressure,z).cap+12;i++)this._spawnPressureBeast();}
    else if(kind==="pull"){
      const d=Math.hypot(e.x-p.x,e.y-p.y)||1;if(d<550){p.vx+=(e.x-p.x)/d*680;p.vy+=(e.y-p.y)/d*680;}
      for(let i=0;i<10;i++)bullet(a+i*TAU/10,180+z*9);this.rings.push({x:e.x,y:e.y,r:e.r,grow:650,life:.6,max:.6,color:"#ff74c8"});
    }
  }
  _damageCritter(e, dmg, kvx, kvy, bypass=0) {
    if(e.mass<=0||e.arrival||(e.architect&&this.labyrinth?.continuous&&!this.labyrinth.maze.open))return 0;
    if(this.player.choirUntil>this.time)dmg*=mastery(this.player,'choir')?2:1+.12*(this.player.choir||0);
    if(e.kind==='bulwark')dmg*=.68+.32*bypass;if(e.kind==='prismback'&&e.tell<=0)dmg*=.64+.36*bypass;if(e.labKind==='carapace')dmg*=.48+.52*bypass;
    if(e.boss){if(e.architect&&this.critters.some(c=>c.labKind==="organ"&&c.mass>0&&!c.arrival))dmg*=.24+.12*bypass;if(e.shellT>0)dmg*=.22+.78*bypass;if(e.recovery>0)dmg*=1.35;const dealt=Math.min(e.hp,dmg);e.hp=Math.max(0,e.hp-dmg);e.flash=1;if(e.hp<=0){if(e.architect&&e.labPhase<2)this._nextArchitectPhase(e);else this._killCritter(e,true);}return dealt;}
    if(e.tank){const dealt=Math.min(e.hp,Math.max(0,dmg));e.hp=Math.max(0,e.hp-dealt);e.flash=1;e.vx+=kvx*.13;e.vy+=kvy*.13;if(e.hp<=0){splitBroodmass(this,e);if(this.player.weaponId!=="vox"||!leaveVoxPrey(this,e))this._killCritter(e,true);}return dealt;}
    if(e.mass-dmg<=4){const dealt=Math.min(e.mass,dmg);if(this.player.weaponId!=="vox"||!leaveVoxPrey(this,e))this._killCritter(e,true);return dealt;}
    e.mass -= dmg;
    e.flash = 1;
    const kbScale = 1 / (1 + e.mass / 120);
    e.vx += kvx * kbScale; e.vy += kvy * kbScale;
    this._syncR(e);
    return dmg;
  }

  _killCritter(e, byWeapon) {
    if(e.mass<=0)return;
    e.mass = 0; // swept by the dead-filter in _ai
    if(this.labyrinth&&e.labKind==="mine"){for(let i=0;i<12;i++)this._labBullet(e.x,e.y,i*TAU/12,230,22,6);}
    if(this.labyrinth&&e.labKind==="splitter"){for(let i=0;i<2;i++){const a=i*Math.PI;const q=this._point(e.x+Math.cos(a)*42,e.y+Math.sin(a)*42,45);this._spawnLabEnemy("fragment",q.x,q.y,.75,e);}}
    if(byWeapon&&this.player.choir)this.player.choirUntil=this.time+(mastery(this.player,'choir')?12:4);
    if(e.kind==='burster'&&byWeapon){for(let i=0;i<8&&this.enemyShots.length<160;i++){const a=i*TAU/8;this.enemyShots.push({x:e.x,y:e.y,vx:Math.cos(a)*175,vy:Math.sin(a)*175,r:5,life:2,dmg:7+this.zone});}}
    if(byWeapon&&this.player.killHeal){this.player.hp=Math.min(this.player.maxHp,this.player.hp+this.player.killHeal);this.player.bioHealAt=this.time;}
    if(this.labyrinth&&e.residentId!=null){const lab=this.labyrinth;if(recordResident(lab,e.residentId)){this.ui.toast("Resident defeated · "+lab.defeated.size+"/"+lab.residents.length);if(openMazeGate(lab)){this.music.chime("evolve");this.ui.toast("<b>THE ARCHITECT’S LAIR IS OPEN</b>");}}if(this.boss===e){this.boss=null;this.music.setBoss(false);}if(e.ancient)this.ui.toast("Ancient guardian defeated · claim its organ");}
    else if(e.boss&&this.labyrinth){this.boss=null;this.music.setBoss(false);this.enemyShots=[];for(const other of this.critters)if(other!==e)other.mass=0;this.labyrinth.bossDefeated=true;if(this.meta){this.runSuperDNA+=this.meta.guardian();const first=!this.meta.profile?.labyrinthWins;this.meta.labyrinthVictory(this.hard);if(e.architect&&!this.debug&&!this.tutorial&&this.meta.unlockApex?.(this.player.weaponId,ngPlusTier(this.ngPlus))){this.ui.toast("APEX FORM UNLOCKED · "+this.player.weaponId.toUpperCase());}if(first&&!this.hard){this.ui.slotUnlocked?.('Beyond Ascension',this.slotCapacity());}this.ui.metaChanged?.();}this.ui.toast(this.hard?(this.mode==="arco"?"Arco conquered!":"Pulsus conquered!"):"Architect defeated · +1 Super DNA");}
    else if(e.boss){if(!this.tutorial&&e.flawless===true)this._awardSlot('flawless-'+e.depthIndex);if(!this.debug&&!this.tutorial&&this.meta){this.runSuperDNA+=this.meta.guardian();this.ui.metaChanged?.();}this.boss=null;this.music.setBoss(false);this.bossesDefeated++;this.formRewardPending=true;if(!this.tutorial){if(this.zone<ZONE_SCORES.length-1){const down=deathWhirlpool(e,this.time);this.gates=[down];if(this.sanctuaryEconomy()){const a=Math.atan2(this.world/2-e.y,this.world/2-e.x),q=arenaPoint(this.world,e.x+Math.cos(a)*360,e.y+Math.sin(a)*360,150);this.gates.push({...deathWhirlpool({...q,r:100},this.time),ascending:true,sanctuaryReturn:true});}}else{this.breach=this.breach||makeBreach(this.world);this.mawRupture=beginMawRupture(this.breach,e,this.time);this.breach.eligible=!!this.labyrinthEligible;this.gates=[{...deathWhirlpool(e,this.time),r:125,ascending:true,exitDepths:true}];}}this.enemyShots=[];for(const child of this.critters)if(child.guardianBrood)child.guardianBrood=false;this.player.hp=Math.min(this.player.maxHp,this.player.hp+20);this.ui.toast("Guardian defeated · Metamorphosis earned!"+(!this.debug&&!this.tutorial&&this.meta?" · +1 Super DNA":""));this.music.chime("evolve");}
    if(e.boss&&!this.labyrinth&&!this.tutorial&&this.zone===ZONE_SCORES.length-1){this._burst(e.x,e.y,"#fff1dc",78,650);this._burst(e.x,e.y,"#e2a5f8",52,480);}
    this._burst(e.x, e.y, "#ffffff", 26, 420);
    this._burst(e.x, e.y, "#ffd479", 14, 300);
    if (byWeapon) {
      // weapon kills feed the song too (Everyday Shooter rule) + drop meat orbs
      this.combo += 1; this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.comboT = 2.4;
      this.music.setCombo(this.combo);
      this.music.eat({ hue01: e.hue ?? 0.4, size01: 0.7, combo: this.combo });
      this.eatenMass += 12;
      this._floater(e.x, e.y - 14, "SNIPE", "#ffe08a");
      const extra=this.player.extraDrops||0,expected=this.labyrinth?Math.min(3,1+extra/2):(e.boss?14:e.tank?9:e.kind==="leviathan"||e.kind==="brood"?6:3)+extra;
      const orbs=Math.floor(expected)+(expected%1>0&&Math.random()<expected%1?1:0);
      for (let i = 0; i < orbs; i++) {
        this.foods.push({
          kind: "food", ambient:false, ...this._point(e.x+rand(-30,30),e.y+rand(-30,30),20),
          vx: rand(-60, 60), vy: rand(-60, 60),
          mass: 6, energyScale:(this.labyrinth?.85:1+this.zone*.30)*(this.player.killNutrition||1), r: 5 + Math.sqrt(6) * 2.2,
          hue: (e.hue ?? 0.4), pulse: rand(0, 9), wob: rand(0, 9), born: this.time,
        });
      }
    }
    if(e.architect&&this.labyrinth?.bossDefeated)this._beginArchitectFinale(e);
  }

  _beginArchitectFinale(e){
    const lab=this.labyrinth;if(!lab||lab.finale||lab.finished)return false;
    const p=this.player;lab.finale=beginArchitectFinale(e,this.cam,p,this.canvas.width/(this.dpr||1)||800,this.canvas.height/(this.dpr||1)||600);
    this.won=true;this.endingShown=true;this.postAscension=false;this.pendingEvolve=false;this.pendingChoices=null;this.releaseSteering(true);this.releaseAim();this.releaseArcoStrings();this.music.clearPolyDrums?.();this.music.setBoss(false);this.music.setBossTell?.(0);this.music.setLabyrinth?.(0,1);this.ui.labyrinthVictoryCheckpoint?.();return true;
  }
  _advanceArchitectFinale(dt){
    const lab=this.labyrinth,q=lab?.finale;if(!q||lab.finished)return;
    // Clear residual combat effects outside their update loops.
    this.critters=[];this.enemyShots=[];this.shots=[];this.hazards=[];this.rings=[];this.beams=[];this.swings=[];this.floaters=[];this.particles=[];if(this.arco){this.arco.waves=[];this.releaseArcoStrings();}if(this.poly){this.poly.waves=[];this.poly.turrets=[];}if(this.player.vox){this.player.vox.waves=[];this.player.vox.prey=[];}
    this.motionTime+=dt;const v=advanceArchitectFinale(q,dt);Object.assign(this.cam,v.camera);
    if(v.burst){this.music.architectRupture?.();this.music.chime("win");}
    if(v.done)this._finishLabyrinthVictory();
  }
  _finishLabyrinthVictory(){
    const lab=this.labyrinth;if(!lab||lab.finished||!lab.bossDefeated)return false;
    lab.finished=true;this.won=true;this.endingShown=true;this.releaseSteering(true);this.releaseAim();this.music.setBoss(false);if(!lab.finale)this.music.chime("win");this.ui.labyrinthWin?.({rooms:lab.cleared,discoveries:lab.discovered,superDNA:this.runSuperDNA,apex:ngPlusTier(this.ngPlus)===NG_PLUS_MAX&&apexUnlocked(this.player.weaponId,this.meta?.profile)});return true;
  }

  _beginEnemyArrival(e,mode=null,parent=null){
    if(!this.ecosystemAtmosphere||this.tutorial||e.arrival)return false;
    const p=this.player,r=e.r||20,heavy=e.tank;
    const environment=this.nursery?"surface":environmentMode(this.zone,!!this.labyrinth,this.debug?.environment);
    mode=enemyArrivalMode(e,environment,mode);if(!mode)return false;
    let spec={mode,x:e.x,y:e.y,angle:Math.atan2(p.y-e.y,p.x-e.x),duration:e.boss?2.8:heavy?2.1:1.65,delay:e.boss?0:Math.random()*.30};
    if(mode==="wall"||mode==="wall-brood"){
      const site=this.labyrinth?roomWallSite(this._room().boundary||this._room().edges,e,r,(x,y,m)=>this._inside(x,y,m),(x,y,m)=>this._point(x,y,m)):arenaWallSite(this.world,p,r,(Math.random()-.5)*.22);
      if(site&&(this.labyrinth||Math.hypot(site.x-p.x,site.y-p.y)<720)&&Math.hypot(site.x-p.x,site.y-p.y)>p.r+r+28)Object.assign(spec,site);
      else spec.mode=arrivalFallback(mode,environment);
    }
    if(spec.mode==="ground"){
      spec.duration=heavy?2.3:1.65;spec.fromX=e.x;spec.fromY=e.y;
    }else if(spec.mode==="depth"){
      const a=spec.angle,d=90+r*.6,q=this._point(e.x-Math.cos(a)*d,e.y-Math.sin(a)*d,Math.max(40,r+8));Object.assign(spec,{fromX:q.x,fromY:q.y});
    }else if(spec.mode==="brood"&&parent){spec.fromX=parent.x;spec.fromY=parent.y;spec.angle=Math.atan2(e.y-parent.y,e.x-parent.x);spec.duration=.65;spec.delay=0;}
    return beginArrival(e,spec);
  }
  _newGrazer(){const e=this._mkCritter("grazer");this._beginEnemyArrival(e,"depth");return e;}
  _placeThreatNearPlayer(e,visible=false){
    const p=this.player;
    // Ring around player, including near boundaries, without spawning on top of them.
    let best=null,bestD=-1;
    for(let i=0;i<12;i++){
      const a=Math.random()*TAU;const w=this.canvas.width/(this.dpr||1)||innerWidth,h=this.canvas.height/(this.dpr||1)||innerHeight,zoom=this.cam.zoom||1;const visibleRadius=Math.min((w*.43)/(Math.max(.25,Math.abs(Math.cos(a)))*zoom),(h*.36)/(Math.max(.25,Math.abs(Math.sin(a)))*zoom));const maxRange=visible?Math.max(130,Math.min(330,visibleRadius)):510,range=visible?rand(Math.min(155,maxRange*.72),maxRange):rand(290,510);
      const {x,y}=arenaPoint(this.world,p.x+Math.cos(a)*range,p.y+Math.sin(a)*range,Math.max(60,e.r+8)),d=dist2(x,y,p.x,p.y);
      if(d>=(visible?Math.min(110,maxRange*.65):270)**2){best={x,y};break;}if(d>bestD){bestD=d;best={x,y};}
    }
    e.x=best.x;e.y=best.y;e.vx=0;e.vy=0;
  }
  _offscreenForArrival(e){
    const zoom=this.cam.zoom||1,w=(this.canvas.width/(this.dpr||1)||globalThis.innerWidth||800)/zoom,h=(this.canvas.height/(this.dpr||1)||globalThis.innerHeight||600)/zoom,pad=e.r*3+50;
    return Math.abs(e.x-this.cam.x)>w*.5+pad||Math.abs(e.y-this.cam.y)>h*.5+pad;
  }
  _maintainEnemyDensity(dt,profile){
    this.spawnClock+=dt;
    if(this.spawnClock<profile.interval)return;
    this.spawnClock=0;
    const p=this.player,hostiles=this.critters.filter(e=>e.mass>0&&e.kind!=="grazer"&&!e.boss);
    const near=hostiles.filter(e=>dist2(e.x,e.y,p.x,p.y)<650**2).length;
    if(near>=profile.localTarget)return;
    const count=Math.min(profile.localTarget-near,this.pressure>=5?3:2);
    let spawned=0;
    for(let i=0;i<count;i++){
      if(hostiles.length+spawned<profile.cap){this._spawnPressureBeast();spawned++;continue;}
      // A global cap must not make a large map feel empty. Recycle only remote living enemies.
      const remote=hostiles.find(e=>!e.arrival&&dist2(e.x,e.y,p.x,p.y)>1000**2&&this._offscreenForArrival(e));
      if(!remote)break;
      this._placeThreatNearPlayer(remote,this.hard);remote.aggressive=true;this._beginEnemyArrival(remote);
    }
  }
  _spawnPressureBeast() {
    // hostile appropriate to this depth, spawned at the edges, away from the player
    const p = this.player, z = this.zone;
    const pool = this.pressure>=5 ? ["hunter","lancer","urchin","mite","hunter","lancer"] : z >= 5 ? ["hunter", "hunter", "lancer", "lancer", "urchin"]
      : z >= 3 ? ["hunter", "hunter", "lancer", "urchin", "mite"]
      : z >= 1 ? ["hunter", "hunter", "lancer"]
      : ["hunter", "hunter"];
    pool.push(...['skitter','burster','leech','bulwark','harrier','brood','mimic'].filter((_,i)=>z>=Math.min(5,i)||this.pressure>=5));
    pool.push(DEPTH_SPECIES[z].id,DEPTH_SPECIES[z].id);
    const tanks=this.critters.filter(e=>e.tank&&e.mass>0).length;
    const heavyPool=["pressuretank",...(z>=1?["sporebastion"]:[]),...(z>=4?["pulsemaw"]:[]),...(z>=5?["broodmass"]:[])];
    const kind = tanks<Math.max(pressureTankLimit(z,this.pressure),heavyPool.length)&&Math.random()<.12?heavyPool[Math.floor(Math.random()*heavyPool.length)]:pool[Math.floor(Math.random()*pool.length)];
    const e = this._mkCritter(kind);
    this._placeThreatNearPlayer(e,this.hard);e.aggressive=true;
    // pressure beasts arrive hungry: slightly above the curve
    e.mass *= pressureProfile(this.pressure,z).massScale;if(e.tank){e.maxHp=Math.round(e.maxHp*pressureProfile(this.pressure,z).massScale);e.hp=e.maxHp;}
    this._syncR(e);
    this._beginEnemyArrival(e);this.critters.push(e);
  }

  dive(gate=this.gates.find(g=>g.whirlpool)) {
    if(!this._gateReady()||this.over||this.pendingEvolve)return;
    if(this.tutorial){if(this.tutorial.phase==="dive")this._completeTutorial();return;}
    const LAST = ZONE_SCORES.length - 1;
    if (this.zone >= LAST) { this._beginAscension(); return; }
    if(!gate?.whirlpool||!this.gates.includes(gate)||Math.hypot(this.player.x-gate.x,this.player.y-gate.y)>gate.r)return;
    this.descent=newDescent(gate,this.player,this.cam);this.descent.fromZone=this.zone;
    this.releaseAim();this.releaseArcoStrings();this.releaseSteering(true);this.music.clearPolyDrums?.();this.music.chime("dive");
    this.shots=[];this.enemyShots=[];this.hazards=[];this.swings=[];this.beams=[];this.rings=[];
    this.ui.hud(this._hudState());return true;
  }
  _advanceDescent(dt){
    const q=this.descent,p=this.player;if(!q)return;
    this.motionTime+=dt;releaseWeaponVisual(p);
    const step=advanceDescent(q,dt),u=step.u;
    if(!q.swapped){const k=Math.min(1,u/.32),v=k*k*(3-2*k);p.x=q.fromX+(q.gate.x-q.fromX)*v;p.y=q.fromY+(q.gate.y-q.fromY)*v;p.vx=p.vy=0;advanceBodyRig(p,dt);if(p.vox){advanceVoxTail(p,dt);advanceVoxFins(p,dt);}}
    if(step.swap){q.swapped=true;if(q.fromNursery)this._commitNurseryDescent();else this._commitDescent();}
    this.cam.x=p.x;this.cam.y=p.y;this.cam.zoom=descentVisual(q).zoom;
    if(step.done){this.descent=null;p.iframes=Math.max(p.iframes||0,1.3);if(q.fromNursery)this.ui.nurseryTravelDone?.();this.releaseSteering(true);this.releaseAim();this.releaseArcoStrings();this.cam.zoom=1.05;this.ui.hud(this._hudState());}
  }
  _commitDescent(){
    const from=this.zone;
    this.zone++;
    this.world = 2600 + this.zone * 350;
    // diving resets the pressure clock — the core risk/reward trade
    this.depthTime = 0; this.pressure = ngPlusTier(this.ngPlus); this._trickleT = 0;
    // keep player, move to center-ish, heal a little, keep mutations + weapons
    const p = this.player;
    p.x = this.world / 2; p.y = this.world / 2; p.vx = 0; p.vy = 0;
    p.mass += 5; p.hp=Math.min(p.maxHp,p.hp+25);p.iframes=1.3; this._syncR(p);
    this.cam.x = p.x; this.cam.y = p.y;
    this._buildWorldKeepPlayer();
    this.releaseArcoStrings();if(this.arco)this.arco.waves=[];this.music.setZone(this.zone); this.music.setPressure(this.pressure);this.music.setBoss(false);p.trail=[];p.prismNodes={};initWeaponVisual(p);resetBodyRig(p);if(p.vox)resetVoxTail(p); this.shots=[];this.rings=[];this.beams=[];
    this.ui.toast(`${ZONE_SCORES[from].name} → ${ZONE_SCORES[this.zone].name}<br><span style="opacity:.7">${ZONE_SCORES[this.zone].sub}</span>`);
    this.ui.hud(this._hudState());
  }
  _buildWorldKeepPlayer() {
    this._buildWorld();
  }

  _beginAscension() {
    if(this.won||this.over)return;
    if(!this.tutorial&&this.runRecord?.startedAtZero&&this.runRecord.peakPressure<2)this._awardSlot('low-pressure-victory');
    if(!this.debug&&!this.tutorial&&this.meta){this.meta.victory();this.ui.metaChanged?.();}
    this.won=true;this.releaseAim();this.releaseArcoStrings();this.releaseSteering(true);this.postAscension=false;this.ascendT=0;this.endingShown=false;this.pendingEvolve=false;this.pendingChoices=null;
    this.music.setBoss(false);this.music.setPressure(0);this.music.chime("win");
    this.enemyShots=[];this.shots=[];this.hazards=[];this.rings=[];this.beams=[];
    this.player.vx=this.player.vy=0;
    // The explosion already happened at the Maw's death; no second flash here.
  }
  _advanceAscension(dt){
    this.ascendT+=dt;this.motionTime+=dt;
    if(this.breach)this.breach.age+=dt;
    for(const q of this.particles){q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=Math.max(0,1-dt*1.5);q.vy*=Math.max(0,1-dt*1.5);}
    this.particles=this.particles.filter(q=>q.life>0);
    if(this.ascendT>=.8&&!this.endingShown){
      this.endingShown=true;this.postAscension=true;const p=this.player;this.critters=[];this.foods=[];
      // Fallback is for old fixture/direct ascension calls, not normal play.
      const vortex=this.gates.find(q=>q.ascending)||{...deathWhirlpool(p,this.time-1),r:125,ascending:true,exitDepths:true};
      this.gates=[vortex];if(!this.breach){this.breach=makeBreach(this.world);this.breach.opened=true;this.breach.age=2;}
      this.breach.eligible=!!this.labyrinthEligible;if(this.labyrinthEligible)this.gates.push(this.breach);
      this.ui.win?.(this._scoreTotal(),{nodes:p.nodes,mastered:mutationInventory(p.muts).filter(m=>m.super).length,synergies:p.synergies.length,combo:this.maxCombo,form:p.form,superDNA:this.runSuperDNA,labyrinthEligible:this.labyrinthEligible});
    }
  }

  _ascensionPortalTick(dt){
    this.motionTime+=dt*this.motionScale;if(this.breach)this.breach.age+=dt;this._movePlayer(dt);const p=this.player;
    for(const gate of this.gates){
      if(gate.wallBreach){if(breachContact(gate,p)){this._beginFinalTravel(gate,"labyrinth");return;}continue;}
      if(gate.ascending&&vortexPull(gate,p,dt,this.time,true)){this._beginFinalTravel(gate,"ascent");return;}
    }
    this.ui.hud(this._hudState());
  }
  _beginFinalTravel(gate,kind){
    if(this.descent||!this.postAscension&&!(gate.sanctuaryReturn&&this._gateReady()))return false;
    const q=newDescent(gate,this.player,this.cam);q.travelKind=kind;q.duration=kind==="ascent"?ASCENT_SECONDS:BREACH_TRAVEL_SECONDS;
    q.fromZone=this.zone;this.descent=q;this.releaseSteering(true);this.releaseAim();this.releaseArcoStrings();this.music.clearPolyDrums?.();this.music.chime("dive");return true;
  }
  _advanceFinalTravel(dt){
    const q=this.descent,p=this.player;if(!q)return;this.motionTime+=dt;const step=advanceDescent(q,dt),u=step.u;
    if(!q.swapped){const k=Math.min(1,u/.46),v=k*k*(3-2*k),targetX=q.travelKind==="labyrinth"?q.gate.wallX+q.gate.nx*120:q.gate.x,targetY=q.travelKind==="labyrinth"?q.gate.wallY+q.gate.ny*120:q.gate.y;p.x=q.fromX+(targetX-q.fromX)*v;p.y=q.fromY+(targetY-q.fromY)*v;p.vx=p.vy=0;advanceBodyRig(p,dt);if(p.vox){advanceVoxTail(p,dt);advanceVoxFins(p,dt);}}
    if(step.swap){q.swapped=true;if(q.travelKind==="ascent"&&(q.gate.sanctuaryReturn||this.sanctuaryEconomy()&&!this.labyrinth)){this._returnExpeditionToSanctuary(q);return;}if(q.travelKind==="ascent"&&this.ui.returnToNursery){this.ui.returnToNursery(q);return;}if(q.travelKind==="labyrinth"&&!this.enterLabyrinth()){this.descent=null;return;}}
    this.cam.x=p.x;this.cam.y=p.y;this.cam.zoom=descentVisual(q).zoom;
    if(step.done){this.descent=null;this.releaseSteering(true);this.releaseAim();this.releaseArcoStrings();if(this.nursery){this.cam.zoom=.94;this.ui.nurseryArrived?.();this.ui.sanctuaryCheckpoint?.();return;}if(q.travelKind==="ascent"&&!this.nursery){this.postAscension=false;this.running=false;this.ui.exitDepths?.();return;}p.iframes=Math.max(p.iframes||0,1.3);this.cam.zoom=1.05;this.ui.hud(this._hudState());}
  }
  enterLabyrinth(seed=Date.now()){
    if(!this.won||!this.endingShown||!this.labyrinthEligible||this.tutorial||this.labyrinth||!this.player||!this.meta?.profile.wins)return false;
    this.labyrinth=generateContinuousMaze(seed);this.breach=null;this.mawRupture=null;this.meta?.visitLabyrinth?.();this.ui.metaChanged?.();this.postAscension=false;this.won=false;this.over=false;this.paused=false;this.endingShown=false;this.pendingEvolve=false;this.pendingChoices=null;
    this.world=MAZE_WORLD;this.pressure=0;this.depthTime=0;this.overpressure=0;this.formRewardPending=false;this.formRewardClaimed=false;this.depthNodes=0;
    this.player.hp=Math.min(this.player.maxHp,this.player.hp+this.player.maxHp*.25);this.releaseSteering(true);this.releaseAim();
    this._initializeMaze();this.ui.toast("<b>THE LABYRINTH</b> · Explore freely. Defeat all five residents to open the Architect’s lair.");return true;
  }
  _initializeMaze(savedAnchor=null){
    this._resetDnaEconomy("labyrinth",savedAnchor);
    const lab=this.labyrinth,room=lab.maze,p=this.player;
    this.music.clearPolyDrums?.();this.releaseArcoStrings();if(this.arco)this.arco.waves=[];
    this.critters=[];this.enemyShots=[];this.shots=[];this.hazards=[];this.rings=[];this.beams=[];this.swings=[];this.particles=[];this.floaters=[];this.gates=[];this.foods=[];this.boss=null;
    if(p.vox){p.vox.waves=[];p.vox.prey=[];}
    Object.assign(p,room.center,{vx:0,vy:0,iframes:Math.max(p.iframes||0,1.25),trail:[],prismTarget:null,prismCharge:0,prismNodes:{}});this.poly=carryPolyState(this.poly,p);initWeaponVisual(p);resetBodyRig(p);if(p.vox)resetVoxTail(p);this.cam.x=p.x;this.cam.y=p.y;this.cam.zoom=1.05;
    const rng=seededRoomRandom(lab.seed);this.habitat=[];this.motes=[];this.ambientSwimmers=[];
    for(const cell of room.tiles.values()){if(cell.gate)continue;for(let i=0;i<4;i++){const x=520+cell.x*520+85+rng()*350,y=520+cell.y*520+85+rng()*350;this.habitat.push({x,y,s:25+rng()*58,kind:["rib","flesh","pods","coral","rock","grass"][Math.floor(rng()*6)],hue:165+rng()*125,seed:rng()*TAU,angle:rng()*TAU,layer:1});}for(let i=0;i<3;i++)this.motes.push({x:520+cell.x*520+rng()*520,y:520+cell.y*520+rng()*520,s:1+rng()*2,p:rng()*9,z:1});}
    for(const r of lab.residents){
      if(r.kind==="prism"||r.kind==="gravity"){this._spawnAncient(r.kind,r);continue;}
      const e=this._mkCritter(r.kind);Object.assign(e,{x:r.x,y:r.y,labResident:true,residentId:r.id,homeX:r.x,homeY:r.y,maxHp:Math.round((42000+r.id*8000)*ngPlusProfile(this.ngPlus,7).health),hp:Math.round((42000+r.id*8000)*ngPlusProfile(this.ngPlus,7).health),vx:0,vy:0});this._syncR(e);this._contain(e,e.r+8);this.critters.push(e);
    }
    this._spawnArchitect(lab.rooms[lab.boss].center);lab.initialized=true;this.boss=null;exploreMaze(lab,p);this.music.setLabyrinth?.(0,1);this.music.setBoss(false);this.ui.hud(this._hudState());
  }
  _enterLabRoom(id,from=null){if(this.labyrinth?.continuous&&!this.labyrinth.initialized){this.labyrinth.initialized=true;this._initializeMaze();}}
  _mazePopulation(dt){
    const lab=this.labyrinth,p=this.player;if(this.boss?.architect||lab.finished)return;
    lab.spawnClock+=dt;if(lab.spawnClock<.85)return;lab.spawnClock=0;
    const normal=this.critters.filter(e=>e.mass>0&&!e.labResident&&!e.boss&&e.labKind!=="organ"),target=this.hard?26:20,near=normal.filter(e=>Math.hypot(e.x-p.x,e.y-p.y)<1050);
    if(near.length>=target)return;
    if(normal.length>=target){const remote=normal.find(e=>!e.arrival&&Math.hypot(e.x-p.x,e.y-p.y)>1800);if(!remote)return;remote.mass=0;}
    const kinds=["crawler","splitter","tunneler","turret","symbiont","chorister","carapace","mine","leech","orbiter","sniper","spawner"];
    for(let i=0;i<18;i++){const a=Math.random()*TAU,d=300+Math.random()*500,x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d;if(!this._inside(x,y,85)||!this._lineClear(p.x,p.y,x,y,20))continue;if(!lab.maze.open&&Math.hypot(x-lab.rooms[lab.boss].center.x,y-lab.rooms[lab.boss].center.y)<780)continue;this._spawnLabEnemy(kinds[Math.floor(Math.random()*kinds.length)],x,y);break;}
  }
  _spawnLabEnemy(kind,x,y,scale=1,parent=null){
    const e=this._mkCritter("hunter"),room=this._room(),d=this.labyrinth?.continuous?Math.min(11,localMazeRegion(this.labyrinth,{x,y}).depth):room.depth;
    const cfg={crawler:[1450,185,.82],splitter:[1950,110,.96],tunneler:[1600,150,.10],turret:[1750,0,.54],symbiont:[1400,100,.34],chorister:[1700,125,.68],fragment:[520,205,.96],organ:[7800,0,.16],carapace:[3400,95,.12],mine:[1250,55,.02],leech:[1800,210,.91],orbiter:[1550,180,.58],sniper:[2000,90,.20],spawner:[2650,70,.75]}[kind];
    Object.assign(e,roomPoint(room,x,y,55),{labKind:kind,kind:"hunter",mass:(cfg[0]+d*180)*scale*ngPlusProfile(this.ngPlus,7).health,hue:cfg[2],labSpeed:cfg[1],labCd:1.1+Math.random()*1.7,labTell:0,vx:0,vy:0,aggressive:true,biteMul:kind==="organ"?.5:1.45});
    e.labMax=e.mass;this._syncR(e);this._contain(e,e.r+10);this._beginEnemyArrival(e,parent?"brood":kind==="organ"?"sac":kind==="turret"||kind==="spawner"?"wall":null,parent);this.critters.push(e);return e;
  }
  _labBullet(x,y,angle,speed=270,dmg=22,r=7){
    if(this.enemyShots.length<140)this.enemyShots.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:4,r,dmg});
  }
  _labEnemyAI(e,dt){
    const p=this.player,room=this._room(),kind=e.labKind||"crawler",dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx);
    e.labCd-=dt;
    if(e.stunT>0){e.stunT-=dt;e.vx*=Math.max(0,1-dt*7);e.vy*=Math.max(0,1-dt*7);return;}
    const line=this._lineClear(e.x,e.y,p.x,p.y,8),nav=roomPathTarget(room,e.x,e.y,p.x,p.y,e.r+10),na=Math.atan2(nav.y-e.y,nav.x-e.x);
    let speed=e.labSpeed||0,heading=line?a:na;
    if(kind==="crawler"&&line){heading+=Math.sin(this.time*2+e.seed)*.48;}
    if(kind==="turret"||kind==="organ"){speed=0;if(e.labCd<=0&&line){for(let j=-1;j<=1;j++)this._labBullet(e.x,e.y,a+j*.24,275,kind==="organ"?29:23);e.labCd=2.3;}}
    if(kind==="tunneler"){if(e.labTell>0){e.labTell-=dt;speed=0;if(e.labTell<=0){e.labRush=.55;e.labAngle=a;}}else if(e.labRush>0){e.labRush-=dt;heading=e.labAngle;speed=390;}else if(e.labCd<=0&&line&&d<550){e.labTell=.65;e.labCd=3.1;speed=0;}}
    if(kind==="symbiont"){const ally=this.critters.filter(o=>o!==e&&!o.boss&&o.mass>0&&!o.arrival&&o.labKind!=="organ").sort((u,v)=>u.mass-v.mass)[0];if(ally){const dist=Math.hypot(ally.x-e.x,ally.y-e.y);if(dist<210&&this._lineClear(e.x,e.y,ally.x,ally.y))ally.mass=Math.min(ally.labMax||ally.mass,ally.mass+dt*28);else{const q=roomPathTarget(room,e.x,e.y,ally.x,ally.y,e.r+10);heading=Math.atan2(q.y-e.y,q.x-e.x);}}}
    if(kind==="chorister"&&line){if(d<210)heading=a+Math.PI;else if(d<340)heading=a+Math.PI*.5;if(e.labCd<=0){this._labBullet(e.x,e.y,a,310,27);for(const o of this.critters)if(o!==e&&o.mass>0&&!o.arrival&&!o.boss&&Math.hypot(o.x-e.x,o.y-e.y)<250){const angle=Math.atan2(p.y-o.y,p.x-o.x);if(this._lineClear(o.x,o.y,p.x,p.y))this._labBullet(o.x,o.y,angle,245,19);}e.labCd=3.4;}}
    if(kind==="carapace")speed*=.85;
    if(kind==="mine"&&line&&d<150&&e.labCd<=0){for(let i=0;i<10;i++)this._labBullet(e.x,e.y,i*TAU/10,180,23,6);e.labCd=3.2;}
    if(kind==="leech"&&line&&d<e.r+p.r+15){if(e.labCd<=0){this._damagePlayer(12,e.x,e.y);e.labCd=.8;}e.mass=Math.min(e.labMax,e.mass+dt*40);}
    if(kind==="orbiter"&&line){heading=a+(d<220?Math.PI*.72:Math.PI*.32);if(e.labCd<=0){for(let j=-1;j<=1;j++)this._labBullet(e.x,e.y,a+j*.4,260,24);e.labCd=2.2;}}
    if(kind==="sniper"){if(e.labTell>0){e.labTell-=dt;speed=0;if(e.labTell<=0){this._labBullet(e.x,e.y,e.labAngle,560,42,7);e.labCd=3.1;}}else if(line&&d<720&&e.labCd<=0){e.labTell=.95;e.labAngle=a;speed=0;}else if(line&&d<340)heading=a+Math.PI;}
    if(kind==="spawner"&&line&&e.labCd<=0&&this.critters.filter(o=>o.mass>0).length<18){const q=this._point(e.x+Math.cos(a)*65,e.y+Math.sin(a)*65,55);this._spawnLabEnemy("fragment",q.x,q.y,1,e);e.labCd=5;}
    e.labMax=e.labMax||e.mass;e.vx+=(Math.cos(heading)*speed-e.vx)*Math.min(1,dt*4);e.vy+=(Math.sin(heading)*speed-e.vy)*Math.min(1,dt*4);
  }
  _labyrinthTick(dt){
    const lab=this.labyrinth,p=this.player,room=exploreMaze(lab,p);
    if(lab.bossDefeated){if(!lab.finale)this._finishLabyrinthVictory();return true;}
    if(this.sanctuaryEconomy()){const mouth=mazeChannels(lab).find(m=>channelContact(m,p));if(mouth&&this._beginLabyrinthChannel(mouth,true))return true;}
    const active=this.critters.filter(e=>e.boss&&e.mass>0&&(!e.architect||lab.maze.open&&room.id===lab.boss)&&Math.hypot(e.x-p.x,e.y-p.y)<950).sort((a,b)=>dist2(a.x,a.y,p.x,p.y)-dist2(b.x,b.y,p.x,p.y))[0]||null;
    if(active!==this.boss){this.boss=active;this.music.setBoss(!!active);this.music.setLabyrinth?.(0,active?.architect?3+active.labPhase:active?3:1);}
    this._mazePopulation(dt);
    // Sanctuary and hidden organ rewards are independent of passing enemies.
    if(room.type==="resident"&&room.reward&&!room.cleared)return false;
    if((room.type==="heal"||room.type==="secret"||room.type==="resident"&&room.reward&&room.cleared)&&!room.claimed&&Math.hypot(p.x-room.center.x,p.y-room.center.y)<65){
      room.claimed=true;
      if(room.type==="heal"){p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.35);this.ui.toast("Symbiotic sanctuary · 35% vitality restored");}
      else if(room.reward==="cache"||this.hard){p.dnaXP+=dnaCost(p)*.65;this.ui.toast("Hidden DNA cache · evolution energy recovered");}
      else if(p.sequence){const id=room.reward,w=COMPONENTS.find(c=>c.id===id);if(w){this.meta?.discover(id);this.ui.metaChanged?.();if(this.sanctuaryEconomy()){this.secretCredits??={};this.secretCredits[id]=(this.secretCredits[id]||0)+1;this.ui.toast(w.name+" discovered · free component at Sanctuary");return false;}this.pendingSecret=true;this.pendingEvolve=true;this.pendingChoices=[{...w,component:true,secretReward:true}];this.ui.evolve(this.pendingChoices,"secret");return true;}else p.dnaXP+=dnaCost(p)*.65;}
      else{const id=room.reward,w=WEAPONS.find(w=>w.id===id),name=w.name,newUnlock=this.meta?.discover(id);this.ui.metaChanged?.();this.ui.toast(newUnlock?(this.meta.saved?name+" permanently unlocked":name+" unlocked for now · save unavailable"):name+" discovered");if(this.meta?.profile.unlocked.includes(id)){if(!this.acquireWeapon(id)){this.pendingSecret=true;this.pendingEvolve=true;this.pendingChoices=[{...w,weapon:true,secretReward:true}];this.ui.evolve(this.pendingChoices,"secret");return true;}}}
      this.music.chime("evolve");this._burst(p.x,p.y,"#d7ffe6",30,200);
    }
    return false;
  }
  _spawnAncient(id,site){
    const e=this._mkCritter("leviathan"),q={x:site.x,y:site.y};
    Object.assign(e,q,{ancient:true,boss:true,weaponId:id,name:id==="prism"?"The Prismatic Sentinel":"The Gravitic Leviathan",mass:380,r:92,hue:id==="prism"?.52:.74,maxHp:Math.round((id==="prism"?125000:165000)*ngPlusProfile(this.ngPlus,7).health),hp:Math.round((id==="prism"?125000:165000)*ngPlusProfile(this.ngPlus,7).health),vx:0,vy:0,labCd:2,aimT:0,recovery:0,aimFace:0,mechanic:"Ancient organ guardian",special:null});
    Object.assign(e,{labResident:true,residentId:site.id,homeX:q.x,homeY:q.y});initWeaponVisual(e,true);this._contain(e,e.r+8);this.critters.push(e);
  }
  _ancientAI(e,dt){
    const p=this.player,dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx);advanceWeaponVisual(e,dt);advanceBodyRig(e,dt*this.motionScale);e.recovery=Math.max(0,e.recovery-dt);
    if(e.special){const q=e.special;q.t-=dt;e.vx*=Math.max(0,1-dt*6);e.vy*=Math.max(0,1-dt*6);this.music.setBossTell(.25+.75*(1-Math.max(0,q.t)/q.total));
      if(q.kind==="prism"&&q.active){q.a+=Math.max(-dt*.65,Math.min(dt*.65,Math.atan2(Math.sin(a-q.a),Math.cos(a-q.a))));e.aimFace=q.a;const end=roomRayEnd(this._room(),e.x,e.y,e.x+Math.cos(q.a)*900,e.y+Math.sin(q.a)*900,0);q.end=end;const along=dx*Math.cos(q.a)+dy*Math.sin(q.a),side=Math.abs(dx*Math.sin(q.a)-dy*Math.cos(q.a));if(along>0&&along<Math.hypot(end.x-e.x,end.y-e.y)&&side<30+p.r*.5)this._damagePlayer(35+q.charge*24,e.x,e.y);q.charge+=dt;}
      if(q.kind==="gravity"&&q.active){const dd=Math.hypot(q.x-p.x,q.y-p.y)||1;if(dd<q.r&&this._lineClear(q.x,q.y,p.x,p.y)){p.vx+=(q.x-p.x)/dd*dt*1200;p.vy+=(q.y-p.y)/dd*dt*1200;}}
      if(q.t<=0){if(!q.active){q.active=true;q.t=q.kind==="prism"?2.1:1.4;q.total=q.t;q.charge=0;triggerWeaponVisual(e,{interval:2,reach:800},e.aimFace);this.music.weaponNote(e.weaponId);}
        else{if(q.kind==="gravity"){this.rings.push({x:q.x,y:q.y,r:q.r,grow:25,life:.6,max:.6,color:"#c0a0ff"});if(Math.hypot(p.x-q.x,p.y-q.y)<q.r&&this._lineClear(q.x,q.y,p.x,p.y))this._damagePlayer(75,q.x,q.y);}e.special=null;e.recovery=1.15;e.labCd=2;this.music.setBossTell(0);}}
      return;}
    const nav=roomPathTarget(this._room(),e.x,e.y,p.x,p.y,e.r+8),heading=Math.atan2(nav.y-e.y,nav.x-e.x);e.aimFace=a;
    const speed=e.recovery>0?35:d<240?45:105;e.vx+=(Math.cos(heading)*speed-e.vx)*dt*2;e.vy+=(Math.sin(heading)*speed-e.vy)*dt*2;e.labCd-=dt;
    if(e.labCd<=0&&e.recovery<=0&&this._lineClear(e.x,e.y,p.x,p.y)){
      const kind=e.weaponId,q={kind,a,x:p.x,y:p.y,r:190,t:1.15,total:1.15,active:false};if(kind==="gravity")Object.assign(q,this._point(p.x,p.y,100));e.special=q;e.mechanic=kind==="prism"?"Prismatic beam · break its tracking":"Gravity seed · escape the pull";this.ui.toast(e.mechanic);}
  }
  _drawAncientWarning(ctx,e){const q=e.special;if(!q)return;ctx.save();if(q.kind==="prism"){const end=q.end||roomRayEnd(this._room(),e.x,e.y,e.x+Math.cos(q.a)*900,e.y+Math.sin(q.a)*900);ctx.strokeStyle=q.active?"#d1faff":"#86d8ef";ctx.globalAlpha=q.active?.54:.20;ctx.lineWidth=q.active?30:64;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(end.x,end.y);ctx.stroke();if(q.active){ctx.globalAlpha=.8;ctx.lineWidth=4;ctx.stroke();}}else{ctx.fillStyle=q.active?"#9864d52d":"#9864d51c";ctx.strokeStyle="#b99be4";ctx.lineWidth=2;ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,TAU);ctx.fill();ctx.stroke();for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(q.x,q.y,q.r*(.2+i*.22),this.motionTime*2+i,this.motionTime*2+i+Math.PI*1.3);ctx.stroke();}}ctx.restore();}
  _spawnArchitect(site){
    const e=this._mkCritter("leviathan");Object.assign(e,site,{architect:true,boss:true,name:"The Primordial Architect",mass:450,r:124,hue:.82,phaseHp:[240000,320000,440000].map(hp=>Math.round(hp*ngPlusProfile(this.ngPlus,7).health)),maxHp:Math.round(240000*ngPlusProfile(this.ngPlus,7).health),hp:Math.round(240000*ngPlusProfile(this.ngPlus,7).health),vx:0,vy:0,labPhase:0,labCd:2.6,labIndex:0,mechanic:"Architect · Phase I",special:null,recovery:0,shellT:0,aimT:0});
    e.labResident=true;e.homeX=site.x;e.homeY=site.y;this.critters.push(e);
  }
  _nextArchitectPhase(e){e.labPhase++;e.maxHp=e.phaseHp[e.labPhase];e.hp=e.maxHp;e.labCd=1.7;e.labIndex=0;e.special=null;e.recovery=1.2;e.shellT=0;e.poisonT=0;e.poisonDps=0;this.enemyShots=[];for(const o of this.critters)if(o.labKind==='organ')o.mass=0;e.mechanic='Architect · Phase '+['I','II','III'][e.labPhase];this.music.setLabyrinth?.(this._room().theme,3+e.labPhase);this.music.chime('evolve');this._burst(e.x,e.y,'#d9aaff',60,380);this.ui.toast('<b>ARCHITECT PHASE '+['I','II','III'][e.labPhase]+'</b> · New vital organ');}
  _architectAI(e,dt){
    const p=this.player,phase=e.labPhase;
    e.recovery=Math.max(0,(e.recovery||0)-dt);
    const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx);
    if(e.special){const q=e.special;q.t-=dt;e.vx*=Math.max(0,1-dt*7);e.vy*=Math.max(0,1-dt*7);this.music.setBossTell(.2+.8*(1-Math.max(0,q.t)/q.total));if(q.t<=0){e.special=null;this._resolveArchitect(e,q);}return;}
    if(e.recovery>0){e.vx*=Math.max(0,1-dt*6);e.vy*=Math.max(0,1-dt*6);return;}
    e.vx+=(dx/d*(75+phase*23)-e.vx)*dt*2;e.vy+=(dy/d*(75+phase*23)-e.vy)*dt*2;e.labCd-=dt;
    if(e.labCd>0)return;
    const patterns=phase===0?["lattice","organs","burst"]:phase===1?["lattice","collapse","organs","spiral"]:["refuge","lattice","collapse","spiral","organs"];
    const kind=patterns[e.labIndex++%patterns.length],q={kind,a,x:p.x,y:p.y,t:kind==="refuge"?2.35:kind==="collapse"?1.65:1.2};
    if(kind==="refuge")Object.assign(q,this._point(p.x+Math.cos(a+Math.PI*.5)*200,p.y+Math.sin(a+Math.PI*.5)*200,110));
    if(kind==="collapse")q.circles=Array.from({length:5},(_,i)=>({...this._point(p.x+Math.cos(i*TAU/5)*145*(i>0),p.y+Math.sin(i*TAU/5)*145*(i>0),80),r:85}));
    q.total=q.t;e.special=q;e.labCd=phase===2?2.2:phase===1?2.8:3.5;e.mechanic={lattice:"Neural lattice · avoid rays",organs:"Regeneration · destroy organs",burst:"Pulse barrage · evade",collapse:"Tissue collapse · leave circles",spiral:"Spiral barrage · weave",refuge:"Extinction · reach refuge"}[kind];this.ui.toast(e.mechanic);
  }
  _resolveArchitect(e,q){
    const p=this.player,phase=e.labPhase,dist=(x,y)=>Math.hypot(p.x-x,p.y-y);e.recovery=.85;this.music.setBossTell(1);
    if(q.kind==="lattice"){const n=phase?6:4;for(let i=0;i<n;i++){const a=q.a+i*TAU/n,dx=Math.cos(a),dy=Math.sin(a),x=p.x-e.x,y=p.y-e.y;this.beams.push({x1:e.x,y1:e.y,x2:e.x+dx*1400,y2:e.y+dy*1400,life:.35,max:.35,color:"#db80ff"});if(x*dx+y*dy>0&&Math.abs(x*dy-y*dx)<44)this._damagePlayer(58,e.x,e.y);}}
    if(q.kind==="organs"){const existing=this.critters.filter(c=>c.labKind==="organ"&&c.mass>0).length;for(let i=0;i<Math.max(0,3-existing);i++){const a=i*TAU/3+q.a,v=this._point(e.x+Math.cos(a)*205,e.y+Math.sin(a)*205,65);const organ=this._spawnLabEnemy("organ",v.x,v.y,1+phase*.5);organ.hue=.16;}e.recovery=.4;}
    if(q.kind==="collapse"){for(const v of q.circles){this.rings.push({x:v.x,y:v.y,r:v.r,grow:45,life:.5,max:.5,color:"#ff855c"});if(dist(v.x,v.y)<v.r)this._damagePlayer(64,v.x,v.y);}}
    if(q.kind==="burst"||q.kind==="spiral"){const n=phase===2?24:18;for(let i=0;i<n;i++){const a=q.a+i*TAU/n;this._labBullet(e.x,e.y,a,240+(q.kind==="spiral"?i*9:0),30+phase*5,8);if(phase===2&&i%2===0)this._labBullet(e.x,e.y,a+.12,170,25,6);}}
    if(q.kind==="refuge"){this.rings.push({x:q.x,y:q.y,r:100,grow:0,life:.55,max:.55,color:"#85ffca"});if(dist(q.x,q.y)>100)this._damagePlayer(95,e.x,e.y);}
  }
  _drawArchitectWarning(ctx,e){
    const q=e.special;ctx.save();const circle=(x,y,r,s,f)=>{ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=f;ctx.fill();ctx.strokeStyle=s;ctx.lineWidth=3;ctx.setLineDash([8,6]);ctx.stroke();ctx.setLineDash([]);};
    if(this.critters.some(c=>c.labKind==="organ"&&c.mass>0))circle(e.x,e.y,e.r*1.2,"#ffd479","#ffe07318");
    if(q){if(q.kind==="lattice"){ctx.strokeStyle="#d98bff";ctx.globalAlpha=.22;ctx.lineWidth=88;const n=e.labPhase?6:4;for(let i=0;i<n;i++){const a=q.a+i*TAU/n;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(a)*1400,e.y+Math.sin(a)*1400);ctx.stroke();}ctx.globalAlpha=1;}
      else if(q.kind==="collapse")for(const v of q.circles)circle(v.x,v.y,v.r,"#ff986d","#ff724b24");
      else if(q.kind==="refuge"){circle(q.x,q.y,100,"#85ffca","#6effab32");ctx.fillStyle="#d5ffed";ctx.font="700 15px system-ui";ctx.textAlign="center";ctx.fillText("REFUGE",q.x,q.y);}
      else circle(e.x,e.y,e.r+24,"#ffd479","#ffd47918");}
    ctx.restore();
  }
  _drawLabReward(ctx){
    const room=localMazeRegion(this.labyrinth,this.player);if(room.claimed||!(room.type==="secret"||room.type==="heal"||room.type==="resident"&&room.reward&&room.cleared))return;const {x,y}=room.center,r=26+Math.sin(this.motionTime*4)*4;ctx.save();ctx.strokeStyle="#b9f9d3";ctx.fillStyle="#6ef6bd44";ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.stroke();ctx.font="700 11px system-ui";ctx.textAlign="center";ctx.fillStyle="#d6ffe9";ctx.fillText(room.type==="heal"?"SANCTUARY":"ANCIENT ORGAN",x,y+r+15);ctx.restore();
  }
  _drawLabGuide(ctx,w,h){
    const room=this._room();if(this.won)return;
    const p=this.player,lab=this.labyrinth,targets=lab.maze.open?[lab.rooms[lab.boss].center]:lab.residents.filter(r=>!lab.defeated.has(r.id));const target=targets.slice().sort((a,b)=>dist2(p.x,p.y,a.x,a.y)-dist2(p.x,p.y,b.x,b.y))[0];if(!target)return;const q=this._worldToScreen(target.x,target.y);if(q.x>15&&q.x<w-15&&q.y>85&&q.y<h-40)return;
    const waypoint=roomPathTarget(room,p.x,p.y,target.x,target.y,p.r+8),pos=this._worldToScreen(p.x,p.y),a=Math.atan2(waypoint.y-p.y,waypoint.x-p.x);ctx.save();ctx.translate(pos.x+Math.cos(a)*58,pos.y+Math.sin(a)*58);ctx.rotate(a);ctx.fillStyle="#8ee8cb";ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-6,-5);ctx.lineTo(-6,5);ctx.closePath();ctx.fill();ctx.restore();
  }

  _scoreTotal() {
    return Math.floor(this.eatenMass + this.maxCombo * 25 + this.zone * 400 + (this.player ? this.player.mass : 0));
  }
  _hudState() {
    const p = this.player;
    const cost=this._nextDnaCost(),dna = clamp(p.dnaXP / cost, 0, 1);
    const wname=weaponStats(p).w.name+(p.weaponId==="resonator"&&p.resonatorMode?" · "+resonatorMode(p.resonatorMode).name:"");
    return {
      labyrinth:this.labyrinth?{room:"Living maze",cleared:this.labyrinth.cleared,visited:this.labyrinth.rooms.filter(r=>r.visited).length,locked:!this.labyrinth.maze.open,remaining:this.labyrinth.residents.length-this.labyrinth.defeated.size,total:this.labyrinth.residents.length,map:{...mazeMap(this.labyrinth,p),channels:this.sanctuaryEconomy()?mazeChannelMap(this.labyrinth):[]},objective:this.boss?.mechanic||(this.labyrinth.maze.open?"Find the Architect":"Hunt the permanent residents")}:null,debug:!!this.debug,tutorial:!!this.tutorial,zone: this.zone, zoneName: this.debug?"Debug arena":this.labyrinth?"The Labyrinth":this.tutorial?"Practice shallows":ZONE_SCORES[this.zone].name, zoneSub: this.music.score?.()?.sub||ZONE_SCORES[this.zone].sub,
      mass: p.mass, stage: this.depthNodes, stages: ROW_SIZE, mutationLevel:p.nodes, dnaXP:p.dnaXP, dnaNeeded:cost, bankedMutations:this.bankedMutationCount||0, form:p.form, generation:p.stage, synergyNames:p.synergies.join(" · "), dna, combo: this.combo,
      score: this._scoreTotal(), muts: p.muts.map((m) => m.glyph).join(" "),mutationIcons:mutationInventory(p.muts),
      
      key: this.music.keyLabel(),
      pressure: this.pressure, maxPressure: this.maxPressure,
      depthTime: this.depthTime, pressGrace: this.pressGraceSec, pressTick: this.pressTickSec,
      weapon: wname,weaponSlots:Array.from({length:this.slotCapacity()},(_,i)=>{const id=this.loadout()[i],w=id==="arco"?ARCO_WEAPON:WEAPONS.find(w=>w.id===id);return w?{id:w.id,name:w.name,glyph:w.glyph,hue:w.hue,active:id===p.weaponId}:null;}),hp:p.hp,maxHp:p.maxHp,gateReady:this._gateReady(),bossName:this.boss?.name,bossMechanic:this.boss?.special?BOSS_SPECIALS[this.zone][0]:this.boss?.shellT>0?'Crystal Shell':this.boss?.recovery>0?'Exposed':'',bossHp:this.boss?.hp,bossMaxHp:this.boss?.maxHp,bossPhase:this.boss?.architect?this.boss.labPhase:null,bossPhaseHp:this.boss?.phaseHp||null,postAscension:!!this.postAscension,descending:!!this.descent,travelKind:this.descent?.travelKind||null,formRewardPending:this.formRewardPending,overpressure:this.overpressure,energyMul:(1+this.zone*.55)*this._dnaRewardMultiplier(),ngPlus:ngPlusTier(this.ngPlus),
      needler: p.needler || 0,
    };
  }

  // ---------- simulation ----------
  _reportArcoError(stage,error){const message=stage+": "+String(error?.message||error);this.arcoLastError=message;console.error("Arco "+stage,error);this.ui.runtimeError?.(message);}
  _frame(now) {
    if (!this.running) return;const frameRun=this._runId;
    const dt=clamp((now-this.loopT)/1000,0,.05);this.loopT=now;if(this.visualMorph&&!(this.debug&&this.paused))advanceThemeMorph(this.visualMorph,dt);
    let stage="simulation";
    try{
      const rhythm=this.music.pulseState();this.rhythm=rhythm;this.beatPulse=rhythm.pulse;this.motionScale=rhythm.motion;
      if(!this.paused&&!this.pendingEvolve){
        const steps=dt>.02?2:1;
        for(let i=0;i<steps&&!this.pendingEvolve&&frameRun===this._runId;i++)this._step(dt/steps);
      }
      if(frameRun!==this._runId)return;
      if(this.player?.weaponId==="arco"&&(this.paused||this.pendingEvolve||this.over||this.won))this.releaseArcoStrings();
      stage="camera";
      if(this.player&&(!this.won||this.postAscension||this.descent)&&!this.over)this._followCamera(dt);
      stage="render";this._render();
    }catch(error){
      const part=this.arcoRenderStage||"unknown",cosmetic=stage==="render"&&(part.startsWith("resident:")||part.startsWith("resident-apex:")||part==="player");
      if(this.mode!=="arco"&&!cosmetic)throw error;
      // Keep the error visible and the UI alive instead of silently losing
      // the requestAnimationFrame chain. Never continue a corrupt simulation.
      if(stage==="render"){
        this.arcoRenderFaults=this.arcoRenderFaults||new Set();
        // Fall back to the normal body first. Never change the saved Apex setting.
        const fallback=part==="player"?(this.player?.apexSkin?"player-apex:":"player:")+(this.player?.weaponId||"unknown"):part;
        if(!this.arcoRenderFaults.has(fallback))console.error("Organism drawing fallback: "+fallback,error);
        this.arcoRenderFaults.add(fallback);
        if(!cosmetic)this._reportArcoError("draw "+part,error);
        // Reset canvas transforms, clipping and unmatched saves after an exception.
        this.canvas.width=this.canvas.width;
      }else{this._reportArcoError(stage,error);this.paused=true;this.releaseArcoStrings();this.releaseSteering(true);this.ui.runtimePause?.();}
    }
    if(this.running){const myRun=this._runId;requestAnimationFrame(t=>{if(myRun===this._runId)this._frame(t);});}
  }

  _followCamera(dt){
    const p=this.player,cam=this.cam;
    if(this.channelTravel){cam.x=p.x;cam.y=p.y;cam.zoom=1.05;return;}
    if(this.descent){cam.x=p.x;cam.y=p.y;cam.zoom=descentVisual(this.descent).zoom;return;}
    if(this.hatch){const room=SANCTUARY_ROOMS.find(r=>r.id==="hatchery"),w=this.canvas.width/this.dpr||innerWidth,h=this.canvas.height/this.dpr||innerHeight,fit=sanctuaryCamera(room,w,h),v=hatchVisual(this.hatch);cam.x=p.x;cam.y=p.y;cam.zoom=1.6+(fit.zoom-1.6)*v.emerge;return;}
    const w=this.canvas.width/this.dpr||innerWidth,h=this.canvas.height/this.dpr||innerHeight;
    if(this.nursery&&this.sanctuaryActive){const room=SANCTUARY_ROOMS.find(r=>r.id===this.sanctuaryActive);if(room){const q=sanctuaryCamera(room,w,h),k=1-Math.exp(-Math.max(0,dt)*6);cam.x+=(q.x-cam.x)*k;cam.y+=(q.y-cam.y)*k;cam.zoom+=(q.zoom-cam.zoom)*k;return;}}
    const zoomT=this.nursery?.94:this.boss?.92:1.05;
    cam.zoom+=(zoomT-cam.zoom)*(1-Math.exp(-Math.max(0,dt)*5));
    const follow=1-Math.exp(-Math.max(0,dt)*18);
    cam.x+=(p.x-cam.x)*follow;cam.y+=(p.y-cam.y)*follow;
    // Screen-space limit holds even with extreme speed upgrades and dash impulses.
    const limitX=Math.min(40,w*.09)/cam.zoom,limitY=Math.min(40,h*.09)/cam.zoom;
    cam.x=clamp(cam.x,p.x-limitX,p.x+limitX);cam.y=clamp(cam.y,p.y-limitY,p.y+limitY);
  }
  _diveGuide(){
    if(this.postAscension){const p=this.player,gate=this.gates.slice().sort((a,b)=>dist2(p.x,p.y,a.x,a.y)-dist2(p.x,p.y,b.x,b.y))[0];if(gate&&dist2(p.x,p.y,gate.x,gate.y)>gate.r*gate.r)return {gate,angle:Math.atan2(gate.y-p.y,gate.x-p.x),distance:Math.hypot(gate.x-p.x,gate.y-p.y)};return null;}
    if(this.labyrinth||this.descent||this.nursery)return null;
    if(!this.player||this.boss||!this.bossesDefeated||this.over||this.won||this.zone>=ZONE_SCORES.length-1)return null;
    const p=this.player;let target=null,best=Infinity;
    for(const gate of this.gates){if(gate.ascension)continue;const d=dist2(p.x,p.y,gate.x,gate.y);if(d<best){target=gate;best=d;}}
    if(!target||best<=target.r*target.r)return null;
    return {gate:target,angle:Math.atan2(target.y-p.y,target.x-p.x),distance:Math.sqrt(best)};
  }
  _drawDiveGuide(ctx,w,h){
    if(this.postAscension){for(const gate of this.gates){const screen=this._worldToScreen(gate.x,gate.y);if(screen.x>35&&screen.x<w-35&&screen.y>75&&screen.y<h-65)continue;const p=this.player,origin=this._worldToScreen(p.x,p.y),a=Math.atan2(gate.y-p.y,gate.x-p.x),offset=p.r*this.cam.zoom+35,x=origin.x+Math.cos(a)*offset,y=origin.y+Math.sin(a)*offset;ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle=gate.labyrinthPortal?'#d6a4ff':'#ffd479';ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-6,-5);ctx.lineTo(-6,5);ctx.closePath();ctx.fill();ctx.restore();ctx.save();ctx.font='700 9px system-ui';ctx.textAlign='center';ctx.fillStyle=gate.labyrinthPortal?'#d6a4ff':'#ffd479';ctx.fillText(gate.labyrinthPortal?'LABYRINTH':'EXIT',x,y+15);ctx.restore();}return;}
    const guide=this._diveGuide();if(!guide)return;
    const p=this.player,screen=this._worldToScreen(p.x,p.y),a=guide.angle;
    const offset=p.r*this.cam.zoom+29,x=screen.x+Math.cos(a)*offset,y=screen.y+Math.sin(a)*offset;
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.lineJoin="round";ctx.lineWidth=2;
    ctx.fillStyle="#ffd479";ctx.strokeStyle="#182b35";ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-7,-6);ctx.lineTo(-3,0);ctx.lineTo(-7,6);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore();
    ctx.save();ctx.font="700 10px system-ui";ctx.textAlign="center";ctx.lineWidth=3;ctx.strokeStyle="#14202e";ctx.fillStyle="#ffd479";const label=guide.gate.sanctuaryReturn?"SANCTUARY":guide.gate.labyrinthPortal?"LABYRINTH":guide.gate.exitDepths?"EXIT":"DIVE";ctx.strokeText(label,x,y+17);ctx.fillText(label,x,y+17);ctx.restore();
  }
  _room(){return this.labyrinth?.maze||this.labyrinth?.rooms[this.labyrinth.current]||null;}
  _point(x,y,margin=0){return this.labyrinth?roomPoint(this._room(),x,y,margin):arenaPoint(this.world,x,y,margin);}
  _inside(x,y,margin=0){return this.labyrinth?roomContains(this._room(),x,y,margin):arenaContains(this.world,x,y,margin);}
  _contain(e,margin=0,bounce=0){return this.labyrinth?constrainRoom(this._room(),e,margin,bounce):constrainArena(this.world,e,margin,bounce);}
  _lineClear(x,y,xx,yy,margin=0){return !this.labyrinth||roomLineClear(this._room(),x,y,xx,yy,margin);}
  _movePlayer(dt){
    const moveDt=dt*this.motionScale,p=this.player;
    let x=0,y=0;
    if(this.pointer.down){if(this.moveVector){x=this.moveVector.x;y=this.moveVector.y;}else{const w=this._screenToWorld(this.pointer.x,this.pointer.y);x=w.x-p.x;y=w.y-p.y;const d=Math.hypot(x,y);if(d>0){x=x/d*Math.min(1,d/95);y=y/d*Math.min(1,d/95);}}}
    let kx=0,ky=0;if(this.keys.a||this.keys.arrowleft)kx--;if(this.keys.d||this.keys.arrowright)kx++;if(this.keys.w||this.keys.arrowup)ky--;if(this.keys.s||this.keys.arrowdown)ky++;
    if(kx||ky){x=kx;y=ky;}
    const length=Math.hypot(x,y),drag=9,decay=Math.exp(-drag*moveDt),travel=(1-decay)/drag;
    if(length>1){x/=length;y/=length;}
    const speed=310*p.speedMul*clamp(26/p.r,.55,1.25);
    const tx=x*speed,ty=y*speed,oldX=p.vx,oldY=p.vy;
    const prevX=p.x,prevY=p.y,nx=p.x+tx*moveDt+(oldX-tx)*travel,ny=p.y+ty*moveDt+(oldY-ty)*travel;
    p.x=nx;p.y=ny;p.vx=tx+(oldX-tx)*decay;p.vy=ty+(oldY-ty)*decay;
    this._contain(p,Math.max(this.labyrinth?24:40,p.r+8));if(this.nursery)constrainNurserySanctuary(p,prevX,prevY);
    if(length<.01&&Math.hypot(p.vx,p.vy)<3)p.vx=p.vy=0;
    if(p.weaponId==="vox"){advanceVoxMotion(p,x,y,dt);}else if(Math.hypot(p.vx,p.vy)>10)p.face=Math.atan2(p.vy,p.vx);
    p.iframes=Math.max(0,p.iframes-dt);
    p.trail.unshift({x:p.x,y:p.y});if(p.trail.length>26)p.trail.pop();advanceBodyRig(p,moveDt);if(p.vox){advanceVoxTail(p,moveDt);advanceVoxFins(p,moveDt);}
    if(p.weaponId==="arco"&&this.arco){advanceArco(this.arco,x,y,p.x-prevX,p.y-prevY,dt);advanceArcoTails(this.arco,p,moveDt);if(!this.nursery&&!this.won&&!this.over&&!this.pendingEvolve){const st=weaponStats(p);st.reach*=musicAdaptations(p,this.rhythm).reach;arcoRecoveryHit(this,this.arco,st);if(this.labyrinth?.finale)return;arcoCombat(this,this.arco,st,dt,this.music.resonatorGridState?.());updateArcoWaves(this,this.arco,moveDt);}else this.releaseArcoStrings();}
  }
  _step(dt) {
    if(this.deathTransition){this._advanceDeathTransition(dt);return;}
    if(this.channelTravel){this._advanceLabyrinthChannel(dt);return;}
    if(this.labyrinth?.finale){this._advanceArchitectFinale(dt);return;}
    syncSequenceUnlocks(this.player,this.meta?.profile);
    this.time += dt;
    const p = this.player;
    if (!p || this.over) return;
    if(this.descent){if(this.descent.travelKind)this._advanceFinalTravel(dt);else this._advanceDescent(dt);return;}
    if(this.nursery){this._nurseryTick(dt);return;}
    if(this.mawRupture&&this.mawRupture.age<this.mawRupture.duration){this.mawRupture.age=Math.min(this.mawRupture.duration,this.mawRupture.age+dt);if(this.breach)this.breach.age=this.mawRupture.age;this.motionTime+=dt;for(const q of this.particles){q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;}this.particles=this.particles.filter(q=>q.life>0);if(this.mawRupture.age>=this.mawRupture.duration)this._offerFormReward();return;}
    if(this.won){releaseWeaponVisual(p);advanceWeaponVisual(p,dt);if(!this.endingShown)this._advanceAscension(dt);else if(this.postAscension)this._ascensionPortalTick(dt);return;}
    const moveDt=dt*this.motionScale;this.motionTime+=moveDt;
    const rhythm=this.rhythm;if(rhythm?.valid&&rhythm.onset!==p.lastMusicBeat){p.lastMusicBeat=rhythm.onset;if(rhythm.beat===1||rhythm.beat===3){const heal=musicAdaptations(p,rhythm).heal;p.hp=Math.min(p.maxHp,p.hp+heal);if(heal>0)p.bioHealAt=this.time;}}

    // combo decay
    if (this.combo > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) {
        this.combo = 0;
        this.music.setCombo(0);
      }
    }
    // ---- depth pressure: lingering draws teeth; diving resets the clock ----
    if(!this.debug&&!this.tutorial&&!this.labyrinth)this.depthTime += dt;
    this._smallToastCd = Math.max(0, this._smallToastCd - dt);
    const newPress = this.labyrinth?0:expeditionPressure(this.ngPlus,this.depthTime,this.pressGraceSec,this.pressTickSec,this.maxPressure);
    if (newPress > this.pressure) {
      this.pressure = newPress; this.music.setPressure(newPress);
      this.music.alarm();
      this.ui.hurt();
      this._burst(p.x, p.y, "#ff4d6d", 30, 420);
      const msgs = [
        "The deep stirs… teeth gather at the edges",
        "Pressure rising — the water grows hungry",
        "Something ancient smells your song…",
        "The swarm thickens. Dive soon or feast fast",
        "MAXIMUM PRESSURE — the Maw itself is coming",
      ];
      this.ui.toast(`⚠️ PRESSURE ${this.pressure}/${this.maxPressure}<br><span style="opacity:.75">${msgs[Math.min(this.pressure - 1, msgs.length - 1)]}</span>`);
      // pressure wave spawns at the edges, never on top of the player
      for(let i=0;i<[0,2,3,4,6,10,16][this.pressure];i++)this._spawnPressureBeast();
    }
    if(!this.tutorial&&!this.labyrinth){const a=this.runRecord;a.peakPressure=Math.max(a.peakPressure,this.pressure);a.maxPressureSeconds=this.pressure===this.maxPressure?a.maxPressureSeconds+dt:0;}
    if(!this.tutorial&&!this.labyrinth&&this._applyOverpressure(dt))return;
    if(!this.tutorial&&!this.labyrinth&&this.runRecord.maxPressureSeconds>=30)this._awardSlot('pressure-survivor');
    // Continuous pressure director: spawn near the player, not scripted waves.
    const profile=difficultyPressure(this.pressure,this.zone,this.hard);
    if(!this.tutorial&&!this.labyrinth&&(!this.debug||this.debug.autoSpawn))this._maintainEnemyDensity(dt,profile);
    this.frenzy=profile.frenzy*(this.hard?1.18:1);
    advanceWeaponVisual(p,dt);this._updateEffects(dt);if(this.labyrinth?.finale)return;if(p.weaponId==="polyrhythm"||this.poly?.turrets.length){this._playPolyDrums();}updatePolyWaves(this,moveDt);if(this.labyrinth?.finale)return;this._attackWeapon(dt);if(this.labyrinth?.finale)return;
    if(p.regen&&(this.time-(p.lastHurt??-100)>4||p.livingBastion)&&!this.overpressure)p.hp=Math.min(p.maxHp,p.hp+p.regen*dt*(mastery(p,'regen')||this.time-(p.lastHurt??-100)>4?1:.3));
    if(this._offerFormReward()){this.ui.hud(this._hudState());return;}
    // Touch target is active only while the primary finger is held.
    this._movePlayer(dt);if(this.labyrinth?.finale)return;if(p.weaponId==="vox"){updateVoxWaves(this,moveDt);if(this.labyrinth?.finale)return;updateVoxPrey(this,dt,moveDt);}

    // lure: gentle attract
    if (p.lure > 0) {
      const {range:R,speed}=sonarProfile(p);
      for (const f of this.foods) {
        const d2 = dist2(f.x, f.y, p.x, p.y);
        if (d2 < R * R && d2 > 1) {
          const d = Math.sqrt(d2);
          const pull=speed*(.2+.8*(1-d/R));
          f.x += (p.x - f.x) / d * moveDt * pull;
          f.y += (p.y - f.y) / d * moveDt * pull;
        }
      }
    }

    // Ambient plankton regenerates slowly; kill drops never generate free food.
    this.ambientClock+=dt;
    if(!this.debug&&!this.tutorial&&!this.labyrinth&&this.ambientClock>=1.2){this.ambientClock=0;if(this.foods.filter(f=>f.ambient).length<this._ambientFoodTarget(this.zone))this.foods.push(this._mkFood());}
    // foods drift
    for (const f of this.foods) {
      f.pulse += moveDt * 3;
      f.x += (f.vx + Math.sin(this.motionTime * 0.9 + f.wob) * 12) * moveDt;
      f.y += (f.vy + Math.cos(this.motionTime * 0.8 + f.wob) * 12) * moveDt;
      this._contain(f,Math.max(this.labyrinth?16:20,f.r),.65);
    }

    // critters AI
    for (const e of this.critters) {
      if(e.mass<=0)continue;
      if(e.arrival){advanceArrival(e,dt);continue;}
      e.wob += moveDt * 2; e.biteCd = Math.max(0, e.biteCd - dt); e.flash = Math.max(0, e.flash - dt * 4);
      this._ai(e, dt*(this.hard&&e.kind!=="grazer"?1.22:1));
      if(this.over)return;
      const frost=e.frostT>0?1-e.frostSlow:1;e.x += e.vx * moveDt*frost; e.y += e.vy * moveDt*frost;
      this._contain(e,Math.max(this.labyrinth?24:40,e.r+8));
      if (Math.hypot(e.vx, e.vy) > 20) e.face = Math.atan2(e.vy, e.vx);
    }

    this._crownContact();if(this.labyrinth?.finale)return;
    // ---- eating: player eats food / smaller critters ----
    const maw = p.r * .85 * p.mawMul;
    const eatMul = .92*p.mawMul;
    for (let i = this.foods.length - 1; i >= 0; i--) {
      const f = this.foods[i];
      const rr = maw * 0.55 + f.r;
      if (dist2(p.x, p.y, f.x, f.y) < rr * rr) {
        this._eatFood(f);
        this.foods.splice(i, 1);
        // No unconditional respawn. Ambient director handles only free food.
      }
    }
    for (let i = this.critters.length - 1; i >= 0; i--) {
      const e = this.critters[i];
      if(e.mass<=0){this.critters.splice(i,1);continue;}
      if(e.arrival)continue;
      // Spiny organisms must be softened by weapons, not swallowed while their thorns are intact.
      if(p.weaponId==="vox"&&voxCanSwallow(p,e,(...args)=>this._lineClear(...args))){const hp=p.hp;this._eatCritter(e);voxHeal(p,hp);p.bioHealAt=this.time;p.vox.swallowAt=this.time;this.critters.splice(i,1);if(e.kind==="grazer"&&!this.debug&&!this.tutorial&&!this.labyrinth&&this.critters.filter(c=>c.kind==="grazer").length<10+this.zone)this.critters.push(this._newGrazer());continue;}
      if (p.weaponId!=="vox" && this.zone<7 && !e.boss && !e.tank && !e.training && !e.guardianBrood && (e.kind!=="urchin"||e.mass<12) && e.mass < p.mass * eatMul) {
        const rr = maw * 0.6 + e.r * 0.6;
        if (dist2(p.x, p.y, e.x, e.y) < rr * rr) {
          this._eatCritter(e);
          this.critters.splice(i, 1);
          if(e.kind==="grazer"&&!this.debug&&!this.tutorial&&this.critters.filter(c=>c.kind==="grazer").length<10+this.zone)this.critters.push(this._newGrazer());
          continue;
        }
      }
      // All hostile organisms can hurt the player, independent of size.
      if(e.kind!=="grazer"&&e.biteCd<=0){
        const rr=e.tank?pressureTankReach(e,p):e.r*(e.boss?.95:.78)+p.r*.65;
        if(dist2(p.x,p.y,e.x,e.y)<rr*rr){
          e.biteCd=.95;
          const dmg=e.tank?pressureTankContact(e,this.zone,profile.damage*(1-(p.gills||0))):(e.boss?26+profile.damage*.6:9+this.zone*1.5+profile.damage*(1-(p.gills||0)))*(e.biteMul??1);
          const hit=this._damagePlayer(dmg,e.x,e.y);
          if(this.over)return;
        }
      }
    }
    for(let i=this.enemyShots.length-1;i>=0;i--){
      const s=this.enemyShots[i],ox=s.x,oy=s.y;s.life-=dt;s.x+=s.vx*moveDt;s.y+=s.vy*moveDt;
      if(this.labyrinth&&!this._lineClear(ox,oy,s.x,s.y,s.r)){this.enemyShots.splice(i,1);continue;}
      const hit=dist2(p.x,p.y,s.x,s.y)<(p.r*.7+s.r)**2;
      if(hit)this._damagePlayer(s.dmg,s.x,s.y);
      if(hit||s.life<=0||!this._inside(s.x,s.y,s.r))this.enemyShots.splice(i,1);
      if(this.over)return;
    }

    // Directional weapon projectiles, swept collision to avoid tunneling on fast beats.
    for(let j=this.shots.length-1;j>=0;j--){
      const s=this.shots[j],px=s.launchX??s.x,py=s.launchY??s.y;delete s.launchX;delete s.launchY;
      if(s.organ==="resonator")resonatorInFlight(this,s,dt);
      if(s.organ==="broodshot"||(s.resonatorChild&&s.mode==="parasite")){const parasite=s.resonatorChild&&s.mode==="parasite";let target=null,best=parasite?300:230;for(const e of this.critters){if(e.mass<=0||e.arrival||e.kind==="grazer"||s.hit.has(e))continue;const dx=e.x-s.x,dy=e.y-s.y,d=Math.hypot(dx,dy),diff=Math.atan2(Math.sin(Math.atan2(dy,dx)-s.angle),Math.cos(Math.atan2(dy,dx)-s.angle));if(d<best&&(parasite?this._lineClear(s.x,s.y,e.x,e.y):Math.abs(diff)<1.35)){best=d;target=e;}}
       if(target){const a=Math.atan2(target.y-s.y,target.x-s.x),d=Math.atan2(Math.sin(a-s.angle),Math.cos(a-s.angle));const turn=moveDt*(parasite?9:4.5);s.angle+=clamp(d,-turn,turn);const v=Math.hypot(s.vx,s.vy);s.vx=Math.cos(s.angle)*v;s.vy=Math.sin(s.angle)*v;}}
      if(s.organ==="crown")s.r=Math.min(55,s.r+moveDt*45);
      const distance=Math.min(s.remaining,Math.hypot(s.vx,s.vy)*moveDt);
      s.x+=Math.cos(s.angle)*distance;s.y+=Math.sin(s.angle)*distance;s.remaining-=distance;
      const ray=this.labyrinth?roomRayEnd(this._room(),px,py,s.x,s.y,Math.min(8,s.r)):null;if(ray){s.x=ray.x;s.y=ray.y;}
      let dead=false;const dx=s.x-px,dy=s.y-py,dd=dx*dx+dy*dy||1;
      const hits=this.critters.filter(e=>canHitEnemy(e,s.stats)&&!s.hit.has(e)&&Math.abs(e.x-px)<Math.abs(dx)+e.r+s.r&&Math.abs(e.y-py)<Math.abs(dy)+e.r+s.r&&this._lineClear(px,py,e.x,e.y,0)).map(e=>{const u=clamp(((e.x-px)*dx+(e.y-py)*dy)/dd,0,1);return {e,u,d:dist2(e.x,e.y,px+u*dx,py+u*dy)};}).filter(q=>q.d<(q.e.r*.7+s.r)**2).sort((a,b)=>a.u-b.u);
      for(const {e,u} of hits){s.hit.add(e);if(s.organ==="mortar"||s.organ==="gravity"||s.organ==="echobud"){s.x=px+u*dx;s.y=py+u*dy;dead=true;break;}const dealt=this._weaponHit(e,s.dmg,s.stats,s.angle);if(this.labyrinth?.finale)return;if(s.organ==="polyrhythm")polyImpact(this,{...s,x:px+u*dx,y:py+u*dy},e);if(s.organ==="resonator"){if(s.mode==="hemorrhage")resonatorDrain(this,dealt);resonatorImpact(this,{...s,x:px+u*dx,y:py+u*dy},e);if(["rupture","venom","hemorrhage"].includes(s.mode)){s.x=px+u*dx;s.y=py+u*dy;dead=true;break;}}if(s.pierceLeft--<=0){s.x=px+u*dx;s.y=py+u*dy;dead=true;break;}}
      const wall=!!ray?.wall||!this._inside(s.x,s.y,s.r);if(wall)Object.assign(s,this._point(s.x,s.y,s.r));dead=dead||s.remaining<=.01||wall;
      if(dead){if(s.organ==="resonator"&&!s.hit.size)resonatorImpact(this,s);if(s.organ==="echobud"){this._sporeBurst(s);this.hazards.push({kind:"echo",x:s.x,y:s.y,r:72+s.stats.reach*.10,dmg:s.dmg*.60,stats:s.stats,angle:s.angle,life:1.25,tick:.39,repeats:2});}if(s.organ==="mortar")this._sporeBurst(s);if(s.organ==="gravity")this.hazards.push({kind:"gravity",x:s.x,y:s.y,r:100+s.stats.reach*.08,dmg:s.dmg,stats:s.stats,angle:s.angle,life:1.15,tick:0});if(s.acid)this.hazards.push({kind:"acid",x:s.x,y:s.y,r:32+s.stats.reach*.12,dmg:s.dmg*.42,stats:s.stats,angle:s.angle,life:2.2,tick:0});this.shots.splice(j,1);}
      if(this.labyrinth?.finale)return;
    }

    // Boss reward takes precedence over other choices and the gate.
    this._tutorialTick();
    if(this.labyrinth&&this._labyrinthTick(dt))return;
    if(this._offerFormReward()){this.ui.hud(this._hudState());return;}
    // Depth guardian is defeated and its one-time form reward claimed; dive or continue feeding.
    for(const gate of this.gates){
      if(gate.whirlpool){if(!gate.ascending)pullVortexFood(gate,this.foods,dt,this.time);if(vortexPull(gate,p,dt,this.time,this._gateReady())){if(gate.sanctuaryReturn)this._beginFinalTravel(gate,"ascent");else this.dive(gate);return;}continue;}
      if(!this._gateReady()){gate.chan=0;continue;}
      if(dist2(p.x,p.y,gate.x,gate.y)<gate.r*gate.r){gate.chan+=dt;if(gate.chan>(gate.ascension?1.6:.9)){this.dive();if(!this.running)return;break;}}
      else gate.chan=Math.max(0,gate.chan-dt*2);
    }


    // particles / floaters / shockwave rings / rail beams
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const q = this.particles[i];
      q.life -= dt;
      if (q.life <= 0) { this.particles.splice(i, 1); continue; }
      q.x += q.vx * moveDt; q.y += q.vy * moveDt;
      q.vx *= (1 - dt * 2.2); q.vy *= (1 - dt * 2.2);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt; r.r += moveDt * r.grow;
      if (r.life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) this.beams.splice(i, 1);
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life -= dt; f.y -= dt * 44;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }

    this.music.setCombo(this.combo);
    // pressure keeps the music tense even when the combo drops
    this.music.setIntensity(Math.max(this.music.intensity, 0.3 + this.pressure * 0.1));
    this.score = this._scoreTotal();
    this.ui.hud(this._hudState());

    // Each full DNA bar earns a mutation, even after all depth nodes are full.
    this._earnDnaMutation();
  }

  _endemicAI(e,dt){
    const p=this.player,z=this.zone,dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx),id=e.kind;
    const speedFactor=Math.min(1.55,this.frenzy||1),slow=d<(mastery(p,'adhesion')?200:100)?1-(p.adhesion||0):1;
    let speed=e.endemic.speed*speedFactor*slow,heading=a;e.specialT-=dt;
    const shoot=(angle,v,dmg,r=6)=>{if(this.enemyShots.length<160)this.enemyShots.push({x:e.x,y:e.y,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,r,life:3,dmg});};
    if(e.tell>0){e.tell-=dt;speed=0;if(e.tell<=0){
      if(id==="sunskater"||id==="veilfin"){e.rush=.45;e.rushAngle=e.tellAngle;}
      else if(id==="bloomspore"){for(let j=-2;j<=2;j++)shoot(e.tellAngle+j*.25,195,10+z,7);}
      else if(id==="tidebell"){for(let j=0;j<10;j++)shoot(j*TAU/10+e.tellAngle,175,11+z,8);}
      else if(id==="choralisk"){for(let j=-1;j<=1;j++)shoot(e.tellAngle+j*.16,295,13+z);}
      else if(id==="ventwyrm"){for(let j=-2;j<=2;j++)shoot(e.tellAngle+j*.13,330,15+z);}
      else if(id==="prismback"){for(let j=0;j<6;j++)shoot(j*TAU/6+e.tellAngle,325,17+z);}
      else if(id==="voidsnare"){const dd=Math.hypot(p.x-e.x,p.y-e.y)||1;if(dd<260){p.vx+=(e.x-p.x)/dd*310;p.vy+=(e.y-p.y)/dd*310;}for(let j=0;j<8;j++)shoot(e.tellAngle+j*TAU/8,245,17+z,8);}
    }}else if(e.rush>0){e.rush-=dt;speed=id==="sunskater"?315:365;heading=e.rushAngle;}
    else{
      if(id==="sunskater")heading+=Math.sin(this.motionTime*4+e.seed)*.42;
      if(id==="veilfin"){heading+=d>210?.55:0;if(d>450)speed*=.45;}
      if(id==="bloomspore"||id==="choralisk"||id==="ventwyrm"){if(d<180)heading=a+Math.PI;else if(d<290)heading=a+Math.PI*.5;}
      if(id==="prismback"&&d<240)speed*=.6;
      if(id==="voidsnare"&&d<160)speed*=.3;
      const reach=[260,330,460,400,520,500,430,420][z];
      if(d<reach&&e.specialT<=0){e.tell=id==="sunskater"?.48:.70;e.tellAngle=a;e.specialT=3.1+z*.16+Math.random()*.6;speed=0;}
    }
    e.vx+=(Math.cos(heading)*speed-e.vx)*Math.min(1,dt*4);e.vy+=(Math.sin(heading)*speed-e.vy)*Math.min(1,dt*4);
  }
  _exoticAI(e,dt){
    const p=this.player,dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1,z=this.zone;
    const slow=d<(mastery(p,'adhesion')?200:100)?1-(p.adhesion||0):1,base={skitter:240,burster:140,leech:190,bulwark:95,harrier:135,brood:85,mimic:190}[e.kind];
    let speed=base*(this.frenzy||1)*slow,tx=dx/d,ty=dy/d;e.specialT=(e.specialT||0)-dt;
    if(e.kind==="skitter")speed*=Math.sin(this.time*4+e.seed)>.5?1.7:.65;
    if(e.kind==="mimic"&&d>230){speed=0;e.flash=.2;}
    if(e.kind==="harrier"){if(d<270){tx=-dx/d;ty=-dy/d;}else if(d<440){tx=-dy/d;ty=dx/d;}if(d<550&&e.specialT<=0&&this.enemyShots.length<160){e.specialT=2.5;this.enemyShots.push({x:e.x,y:e.y,vx:dx/d*230,vy:dy/d*230,r:6,life:3,dmg:8+z});}}
    if(e.kind==="brood"&&d<600&&e.specialT<=0){e.specialT=5;if(this.critters.length<pressureProfile(this.pressure,z).cap+12){const child=this._mkCritter("skitter");child.x=e.x+rand(-30,30);child.y=e.y+rand(-30,30);child.mass*=.65;this._syncR(child);constrainArena(this.world,child,Math.max(40,child.r));this._beginEnemyArrival(child,"brood",e);this.critters.push(child);}}
    if(e.kind==="leech"&&d<p.r+e.r+10&&e.specialT<=0){e.specialT=1.2;if(this._damagePlayer(6+z,e.x,e.y)){e.mass+=3;this._syncR(e);}}
    e.vx+=(tx*speed-e.vx)*Math.min(1,dt*2.5);e.vy+=(ty*speed-e.vy)*Math.min(1,dt*2.5);
  }
  _ai(e, dt) {
    const p = this.player;
    if(this.labyrinth){if(this.labyrinth.continuous){const d=Math.hypot(p.x-e.x,p.y-e.y);if(d>1450||(e.architect&&(!this.labyrinth.maze.open||localMazeRegion(this.labyrinth,p).id!==this.labyrinth.boss))){e.vx=e.vy=0;return;}if(e.labResident&&!e.architect&&Math.hypot(e.x-e.homeX,e.y-e.homeY)>530){const q=roomPathTarget(this._room(),e.x,e.y,e.homeX,e.homeY,e.r+10),a=Math.atan2(q.y-e.y,q.x-e.x);e.vx=Math.cos(a)*80;e.vy=Math.sin(a)*80;return;}if(e.tank){const q=roomPathTarget(this._room(),e.x,e.y,p.x,p.y,e.r+10);advancePressureTank(e,q,dt,this.zone);pressureTankAttack(this,e,dt);return;}}if(e.ancient)this._ancientAI(e,dt);else if(e.architect){for(const o of this.critters)if(o.labKind==="organ"&&o.mass>0)e.hp=Math.min(e.maxHp,e.hp+e.maxHp*.0008*dt);this._architectAI(e,dt);}else this._labEnemyAI(e,dt);return;}
    if(e.training||e.practicePrey){e.vx=e.vy=0;return;}
    if(e.boss){this._bossAI(e,dt);return;}
    if(e.guardianBrood&&this.boss){const boss=this.boss;boss.hp=Math.min(boss.maxHp,boss.hp+boss.maxHp*.004*dt);const dx=boss.x-e.x,dy=boss.y-e.y,d=Math.hypot(dx,dy)||1,desired=135;e.vx+=(dx/d*(d-desired)*1.2-e.vx)*Math.min(1,dt*3);e.vy+=(dy/d*(d-desired)*1.2-e.vy)*Math.min(1,dt*3);return;}
    if(e.stunT>0){e.stunT-=dt;e.vx*=Math.max(0,1-dt*6);e.vy*=Math.max(0,1-dt*6);return;}
    if(e.tank){advancePressureTank(e,p,dt,this.zone);pressureTankAttack(this,e,dt);return;}
    if(e.endemic){this._endemicAI(e,dt);return;}
    if(['skitter','burster','leech','bulwark','harrier','brood','mimic'].includes(e.kind)){this._exoticAI(e,dt);return;}
    if(e.aggressive&&e.kind!=="grazer"){
      const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;
      const sp=(e.kind==="lancer"?205:e.kind==="mite"?235:e.kind==="urchin"?85:175)*(this.frenzy||1)*clamp(32/e.r,.55,1.2)*(p.stealth?Math.max(.75,1-p.stealth*.07):1)*(d<(mastery(p,'adhesion')?200:100)?1-(p.adhesion||0):1);
      if(d>p.r*.4){e.vx+=(dx/d*sp-e.vx)*Math.min(1,dt*2.6);e.vy+=(dy/d*sp-e.vy)*Math.min(1,dt*2.6);}
      return;
    }
    const spBase = e.kind === "grazer" ? 120 : e.kind === "hunter" ? 175
      : e.kind === "lancer" ? 205 : e.kind === "urchin" ? 55
      : e.kind === "mite" ? 235 : 55;
    const sizeSlow = clamp(30 / e.r, 0.45, 1.1);
    const spd = spBase * sizeSlow * (this.frenzy || 1);
    e.stateT -= dt;

    if (e.kind === "leviathan") {
      // slow sine sweep + pull nearby motes toward its maw
      const t = this.time * 0.14 + e.seed;
      const dx = Math.cos(t) * spd, dy = Math.sin(t * 1.3) * spd;
      e.vx += (dx - e.vx) * dt * 1.2; e.vy += (dy - e.vy) * dt * 1.2;
      return;
    }

    if (e.kind === "lancer") {
      // telegraphed lunger: stalk -> aim (flash) -> lunge
      e.lungeCd -= dt;
      let tgt = null, td2 = 520 * 520;
      const consider = (o) => {
        if (o.mass * 1.1 > e.mass) return;
        const d2 = dist2(e.x, e.y, o.x, o.y);
        if (d2 < td2) { tgt = o; td2 = d2; }
      };
      if (p && p.mass > 1) consider(p);
      for (const o of this.critters) {
        if (o === e || o.mass<=0 || o.arrival || (o.kind !== "grazer" && o.kind !== "mite")) continue;
        consider(o);
      }
      // much bigger things still scare it off
      let flee = null;
      if (p && p.mass > e.mass * 1.6) {
        const d2 = dist2(e.x, e.y, p.x, p.y);
        if (d2 < 420 * 420) flee = p;
      }
      if (flee) {
        const d = Math.hypot(e.x - flee.x, e.y - flee.y) || 1;
        // note: direction away from flee
        e.vx += ((e.x - flee.x) / d * spd * 1.4 - e.vx) * dt * 3;
        e.vy += ((e.y - flee.y) / d * spd * 1.4 - e.vy) * dt * 3;
        e.mode = "stalk";
      } else if (e.mode === "aim") {
        e.modeT -= dt;
        e.vx *= (1 - dt * 4); e.vy *= (1 - dt * 4);
        if (tgt) e.face = Math.atan2(tgt.y - e.y, tgt.x - e.x);
        e.flash = 0.7;
        if (e.modeT <= 0) {
          e.mode = "lunge"; e.modeT = 0.42;
          const a = tgt ? Math.atan2(tgt.y - e.y, tgt.x - e.x) : e.face;
          e.lx = Math.cos(a); e.ly = Math.sin(a);
        }
      } else if (e.mode === "lunge") {
        e.modeT -= dt;
        e.vx = e.lx * spd * 3.4; e.vy = e.ly * spd * 3.4;
        if (e.modeT <= 0) { e.mode = "stalk"; e.lungeCd = rand(2.2, 3.6); }
      } else if (tgt) {
        const d = Math.sqrt(td2) || 1;
        e.vx += ((tgt.x - e.x) / d * spd - e.vx) * dt * 2.4;
        e.vy += ((tgt.y - e.y) / d * spd - e.vy) * dt * 2.4;
        if (td2 < 430 * 430 && e.lungeCd <= 0) { e.mode = "aim"; e.modeT = 0.55; }
      } else {
        if (e.stateT <= 0) {
          e.stateT = rand(1.5, 4);
          const target=arenaPoint(this.world,e.x+rand(-420,420),e.y+rand(-420,420),Math.max(60,e.r+8));e.tx=target.x;e.ty=target.y;
        }
        const dx2 = e.tx - e.x, dy2 = e.ty - e.y, d = Math.hypot(dx2, dy2) || 1;
        e.vx += (dx2 / d * spd * 0.5 - e.vx) * dt * 1.6;
        e.vy += (dy2 / d * spd * 0.5 - e.vy) * dt * 1.6;
      }
      return;
    }

    // find food / threat
    let threat = null, meal = null;
    let threatD2 = Infinity, mealD2 = Infinity;
    const sight = (e.kind === "hunter" || e.kind === "lancer" ? 560 : 340) - (p && p.stealth ? p.stealth * 90 : 0);
    if (p && p.mass > 1) {
      const d2 = dist2(e.x, e.y, p.x, p.y);
      // mites are fearless — your song calls them, they do not flee it
      if (e.kind !== "mite" && p.mass > e.mass * 1.08 && d2 < sight * sight) { threat = p; threatD2 = d2; }
      else if (e.mass > p.mass * 1.1 && e.kind === "hunter" && d2 < 620 * 620) { meal = p; mealD2 = d2; }
    }
    if (e.kind === "grazer") {
      for (const f of this.foods) {
        if (f.mass > e.mass * 0.5) continue;
        const d2 = dist2(e.x, e.y, f.x, f.y);
        if (d2 < mealD2 && d2 < 380 * 380) { meal = f; mealD2 = d2; }
      }
      // grazer eats ambient food
      if (meal && meal.kind === "food" && mealD2 < (e.r + 14) * (e.r + 14)) {
        e.mass += meal.mass * 0.5; this._syncR(e);
        Object.assign(meal,randomArenaPoint(this.world,60)); // recycled, not removed
      }
    } else if (e.kind === "hunter") {
      for (const o of this.critters) {
        if (o === e || o.mass<=0 || o.arrival || (o.kind !== "grazer" && o.kind !== "mite")) continue;
        if (o.mass * 1.15 > e.mass) continue;
        const d2 = dist2(e.x, e.y, o.x, o.y);
        if (d2 < mealD2 && d2 < 560 * 560) { meal = o; mealD2 = d2; }
      }
      // hunter eats grazers + mites
      if (meal && (meal.kind === "grazer" || meal.kind === "mite") && mealD2 < (e.r * 0.7 + meal.r * 0.5) ** 2) {
        e.mass += meal.mass * 0.7; this._syncR(e);
        this._burst(meal.x, meal.y, "#ff9db1", 12, 220);
        meal.mass = 0; meal.x = -9999; // mark dead; swept below
      }
    } else if (e.kind === "urchin") {
      // slow spiny tank: spines threaten things up to ~1.4x its size
      if (p && p.mass > 1 && p.mass < e.mass * 1.5) {
        const d2 = dist2(e.x, e.y, p.x, p.y);
        if (d2 < mealD2 && d2 < 700 * 700) { meal = p; mealD2 = d2; }
      }
      for (const f of this.foods) {
        if (f.mass > e.mass * 0.4) continue;
        const d2 = dist2(e.x, e.y, f.x, f.y);
        if (d2 < mealD2 && d2 < 380 * 380) { meal = f; mealD2 = d2; }
      }
      if (meal && meal.kind === "food" && mealD2 < (e.r + 14) * (e.r + 14)) {
        e.mass += meal.mass * 0.5; this._syncR(e);
        Object.assign(meal,randomArenaPoint(this.world,60));
      }
    } else if (e.kind === "mite") {
      // choir mites: graze plankton, and swarm toward a hot melody
      for (const f of this.foods) {
        if (f.mass > e.mass * 0.9) continue;
        const d2 = dist2(e.x, e.y, f.x, f.y);
        if (d2 < mealD2 && d2 < 420 * 420) { meal = f; mealD2 = d2; }
      }
      if (this.combo >= 3 && p && p.mass > 1) {
        const d2 = dist2(e.x, e.y, p.x, p.y);
        if (d2 < 700 * 700) { meal = p; mealD2 = d2; }
      }
      if (meal && meal.kind === "food" && mealD2 < (e.r + 14) * (e.r + 14)) {
        e.mass += meal.mass * 0.6; this._syncR(e);
        Object.assign(meal,randomArenaPoint(this.world,60));
      }
    }
    // sweep dead
    // (cheap: filter occasionally)
    if ((this._sweepT = (this._sweepT || 0) + dt) > 1.5) {
      this._sweepT = 0;
      this.critters = this.critters.filter((c) => c.mass > 1);
    }

    let dx = 0, dy = 0;
    if (threat) {
      const d = Math.sqrt(threatD2) || 1;
      dx = (e.x - threat.x) / d; dy = (e.y - threat.y) / d;
      e.vx += (dx * spd * 1.5 - e.vx) * dt * 3;
      e.vy += (dy * spd * 1.5 - e.vy) * dt * 3;
    } else if (meal) {
      const d = Math.sqrt(mealD2) || 1;
      dx = (meal.x - e.x) / d; dy = (meal.y - e.y) / d;
      const sp = meal === p ? spd * 1.25 : spd;
      e.vx += (dx * sp - e.vx) * dt * 2.4;
      e.vy += (dy * sp - e.vy) * dt * 2.4;
    } else {
      if (e.stateT <= 0) {
        e.stateT = rand(1.5, 4);
        const target=arenaPoint(this.world,e.x+rand(-420,420),e.y+rand(-420,420),Math.max(60,e.r+8));e.tx=target.x;e.ty=target.y;
      }
      const dx2 = e.tx - e.x, dy2 = e.ty - e.y, d = Math.hypot(dx2, dy2) || 1;
      e.vx += (dx2 / d * spd * 0.5 - e.vx) * dt * 1.6;
      e.vy += (dy2 / d * spd * 0.5 - e.vy) * dt * 1.6;
    }
    // separation
    for (const o of this.critters) {
      if (o === e) continue;
      const d2 = dist2(e.x, e.y, o.x, o.y);
      const min = e.r + o.r;
      if (d2 < min * min && d2 > 1) {
        const d = Math.sqrt(d2);
        e.vx += (e.x - o.x) / d * 60 * dt; e.vy += (e.y - o.y) / d * 60 * dt;
      }
    }
  }

  _crownContact(){
    const p=this.player;if(!mastery(p,"piercing")||this.won||this.over)return;
    const spikes=crownContactSpikes(p,this.motionTime,this.beatPulse);
    for(const e of this.critters){if(e.mass<=0||e.arrival||e.kind==="grazer"||e.training||(e.crownHitAt??-Infinity)+.65>this.time)continue;
      if(Math.hypot(e.x-p.x,e.y-p.y)>p.r*2.4+e.r)continue;
      if(!this._lineClear(p.x,p.y,e.x,e.y))continue;
      if(!spikes.some(s=>this._lineClear(s.base.x,s.base.y,s.tip.x,s.tip.y)&&spikeTouches(s,e.x,e.y,e.r*(e.boss?.92:.75))))continue;
      e.crownHitAt=this.time;const a=Math.atan2(e.y-p.y,e.x-p.x);
      // Flat depth-scaled contact damage, once per enemy per recovery window;
      // no per-spike stacking, weapon procs, or bonus hitbox for the player.
      this._damageCritter(e,18+3*this.zone,Math.cos(a)*65,Math.sin(a)*65,.65);
    }
  }
  _eatFood(f) {
    const p = this.player;
    p.mass += f.mass * 0.18;
    this._syncR(p);
    this.eatenMass += f.mass * 0.9; p.dnaXP += f.mass * 0.9 * (1+this.zone*.55)*this._dnaRewardMultiplier()*(f.energyScale||1)*(p.dnaYield||1)*musicAdaptations(p,this.rhythm,this.combo+1).dna;p.hp=Math.min(p.maxHp,p.hp+.15*f.mass);
    p.bioDnaAt=this.time;this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboT = 2.4;
    this.music.setCombo(this.combo);
    this.music.eat({ hue01: f.hue, size01: f.mass / 10, combo: this.combo });
    this._burst(f.x, f.y, `hsl(${Math.floor(f.hue * 360)} 90% 65%)`, 10, 200);
    // Collection plays a note; the kick alone controls the rhythmic world pulse.
    if (this.combo >= 3) this._floater(f.x, f.y - 10, `x${this.combo}`, "#ffd479");
  }
  _eatCritter(e) {
    const p = this.player;if(this.tutorial?.phase==="feed"&&e===this.tutorial.prey)this.tutorial.fed=true;
    const gain = e.mass * 0.8;
    p.mass += gain*.20;
    this._syncR(p);
    this.eatenMass += gain; p.dnaXP += gain*(1+this.zone*.55)*this._dnaRewardMultiplier()*(mastery(p,'maw')?1.5:1)*(p.dnaYield||1)*musicAdaptations(p,this.rhythm,this.combo+2).dna;p.hp=Math.min(p.maxHp,p.hp+Math.min(6,gain*.08));
    p.bioDnaAt=this.time;this.combo += 2; this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboT = 2.4;
    this.music.setCombo(this.combo);
    this.music.eat({ hue01: e.hue ?? 0.4, size01: 0.8, combo: this.combo });
    this.music.eat({ hue01: ((e.hue ?? 0.4) + 0.12) % 1, size01: 0.5, combo: this.combo + 2 });
    this._burst(e.x, e.y, "#ffffff", 24, 380);
    this._floater(e.x, e.y - 14, `+${Math.floor(gain)}`, "#5df2c8");
    // Collection plays a note; the kick alone controls the rhythmic world pulse.
  }

  // Deferred upgrades are earned, not applied. Charge the same escalating
  // DNA curve as immediate upgrades; growth nodes still require an adaptation.
  _totalDnaNodes(){return (this.player?.nodes||0)+(this.bankedMutationCount||0);}
  _nextDnaCost(){const nodes=this._totalDnaNodes();return this.dnaBudgetKind&&Number.isFinite(this.dnaEntryNodes)?surplusDnaCost(nodes,this.dnaEntryNodes,this.dnaBudgetKind==="labyrinth"?6:ROW_SIZE):dnaCost({nodes});}
  _resetDnaEconomy(kind,anchor=null){
    if(!this.player)return;
    const oldCost=this._nextDnaCost(),fraction=(this.player.dnaXP||0)/oldCost;
    this.dnaBudgetKind=this.sanctuaryEconomy()?kind:null;
    this.dnaEntryNodes=this.dnaBudgetKind?Math.min(this._totalDnaNodes(),anchor??this._totalDnaNodes()):null;
    // Preserve progress toward the next credit when leaving a surcharged depth.
    this.player.dnaXP=fraction*this._nextDnaCost();
  }
  _dnaRewardMultiplier(){return ngPlusProfile(this.ngPlus,this.zone,this.dnaEntryNodes??(32*ngPlusTier(this.ngPlus)+4*this.zone)).dna;}
  _earnDnaMutation(){
    const p=this.player,cost=this._nextDnaCost();
    if(this.debug||this.tutorial&&!["collect","grow"].includes(this.tutorial.phase))return false;
    if(p.dnaXP<cost||this.pendingEvolve||this.won||this.over||(!this.tutorial&&this.time<this.nextMutationAt))return false;
    p.dnaXP-=cost;this.music.chime("evolve");
    if(this.sanctuaryEconomy()){this.bankedMutationCount=(this.bankedMutationCount||0)+1;p.mass+=2;this._syncR(p);this._recordDepthNode();this.nextMutationAt=this.time;this.ui.hud(this._hudState());return true;}
    if(this.deferMutations&&!this.tutorial&&this.instrumentRun){
      this.bankedMutationCount=(this.bankedMutationCount||0)+1;this.nextMutationAt=this.time+3;
      this.ui.hud(this._hudState());return true;
    }
    this.pendingEvolve=true;this.pendingChoices=this.tutorial?this._tutorialOffers():mutationOffer(p,Math.random,this.meta?.profile);
    this.ui.evolve(this.pendingChoices,"mutation");return true;
  }
  openBankedMutation(){
    if(this.sanctuaryEconomy()||!this.running||this.descent||this.paused||this.pendingEvolve||this.over||this.won||this.formRewardPending||!(this.bankedMutationCount>0))return false;
    this.bankedMutationChoices??=mutationOffer(this.player,Math.random,this.meta?.profile);
    this.pendingChoices=this.bankedMutationChoices;this.bankedMutationOpen=true;this.pendingEvolve=true;
    this.ui.evolve(this.pendingChoices,"mutation");return true;
  }
  closeBankedMutation(){
    if(!this.bankedMutationOpen||!this.pendingEvolve)return false;
    this.bankedMutationOpen=false;this.pendingEvolve=false;this.pendingChoices=null;return true;
  }
  _consumeBankedMutation(){
    if(!this.bankedMutationOpen)return false;
    this.bankedMutationCount=Math.max(0,this.bankedMutationCount-1);this.bankedMutationChoices=null;this.bankedMutationOpen=false;return true;
  }
  _finishDnaMutation(){if(!this._consumeBankedMutation())this.nextMutationAt=this.time+3;}
  skipMutation(){
    if(!this.pendingEvolve||this.pendingSecret||this.formRewardPending||this.pendingChoices?.some(m=>m.form)||this.won||this.over)return false;
    const p=this.player;p.maxHp+=10;p.hp=Math.min(p.maxHp,p.hp+15);p.nodes++;
    this.pendingEvolve=false;this.pendingChoices=null;this._finishDnaMutation();
    this._recordDepthNode();this.ui.toast("Vitality adaptation · +10 max HP · +15 HP restored");
    this._burst(p.x,p.y,"#a5ffcc",24,180);this.ui.hud(this._hudState());return true;
  }
  chooseMutation(m,replaceIndex=null) {
    if(!this.pendingEvolve||!this.pendingChoices?.includes(m)||this.won||this.over)return;
    const p=this.player;
    if(m.form&&!this.formRewardPending)return;
    if(m.component){if(!p.sequence||!placeComponent(p.sequence,replaceIndex,m.id,sequencePositions(this.meta?.profile),sequenceCapacity(this.meta?.profile)))return;p.componentHistory=[...new Set([...p.componentHistory,m.id])];this.pendingSecret=false;this.pendingEvolve=false;this.pendingChoices=null;if(!m.secretReward){p.nodes++;p.mass+=2;this._finishDnaMutation();this._recordDepthNode();}this._checkCollection();this._syncR(p);this.ui.toast(m.name+" · sequence evolved");this.ui.hud(this._hudState());return;}
    if(m.weapon){if(this.needsReplacement(m.id)&&(!Number.isInteger(replaceIndex)||replaceIndex<0||replaceIndex>=this.loadout().length))return;if(!this.acquireWeapon(m.id,replaceIndex))return;const secret=!!m.secretReward;this.pendingSecret=false;this.pendingEvolve=false;this.pendingChoices=null;if(!secret){p.nodes++;this._finishDnaMutation();this._recordDepthNode();}this.ui.toast(m.glyph+' '+m.name+' equipped · mutations retained');this.ui.hud(this._hudState());return;}
    if(!m.form&&(!availableContent(m.id,this.tutorial?null:this.meta?.profile)||mastery(p,m.id)||mutationLevel(p,m.id)>=10&&!m.super||m.super&&mutationLevel(p,m.id)!==10))return;
    m.apply(p);
    if(m.form){
      p.forms.push(m.id);p.form=formSummary(p);p.stage++;this.formRewardPending=false;this.formRewardClaimed=true;
      this.music.chime("evolve");this._burst(p.x,p.y,"#c9ffeb",60,420);this.ui.toast("Metamorphosis: "+m.name+" · Tier "+(m.level||1)+" · Anatomy retained"+(this.debug?" · Practice form acquired":this.zone===7?" · Ascension":" · Dive unlocked!"));
    }else{
      p.muts.push(m);p.nodes++;p.mass+=2;this._finishDnaMutation();this._checkCollection();
      const newSynergies=synergies(p);
      this.ui.toast((m.super?"✦ SUPER EVOLUTION · ":"")+m.glyph+" "+m.name+(newSynergies.length?" · "+newSynergies.join(" · "):""));
      this._recordDepthNode();
    }
    this._syncR(p);this.pendingEvolve=false;this.pendingChoices=null;this.ui.hud(this._hudState());
    if((!this.debug||this.debug.travel)&&m.form&&this.zone===ZONE_SCORES.length-1)this._beginAscension();
  }

  _die() {
    if(this.over)return;
    const rebirth=this.sanctuaryEconomy();
    this.over=true;this.releaseSteering(true);this.releaseAim();this.releaseArcoStrings();this.ui.hud(this._hudState());
    this.music.setBoss(false);this.music.gameover();
    this._burst(this.player.x,this.player.y,"#ff6b81",60,500);
    if(rebirth){
      this.pendingEvolve=false;this.pendingChoices=null;this.paused=false;this.deathTransition=newDeath(this.player.weaponId);
      this.ui.expeditionLost?.(this.player);return;
    }
    const run=this._runId;setTimeout(()=>{if(this._runId===run&&this.over)this.ui.over(this._scoreTotal(),this.maxCombo,this.zone,this.runSuperDNA,!!this.labyrinth);},900);
  }
  _advanceDeathTransition(dt){
    const q=this.deathTransition;if(!q)return;this.motionTime+=dt;
    for(const p of this.particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-dt*1.8);p.vy*=Math.exp(-dt*1.8);}
    this.particles=this.particles.filter(p=>p.life>0);
    if(advanceDeath(q,dt)){this.start(0,false,q.id,false,false,true);this.beginHatcheryRebirth();}
  }
  restartSanctuaryRun(){
    if(!this.nursery||!this.running||this.paused||this.over||this.descent||this.channelTravel||this.hatch||this.nurseryEditing||!this.sanctuaryEconomy()||activeSanctuaryRoom(this.player,this.sanctuaryActive)?.id!=="hatchery")return false;
    const id=this.player.weaponId;
    // Persist the reset intent before replacing the live run. A pending hatch
    // takes priority over an old checkpoint even after an interrupted restart.
    if(this.ui.prepareSanctuaryRebirth?.(this.player)===false)return false;
    this.music.stopSequencePreview?.();this.releaseSteering(true);this.releaseAim();this.releaseArcoStrings();
    this.start(0,false,id,false,false,true,null,true);
    return this.beginHatcheryRebirth();
  }
  beginHatcheryRebirth(){
    if(!this.nursery||this.over||this.descent||this.hatch)return false;
    const room=SANCTUARY_ROOMS.find(r=>r.id==="hatchery"),p=this.player;
    this.hatch=newHatch(p.weaponId);this.sanctuaryActive=room.id;this.sanctuaryLights[room.id]=1;
    Object.assign(p,{x:room.x,y:room.y,vx:0,vy:0,face:Math.PI/2,trail:[]});
    this.cam.x=p.x;this.cam.y=p.y;this.cam.zoom=1.6;this.releaseSteering(true);this.releaseAim();this.releaseArcoStrings();resetBodyRig(p);if(p.vox)resetVoxTail(p);
    this.ui.rebirthStarted?.(p.weaponId);return true;
  }
  _advanceHatchery(dt){
    if(!this.hatch)return;this.motionTime+=dt;const p=this.player;
    advanceBodyRig(p,dt);advanceWeaponVisual(p,dt);if(p.vox){advanceVoxTail(p,dt);advanceVoxFins(p,dt);}
    if(advanceHatch(this.hatch,dt)){this.hatch=null;this.releaseSteering(true);this.music.chime("evolve");this._burst(p.x,p.y,"#b8f4d7",22,95);this.ui.rebirthFinished?.(p.weaponId);}
  }

  _burst(x, y, color, n, spd) {
    for (let i = 0; i < n; i++) {
      if (this.particles.length > 420) return;
      const a = Math.random() * TAU, s = rand(spd * 0.25, spd);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.4, 1.1), max: 1.1, color, size: rand(1.5, 4) });
    }
  }
  _floater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, life: 1.1 });
    if (this.floaters.length > 24) this.floaters.shift();
  }

  _screenToWorld(sx, sy) {
    const w = this.canvas.width / this.dpr, h = this.canvas.height / this.dpr;
    return {
      x: this.cam.x + (sx - w / 2) / this.cam.zoom,
      y: this.cam.y + (sy - h / 2) / this.cam.zoom,
    };
  }
  _worldToScreen(x, y) {
    const w = this.canvas.width / this.dpr, h = this.canvas.height / this.dpr;
    return { x: (x - this.cam.x) * this.cam.zoom + w / 2, y: (y - this.cam.y) * this.cam.zoom + h / 2 };
  }

  // ---------- render ----------
  _render() {
    this.arcoRenderStage="background";const ctx = this.ctx, dpr = this.dpr;
    const w = this.canvas.width / dpr, h = this.canvas.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const layers=this._visualLayers(),theme=layers.mix<.5?layers.from:layers.to;
    const artFor=theme=>theme==="metal"?(this.labyrinth?METAL_LAB_ART:METAL_ART[this.zone]):theme==="jazz"?(this.labyrinth?JAZZ_LAB_ART:JAZZ_ART[this.zone]):theme==="alternative"?(this.labyrinth?ALT_LAB_ART:ALT_ART[this.zone]):theme==="industrial"?(this.labyrinth?IND_LAB_ART:IND_ART[this.zone]):theme==="primordial"?(this.labyrinth?PRIM_LAB_ART:PRIM_ART[this.zone]):theme==="neoclassical"?(this.labyrinth?NEO_LAB_ART:NEO_ART[this.zone]):theme==="spectral"?(this.labyrinth?SPEC_LAB_ART:SPEC_ART[this.zone]):theme==="chiptune"?(this.labyrinth?CHIP_LAB_ART:CHIP_ART[this.zone]):theme==="dub"?(this.labyrinth?DUB_LAB_ART:DUB_ART[this.zone]):theme==="funk"?(this.labyrinth?FUNK_LAB_ART:FUNK_ART[this.zone]):theme==="flamenco"?(this.labyrinth?FLAMENCO_LAB_ART:FLAMENCO_ART[this.zone]):this.labyrinth?{sky:["#21112e","#130d25","#080611"],mote:"#c397ff",gate:"#ce98f9"}:ZONE_ART[this.zone];
    const art=mixThemeArt(artFor(layers.from),artFor(layers.to),layers.mix),visualHue=h=>mixHue(themedHue(h,layers.from),themedHue(h,layers.to),layers.mix);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, art.sky[0]); g.addColorStop(0.55, art.sky[1]); g.addColorStop(1, art.sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);if(this.labyrinth){ctx.fillStyle="rgba(2,5,11,.54)";ctx.fillRect(0,0,w,h);}

    const zx = this.cam.zoom;
    ctx.save();
    const finale=this.labyrinth?.finale,shake=finale?architectFinaleShake(finale):ruptureShake(this.mawRupture);ctx.translate(w / 2+shake.x,h / 2+shake.y);ctx.scale(zx,zx);ctx.translate(-this.cam.x,-this.cam.y);

    const environment=this.nursery?"surface":environmentMode(this.zone,!!this.labyrinth,this.debug?.environment);
    if(environment==="surface"&&!this.labyrinth)drawThemeLayers(ctx,layers,(c,v)=>drawGround(c,this.cam,w/zx,h/zx,"surface",this.zone,v),true);
    ctx.save();if(this.labyrinth)drawRoomPath(ctx,this._room());else{ctx.beginPath();ctx.arc(this.world*.5,this.world*.5,this.world*.5,0,TAU);}ctx.clip();
    if(environment==="seabed"||environment==="labyrinth"){drawThemeLayers(ctx,layers,(c,v)=>drawGround(c,this.cam,w/zx,h/zx,environment,this.zone,v),true);if(this.labyrinth){ctx.fillStyle="rgba(3,7,13,.62)";ctx.fillRect(this.cam.x-w/zx/2,this.cam.y-h/zx/2,w/zx,h/zx);}}
    else{
      if(environment==="surface"){ctx.fillStyle=art.sky[1];ctx.fillRect(this.cam.x-w/zx/2,this.cam.y-h/zx/2,w/zx,h/zx);}
      drawThemeLayers(ctx,layers,(c,v)=>drawWellDepth(c,this.world,this.cam,w/zx,h/zx,this.zone,v,environment));
    }
    if(this.ecosystemAtmosphere){if(environment!=="seabed"&&environment!=="labyrinth")drawThemeLayers(ctx,layers,(c,v)=>drawAmbientSwimmers(c,this.ambientSwimmers,this.cam,w/zx,h/zx,this.motionTime,this.pressure,v,false));for(const e of this.critters)if(e.arrival?.mode==="depth"&&Math.abs(e.x-this.cam.x)<w/zx/2+e.r*4&&Math.abs(e.y-this.cam.y)<h/zx/2+e.r*4)drawThemeLayers(ctx,layers,(c,v)=>drawArrival(c,e,this.motionTime,this.beatPulse,v,true));}
    // parallax motes
    ctx.fillStyle = art.mote;
    for (const m of this.motes) {
      const mz=environment==="seabed"||environment==="labyrinth"?1:m.z,px=this.cam.x*(1-mz)+m.x*mz,py=this.cam.y*(1-mz)+m.y*mz;
      if (Math.abs(px - this.cam.x) > w / zx || Math.abs(py - this.cam.y) > h / zx) continue;
      ctx.globalAlpha = Math.max(0,.16+.10*Math.sin(this.motionTime*1.5+m.p)+this.beatPulse*.20)*(environment==="labyrinth"?.45:1);
      ctx.beginPath(); ctx.arc(px, py, m.s/m.z*(1+this.beatPulse*.24), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    this.arcoRenderStage="habitat";drawThemeLayers(ctx,layers,(c,v)=>{drawDepthHabitat(c,this.habitat||[],this.motionTime,this.cam,w/zx,h/zx,this.beatPulse,v,this.zone,environment);if(environment==="labyrinth")drawBioluminescence(c,this.habitat||[],this.cam,w/zx,h/zx,this.motionTime,this.beatPulse,v,this.zone);});
    if(this.nursery)drawNurseryStations(ctx,this.player,this.motionTime,visualHue(162),id=>instrumentUnlocked(id,this.meta?.profile),(c,r)=>this._drawNurseryResident(c,r),this.theme?.id||"original",sequenceCapacity(this.meta?.profile),this.sanctuaryActive,this.sanctuaryLights,this.cam,w/zx,h/zx,!!this.ui.sanctuaryModel,this.meta?.profile);
    if(this.nursery&&this.ui.sanctuaryModel)for(const room of SANCTUARY_ROOMS){if(!["music","options","archive","evolution","hatchery"].includes(room.id)||Math.abs(room.x-this.cam.x)>w/zx/2+room.rx||Math.abs(room.y-this.cam.y)>h/zx/2+room.ry)continue;drawChamberInterface(ctx,room,this.ui.sanctuaryModel(room),visualHue(room.hue),this.sanctuaryLights[room.id]||0);}
    // gates
    for(const gt of this.gates)if(!gt.wallBreach)this._drawGate(ctx,gt);
    if(this.mawRupture)drawMawRupture(ctx,this.mawRupture,this.time,visualHue(290));

    // foods
    ctx.globalCompositeOperation = "lighter";
    this.arcoRenderStage="food";for (const f of this.foods) this._drawFood(ctx, f);
    this.arcoRenderStage="hazards";for(const h of this.hazards||[]){if(h.kind==="resonator"){if(h.mode==="venom"||h.mode==="hemorrhage"){drawResonatorPool(ctx,h);continue;}ctx.save();ctx.globalCompositeOperation="source-over";ctx.globalAlpha=.16*Math.min(1,h.life);ctx.strokeStyle=resonatorMode(h.mode).color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(h.x,h.y,h.r||Math.max(8,(h.target?.r||15)*.8),0,TAU);ctx.stroke();ctx.restore();continue;}ctx.save();ctx.globalCompositeOperation="source-over";const acid=h.kind==="acid",r=acid?h.r:12,fade=Math.min(1,h.life*.8);const gr=ctx.createRadialGradient(h.x,h.y,0,h.x,h.y,r);gr.addColorStop(0,acid?"rgba(81,126,50,.15)":"rgba(147,93,210,.26)");gr.addColorStop(.7,acid?"rgba(73,112,45,.09)":"rgba(147,93,210,.14)");gr.addColorStop(1,"transparent");ctx.globalAlpha=fade;ctx.fillStyle=gr;ctx.beginPath();ctx.arc(h.x,h.y,r,0,TAU);ctx.fill();ctx.strokeStyle=acid?"rgba(135,175,86,.17)":"rgba(174,143,235,.35)";ctx.lineWidth=1;ctx.stroke();ctx.restore();}
    this.arcoRenderStage="waves";drawPoly(ctx,this.poly,this.time,theme);if(this.player?.weaponId==="vox")drawVoxWaves(ctx,this.player,this.time,theme);if(this.mode==="arco"&&!this.arcoRenderFaults?.has("waves"))drawArcoWaves(ctx,this.arco,this.time);
    // Distinct organic projectile silhouettes, not generic luminous dots.
    this.arcoRenderStage="projectiles";for(const s of this.shots){
      if(![s.x,s.y,s.r,s.angle??0].every(Number.isFinite)||s.r<0)continue;
      if(s.organ==="resonator"){drawResonatorProjectile(ctx,s);continue;}
      if(s.organ==="cornu"||s.organ==="polyrhythm"){drawDirectionalWave(ctx,s,visualHue(s.hue??45),this.time);continue;}
      if(s.stats?.component)drawComponentEffect(ctx,s.stats.component,s.x,s.y,s.r+3,this.time,true);
      const hue=visualHue(s.hue??45),a=s.angle??0;ctx.save();ctx.translate(s.x,s.y);ctx.rotate(a);
      const radius=s.acid?17:s.organ==="cornu"?22:13,grd=ctx.createRadialGradient(0,0,0,0,0,radius);
      grd.addColorStop(0,"hsla("+hue+" 80% 68% / .28)");grd.addColorStop(1,"hsla("+hue+" 76% 55% / 0)");ctx.fillStyle=grd;ctx.beginPath();ctx.arc(0,0,radius,0,TAU);ctx.fill();
      if(s.organ==="crown"||s.organ==="cornu"){ctx.beginPath();ctx.ellipse(0,0,5,s.r,0,-Math.PI*.5,Math.PI*.5);ctx.strokeStyle="hsla("+hue+" 76% 72% / .5)";ctx.lineWidth=2.4;ctx.stroke();}
      else if(["broodshot","mortar","gravity","echobud"].includes(s.organ)){ctx.beginPath();ctx.ellipse(0,0,s.r*1.1,s.r*.75,0,0,TAU);ctx.fillStyle="hsla("+hue+" 76% 55% / .36)";ctx.fill();ctx.strokeStyle="hsla("+hue+" 76% 77% / .55)";ctx.stroke();ctx.beginPath();ctx.arc(0,0,s.r*.35,0,TAU);ctx.fillStyle="hsla("+hue+" 76% 76% / .50)";ctx.fill();}
      else if(s.acid){ctx.fillStyle="hsla("+hue+" 76% 55% / .46)";ctx.strokeStyle="hsla("+hue+" 76% 75% / .46)";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(9,0);ctx.bezierCurveTo(3,-8,-7,-7,-13,0);ctx.bezierCurveTo(-7,7,3,8,9,0);ctx.fill();ctx.stroke();}
      else{ctx.fillStyle="hsla("+hue+" 76% 68% / .48)";ctx.beginPath();ctx.moveTo(11,0);ctx.quadraticCurveTo(-1,-4,-15,-1);ctx.lineTo(-9,0);ctx.lineTo(-15,1);ctx.quadraticCurveTo(-1,4,11,0);ctx.fill();ctx.strokeStyle="hsla("+hue+" 80% 78% / .48)";ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(11,0);ctx.stroke();}
      ctx.restore();
    }
    // hostile projectiles
    this.arcoRenderStage="enemy projectiles";for(const s of this.enemyShots||[]){if(![s.x,s.y,s.r].every(Number.isFinite)||s.r<0)continue;ctx.fillStyle=s.color||"#ff668b";ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,TAU);ctx.fill();ctx.strokeStyle="#ffd4e0";ctx.lineWidth=1.5;ctx.stroke();}
    // cull offscreen anatomy
    this.arcoRenderStage="enemies";for(const e of this.player?.vox?.prey||[]){ctx.save();ctx.globalAlpha=Math.min(.58,.12+e.life*.2);drawThemeLayers(ctx,layers,(c,v)=>drawOrganism(c,e,this.motionTime*.35,0,v));ctx.restore();}for (const e of this.critters) if([e.x,e.y,e.r].every(Number.isFinite)&&e.r>0&&Math.abs(e.x-this.cam.x)<w/zx/2+e.r*5 && Math.abs(e.y-this.cam.y)<h/zx/2+e.r*5)this._drawCritter(ctx, e, false);
    if(this.boss&&!this.boss.arrival){if(this.boss.architect)this._drawArchitectWarning(ctx,this.boss);else if(this.boss.ancient)this._drawAncientWarning(ctx,this.boss);else this._drawBossWarning(ctx,this.boss);}
    if(this.labyrinth)this._drawLabReward(ctx);
    // player trail + body
    this.arcoRenderStage="player";if(this.player&&!this.over&&!this.descent){if(this.hatch)drawHatch(ctx,this.player,this.hatch,visualHue(302),c=>this._drawPlayer(c,this.player));else if(this.arcoRenderFaults?.has("player:"+this.player.weaponId)){ctx.fillStyle="#8bf4d5";ctx.beginPath();ctx.arc(this.player.x,this.player.y,Math.max(1,this.player.r),0,TAU);ctx.fill();}else this._drawPlayer(ctx,this.player);}
    if(finale)drawArchitectFinale(ctx,finale,visualHue(290),(c,e)=>drawThemeLayers(c,layers,(cc,v)=>drawOrganism(cc,e,this.motionTime,0,v)));
    // shockwave rings + rail beams
    this.arcoRenderStage="rings";for (const r of this.rings) {
      if(![r.x,r.y,r.r,r.life,r.max].every(Number.isFinite)||r.r<0||r.max<=0)continue;
      ctx.globalAlpha = clamp(r.life / r.max, 0, 1) * 0.9;
      ctx.strokeStyle = r.color; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke();
      ctx.globalAlpha = clamp(r.life / r.max, 0, 1) * 0.4;
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * 0.85, 0, TAU); ctx.stroke();
      if(r.component){ctx.globalAlpha=clamp(r.life/r.max,0,1)*.95;drawComponentEffect(ctx,r.component,r.x,r.y,r.r,this.time);}
    }
    ctx.globalAlpha = 1;
    for (const b of this.beams) {
      ctx.globalAlpha = clamp(b.life / b.max, 0, 1)*(b.weapon?.40:1);
      ctx.strokeStyle = b.color||"#ffe08a"; ctx.lineWidth = b.weapon?4:7; ctx.lineCap = "round";
      const trace=()=>{ctx.beginPath();ctx.moveTo(b.x1,b.y1);if(b.weapon==="arc"||b.weapon==="whip"){const dx=b.x2-b.x1,dy=b.y2-b.y1,len=Math.hypot(dx,dy)||1;for(let j=1;j<8;j++){const u=j/8,off=Math.sin(j*7.3+this.motionTime*52)*Math.min(15,len*.07)*Math.sin(Math.PI*u);ctx.lineTo(b.x1+dx*u-dy/len*off,b.y1+dy*u+dx/len*off);}}ctx.lineTo(b.x2,b.y2);ctx.stroke();};
      if(b.weapon==="lance"){ctx.lineWidth=2.5;ctx.globalAlpha*=.45;trace();}
      else{trace();ctx.strokeStyle=b.weapon?(b.color||"#ffe08a"):"#ffffff";ctx.lineWidth=b.weapon?1.2:2.5;trace();}
    }
    ctx.globalAlpha = 1;
    // particles
    this.arcoRenderStage="particles";for (const q of this.particles) {
      if(![q.x,q.y,q.size,q.life,q.max].every(Number.isFinite)||q.size<0||q.max<=0)continue;
      ctx.globalAlpha = clamp(q.life / q.max, 0, 1);
      ctx.fillStyle = q.color;
      ctx.beginPath(); ctx.arc(q.x, q.y, q.size, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // floaters (note names, damage)
    ctx.textAlign = "center"; ctx.font = "700 15px system-ui";
    for (const f of this.floaters) {
      ctx.globalAlpha = clamp(f.life, 0, 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.restore();drawThemeLayers(ctx,layers,(c,v)=>{if(this.labyrinth)drawRoomWalls(c,this._room(),this.beatPulse,this.cam,w/zx,h/zx,this.motionTime,v);else drawHabitatBoundary(c,this.zone,this.world,this.motionTime,this.cam,w/zx,h/zx,this.beatPulse,v,environment,this.nursery&&this.expeditionReturn?.maze?SURFACE_CHANNEL:this.breach);},true);if(!this.labyrinth&&this.breach)drawBreach(ctx,this.breach,this.motionTime,visualHue(290));
    const channels=this.labyrinth&&this.sanctuaryEconomy()?mazeChannels(this.labyrinth):this.nursery&&this.expeditionReturn?.maze?[SURFACE_CHANNEL]:[];for(const mouth of channels){if(Math.abs(mouth.wallX-this.cam.x)>w/zx/2+260||Math.abs(mouth.wallY-this.cam.y)>h/zx/2+260)continue;drawChannelMouth(ctx,mouth,this.motionTime,visualHue(177),this.nursery?"RETURN TO LABYRINTH":"SANCTUARY CHANNEL");}
    ctx.restore();
    if(this.labyrinth&&!this.channelTravel){const shade=ctx.createRadialGradient(w*.5,h*.5,Math.min(w,h)*.18,w*.5,h*.5,Math.hypot(w,h)*.58);shade.addColorStop(0,"rgba(2,5,11,0)");shade.addColorStop(.5,"rgba(2,5,11,.22)");shade.addColorStop(1,"rgba(2,5,11,.66)");ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);}

    if(finale){const q=this._worldToScreen(finale.x,finale.y);drawArchitectFinaleFade(ctx,w,h,finale,q.x,q.y,visualHue(290));return;}
    if(this.channelTravel){drawChannelJourney(ctx,w,h,this.channelTravel,visualHue(177),c=>{c.scale(zx,zx);c.translate(-this.player.x,-this.player.y);this._drawPlayer(c,this.player);});return;}
    if(this.descent){const hues=[162,245,310,345,155,32,190,290],q=this.descent,from=q.fromZone,u=descentVisual(q).u,a=themedHue(hues[from],theme),b=themedHue(q.fromNursery?hues[q.resumeZone??0]:q.travelKind==='ascent'?hues[Math.max(0,Math.round(7*(1-u)))]:hues[Math.min(7,from+1)],theme),hue=a+((b-a+540)%360-180)*u;if(q.travelKind==='labyrinth')drawPassage(ctx,w,h,q,hue);else drawDescentShaft(ctx,w,h,q,hue,this.motionTime);ctx.save();ctx.translate(w/2,h/2);ctx.scale(zx,zx);ctx.translate(-this.player.x,-this.player.y);this._drawPlayer(ctx,this.player);ctx.restore();return;}
    this._drawDiveGuide(ctx,w,h);this._drawTutorialGuide(ctx,w,h);if(this.labyrinth)this._drawLabGuide(ctx,w,h);if(this.nursery&&this.expeditionReturn?.maze){const p=this.player,q=channelInside(SURFACE_CHANNEL,130),a=Math.atan2(q.y-p.y,q.x-p.x),s=this._worldToScreen(p.x,p.y),d=this._worldToScreen(q.x,q.y);if(d.x<20||d.x>w-20||d.y<20||d.y>h-20){ctx.save();ctx.translate(s.x+Math.cos(a)*55,s.y+Math.sin(a)*55);ctx.rotate(a);ctx.fillStyle="#9de3cf";ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-5,-5);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.restore();}}
    // No white-out: the seabed remains visible throughout the rupture.
    // Soft beat-driven water illumination, not a hard screen flash.
    if(this.beatPulse>.01&&!this.won){
      const wash=ctx.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,Math.max(w,h)*.75);
      wash.addColorStop(0,art.gate);wash.addColorStop(1,"transparent");
      ctx.save();ctx.globalAlpha=this.beatPulse*(this.labyrinth?.026:.075);ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);ctx.restore();
    }
    if(this.deathTransition)drawRebirthFade(ctx,w,h,deathFade(this.deathTransition));else if(this.hatch)drawRebirthFade(ctx,w,h,hatchVisual(this.hatch).fade);
  }

  _drawFood(ctx, f) {
    if(![f.x,f.y,f.r].every(Number.isFinite)||f.r<=0)return;
    const tw = (0.75 + 0.25 * Math.sin((Number.isFinite(f.pulse)?f.pulse:0)*2))*(1+.19*(Number.isFinite(this.beatPulse)?this.beatPulse:0));
    const l=this._visualLayers(),h=Math.floor((Number.isFinite(f.hue)?f.hue:.4)*360),hue=mixHue(themedHue(h,l.from),themedHue(h,l.to),l.mix);
    const grd = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 2.2);
    grd.addColorStop(0, `hsla(${hue},95%,72%,0.95)`);
    grd.addColorStop(0.4, `hsla(${hue},90%,60%,0.5)`);
    grd.addColorStop(1, `hsla(${hue},90%,55%,0)`);
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 2.2 * tw, 0, TAU); ctx.fill();
    ctx.fillStyle = `hsl(${hue},95%,82%)`;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 0.55 * tw, 0, TAU); ctx.fill();
  }

  _blobPath(ctx, x, y, r, wob, t, spikes = 0) {
    const N = 12;
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU;
      const w = 1 + 0.12 * Math.sin(wob + a * 3 + t * 3) + 0.06 * Math.sin(wob * 1.7 + a * 5 - t * 2);
      const rr = r * w + (spikes && i % 2 === 0 ? spikes * 5 : 0);
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.quadraticCurveTo(x + Math.cos(a - 0.26) * r * 1.05, y + Math.sin(a - 0.26) * r * 1.05, px, py);
    }
    ctx.closePath();
  }

  _drawBossWarning(ctx,e){
    const q=e.special;ctx.save();
    const circle=(x,y,r,color,fill)=>{ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=3;ctx.setLineDash([10,7]);ctx.stroke();ctx.setLineDash([]);};
    if(e.shellT>0){circle(e.x,e.y,e.r*1.3,'#d0f7ff','rgba(150,230,255,.12)');}
    if(e.recovery>0){ctx.fillStyle='#b4ffcb';ctx.font='700 13px system-ui';ctx.textAlign='center';ctx.fillText('EXPOSED',e.x,e.y-e.r-30);}
    if(q){const red='#ffa078',fill='rgba(255,90,70,.16)';
      if(q.kind===0){ctx.strokeStyle=red;ctx.lineWidth=e.r*1.15;ctx.globalAlpha=.22;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(q.a)*520,e.y+Math.sin(q.a)*520);ctx.stroke();ctx.globalAlpha=1;}
      if(q.kind===1)circle(q.x,q.y,125,red,fill);
      if(q.kind===2)for(let i=0;i<3;i++)circle(e.x+Math.cos(i*TAU/3)*145,e.y+Math.sin(i*TAU/3)*145,30,'#ffd479','rgba(255,215,110,.15)');
      if(q.kind===3)circle(q.x,q.y,145,red,fill);
      if(q.kind===4){ctx.strokeStyle='#9bfff0';ctx.globalAlpha=.24;ctx.lineWidth=84;for(let i=0;i<4;i++){const a=q.a+i*TAU/4;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(a)*650,e.y+Math.sin(a)*650);ctx.stroke();}ctx.globalAlpha=1;}
      if(q.kind===5)for(const v of q.circles)circle(v.x,v.y,v.r,red,fill);
      if(q.kind===6)circle(e.x,e.y,e.r*1.3,'#d0f7ff','rgba(150,230,255,.12)');
      if(q.kind===7){circle(q.x,q.y,90,'#85ffca','rgba(70,255,170,.24)');ctx.fillStyle='#d5ffed';ctx.font='700 14px system-ui';ctx.textAlign='center';ctx.fillText('REFUGE',q.x,q.y);}
    }ctx.restore();
  }
  _drawCritter(ctx,e){
    if(e.mass<=0)return;
    const layers=this._visualLayers();if(e.arrival){drawThemeLayers(ctx,layers,(c,v)=>drawArrival(c,e,this.motionTime,this.beatPulse,v));return;}
    drawThemeLayers(ctx,layers,(c,v)=>drawOrganism(c,e,this.motionTime,this.beatPulse,v));
    drawEnemyHitEffects(ctx,e,this.time);
    if(e.tank)drawPressureTankTell(ctx,e,this.player);
    // Keep combat information independent from anatomy, including the
    // original directional tells, brood link and internal vitality organs.
    if(e.endemic&&e.tell>0){ctx.save();ctx.strokeStyle="#ffb58a";ctx.lineWidth=2;ctx.globalAlpha=.5;ctx.beginPath();ctx.arc(e.x,e.y,e.r*1.5,0,TAU);ctx.stroke();if(["sunskater","veilfin","ventwyrm","bloomspore","choralisk"].includes(e.kind)){ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(e.tellAngle)*190,e.y+Math.sin(e.tellAngle)*190);ctx.stroke();}ctx.restore();}
    if(e.labTell>0){ctx.save();ctx.strokeStyle="#ffb28a";ctx.lineWidth=2;ctx.globalAlpha=.50;ctx.beginPath();ctx.arc(e.x,e.y,e.r*1.5,0,TAU);ctx.stroke();if(e.labKind==="sniper"){ctx.globalAlpha=.36;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(e.labAngle||0)*650,e.y+Math.sin(e.labAngle||0)*650);ctx.stroke();}ctx.restore();}
    if(e.guardianBrood){ctx.save();ctx.strokeStyle="#ffd479";ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,e.r*1.25,0,TAU);ctx.stroke();if(this.boss){ctx.strokeStyle="rgba(255,215,100,.35)";ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(this.boss.x,this.boss.y);ctx.stroke();}ctx.restore();}
    if(e.boss){ctx.save();ctx.strokeStyle=e.aimT>0?"#fff2a0":"#ff668b";ctx.lineWidth=e.aimT>0?4:2;ctx.beginPath();ctx.arc(e.x,e.y,e.r*1.2,0,TAU);ctx.stroke();ctx.restore();}
    if(e.boss||e.tank||e.labResident)drawGuardianVitalOrgans(ctx,e,this.motionTime);
  }

  _drawPlayer(ctx,p){ctx.save();ctx.globalCompositeOperation="source-over";drawThemeLayers(ctx,this._visualLayers(),(c,v)=>this._drawPlayerTheme(c,p,v));{const lab=this.labyrinth;drawPlayerVitalOrgans(ctx,p,biologicalState(p,{cost:this._nextDnaCost(),nodes:this.nursery?0:this.depthNodes,stages:ROW_SIZE,pressure:lab||this.nursery?0:this.pressure,maxPressure:this.maxPressure,banked:this.bankedMutationCount,gate:lab?lab.maze.open:this._gateReady(),labyrinth:lab?{cleared:lab.defeated.size,total:lab.residents.length}:null}),this.motionTime,this.arco?.axis,this.beatPulse);}ctx.restore();}
  _drawPlayerTheme(ctx,p,visual){
    p.apexSkin=apexEquipped(p.weaponId,this.meta?.profile)&&!this.arcoRenderFaults?.has("player-apex:"+p.weaponId);
    const q=this.rhythm||{},fade=(at,d)=>Math.max(0,1-(this.time-(at??-100))/d);p.bioSignals={off:q.valid?Math.max(0,1-Math.abs((q.phase||0)-.5)*4):0,down:q.valid&&q.beat===0?this.beatPulse:0,back:q.valid&&(q.beat===1||q.beat===3)?this.beatPulse:0,hit:Math.max(fade(p.bioHitAt,.45),fade(p.lastHurt,.40)),heal:fade(p.bioHealAt,.55),phase:fade(p.bioPhaseAt,.8),dna:Math.max(fade(p.bioDnaAt,.45),this.combo>=5?Math.min(1,this.combo/10):0),choir:p.choirUntil>this.time?1:0};
    const visibleMode=p.weaponId==="resonator"?(p.resonatorMode?resonatorMode(p.resonatorMode):resonatorModeAt(resonatorRhythm(this.music,this.rhythm).step)):null;const outline=visibleMode?.color??null;
    if(p.weaponId==="vox"){drawVoxPlayer(ctx,p,weaponStats(p),this.time,visual);return;}
    if(p.weaponId==="arco"){drawArcoPlayer(ctx,p,this.arco,weaponStats(p),this.time,visual);return;}
    if(p.weaponId==="polyrhythm"){drawPolyPlayer(ctx,p,weaponStats(p),this.time,this.motionTime,this.beatPulse,visual);return;}
    drawOrganism(ctx,p,this.motionTime,this.beatPulse,visual,outline);
    if(p.weaponId==="cornu"){drawCornuApertures(ctx,p,this.motionTime,this.beatPulse,this.time,visual);return;}
    drawWeaponOrgan(ctx,p,this.motionTime,this.beatPulse,this.aim.active,visual,outline);
    for(const s of this.swings)drawWeaponSweep(ctx,s,visual);
  }

  _drawGate(ctx,gt){
 const l=this._visualLayers(),ready=this.postAscension||this._gateReady(),hue=gt.labyrinthPortal?275:gt.exitDepths?48:gt.ascension?48:[162,245,310,345,155,32,190,290][this.zone];
 if(gt.whirlpool){drawWhirlpool(ctx,gt,this.time,mixHue(themedHue(hue,l.from),themedHue(hue,l.to),l.mix),gt.ascending?(this.postAscension||gt.sanctuaryReturn&&ready):this.nursery||ready,this.beatPulse);return;}
 const label=gt.labyrinthPortal?"CHALLENGE THE LABYRINTH":gt.exitDepths?"EXIT THE DEPTHS":!ready?"SEALED":gt.ascension?"ASCEND":"DIVE";
 drawThemeLayers(ctx,l,(c,v)=>drawOrganicPortal(c,gt.x,gt.y,gt.r,this.motionTime+gt.seed,themedHue(hue,v),ready,label,gt.chan||0,0,v));
  }
}

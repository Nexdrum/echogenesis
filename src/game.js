/* FLUX game core — flow-like eat / evolve / dive. Canvas 2D, additive glow. */
import { ZONE_SCORES } from "./audio.js";
import { ROW_SIZE, dnaCost, formsFor, synergies, drawOrganism, buildHabitat, drawHabitat } from "./biology.js";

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

const WEAPON_IDS=["pulse","rail","needle","splinter","arc","acid","mine","parasite","lance","barbs"];
const organ=(id,glyph,name,desc)=>({id,glyph,name,desc,apply(p){p.arsenal[id]=(p.arsenal[id]||0)+1;}});
export const MUTATIONS = [
 organ("splinter","✳️","Splinter Sac","Fires a fan of short-range shards"),
 organ("arc","⚡","Arc Tendril","Chain discharge between foes"),
 organ("acid","🟢","Acid Bladder","Corrosive area damage pools"),
 organ("mine","🟠","Spore Mine","Leaves proximity mines"),
 organ("parasite","🩸","Parasite Dart","Seeking darts restore vitality"),
 organ("lance","🦴","Bone Lance","Heavy piercing projectile"),
 organ("barbs","✴️","Orbiting Barbs","Rotating close-range spines"),
 {id:"membrane",glyph:"🛡️",name:"Thick Membrane",desc:"12% less combat damage",apply(p){p.damageTaken=(p.damageTaken||1)*.88;}},
 {id:"regen",glyph:"✚",name:"Regenerative Core",desc:"Restore HP outside combat",apply(p){p.regen=(p.regen||0)+.65;}},
 {id:"tail",glyph:"➰",name:"Elastic Tail",desc:"Stronger, longer dash",apply(p){p.dashBoost=(p.dashBoost||1)*1.12;p.dashDuration=Math.min(.4,(p.dashDuration||.22)+.035);}},
 {id:"adhesion",glyph:"🪼",name:"Adhesion Pads",desc:"Slow nearby hostile swimmers",apply(p){p.adhesion=Math.min(.55,(p.adhesion||0)+.12);}},
 {id:"scent",glyph:"◉",name:"Predator Scent",desc:"Enemies drop extra DNA",apply(p){p.extraDrops=Math.min(4,(p.extraDrops||0)+1);}},
 {id:"gut",glyph:"🧬",name:"Hollow Gut",desc:"+18% DNA from kills",apply(p){p.killNutrition=(p.killNutrition||1)*1.18;}},
 {id:"gills",glyph:"≋",name:"Pressure Gills",desc:"Reduce pressure bonus damage",apply(p){p.gills=Math.min(.6,(p.gills||0)+.12);}},
 {id:"choir",glyph:"♫",name:"Blood Choir",desc:"Kills briefly empower attacks",apply(p){p.choir=Math.min(5,(p.choir||0)+1);}},

  { id: "fins",   glyph: "🌊", name: "Swift Fins",  desc: "+14% swim speed, +20% dash recharge", apply(p) { p.speedMul *= 1.14; p.dashCdMul *= 0.8; } },
  { id: "maw",    glyph: "🌀", name: "Wide Maw",    desc: "+22% mouth size, eat slightly bigger prey", apply(p) { p.mawMul *= 1.22; } },
  { id: "spines", glyph: "🗡️", name: "Prism Spines", desc: "Hunters that bite you take heavy damage", apply(p) { p.spines += 1; } },
  { id: "sonar",  glyph: "🎵", name: "Chorus Sonar", desc: "Gently draws in nearby food; stacks with diminishing returns", apply(p) { p.lure += 1; } },
  { id: "ghost",  glyph: "👻", name: "Ghost Veil",   desc: "Hunters notice you much later", apply(p) { p.stealth += 1; } },
  { id: "heart",  glyph: "💚", name: "Deep Heart",   desc: "+20 maximum health, restore 30 HP, +5 mass", apply(p) { p.mass += 5; p.maxHp += 20; p.hp = Math.min(p.maxHp,p.hp+30); } },
  { id: "pulse",  glyph: "🫧", name: "Pulse Gland",  desc: "Automatic nearby shockwave. Re-pick to amplify", apply(p) { if (!p.arsenal) p.arsenal = {}; p.arsenal.pulse = (p.arsenal.pulse || 0) + 1; p.pulseCd = 0; } },
  { id: "rail",   glyph: "🔱", name: "Rail Spike",   desc: "Automatically aims piercing beams at nearby enemies. Stacks", apply(p) { if (!p.arsenal) p.arsenal = {}; p.arsenal.rail = (p.arsenal.rail || 0) + 1; p.railCd = 0; } },
  { id: "needle", glyph: "🎯", name: "Needler Symbiote", desc: "PASSIVE: auto-fires seeking spines at nearby threats. Stacks", apply(p) { p.needler = (p.needler || 0) + 1; } },
  { id: "over",   glyph: "⚡", name: "Overcharge",    desc: "-25% weapon + dash cooldowns, faster needler", apply(p) { p.coolMul = (p.coolMul || 1) * 0.75; p.dashCdMul *= 0.85; } },
];

export const SUPER_MUTATIONS={
 splinter:["Shard Tempest","Nine piercing shards",p=>{}],
 arc:["Storm Nexus","Longer chains and 50% more damage",p=>{}],
 acid:["Living Solvent","Larger, longer-lasting pools with double damage",p=>{}],
 mine:["Bloom Reactor","Larger mines always leave acid",p=>{p.causticBloom=true;}],
 parasite:["Vampiric Colony","Twin seeking darts with doubled healing",p=>{}],
 lance:["Ossified Harpoon","Three heavy piercing lances",p=>{}],
 barbs:["Crown of Thorns","Twelve rotating barbs with expanded reach",p=>{}],
 membrane:["Diamond Membrane","Halves remaining combat damage",p=>{p.damageTaken=(p.damageTaken||1)*.5;}],
 regen:["Immortal Core","Stronger regeneration even during combat",p=>{p.regen*=1.8;p.livingBastion=true;}],
 tail:["Meteor Tail","Dash creates a damaging shockwave",p=>{p.dashBoost*=1.25;p.dashDuration=.46;}],
 adhesion:["Gravitic Adhesion","75% slow in a wider field",p=>{p.adhesion=.75;}],
 scent:["Apex Scent","Four additional DNA drops per kill",p=>{p.extraDrops+=4;}],
 gut:["Infinite Gut","Double DNA from slain prey",p=>{p.killNutrition*=2;}],
 gills:["Abyssal Gills","Ignore pressure bonus damage; critical stress remains",p=>{p.gills=1;}],
 choir:["Eternal Choir","12-second surge doubles damage",p=>{}],
 fins:["Slipstream Fins","Faster swim and shield recharge",p=>{p.speedMul*=1.2;}],
 maw:["Devouring Maw","Larger feeding reach and +50% DNA from direct prey",p=>{p.mawMul*=1.35;}],
 spines:["Prismatic Armor","Triple retaliation damage",p=>{}],
 sonar:["Singularity Sonar","Attract DNA from much farther away",p=>{}],
 ghost:["Phase Veil","Periodically evade an incoming hit",p=>{}],
 heart:["Titan Heart","+150 maximum HP and full heal",p=>{p.maxHp+=150;p.hp=p.maxHp;}],
 pulse:["Nova Gland","Double pulse damage and larger shockwave",p=>{p.pulseRange=(p.pulseRange||1)*1.5;p.pulseDamage=(p.pulseDamage||1)*2;}],
 rail:["Prism Annihilator","Three piercing beams with double damage",p=>{}],
 needle:["Hive Symbiote","Triple seeking needles with enhanced damage",p=>{}],
 over:["Perpetual Current","Faster shield and weapon recharge",p=>{p.coolMul*=.7;}]
};
export const mutationLevel=(p,id)=>p.muts.filter(m=>m.id===id&&!m.super).length;
const mastery=(p,id)=>p.muts.some(m=>m.id===id&&m.super);
export function mutationOffer(p,rng=Math.random){
 const pool=MUTATIONS.filter(m=>!mastery(p,m.id)).map(m=>{
  const level=mutationLevel(p,m.id);
  if(level===10){const [name,desc,apply]=SUPER_MUTATIONS[m.id];return {...m,name,desc,apply,super:true,level:10};}
  return {...m,level:level+1};
 });
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 const picks=pool.slice(0,3),owned=pool.filter(m=>mutationLevel(p,m.id)>0).sort((a,b)=>mutationLevel(p,b.id)-mutationLevel(p,a.id));
 // One mastery path is always available when possible; the remaining choices stay random.
 if(owned.length&&!picks.includes(owned[0]))picks[Math.max(0,picks.length-1)]=owned[0];
 if(!Object.keys(p.arsenal||{}).length&&!p.needler&&!picks.some(m=>WEAPON_IDS.includes(m.id))){
  const weapon=pool.find(m=>WEAPON_IDS.includes(m.id)&&!picks.includes(m));
  if(weapon){let i=picks.findIndex(m=>m!==owned[0]);if(i>=0)picks[i]=weapon;else if(picks.length<3)picks.push(weapon);}
 }
 return picks;
}
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };

export function massToR(mass) { return Math.min(48,10 + Math.sqrt(Math.max(1, mass)) * 1.8); }
export const playerRadius=mass=>17+9*(1-Math.exp(-Math.max(0,mass-28)/90));
export const guardianRadius=zone=>82+zone*4;
// Fixed depth curve: don't punish a player for acquiring powerful mutations.
export const guardianHP=zone=>[650,1700,3500,6500,11000,19000,32000,52000][zone];
export const ambientFoodTarget=zone=>Math.round((88+zone*12)*[1,.8,.65,.5,.35,.2,.1,0][zone]);
export function mutationInventory(muts){
 const byId=new Map();for(const m of muts){const entry=byId.get(m.id)||{id:m.id,name:m.name,glyph:m.glyph,desc:m.desc,level:0,super:false};if(m.super){entry.super=true;entry.name=m.name;entry.desc=m.desc;}else entry.level=Math.min(10,entry.level+1);byId.set(m.id,entry);}return [...byId.values()];
}
export const BOSS_SPECIALS=[
 ["Feeding Frenzy","Shield or sidestep the lunge, then strike while it recovers."],
 ["Shadow Ambush","Leave the marked ambush circle before the guardian strikes."],
 ["Brood Symbiosis","Kill the glowing brood before they restore the guardian."],
 ["Crushing Tide","Escape the marked crushing zone or time your shield."],
 ["Resonance Lattice","Swim between the marked rays or shield before they fire."],
 ["Thermal Eruption","Leave the glowing vent circles before they erupt."],
 ["Crystal Shell","Ram the shell to shatter it, or wait for it to fade."],
 ["Extinction Pulse","Enter the green refuge or shield against the pulse."]
];
const BOSS_KITS=[
 ["charge","fan","ring"],["fan","charge","summon"],["ring","spiral","summon"],["charge","spiral","pull"],["ring","fan","pull"],["spiral","ring","charge"],["fan","spiral","summon"],["pull","summon","spiral","charge","ring"]
];
// Pressure deliberately accelerates near the end of a depth rather than linearly.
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
export function sonarProfile(p){
 const level=Math.max(0,p.lure||0);
 if(p.muts&&mastery(p,'sonar'))return {range:300,speed:110};
 return {range:level?Math.min(155,(82+18*level)*(p.lureRange||1)):0,speed:level?Math.min(54,18+6*level):0};
}

export class Game {
  constructor(canvas, music, ui) {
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

    this.pointer = { x: innerWidth / 2, y: innerHeight / 2, down: false };
    this.keys = {};
    this.cam = { x: 0, y: 0, zoom: 1 };

    this.player = null;
    this.foods = []; this.critters = []; this.particles = [];
    this.floaters = []; this.motes = []; this.gates = [];
    this.shots = []; this.rings = []; this.beams = [];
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

  resize() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(innerWidth * dpr);
    this.canvas.height = Math.floor(innerHeight * dpr);
    this.dpr = dpr;
  }

  start(zone = 0) {
    this.resize();
    this.zone = zone;
    this.pendingEvolve = false; this.pendingChoices = null; this.shots = []; this.rings = []; this.beams = [];
    this.score = 0; this.eatenMass = 0;
    this.combo = 0; this.maxCombo = 0;
    this.over = false; this.won = false; this.ascendT = 0;this.endingShown=false;
    this.time = 0;this.motionTime=0;this.motionScale=1;this.beatPulse=0;
    this.depthTime = 0; this.pressure = 0; this._trickleT = 0;
    this._apexToast = false; this._smallToastCd = 0;
    this.world = 2600 + zone * 350;
    this.player = {
      kind: "player", x: this.world / 2, y: this.world / 2, vx: 0, vy: 0,
      mass: 28, r: playerRadius(28), face: 0, trail: [],
      dashT: 0, dashCd: 0, iframes: 0, hp: 100, maxHp: 100, shieldT: 0, shieldCd: 0,
      speedMul: 1, mawMul: 1, dashCdMul: 1, spines: 0, lure: 0, stealth: 0,
      stage: 1, dnaXP: 0, nodes: 0, form: "Primitive", forms: [], synergies: [], muts: [], wob: Math.random() * 10,
      dashing: 0,
      arsenal: {}, pulseCd: 0, railCd: 0, coolMul: 1, needler: 0, needleT: 1,
    };
    this.releaseSteering();
    this._syncR(this.player);
    this.cam.x = this.player.x; this.cam.y = this.player.y;
    this._buildWorld();
    this.music.setZone(zone); this.music.setPressure(0);this.music.setBoss(false);
    this.running = true; this.paused = false;
    this._runId = (this._runId || 0) + 1;
    const myRun = this._runId;
    this.loopT = performance.now();
    const tick = (t) => { if (myRun === this._runId) this._frame(t); };
    requestAnimationFrame(tick);
  }

  _buildWorld() {
    const z = this.zone;
    this.depthNodes=0;this.bossesSpawned=0;this.bossesDefeated=0;this.formRewardPending=false;this.formRewardClaimed=false;this.boss=null;this.enemyShots=[];this.spawnClock=0;this.overpressure=0;this._stressWarning=false;this._apexToast=false;
    this.foods = []; this.critters = []; this.particles = []; this.floaters = [];
    this.ambientClock=0;this.habitat=buildHabitat(z,this.world);this.hazards=[];this.motes = [];
    for (let i = 0; i < 130; i++) this.motes.push({ x: Math.random() * this.world, y: Math.random() * this.world, s: rand(1, 3), p: rand(0, 9), z: rand(0.2, 0.6) });
    const foodN = ambientFoodTarget(z);
    for (let i = 0; i < foodN; i++) this.foods.push(this._mkFood(true));
    // starter cluster so the first seconds feel rewarding (flow-like)
    if (this.player && foodN>0) {
      for (let i = 0; i < Math.min(12,Math.ceil(foodN*.12)); i++) {
        const f = this._mkFood(true);
        f.x = clamp(this.player.x + rand(-320, 320), 60, this.world - 60);
        f.y = clamp(this.player.y + rand(-320, 320), 60, this.world - 60);
        this.foods.push(f);
      }
    }
    const comp = [
      ["grazer", z===7?0:Math.max(2,Math.round((10+z*2)*[1,.8,.65,.5,.35,.2,.1,0][z]))],
      ["hunter", 12 + z * 3],
      ["lancer", z >= 1 ? Math.min(18, z + 4) : 0],
      ["urchin", z >= 2 ? Math.min(8, 2 + Math.floor(z / 2)) : 0],
      ["mite", z >= 2 ? 9 + z : 0],
      ["leviathan", z >= 3 ? (z >= 5 ? 2 : 1) : 0],
      ...["skitter","burster","leech","bulwark","harrier","brood","mimic"].map((kind,i)=>[kind,z>=Math.min(5,i)?2+Math.floor(z/2):0]),
    ];
    for (const [kind, n] of comp) {
      if (kind === "mite") {
        // mites arrive as a choir pack clustered together
        const cx = rand(this.world * 0.25, this.world * 0.75), cy = rand(this.world * 0.25, this.world * 0.75);
        for (let i = 0; i < n; i++) {
          const m = this._mkCritter("mite");
          m.x = clamp(cx + rand(-160, 160), 60, this.world - 60);
          m.y = clamp(cy + rand(-160, 160), 60, this.world - 60);
          this.critters.push(m);
        }
      } else {
        for (let i = 0; i < n; i++) this.critters.push(this._mkCritter(kind));
      }
    }
    // Populate the nearby ecosystem immediately instead of scattering all enemies across the world.
    const initial=pressureProfile(0,z).localTarget;
    const local=this.critters.filter(e=>e.kind!=="grazer");
    for(let i=0;i<Math.min(initial,local.length);i++)this._placeThreatNearPlayer(local[i]);
    const LAST = ZONE_SCORES.length - 1;
    this.gates = [];
    if (z < LAST) {
      for (let i = 0; i < 2; i++) {
        this.gates.push({
          x: rand(this.world * 0.2, this.world * 0.8), y: rand(this.world * 0.2, this.world * 0.8),
          r: 52, chan: 0, seed: rand(0, 9),
        });
      }
      // first gate always within easy reach so diving is discoverable
      if (this.player) {
        this.gates[0].x = clamp(this.player.x + 420, 120, this.world - 120);
        this.gates[0].y = clamp(this.player.y - 260, 120, this.world - 120);
      }
    } else {
      // ascension gate in the middle of the core
      this.gates.push({ x: this.world / 2 + 500, y: this.world / 2 - 300, r: 64, chan: 0, seed: 1, ascension: true });
    }
  }

  _mkFood(anywhere = false) {
    const art = ZONE_ART[this.zone];
    const palette = art.food;
    const huePick = palette[Math.floor(Math.random() * palette.length)];
    const mass = rand(2, 7); // physical size; nutrition increases independently with depth
    return {
      kind: "food", ambient:true, x: rand(60, this.world - 60), y: rand(60, this.world - 60),
      vx: rand(-14, 14), vy: rand(-14, 14),
      mass, r: 5 + Math.sqrt(mass) * 2.2,
      hue: (huePick + rand(-0.03, 0.03) + 1) % 1,
      pulse: rand(0, 9), wob: rand(0, 9),
      born: this.time,
    };
  }

  _mkCritter(kind) {
    const edge = () => rand(200, this.world - 200);
    let mass;
    if (kind === "grazer") mass = rand(14, 60 + this.zone * 22);
    else if (kind === "hunter") mass = this.zone === 0 ? rand(30, 72) : rand(50, 130 + this.zone * 55);
    else if (kind === "lancer") mass = rand(40, 95 + this.zone * 22);
    else if (kind === "urchin") mass = rand(60, 150 + this.zone * 28);
    else if (kind === "mite") mass = rand(5, 12);
    else if(kind==='leviathan')mass=rand(700,1100+this.zone*60);
    else mass=({skitter:36,burster:48,leech:52,bulwark:105,harrier:68,brood:140,mimic:74}[kind]||60)+this.zone*9;
    const e = {
      kind, x: edge(), y: edge(), vx: 0, vy: 0,
      mass, r: massToR(mass), face: rand(0, TAU),
      seed: rand(0, 100), wob: rand(0, 9),
      stateT: 0, tx: edge(), ty: edge(), biteCd: 0, flash: 0,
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
    this._syncR(e);
    // ensure not spawning on top of player
    if (this.player && dist2(e.x, e.y, this.player.x, this.player.y) < 500 * 500) { e.x = this.world - e.x; e.y = this.world - e.y; }
    // hostiles shouldn't start much bigger than a new player (fair entry)
    if ((kind === "hunter" || kind === "lancer" || kind === "urchin") && this.player && e.mass > this.player.mass * 4.5) { e.mass = this.player.mass * rand(1.6, 3.2); this._syncR(e); }
    return e;
  }
  _syncR(e) {
    if(e.boss){e.r=guardianRadius(this.zone);return;}
    if(e.kind==="player"){e.mass=Math.min(e.mass,180+this.zone*12);e.r=playerRadius(e.mass);return;}
    e.r=massToR(e.mass);
  }

  setSteering(x,y){this.pointer.x=x;this.pointer.y=y;this.pointer.down=true;}
  releaseSteering(hard=false){this.pointer.down=false;if(this.player){this.player.dashT=0;if(hard){this.player.vx=0;this.player.vy=0;}}}
  tryDash(angle) {
    const p = this.player;
    if (!this.running || !p || this.paused || this.over || this.won || this.pendingEvolve) return;
    if (p.dashCd > 0) return;
    if(Number.isFinite(angle))p.face=angle;
    p.ramHits=new Set();p.dashT = p.dashDuration||.22; p.dashCd = 2.6 * p.dashCdMul; p.dashing = 1;
    // Dash is mobility and offense, not invulnerability. Pair it with a shield.
    const s = 620*(p.dashBoost||1);
    p.vx += Math.cos(p.face) * s; p.vy += Math.sin(p.face) * s;
    this.music.dash();
    this._burst(p.x, p.y, "#9ff5ff", 14, 260);
  }

  tryShield() {
    const p=this.player;
    if(!this.running||!p||this.paused||this.pendingEvolve||this.over||this.won||p.shieldCd>0)return;
    p.shieldT=1.6;p.shieldCd=8*(mastery(p,'fins')?.65:1)*(mastery(p,'over')?.65:1);this._burst(p.x,p.y,"#bdf3ff",18,180);
  }
  _ramEnemy(e) {
    const p=this.player;
    if(!e||e.mass<=0||e.kind==="grazer"||!p.ramHits||p.ramHits.has(e))return false;
    p.ramHits.add(e);
    const damage=30+this.zone*5+(p.ram?18+12*p.spines:0)+(p.impactArmor&&p.shieldT>0?22:0);
    const thorned=e.kind==="urchin"||!!e.thorned;
    const retaliation=thorned?(14+this.zone*2):e.boss?24:8+this.zone*1.5+pressureProfile(this.pressure,this.zone).damage;
    if(e.boss&&e.shellT>0){e.shellT=0;e.recovery=1.5;this.ui.toast('Crystal shell shattered!');}
    this._damageCritter(e,damage,p.vx*.45,p.vy*.45);
    if(mastery(p,'tail')){this._areaDamage(p.x,p.y,130,80);this.rings.push({x:p.x,y:p.y,r:p.r,grow:300,life:.4,max:.4,color:'#ffd479'});}
    if(p.impactArmor&&p.shieldT>0&&!e.boss)e.stunT=.8;
    if(p.thornHalo)this._areaDamage(p.x,p.y,90,12+6*(p.arsenal.barbs||1));
    this._burst(e.x,e.y,thorned?"#ffb080":"#a5ffe5",10,190);
    this._floater(e.x,e.y-e.r,"RAM "+damage,"#a5ffe5");
    // A living enemy counters; thorns retaliate even if the ram kills it.
    if(thorned||e.mass>0&&e.biteCd<=0){
      e.biteCd=.95;this._damagePlayer(retaliation,e.x,e.y);
    }
    return true;
  }
  _nearestThreat(range) {
    const p=this.player;let best=null,bd=range*range;
    for(const e of this.critters){if(e.mass<=0||e.kind==="grazer")continue;const d=dist2(p.x,p.y,e.x,e.y);if(d<bd){bd=d;best=e;}}
    return best;
  }
  _autoWeapons(dt) {
    const p=this.player;
    p.pulseCd=Math.max(0,p.pulseCd-dt);p.railCd=Math.max(0,p.railCd-dt);
    if(p.arsenal.pulse&&p.pulseCd<=0){
      const lvl=p.arsenal.pulse,R=(135+25*lvl)*(p.pulseRange||1);
      if(this._nearestThreat(R)){
        p.pulseCd=Math.max(.65,3.1-.18*lvl)*p.coolMul;
        this.music.blast();this.rings.push({x:p.x,y:p.y,r:p.r,grow:R*2.5,life:.42,max:.42,color:"#9ff5ff"});
        for(const e of this.critters){if(e.mass<=0||e.kind==="grazer")continue;const d=Math.hypot(e.x-p.x,e.y-p.y)||1;if(d<R+e.r*.5)this._damageCritter(e,(12+12*lvl)*(p.pulseDamage||1),(e.x-p.x)/d*240,(e.y-p.y)/d*240);}
      }
    }
    if(p.arsenal.rail&&p.railCd<=0){
      const lvl=p.arsenal.rail,range=560,target=this._nearestThreat(range);
      if(target){
        p.railCd=Math.max(.65,3.8-.22*lvl)*p.coolMul;this.music.zapFire();
        const aim=Math.atan2(target.y-p.y,target.x-p.x);for(const spread of mastery(p,'rail')?[-.18,0,.18]:[0]){const ang=aim+spread,dx=Math.cos(ang)*range,dy=Math.sin(ang)*range;
        this.beams.push({x1:p.x,y1:p.y,x2:p.x+dx,y2:p.y+dy,life:.24,max:.24});
        for(const e of this.critters){if(e.mass<=0||e.kind==="grazer")continue;const t=clamp(((e.x-p.x)*dx+(e.y-p.y)*dy)/(range*range),0,1);if(dist2(e.x,e.y,p.x+t*dx,p.y+t*dy)<(e.r*.7+15)**2)this._damageCritter(e,(35+22*lvl)*(mastery(p,'rail')?2:1),Math.cos(ang)*160,Math.sin(ang)*160);}}
      }
    }
    if(p.needler>0){p.needleT-=dt;if(p.needleT<=0){p.needleT=Math.max(.45,2.3-.3*p.needler)*p.coolMul;this._fireNeedle();}}
    this._extraWeapons(dt);
  }
  _areaDamage(x,y,radius,damage){
    for(const e of this.critters)if(e.mass>0&&e.kind!=="grazer"&&dist2(x,y,e.x,e.y)<(radius+e.r*.5)**2)this._damageCritter(e,damage,0,0);
  }
  _extraWeapons(dt){
    const p=this.player,ar=p.arsenal,cd=p.organCd||(p.organCd={});this.hazards ||= [];
    const fire=(id,range,interval,fn)=>{const lv=ar[id]||0;if(!lv)return;cd[id]=Math.max(0,(cd[id]||0)-dt);if(cd[id]>0)return;const e=this._nearestThreat(range);if(!e)return;cd[id]=Math.max(.32,interval*p.coolMul);fn(e,lv);this.music.needle();};
    const shot=(angle,speed,dmg,extra={})=>{if(this.shots.length>=180)return;this.shots.push({x:p.x,y:p.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,speed,r:5,dmg,life:1.5,homing:false,pierce:false,...extra});};
    fire("splinter",290,2.2,(e,lv)=>{const a=Math.atan2(e.y-p.y,e.x-p.x);const n=mastery(p,'splinter')?4:2;for(let i=-n;i<=n;i++)shot(a+i*.14,510,9+6*lv,{life:.6,hue:35,pierce:n===4});});
    fire("arc",380,2.8,(e,lv)=>{let from=p,seen=new Set(),target=e;for(let i=0;i<Math.min(mastery(p,'arc')?14:8,2+lv+(p.resonanceStorm?2:0)+(mastery(p,'arc')?4:0))&&target;i++){seen.add(target);this.beams.push({x1:from.x,y1:from.y,x2:target.x,y2:target.y,life:.2,max:.2,color:"#81dcff"});this._damageCritter(target,(18+10*lv)*(mastery(p,'arc')?1.5:1),0,0);from=target;target=null;let d=(mastery(p,'arc')?330:210)**2;for(const other of this.critters){const v=dist2(from.x,from.y,other.x,other.y);if(other.mass>0&&other.kind!=="grazer"&&!seen.has(other)&&v<d){target=other;d=v;}}}});
    fire("acid",260,3.1,(e,lv)=>this.hazards.push({kind:"acid",x:e.x,y:e.y,r:(52+lv*8)*(mastery(p,'acid')?1.5:1),dmg:(8+lv*5)*(mastery(p,'acid')?2:1),life:mastery(p,'acid')?7:4,tick:0}));
    fire("mine",400,2.6,(e,lv)=>this.hazards.push({kind:"mine",x:p.x-Math.cos(p.face||0)*p.r*1.5,y:p.y-Math.sin(p.face||0)*p.r*1.5,r:(65+lv*7)*(mastery(p,'mine')?1.5:1),dmg:24+lv*15,life:9,tick:0}));
    fire("parasite",480,2.5,(e,lv)=>{for(const spread of mastery(p,'parasite')?[-.12,.12]:[0])shot(Math.atan2(e.y-p.y,e.x-p.x)+spread,480,12+9*lv,{homing:true,target:e,heal:(2+lv+(p.leechCurrent?2:0))*(mastery(p,'parasite')?2:1),hue:335});});
    fire("lance",620,4.2,(e,lv)=>{for(const spread of mastery(p,'lance')?[-.16,0,.16]:[0])shot(Math.atan2(e.y-p.y,e.x-p.x)+spread,840,45+23*lv+(p.ballisticSpine?20:0),{pierce:true,r:9,life:1.1,hue:55});});
    if(ar.barbs){cd.barbs=Math.max(0,(cd.barbs||0)-dt);if(cd.barbs<=0){cd.barbs=.22;for(let i=0;i<(mastery(p,'barbs')?12:Math.min(6,2+ar.barbs));i++){const a=this.time*2.8+i*TAU/(mastery(p,'barbs')?12:Math.min(6,2+ar.barbs));this._areaDamage(p.x+Math.cos(a)*(p.r+(mastery(p,'barbs')?42:24)),p.y+Math.sin(a)*(p.r+(mastery(p,'barbs')?42:24)),12,3+ar.barbs*2);}}}
    for(let i=this.hazards.length-1;i>=0;i--){const h=this.hazards[i];h.life-=dt;h.tick-=dt;if(h.life<=0){this.hazards.splice(i,1);continue;}if(h.kind==="acid"&&h.tick<=0){h.tick=.6;this._areaDamage(h.x,h.y,h.r,h.dmg);}if(h.kind==="mine"&&this.critters.some(e=>e.mass>0&&e.kind!=="grazer"&&dist2(h.x,h.y,e.x,e.y)<(h.r+e.r*.5)**2)){this._areaDamage(h.x,h.y,h.r,h.dmg);this.rings.push({x:h.x,y:h.y,r:10,grow:h.r*3,life:.35,max:.35,color:"#ffc67a"});this.hazards.splice(i,1);if(p.causticBloom)this.hazards.push({kind:"acid",x:h.x,y:h.y,r:h.r,dmg:h.dmg*.22,life:3,tick:0});}}
    if(this.hazards.length>32)this.hazards.splice(0,this.hazards.length-32);
  }
  _damagePlayer(dmg,x,y) {
    const p=this.player;
    if(this.over||this.won||p.iframes>0)return false;
    const d=Math.hypot(p.x-x,p.y-y)||1;
    if(p.shieldT>0){this._floater(p.x,p.y-20,"BLOCK","#bdf3ff");p.vx+=(p.x-x)/d*100;p.vy+=(p.y-y)/d*100;return false;}
    if(mastery(p,'ghost')&&(p.phaseReady??0)<=this.time){p.phaseReady=this.time+8;p.iframes=1.4;this._floater(p.x,p.y,'PHASE','#bdf3ff');return false;}
    p.hp=Math.max(0,p.hp-dmg*(p.damageTaken||1));p.iframes=.85;p.lastHurt=this.time;
    p.vx+=(p.x-x)/d*220;p.vy+=(p.y-y)/d*220;
    this.combo=0;this.music.setCombo(0);this.music.hurt();this.ui.hurt();
    this._burst(p.x,p.y,"#ff6b81",16,270);this._floater(p.x,p.y-20,"-"+Math.round(dmg*(p.damageTaken||1))+" HP","#ff6b81");
    if(p.hp<=0)this._die();return true;
  }
  _recordDepthNode(){
    this.depthNodes=Math.min(ROW_SIZE,this.depthNodes+1);
    if(this.depthNodes===ROW_SIZE&&!this.bossesSpawned)this._spawnBoss();
  }
  _spawnBoss() {
    if(this.depthNodes<ROW_SIZE||this.bossesSpawned||this.boss)return;
    this.bossesSpawned++;
    const p=this.player,z=this.zone,e=this._mkCritter("leviathan"),a=Math.random()*TAU;
    e.boss=true;e.depthIndex=z;e.thorned=z>=2;e.name=["The First Hunger","Twilight Fang","Bloom Colossus","Abyssal Warden","Chorus Titan","Ember Devourer","Crystal Sovereign","The Maw Incarnate"][z];
    e.x=clamp(p.x+Math.cos(a)*500,130,this.world-130);e.y=clamp(p.y+Math.sin(a)*500,130,this.world-130);
    e.mass=200+z*45;this._syncR(e);e.maxHp=guardianHP(z);e.hp=e.maxHp;
    e.attackT=2.2;e.chargeT=0;e.aimT=0;e.attackIndex=0;e.pattern=null;e.specialCd=6;e.special=null;e.recovery=0;e.shellT=0;e.hue=[.06,.72,.84,.96,.45,.04,.56,.92][z];this.boss=e;this.critters.push(e);
    this.music.setBoss(true);this.music.alarm();this.ui.toast("<b>"+e.name+"</b> · "+BOSS_SPECIALS[z][1]);
  }
  _gateReady(){return this.bossesDefeated>0&&this.formRewardClaimed&&!this.boss;}
  _offerFormReward(){
    if(!this.formRewardPending||this.pendingEvolve||this.over||this.won)return false;
    this.pendingEvolve=true;this.pendingChoices=formsFor(this.player);this.ui.evolve(this.pendingChoices,"form");return true;
  }
  _applyOverpressure(dt){
    const p=this.player;
    this.overpressure=Math.max(0,this.depthTime-(this.pressGraceSec+this.maxPressure*this.pressTickSec+15));
    if(this.overpressure<=0)return false;
    if(!this._stressWarning){this._stressWarning=true;this.music.alarm();this.ui.toast("<b>CRITICAL PRESSURE</b> · membrane failing — dive urgently");}
    // Environmental stress is not a hit: dash, shield and armor cannot stop it.
    // Rate increases without bound, as a percentage of maximum vitality, so camping cannot last forever.
    const rate=.012+.0012*this.overpressure;
    p.hp=Math.max(0,p.hp-p.maxHp*rate*dt);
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
    if(z===5)q.circles=Array.from({length:5},(_,i)=>({x:clamp(p.x+Math.cos(a+i*TAU/4)*160*(i!==0),60,this.world-60),y:clamp(p.y+Math.sin(a+i*TAU/4)*160*(i!==0),60,this.world-60),r:78}));
    if(z===7){q.x=clamp(p.x+Math.cos(a+Math.PI*.5)*210,90,this.world-90);q.y=clamp(p.y+Math.sin(a+Math.PI*.5)*210,90,this.world-90);}
    q.total=q.t;e.special=q;e.flash=1;this.music.setBossTell(.22);this.ui.toast("<b>"+BOSS_SPECIALS[z][0].toUpperCase()+"</b> · "+BOSS_SPECIALS[z][1]);return true;
  }
  _resolveBossSpecial(e,q){
    const p=this.player,z=q.kind,dist=(x,y)=>Math.hypot(p.x-x,p.y-y);
    e.tellT=.45;this.music.setBossTell(1);
    const ring=(x,y,r,color)=>this.rings.push({x,y,r,grow:40,life:.65,max:.65,color});
    const hit=(dmg,x,y)=>this._damagePlayer(dmg,x,y);
    if(z===0){e.chargeT=.85;e.lx=Math.cos(q.a);e.ly=Math.sin(q.a);e.recoverAfterCharge=true;}
    if(z===1){e.x=clamp(q.x,110,this.world-110);e.y=clamp(q.y,110,this.world-110);ring(e.x,e.y,115,"#d8a4ff");if(dist(e.x,e.y)<125)hit(24,e.x,e.y);e.recovery=1.35;}
    if(z===2){const existing=this.critters.filter(c=>c.guardianBrood&&c.mass>0).length;for(let i=0;i<Math.min(3,6-existing);i++){const child=this._mkCritter("brood");child.x=clamp(e.x+Math.cos(i*TAU/3)*145,60,this.world-60);child.y=clamp(e.y+Math.sin(i*TAU/3)*145,60,this.world-60);child.guardianBrood=true;child.mass=55+this.zone*10;child.hue=.16;this._syncR(child);this.critters.push(child);}e.recovery=1;}
    if(z===3){ring(q.x,q.y,145,"#ff7795");if(dist(q.x,q.y)<145)hit(42,q.x,q.y);e.recovery=1.1;}
    if(z===4){for(let i=0;i<4;i++){const a=q.a+i*TAU/4,dx=Math.cos(a),dy=Math.sin(a),px=p.x-e.x,py=p.y-e.y,along=px*dx+py*dy;this.beams.push({x1:e.x,y1:e.y,x2:e.x+dx*650,y2:e.y+dy*650,life:.35,max:.35,color:"#8cfff2"});if(along>0&&along<650&&Math.abs(px*dy-py*dx)<42)hit(48,e.x,e.y);}e.recovery=.9;}
    if(z===5){for(const v of q.circles){ring(v.x,v.y,v.r,"#ff8d40");if(dist(v.x,v.y)<v.r)hit(55,v.x,v.y);}e.recovery=1.1;}
    if(z===6){e.shellT=5;ring(e.x,e.y,e.r*1.3,"#c9f5ff");}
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
      const d=Math.hypot(e.x-p.x,e.y-p.y)||1;if(d<550&&!p.shieldT){p.vx+=(e.x-p.x)/d*680;p.vy+=(e.y-p.y)/d*680;}
      for(let i=0;i<10;i++)bullet(a+i*TAU/10,180+z*9);this.rings.push({x:e.x,y:e.y,r:e.r,grow:650,life:.6,max:.6,color:"#ff74c8"});
    }
  }
  _fireNeedle() {
    const p = this.player;
    // nearest hostile-ish critter within range
    let best = null, bd = 560 * 560;
    for (const e of this.critters) {
      if (e.kind === "grazer" || e.mass <= 0) continue;
      const d2 = dist2(p.x, p.y, e.x, e.y);
      if (d2 < bd) { bd = d2; best = e; }
    }
    if (!best) return;
    const lvl = p.needler || 1;
    const a = Math.atan2(best.y - p.y, best.x - p.x);
    const speed = 720;
    for(const spread of mastery(p,'needle')?[-.18,0,.18]:[0])this.shots.push({
      x: p.x, y: p.y, vx: Math.cos(a+spread) * speed, vy: Math.sin(a+spread) * speed,
      speed, r: 5, dmg: (14 + 8 * lvl)*(mastery(p,'needle')?1.5:1), life: 1.4, homing: true, target: best, pierce: false,
    });
    this.music.needle();
  }

  _damageCritter(e, dmg, kvx, kvy) {
    if(e.mass<=0)return;
    if(this.player.choirUntil>this.time)dmg*=mastery(this.player,'choir')?2:1+.12*(this.player.choir||0);
    if(e.kind==='bulwark')dmg*=.68;
    if(e.boss){if(e.shellT>0)dmg*=.22;if(e.recovery>0)dmg*=1.35;e.hp=Math.max(0,e.hp-dmg);e.flash=1;if(e.hp<=0)this._killCritter(e,true);return;}
    if(e.mass-dmg<=4){this._killCritter(e,true);return;}
    e.mass -= dmg;
    e.flash = 1;
    const kbScale = 1 / (1 + e.mass / 120);
    e.vx += kvx * kbScale; e.vy += kvy * kbScale;
    this._syncR(e);
  }

  _killCritter(e, byWeapon) {
    if(e.mass<=0)return;
    e.mass = 0; // swept by the dead-filter in _ai
    if(byWeapon&&this.player.choir)this.player.choirUntil=this.time+(mastery(this.player,'choir')?12:4);
    if(e.kind==='burster'&&byWeapon){for(let i=0;i<8&&this.enemyShots.length<160;i++){const a=i*TAU/8;this.enemyShots.push({x:e.x,y:e.y,vx:Math.cos(a)*175,vy:Math.sin(a)*175,r:5,life:2,dmg:7+this.zone});}}
    if(e.boss){this.boss=null;this.music.setBoss(false);this.bossesDefeated++;this.formRewardPending=true;this.enemyShots=[];for(const child of this.critters)if(child.guardianBrood)child.guardianBrood=false;this.player.hp=Math.min(this.player.maxHp,this.player.hp+20);this.ui.toast("Guardian defeated · Metamorphosis earned!");this.music.chime("evolve");}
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
      const orbs=(e.boss?14:e.kind==="leviathan"||e.kind==="brood"?6:3)+(this.player.extraDrops||0);
      for (let i = 0; i < orbs; i++) {
        this.foods.push({
          kind: "food", ambient:false, x: e.x + rand(-30, 30), y: e.y + rand(-30, 30),
          vx: rand(-60, 60), vy: rand(-60, 60),
          mass: 6, energyScale:(1+this.zone*.30)*(this.player.killNutrition||1), r: 5 + Math.sqrt(6) * 2.2,
          hue: (e.hue ?? 0.4), pulse: rand(0, 9), wob: rand(0, 9), born: this.time,
        });
      }
    }
  }

  _placeThreatNearPlayer(e){
    const p=this.player;
    // Ring around player, including near boundaries, without spawning on top of them.
    let best=null,bestD=-1;
    for(let i=0;i<12;i++){
      const a=Math.random()*TAU,range=rand(290,510);
      const x=clamp(p.x+Math.cos(a)*range,60,this.world-60),y=clamp(p.y+Math.sin(a)*range,60,this.world-60),d=dist2(x,y,p.x,p.y);
      if(d>=270**2){best={x,y};break;}if(d>bestD){bestD=d;best={x,y};}
    }
    e.x=best.x;e.y=best.y;e.vx=0;e.vy=0;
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
      const remote=hostiles.find(e=>dist2(e.x,e.y,p.x,p.y)>1000**2);
      if(!remote)break;
      this._placeThreatNearPlayer(remote);remote.aggressive=true;
      this._burst(remote.x,remote.y,"#ff4d6d",8,140);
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
    const kind = pool[Math.floor(Math.random() * pool.length)];
    const e = this._mkCritter(kind);
    this._placeThreatNearPlayer(e);e.aggressive=true;
    // pressure beasts arrive hungry: slightly above the curve
    e.mass *= pressureProfile(this.pressure,z).massScale;
    this._syncR(e);
    this.critters.push(e);
    this._burst(e.x, e.y, "#ff4d6d", 10, 200);
  }

  dive() {
    if(!this._gateReady()||this.over||this.pendingEvolve)return;
    const LAST = ZONE_SCORES.length - 1;
    if (this.zone >= LAST) { this._beginAscension(); return; }
    const from = this.zone;
    this.zone++;
    this.world = 2600 + this.zone * 350;
    // diving resets the pressure clock — the core risk/reward trade
    this.depthTime = 0; this.pressure = 0; this._trickleT = 0;
    // keep player, move to center-ish, heal a little, keep mutations + weapons
    const p = this.player;
    p.x = this.world / 2; p.y = this.world / 2; p.vx = 0; p.vy = 0;
    p.mass += 5; p.hp=Math.min(p.maxHp,p.hp+25);p.iframes=1.3; this._syncR(p);
    this.cam.x = p.x; this.cam.y = p.y;
    this._buildWorldKeepPlayer();
    this.music.setZone(this.zone); this.music.setPressure(0);this.music.setBoss(false);if(this.pointer.down)this.music.setTouch(this.pointer.x/Math.max(1,innerWidth),this.pointer.y/Math.max(1,innerHeight),true);p.trail=[]; this.shots=[];this.rings=[];this.beams=[];
    this.music.chime("dive");
    this.ui.toast(`${ZONE_SCORES[from].name} → ${ZONE_SCORES[this.zone].name}<br><span style="opacity:.7">${ZONE_SCORES[this.zone].sub}</span>`);
    this.ui.hud(this._hudState());
  }
  _buildWorldKeepPlayer() {
    this._buildWorld();
  }

  _beginAscension() {
    if(this.won||this.over)return;
    this.won=true;this.ascendT=0;this.endingShown=false;this.pendingEvolve=false;this.pendingChoices=null;
    this.music.setBoss(false);this.music.setPressure(0);this.music.chime("win");
    this.enemyShots=[];this.shots=[];this.hazards=[];this.rings=[];this.beams=[];
    this.player.vx=this.player.vy=0;
    this._burst(this.player.x,this.player.y,"#ffffff",120,700);
    this._burst(this.player.x,this.player.y,"#ffd479",80,500);
  }
  _advanceAscension(dt){
    this.ascendT+=dt;this.cam.zoom+=(.65-this.cam.zoom)*Math.min(1,dt*.7);
    for(const q of this.particles){q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=Math.max(0,1-dt*1.5);q.vy*=Math.max(0,1-dt*1.5);}
    this.particles=this.particles.filter(q=>q.life>0);
    if(this.ascendT>=2.4&&!this.endingShown){this.endingShown=true;const p=this.player;this.ui.win(this._scoreTotal(),{nodes:p.nodes,mastered:mutationInventory(p.muts).filter(m=>m.super).length,synergies:p.synergies.length,combo:this.maxCombo,form:p.form});}
  }

  _scoreTotal() {
    return Math.floor(this.eatenMass + this.maxCombo * 25 + this.zone * 400 + (this.player ? this.player.mass : 0));
  }
  _hudState() {
    const p = this.player;
    const dna = clamp(p.dnaXP / dnaCost(p), 0, 1);
    const wname=[p.arsenal.pulse?"Pulse "+p.arsenal.pulse:"",p.arsenal.rail?"Rail "+p.arsenal.rail:"",p.needler?"Needler "+p.needler:""].filter(Boolean).join(" · ");
    return {
      zone: this.zone, zoneName: ZONE_SCORES[this.zone].name, zoneSub: ZONE_SCORES[this.zone].sub,
      mass: p.mass, stage: this.depthNodes, stages: ROW_SIZE, mutationLevel:p.nodes, dnaXP:p.dnaXP, dnaNeeded:dnaCost(p), form:p.form, generation:p.stage, synergyNames:p.synergies.join(" · "), dna, combo: this.combo,
      score: this._scoreTotal(), muts: p.muts.map((m) => m.glyph).join(" "),mutationIcons:mutationInventory(p.muts),
      dashFrac: 1 - clamp(p.dashCd / (2.6 * p.dashCdMul), 0, 1),
      key: this.music.keyLabel(),
      pressure: this.pressure, maxPressure: this.maxPressure,
      depthTime: this.depthTime, pressGrace: this.pressGraceSec, pressTick: this.pressTickSec,
      weapon: wname,hp:p.hp,maxHp:p.maxHp,shieldT:p.shieldT,shieldCd:p.shieldCd,dashCd:p.dashCd,gateReady:this._gateReady(),bossName:this.boss?.name,bossMechanic:this.boss?.special?BOSS_SPECIALS[this.zone][0]:this.boss?.shellT>0?'Crystal Shell':this.boss?.recovery>0?'Exposed':'',bossHp:this.boss?.hp,bossMaxHp:this.boss?.maxHp,formRewardPending:this.formRewardPending,overpressure:this.overpressure,energyMul:1+this.zone*.55,
      needler: p.needler || 0,
    };
  }

  // ---------- simulation ----------
  _frame(now) {
    if (!this.running) return;
    let dt = (now - this.loopT) / 1000;
    this.loopT = now;
    dt = Math.min(0.05, dt);
    const rhythm=this.music.pulseState();this.beatPulse=rhythm.pulse;this.motionScale=rhythm.motion;
    if (!this.paused && !this.pendingEvolve) {
      // fixed-ish substeps for stable collisions
      const steps = dt > 0.02 ? 2 : 1;
      for (let i = 0; i < steps && !this.pendingEvolve; i++) this._step(dt / steps);
    }
    if(this.player&&!this.won&&!this.over)this._followCamera(dt);
    this._render();
    if (this.running) {
      const myRun = this._runId;
      requestAnimationFrame((t) => { if (myRun === this._runId) this._frame(t); });
    }
  }

  _followCamera(dt){
    const p=this.player,cam=this.cam;
    const w=this.canvas.width/this.dpr||innerWidth,h=this.canvas.height/this.dpr||innerHeight;
    const zoomT=this.boss?.92:1.05;
    cam.zoom+=(zoomT-cam.zoom)*(1-Math.exp(-Math.max(0,dt)*5));
    const follow=1-Math.exp(-Math.max(0,dt)*18);
    cam.x+=(p.x-cam.x)*follow;cam.y+=(p.y-cam.y)*follow;
    // Screen-space limit holds even with extreme speed upgrades and dash impulses.
    const limitX=Math.min(40,w*.09)/cam.zoom,limitY=Math.min(40,h*.09)/cam.zoom;
    cam.x=clamp(cam.x,p.x-limitX,p.x+limitX);cam.y=clamp(cam.y,p.y-limitY,p.y+limitY);
  }
  _diveGuide(){
    if(!this.player||this.boss||!this.bossesDefeated||this.over||this.won||this.zone>=ZONE_SCORES.length-1)return null;
    const p=this.player;let target=null,best=Infinity;
    for(const gate of this.gates){if(gate.ascension)continue;const d=dist2(p.x,p.y,gate.x,gate.y);if(d<best){target=gate;best=d;}}
    if(!target||best<=target.r*target.r)return null;
    return {gate:target,angle:Math.atan2(target.y-p.y,target.x-p.x),distance:Math.sqrt(best)};
  }
  _drawDiveGuide(ctx,w,h){
    const guide=this._diveGuide();if(!guide)return;
    const p=this.player,screen=this._worldToScreen(p.x,p.y),a=guide.angle;
    const offset=p.r*this.cam.zoom+29,x=screen.x+Math.cos(a)*offset,y=screen.y+Math.sin(a)*offset;
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.lineJoin="round";ctx.lineWidth=2;
    ctx.fillStyle="#ffd479";ctx.strokeStyle="#182b35";ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-7,-6);ctx.lineTo(-3,0);ctx.lineTo(-7,6);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore();
    ctx.save();ctx.font="700 10px system-ui";ctx.textAlign="center";ctx.lineWidth=3;ctx.strokeStyle="#14202e";ctx.fillStyle="#ffd479";ctx.strokeText("DIVE",x,y+17);ctx.fillText("DIVE",x,y+17);ctx.restore();
  }
  _movePlayer(dt){
    const moveDt=dt*this.motionScale;
    const p=this.player,w=this._screenToWorld(this.pointer.x,this.pointer.y);
    let ax=w.x-p.x,ay=w.y-p.y,ad=Math.hypot(ax,ay);
    let kx=0,ky=0;
    if(this.keys.a||this.keys.arrowleft)kx--;if(this.keys.d||this.keys.arrowright)kx++;
    if(this.keys.w||this.keys.arrowup)ky--;if(this.keys.s||this.keys.arrowdown)ky++;
    const keyboard=!!(kx||ky),dashing=p.dashT>0;
    const active=this.pointer.down||keyboard||dashing;
    if(keyboard){ax=kx;ay=ky;ad=Math.hypot(ax,ay);}
    else if(!this.pointer.down&&dashing){ax=Math.cos(p.face);ay=Math.sin(p.face);ad=220;}
    if(!active){
      // Exact integration of exponential water drag, independent of frame rate.
      // Releasing thrust preserves velocity, but does not keep propelling the organism.
      const drag=9,decay=Math.exp(-drag*moveDt),travel=(1-decay)/drag;
      const nx=p.x+p.vx*travel,ny=p.y+p.vy*travel;
      p.x=clamp(nx,40,this.world-40);p.y=clamp(ny,40,this.world-40);
      p.vx=nx===p.x?p.vx*decay:0;p.vy=ny===p.y?p.vy*decay:0;
      if(Math.hypot(p.vx,p.vy)<3)p.vx=p.vy=0;
    }
    else if(ad<3&&!keyboard&&!dashing){p.vx=p.vy=0;}
    else{
      if(ad<1){ax=Math.cos(p.face);ay=Math.sin(p.face);ad=1;}
      ax/=ad;ay/=ad;
      const speedBase=295*p.speedMul*clamp(26/p.r,.55,1.25);
      const arrive=keyboard||dashing?1:clamp(ad/95,.12,1);
      const spd=speedBase*arrive+(dashing?560*(p.dashBoost||1):0);
      const lerp=Math.min(1,moveDt*(dashing?12:8));
      p.vx+=(ax*spd-p.vx)*lerp;p.vy+=(ay*spd-p.vy)*lerp;
      if(this.pointer.down&&!keyboard&&!dashing&&moveDt>0){
        const travel=Math.hypot(p.vx,p.vy)*moveDt;
        if(travel>ad||ad<12){const v=Math.min(spd,ad/moveDt);p.vx=ax*v;p.vy=ay*v;}
      }
      p.x=clamp(p.x+p.vx*moveDt,40,this.world-40);p.y=clamp(p.y+p.vy*moveDt,40,this.world-40);
      if(Math.hypot(p.vx,p.vy)>10)p.face=Math.atan2(p.vy,p.vx);
    }
    p.dashT=Math.max(0,p.dashT-dt);p.dashCd=Math.max(0,p.dashCd-dt);p.iframes=Math.max(0,p.iframes-dt);
    p.trail.unshift({x:p.x,y:p.y});if(p.trail.length>26)p.trail.pop();
    return dashing&&active;
  }
  _step(dt) {
    this.time += dt;
    const p = this.player;
    if (!p || this.over) return;
    if(this.won){if(!this.endingShown)this._advanceAscension(dt);return;}
    const moveDt=dt*this.motionScale;this.motionTime+=moveDt;

    // combo decay
    if (this.combo > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) {
        this.combo = 0;
        this.music.setCombo(0);
      }
    }
    // ---- depth pressure: lingering draws teeth; diving resets the clock ----
    this.depthTime += dt;
    this._smallToastCd = Math.max(0, this._smallToastCd - dt);
    const over = Math.max(0, this.depthTime - this.pressGraceSec);
    const newPress = Math.min(this.maxPressure, Math.floor(over / this.pressTickSec));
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
    if(this._applyOverpressure(dt))return;
    // Continuous pressure director: spawn near the player, not scripted waves.
    const profile=pressureProfile(this.pressure,this.zone);
    this._maintainEnemyDensity(dt,profile);
    this.frenzy=profile.frenzy;
    p.shieldT=Math.max(0,p.shieldT-dt);p.shieldCd=Math.max(0,p.shieldCd-dt);
    this._autoWeapons(dt);
    if(p.regen&&(this.time-(p.lastHurt??-100)>4||p.livingBastion)&&!this.overpressure)p.hp=Math.min(p.maxHp,p.hp+p.regen*dt*(mastery(p,'regen')||this.time-(p.lastHurt??-100)>4?1:.3));
    if(this._offerFormReward()){this.ui.hud(this._hudState());return;}
    // Touch target is active only while the primary finger is held.
    const prevX=p.x,prevY=p.y,dashing=this._movePlayer(dt);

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
    if(this.ambientClock>=1.2){this.ambientClock=0;if(this.foods.filter(f=>f.ambient).length<ambientFoodTarget(this.zone))this.foods.push(this._mkFood());}
    // foods drift
    for (const f of this.foods) {
      f.pulse += moveDt * 3;
      f.x += (f.vx + Math.sin(this.motionTime * 0.9 + f.wob) * 12) * moveDt;
      f.y += (f.vy + Math.cos(this.motionTime * 0.8 + f.wob) * 12) * moveDt;
      if (f.x < 30) f.vx = Math.abs(f.vx); if (f.x > this.world - 30) f.vx = -Math.abs(f.vx);
      if (f.y < 30) f.vy = Math.abs(f.vy); if (f.y > this.world - 30) f.vy = -Math.abs(f.vy);
    }

    // critters AI
    for (const e of this.critters) {
      if(e.mass<=0)continue;
      e.wob += moveDt * 2; e.biteCd = Math.max(0, e.biteCd - dt); e.flash = Math.max(0, e.flash - dt * 4);
      this._ai(e, dt);
      if(this.over)return;
      e.x += e.vx * moveDt; e.y += e.vy * moveDt;
      e.x = clamp(e.x, 40, this.world - 40); e.y = clamp(e.y, 40, this.world - 40);
      if (Math.hypot(e.vx, e.vy) > 20) e.face = Math.atan2(e.vy, e.vx);
    }

    // ---- eating: player eats food / smaller critters ----
    const maw = p.r * (0.85 * p.mawMul + (dashing ? 0.3 : 0));
    const eatMul = 0.92 * p.mawMul + (dashing ? 0.22 : 0);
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
      if(dashing&&e.kind!=="grazer"&&!p.ramHits?.has(e)){
        const dx=p.x-prevX,dy=p.y-prevY,t=clamp(((e.x-prevX)*dx+(e.y-prevY)*dy)/(dx*dx+dy*dy||1),0,1);
        const rr=p.r*.9+e.r*(e.boss?.95:.8);
        if(dist2(prevX+t*dx,prevY+t*dy,e.x,e.y)<rr*rr){
          this._ramEnemy(e);
          if(this.over)return;
          if(e.mass<=0)continue;
          // Ramming is a strike, not an automatic meal in the same instant.
          continue;
        }
      }
      // Spiny organisms must be softened by weapons, not swallowed while their thorns are intact.
      if (this.zone<7 && !e.boss && !e.guardianBrood && (e.kind!=="urchin"||e.mass<12) && e.mass < p.mass * eatMul) {
        const rr = maw * 0.6 + e.r * 0.6;
        if (dist2(p.x, p.y, e.x, e.y) < rr * rr) {
          this._eatCritter(e);
          this.critters.splice(i, 1);
          if(e.kind==="grazer"&&this.critters.filter(c=>c.kind==="grazer").length<10+this.zone)this.critters.push(this._mkCritter("grazer"));
          continue;
        }
      }
      // All hostile organisms can hurt the player, independent of size.
      if(e.kind!=="grazer"&&e.biteCd<=0){
        const rr=e.r*(e.boss?.95:.78)+p.r*.65;
        if(dist2(p.x,p.y,e.x,e.y)<rr*rr){
          e.biteCd=.95;
          const dmg=(e.boss?26+profile.damage*.6:9+this.zone*1.5+profile.damage*(1-(p.gills||0)))*(e.biteMul??1);
          const hit=this._damagePlayer(dmg,e.x,e.y);
          if(p.spines>0&&(hit||p.shieldT>0))this._damageCritter(e,(10+p.spines*9)*(mastery(p,'spines')?3:1),0,0);
          if(this.over)return;
        }
      }
    }
    for(let i=this.enemyShots.length-1;i>=0;i--){
      const s=this.enemyShots[i];s.life-=dt;s.x+=s.vx*moveDt;s.y+=s.vy*moveDt;
      const hit=dist2(p.x,p.y,s.x,s.y)<(p.r*.7+s.r)**2;
      if(hit)this._damagePlayer(s.dmg,s.x,s.y);
      if(hit||s.life<=0)this.enemyShots.splice(i,1);
      if(this.over)return;
    }

    // ---- player projectiles (needler spines) ----
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.life -= dt;
      // gentle homing for needles
      if (s.homing && s.target && s.target.mass > 1) {
        const dx = s.target.x - s.x, dy = s.target.y - s.y, d = Math.hypot(dx, dy) || 1;
        s.vx += (dx / d * s.speed - s.vx) * Math.min(1, dt * 5);
        s.vy += (dy / d * s.speed - s.vy) * Math.min(1, dt * 5);
      }
      s.x += s.vx * moveDt; s.y += s.vy * moveDt;
      let dead = s.life <= 0 || s.x < 0 || s.x > this.world || s.y < 0 || s.y > this.world;
      if (!dead) {
        for (const e of this.critters) {
          if (e.mass <= 1 || e.kind==="grazer" || (s.hit && s.hit.has(e))) continue;
          const rr = e.r * 0.7 + s.r;
          if (dist2(s.x, s.y, e.x, e.y) < rr * rr) {
            this._damageCritter(e, s.dmg, s.vx, s.vy);
            if(s.heal)p.hp=Math.min(p.maxHp,p.hp+s.heal);
            this._burst(s.x, s.y, "#ffe08a", 6, 160);
            if (s.pierce) { (s.hit = s.hit || new Set()).add(e); }
            else { dead = true; }
            break;
          }
        }
      }
      if (dead) this.shots.splice(i, 1);
    }

    // Boss reward takes precedence over other choices and the gate.
    if(this._offerFormReward()){this.ui.hud(this._hudState());return;}
    // Depth guardian is defeated and its one-time form reward claimed; dive or continue feeding.
    for(const gate of this.gates){
      if(!this._gateReady()){gate.chan=0;continue;}
      if(dist2(p.x,p.y,gate.x,gate.y)<gate.r*gate.r){gate.chan+=dt;if(gate.chan>(gate.ascension?1.6:.9)){this.dive();break;}}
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
    if (p.dnaXP >= dnaCost(p) && !this.pendingEvolve && !this.won) {
      p.dnaXP -= dnaCost(p); this.pendingEvolve = true; this.music.chime("evolve");
      this.pendingChoices=mutationOffer(p);
      this.ui.evolve(this.pendingChoices,"mutation");
    }
  }

  _exoticAI(e,dt){
    const p=this.player,dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1,z=this.zone;
    const slow=d<(mastery(p,'adhesion')?200:100)?1-(p.adhesion||0):1,base={skitter:240,burster:140,leech:190,bulwark:95,harrier:135,brood:85,mimic:190}[e.kind];
    let speed=base*(this.frenzy||1)*slow,tx=dx/d,ty=dy/d;e.specialT=(e.specialT||0)-dt;
    if(e.kind==="skitter")speed*=Math.sin(this.time*4+e.seed)>.5?1.7:.65;
    if(e.kind==="mimic"&&d>230){speed=0;e.flash=.2;}
    if(e.kind==="harrier"){if(d<270){tx=-dx/d;ty=-dy/d;}else if(d<440){tx=-dy/d;ty=dx/d;}if(d<550&&e.specialT<=0&&this.enemyShots.length<160){e.specialT=2.5;this.enemyShots.push({x:e.x,y:e.y,vx:dx/d*230,vy:dy/d*230,r:6,life:3,dmg:8+z});}}
    if(e.kind==="brood"&&d<600&&e.specialT<=0){e.specialT=5;if(this.critters.length<pressureProfile(this.pressure,z).cap+12){const child=this._mkCritter("skitter");child.x=e.x+rand(-30,30);child.y=e.y+rand(-30,30);child.mass*=.65;this._syncR(child);this.critters.push(child);}}
    if(e.kind==="leech"&&d<p.r+e.r+10&&e.specialT<=0){e.specialT=1.2;if(this._damagePlayer(6+z,e.x,e.y)){e.mass+=3;this._syncR(e);}}
    e.vx+=(tx*speed-e.vx)*Math.min(1,dt*2.5);e.vy+=(ty*speed-e.vy)*Math.min(1,dt*2.5);
  }
  _ai(e, dt) {
    const p = this.player;
    if(e.boss){this._bossAI(e,dt);return;}
    if(e.guardianBrood&&this.boss){const boss=this.boss;boss.hp=Math.min(boss.maxHp,boss.hp+boss.maxHp*.004*dt);const dx=boss.x-e.x,dy=boss.y-e.y,d=Math.hypot(dx,dy)||1,desired=135;e.vx+=(dx/d*(d-desired)*1.2-e.vx)*Math.min(1,dt*3);e.vy+=(dy/d*(d-desired)*1.2-e.vy)*Math.min(1,dt*3);return;}
    if(e.stunT>0){e.stunT-=dt;e.vx*=Math.max(0,1-dt*6);e.vy*=Math.max(0,1-dt*6);return;}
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
        if (o === e || o.mass<=0 || (o.kind !== "grazer" && o.kind !== "mite")) continue;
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
          e.tx = clamp(e.x + rand(-420, 420), 60, this.world - 60);
          e.ty = clamp(e.y + rand(-420, 420), 60, this.world - 60);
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
        meal.x = rand(60, this.world - 60); meal.y = rand(60, this.world - 60); // recycled, not removed
      }
    } else if (e.kind === "hunter") {
      for (const o of this.critters) {
        if (o === e || o.mass<=0 || (o.kind !== "grazer" && o.kind !== "mite")) continue;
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
        meal.x = rand(60, this.world - 60); meal.y = rand(60, this.world - 60);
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
        meal.x = rand(60, this.world - 60); meal.y = rand(60, this.world - 60);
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
        e.tx = clamp(e.x + rand(-420, 420), 60, this.world - 60);
        e.ty = clamp(e.y + rand(-420, 420), 60, this.world - 60);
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

  _eatFood(f) {
    const p = this.player;
    p.mass += f.mass * 0.18;
    this._syncR(p);
    this.eatenMass += f.mass * 0.9; p.dnaXP += f.mass * 0.9 * (1+this.zone*.55)*(f.energyScale||1);p.hp=Math.min(p.maxHp,p.hp+.15*f.mass);
    this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboT = 2.4;
    this.music.setCombo(this.combo);
    this.music.eat({ hue01: f.hue, size01: f.mass / 10, combo: this.combo });
    this._burst(f.x, f.y, `hsl(${Math.floor(f.hue * 360)} 90% 65%)`, 10, 200);
    // Collection plays a note; the kick alone controls the rhythmic world pulse.
    if (this.combo >= 3) this._floater(f.x, f.y - 10, `x${this.combo}`, "#ffd479");
  }
  _eatCritter(e) {
    const p = this.player;
    const gain = e.mass * 0.8;
    p.mass += gain*.20;
    this._syncR(p);
    this.eatenMass += gain; p.dnaXP += gain*(1+this.zone*.55)*(mastery(p,'maw')?1.5:1);p.hp=Math.min(p.maxHp,p.hp+Math.min(6,gain*.08));
    this.combo += 2; this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboT = 2.4;
    this.music.setCombo(this.combo);
    this.music.eat({ hue01: e.hue ?? 0.4, size01: 0.8, combo: this.combo });
    this.music.eat({ hue01: ((e.hue ?? 0.4) + 0.12) % 1, size01: 0.5, combo: this.combo + 2 });
    this._burst(e.x, e.y, "#ffffff", 24, 380);
    this._floater(e.x, e.y - 14, `+${Math.floor(gain)}`, "#5df2c8");
    // Collection plays a note; the kick alone controls the rhythmic world pulse.
  }

  skipMutation(){
    if(!this.pendingEvolve||this.formRewardPending||this.pendingChoices?.some(m=>m.form)||this.won||this.over)return false;
    const p=this.player;p.maxHp+=15;p.hp=p.maxHp;p.nodes++;
    this.pendingEvolve=false;this.pendingChoices=null;
    this._recordDepthNode();this.ui.toast("Vitality adaptation · +15 max HP · Fully healed");
    this._burst(p.x,p.y,"#a5ffcc",24,180);this.ui.hud(this._hudState());return true;
  }
  chooseMutation(m) {
    if(!this.pendingEvolve||!this.pendingChoices?.includes(m)||this.won||this.over)return;
    const p=this.player;
    if(m.form&&!this.formRewardPending)return;
    if(!m.form&&(mastery(p,m.id)||mutationLevel(p,m.id)>=10&&!m.super||m.super&&mutationLevel(p,m.id)!==10))return;
    m.apply(p);
    if(m.form){
      p.form=m.name;p.forms.push(m.id);p.stage++;this.formRewardPending=false;this.formRewardClaimed=true;
      this.music.chime("evolve");this._burst(p.x,p.y,"#c9ffeb",60,420);this.ui.toast("Metamorphosis: "+m.name+(this.zone===7?" · Ascension":" · Dive unlocked!"));
    }else{
      p.muts.push(m);p.nodes++;p.mass+=2;
      const newSynergies=synergies(p);
      this.ui.toast((m.super?"✦ SUPER EVOLUTION · ":"")+m.glyph+" "+m.name+(newSynergies.length?" · "+newSynergies.join(" · "):""));
      this._recordDepthNode();
    }
    this._syncR(p);this.pendingEvolve=false;this.pendingChoices=null;this.ui.hud(this._hudState());
    if(m.form&&this.zone===ZONE_SCORES.length-1)this._beginAscension();
  }

  _die() {
    if(this.over)return;
    this.over = true;this.ui.hud(this._hudState());
    this.music.setBoss(false);this.music.gameover();
    this._burst(this.player.x, this.player.y, "#ff6b81", 60, 500);
    setTimeout(() => this.ui.over(this._scoreTotal(), this.maxCombo, this.zone), 900);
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
    const ctx = this.ctx, dpr = this.dpr;
    const w = this.canvas.width / dpr, h = this.canvas.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const art = ZONE_ART[this.zone];
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, art.sky[0]); g.addColorStop(0.55, art.sky[1]); g.addColorStop(1, art.sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const zx = this.cam.zoom;
    ctx.save();
    ctx.translate(w / 2, h / 2); ctx.scale(zx, zx); ctx.translate(-this.cam.x, -this.cam.y);

    // parallax motes
    ctx.fillStyle = art.mote;
    for (const m of this.motes) {
      const px = this.cam.x * (1 - m.z) + m.x * m.z, py = this.cam.y * (1 - m.z) + m.y * m.z;
      if (Math.abs(px - this.cam.x) > w / zx || Math.abs(py - this.cam.y) > h / zx) continue;
      ctx.globalAlpha = Math.max(0,.16+.10*Math.sin(this.motionTime*1.5+m.p)+this.beatPulse*.20);
      ctx.beginPath(); ctx.arc(px, py, m.s/m.z*(1+this.beatPulse*.24), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // world bounds glow
    ctx.strokeStyle = art.gate; ctx.globalAlpha = 0.35; ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, this.world - 40, this.world - 40);
    ctx.globalAlpha = 1;

    drawHabitat(ctx,this.habitat||[],this.motionTime,this.cam,w/zx,h/zx,this.beatPulse);
    // gates
    for (const gt of this.gates) this._drawGate(ctx, gt);

    // foods
    ctx.globalCompositeOperation = "lighter";
    for (const f of this.foods) this._drawFood(ctx, f);
    for(const h of this.hazards||[]){ctx.save();ctx.globalAlpha=Math.min(.45,h.life*.2);ctx.fillStyle=h.kind==='acid'?'#8bdb53':'#ffa75c';ctx.beginPath();ctx.arc(h.x,h.y,h.kind==='acid'?h.r:12,0,TAU);ctx.fill();ctx.strokeStyle=h.kind==='acid'?'#bbff78':'#ffce8a';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();}
    // needler spines
    for (const s of this.shots) {
      const hue = s.hue??45;
      const grd = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 16);
      grd.addColorStop(0, `hsla(${hue} 100% 75% / 0.9)`);
      grd.addColorStop(1, `hsla(${hue} 100% 60% / 0)`);
      ctx.fillStyle = grd;
      ctx.beginPath(); ctx.arc(s.x, s.y, 16, 0, TAU); ctx.fill();
      ctx.strokeStyle = "#fff3c4"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03); ctx.stroke();
    }
    // hostile projectiles
    for(const s of this.enemyShots||[]){ctx.fillStyle="#ff668b";ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,TAU);ctx.fill();ctx.strokeStyle="#ffd4e0";ctx.lineWidth=1.5;ctx.stroke();}
    // cull offscreen anatomy
    for (const e of this.critters) if(Math.abs(e.x-this.cam.x)<w/zx/2+e.r*5 && Math.abs(e.y-this.cam.y)<h/zx/2+e.r*5)this._drawCritter(ctx, e, false);
    if(this.boss)this._drawBossWarning(ctx,this.boss);
    // player trail + body
    if (this.player && !this.over) this._drawPlayer(ctx, this.player);
    // shockwave rings + rail beams
    for (const r of this.rings) {
      ctx.globalAlpha = clamp(r.life / r.max, 0, 1) * 0.9;
      ctx.strokeStyle = r.color; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke();
      ctx.globalAlpha = clamp(r.life / r.max, 0, 1) * 0.4;
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * 0.85, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const b of this.beams) {
      ctx.globalAlpha = clamp(b.life / b.max, 0, 1);
      ctx.strokeStyle = b.color||"#ffe08a"; ctx.lineWidth = 7; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // particles
    for (const q of this.particles) {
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
    ctx.restore();

    this._drawDiveGuide(ctx,w,h);
    if(this.won&&!this.endingShown){ctx.fillStyle='rgba(235,255,235,'+Math.min(.93,this.ascendT/2.4)+')';ctx.fillRect(0,0,w,h);}
    // Soft beat-driven water illumination, not a hard screen flash.
    if(this.beatPulse>.01&&!this.won){
      const wash=ctx.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,Math.max(w,h)*.75);
      wash.addColorStop(0,art.gate);wash.addColorStop(1,"transparent");
      ctx.save();ctx.globalAlpha=this.beatPulse*.075;ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);ctx.restore();
    }
  }

  _drawFood(ctx, f) {
    const tw = (0.75 + 0.25 * Math.sin(f.pulse * 2))*(1+.19*this.beatPulse);
    const hue = Math.floor(f.hue * 360);
    const grd = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 2.2);
    grd.addColorStop(0, `hsla(${hue} 95% 72% / 0.95)`);
    grd.addColorStop(0.4, `hsla(${hue} 90% 60% / 0.5)`);
    grd.addColorStop(1, `hsla(${hue} 90% 55% / 0)`);
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 2.2 * tw, 0, TAU); ctx.fill();
    ctx.fillStyle = `hsl(${hue} 95% 82%)`;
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
  _drawCritter(ctx,e){if(e.mass<=0)return;drawOrganism(ctx,e,this.motionTime,this.beatPulse);if(e.guardianBrood){ctx.save();ctx.strokeStyle='#ffd479';ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,e.r*1.25,0,TAU);ctx.stroke();if(this.boss){ctx.strokeStyle='rgba(255,215,100,.35)';ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(this.boss.x,this.boss.y);ctx.stroke();}ctx.restore();}if(e.boss){ctx.save();ctx.strokeStyle=e.aimT>0?"#fff2a0":"#ff668b";ctx.lineWidth=e.aimT>0?4:2;ctx.beginPath();ctx.arc(e.x,e.y,e.r*1.2,0,TAU);ctx.stroke();ctx.fillStyle="#321323";ctx.fillRect(e.x-e.r,e.y-e.r-16,e.r*2,5);ctx.fillStyle="#ff668b";ctx.fillRect(e.x-e.r,e.y-e.r-16,e.r*2*e.hp/e.maxHp,5);ctx.restore();}}
  _drawPlayer(ctx,p){drawOrganism(ctx,p,this.motionTime,this.beatPulse);if(p.arsenal.barbs){ctx.save();ctx.fillStyle='#a4e68a';const n=(mastery(p,'barbs')?12:Math.min(6,2+p.arsenal.barbs));for(let i=0;i<n;i++){const a=this.time*2.8+i*TAU/n;ctx.beginPath();ctx.arc(p.x+Math.cos(a)*(p.r+(mastery(p,'barbs')?42:24)),p.y+Math.sin(a)*(p.r+(mastery(p,'barbs')?42:24)),5,0,TAU);ctx.fill();}ctx.restore();}if(p.shieldT>0){ctx.save();ctx.strokeStyle="#adf6ff";ctx.fillStyle="rgba(130,220,255,.12)";ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y,p.r*1.25,0,TAU);ctx.fill();ctx.stroke();ctx.restore();}}

  _drawGate(ctx, gt) {
    const t = this.time * 2 + gt.seed * 5;
    const ready=this._gateReady();const col = !ready?"#69758a":gt.ascension ? "#ffd479" : ZONE_ART[this.zone].gate;
    ctx.save();
    for (let ring = 3; ring >= 1; ring--) {
      const rr = gt.r * (0.5 + ring * 0.28) + Math.sin(t * 1.4 + ring) * 5;
      ctx.strokeStyle = col; ctx.globalAlpha = 0.28 + (gt.chan > 0 ? 0.4 : 0) + (3 - ring) * 0.12;
      ctx.lineWidth = 3 + (gt.chan * 8);
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = t * 30 * (ring % 2 ? 1 : -1);
      ctx.beginPath(); ctx.arc(gt.x, gt.y, rr, 0, TAU); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = col;
    ctx.font = "700 13px system-ui"; ctx.textAlign = "center";
    ctx.fillText(!ready?"SEALED":gt.ascension ? "✦ ASCEND ✦" : "▼ DIVE ▼", gt.x, gt.y + 4);
    if (gt.chan > 0) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath(); ctx.arc(gt.x, gt.y, 6 + gt.chan * 22, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

// Persistent unlocks are content, not permanent stat increases.
export const META_KEY="echogenesis.meta.v1";
export const META_CATALOG=[
 {id:"sequence-16",kind:"sequencer",cost:10,name:"Sequencer Expansion",desc:"Unlock all 16 active notes in the first measure and a second editable pattern."},
 {id:"sequence-32",kind:"sequencer",cost:20,requires:"sequence-16",name:"Second Measure",desc:"Unlock a second measure and 32 total note positions in both patterns."},
 {id:"whip",kind:"weapon",cost:3,name:"Neural Whip",desc:"Flexible lash · strikes the aimed fan and pulls prey inward."},
 {id:"broodshot",kind:"weapon",cost:4,name:"Brood Launcher",desc:"Living guided offspring seek nearby prey."},
 {id:"crown",kind:"weapon",cost:4,name:"Resonance Crown",desc:"Penetrating directional pressure waves."},
 {id:"mortar",kind:"weapon",cost:5,name:"Spore Mortar",desc:"Explosive capsules detonate on impact or at maximum range."},
 {id:"prism",kind:"weapon",secret:true,name:"Prismatic Organ",desc:"A secret organ awaits discovery in the Labyrinth."},
 {id:"gravity",kind:"weapon",secret:true,name:"Gravity Maw",desc:"A secret organ awaits discovery in the Labyrinth."},
 {id:"beatfiber",kind:"passive",cost:2,name:"Rhythmic Fibers",desc:"Damage increases on the kick."},
 {id:"motionfiber",kind:"passive",cost:2,name:"Kinetic Cells",desc:"Damage increases while swimming."},
 {id:"recovery",kind:"passive",cost:2,name:"Recovery Sheath",desc:"Longer protection after a hit."},
 {id:"nutrition",kind:"passive",cost:3,name:"Nutrient Veins",desc:"Increase DNA gained from every source."},
 {id:"renewal",kind:"passive",cost:3,name:"Renewal Tissue",desc:"Restore health on enemy kills."},
 {id:"criticalcore",kind:"passive",cost:3,name:"Critical Core",desc:"Increase critical hit damage."},
 {id:"chorusfan",kind:"weapon",cost:5,name:"Chorus Fan",desc:"A chord of three piercing sonic beams."},
 {id:"cryospike",kind:"weapon",cost:4,name:"Cryo Spike",desc:"Piercing shards slow enemies."},
 {id:"echobud",kind:"weapon",cost:5,name:"Echo Bud",desc:"Impact followed by two smaller shockwaves."},
 {id:"kickguard",kind:"passive",cost:2,name:"Kick Membrane",desc:"Damage protection at the kick peak."},
 {id:"offbeat",kind:"passive",cost:3,name:"Offbeat Amplifier",desc:"Amplify damage on offbeat eighth notes."},
 {id:"downcrit",kind:"passive",cost:3,name:"Downbeat Precision",desc:"Extra critical chance on the opening kick."},
 {id:"melodyyield",kind:"passive",cost:3,name:"Melodic Metabolism",desc:"More DNA from ongoing note combos."},
 {id:"backbeatheal",kind:"passive",cost:3,name:"Backbeat Heart",desc:"Heal on beats two and four."},
 {id:"harmonicreach",kind:"passive",cost:2,name:"Harmonic Aperture",desc:"Extra weapon reach around the offbeat."},
 {id:"polyrhythm",kind:"mode",secret:true,hardReward:true,name:"Pulsus",desc:"Legacy completion marker for the Pulsus game mode."},
 {id:"character-arco",kind:"character",retired:true,cost:8,name:"Arco",desc:"Legacy character unlock; now available from the start."},
 {id:"character-polyrhythm",kind:"character",retired:true,cost:8,name:"Pulsus",desc:"Legacy character unlock; now available from the start."},
 {id:"hemorrhage",kind:"component",cost:5,name:"Hemorrhage",desc:"Life-draining attack component."},
 {id:"resonator",kind:"weapon",cost:100,name:"Resonator",desc:"Ultimate rhythm organ · black body with beat-colored outline. Lock one of eight percussion-driven attacks when firing begins; silver needles fill every other sixteenth. Fire Rate accelerates secondary effects."}
];
// Achievements unlock Vox independently of Evolution purchases. Legacy weapon-slot accounting remains for old non-instrument modes.
export const SLOT_ACHIEVEMENTS=[
 ...["The First Hunger","Twilight Fang","Bloom Colossus","Abyssal Warden","Chorus Titan","Ember Devourer","Crystal Sovereign","The Maw Incarnate"].map((name,i)=>({id:"flawless-"+i,name:"Flawless · "+name,desc:"Defeat this guardian without losing any HP while it is alive."})),
 {id:"pressure-survivor",name:"Pressure Survivor",desc:"Survive 30 continuous gameplay seconds at maximum pressure in one depth."},
 {id:"complete-collection",name:"Living Encyclopedia",desc:"Acquire every instrument-era passive mutation and all 15 classic attack components at least once in one run."},
 {id:"low-pressure-victory",name:"Swift Ascension",desc:"Defeat all eight guardians without reaching pressure level 2 in any depth."},
 {id:"labyrinth-victory",name:"Beyond Ascension",desc:"Defeat the Primordial Architect in the Labyrinth for the first time."}
];
export const MAX_WEAPON_SLOTS=1+SLOT_ACHIEVEMENTS.length;
export function weaponSlotCapacity(profile){return Math.min(MAX_WEAPON_SLOTS,1+new Set((profile?.achievements||[]).filter(id=>SLOT_ACHIEVEMENTS.some(a=>a.id===id))).size);}
export const APEX_IDS=["cornu","arco","polyrhythm","vox"];
export const ABSOLUTE_ASCENSION={id:"absolute-ascension",name:"Absolute Ascension",desc:"Unlock all four Apex Forms by defeating the Architect at maximum starting pressure."};
export const DISPLAY_ACHIEVEMENTS=[...SLOT_ACHIEVEMENTS,ABSOLUTE_ASCENSION];
export const apexUnlocked=(id,profile)=>APEX_IDS.includes(id)&&!!profile?.apexForms?.includes(id);
export const apexEquipped=(id,profile)=>apexUnlocked(id,profile)&&!!profile?.apexEquipped?.includes(id);
export const achievementComplete=(id,profile)=>id===ABSOLUTE_ASCENSION.id?APEX_IDS.every(k=>apexUnlocked(k,profile)):!!profile?.achievements?.includes(id);
const integer=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function normalizeProfile(raw){
 raw=raw&&typeof raw==="object"?raw:{};
 const achievements=[...new Set(Array.isArray(raw.achievements)?raw.achievements.filter(id=>SLOT_ACHIEVEMENTS.some(a=>a.id===id)):[])];if(integer(raw.labyrinthWins)>0&&!achievements.includes('labyrinth-victory'))achievements.push('labyrinth-victory');
 const apexForms=APEX_IDS.filter(id=>Array.isArray(raw.apexForms)&&raw.apexForms.includes(id)),equipped=Array.isArray(raw.apexEquipped)?raw.apexEquipped:apexForms;
 return {version:1,apexForms,apexEquipped:apexForms.filter(id=>equipped.includes(id)),labyrinthVisited:raw.labyrinthVisited===true||integer(raw.labyrinthWins)>0||achievements.includes("labyrinth-victory")||!!raw.unlocked?.includes?.("prism")||!!raw.unlocked?.includes?.("gravity"),achievements,superDNA:integer(raw.superDNA),wins:integer(raw.wins),guardians:integer(raw.guardians),labyrinthWins:integer(raw.labyrinthWins),unlocked:[...new Set(Array.isArray(raw.unlocked)?raw.unlocked.filter(id=>META_CATALOG.some(x=>x.id===id)):[])]};
}
export const hardModeUnlocked=profile=>META_CATALOG.filter(x=>!x.hardReward&&x.kind!=="character"&&x.kind!=="sequencer"&&x.id!=="hemorrhage").every(x=>profile?.unlocked?.includes(x.id));
export function voxUnlocked(profile){return SLOT_ACHIEVEMENTS.every(a=>profile?.achievements?.includes(a.id));}
// The original three instruments are free; Vox is the achievement reward.
export function instrumentUnlocked(id,profile){return ["cornu","arco","polyrhythm"].includes(id)||(id==="vox"&&voxUnlocked(profile));}
export function availableContent(id,profile){return !META_CATALOG.some(x=>x.id===id)||!!profile?.unlocked?.includes(id);}
// Text backups are portable across installs; reject malformed or unsupported data.
export function parseBackup(text){
 let raw;try{raw=JSON.parse(text);}catch{return null;}
 if(!raw||raw.version!==1||!Array.isArray(raw.unlocked)||raw.unlocked.some(id=>typeof id!=="string"))return null;
 for(const k of ["superDNA","wins","guardians","labyrinthWins"])if(!Number.isSafeInteger(raw[k])||raw[k]<0)return null;
 if(raw.unlocked.some(id=>!META_CATALOG.some(x=>x.id===id)))return null;
 if(raw.labyrinthVisited!==undefined&&typeof raw.labyrinthVisited!=="boolean")return null;
 if(raw.achievements!==undefined&&(!Array.isArray(raw.achievements)||raw.achievements.some(id=>!SLOT_ACHIEVEMENTS.some(a=>a.id===id))))return null;
 for(const k of ["apexForms","apexEquipped"])if(raw[k]!==undefined&&(!Array.isArray(raw[k])||raw[k].some(id=>!APEX_IDS.includes(id))))return null;
 return normalizeProfile(raw);
}
export class MetaProgress{
 constructor(storage=null){this.storage=storage;this.saved=true;try{this.profile=normalizeProfile(JSON.parse(storage?.getItem(META_KEY)||"null"));}catch{this.profile=normalizeProfile(null);this.saved=false;}}
 save(){try{if(this.storage)this.storage.setItem(META_KEY,JSON.stringify(this.profile));this.saved=!!this.storage;}catch{this.saved=false;}return this.saved;}
 exportBackup(){return JSON.stringify(this.profile);}
 importBackup(text){const next=parseBackup(text);if(!next)return false;const old=this.profile;this.profile=next;if(!this.save()){this.profile=old;return false;}return true;}
 guardian(){this.profile.superDNA++;this.profile.guardians++;this.save();return 1;}
 victory(){this.profile.wins++;this.save();}
 visitLabyrinth(){if(this.profile.labyrinthVisited)return false;this.profile.labyrinthVisited=true;this.save();return true;}
 labyrinthVictory(hard=false){this.profile.labyrinthVisited=true;this.profile.labyrinthWins++;if(hard&&hardModeUnlocked(this.profile)&&!this.profile.unlocked.includes("polyrhythm"))this.profile.unlocked.push("polyrhythm");this.achievement('labyrinth-victory');this.save();}
 unlockApex(id,tier){if(tier<6||!APEX_IDS.includes(id)||apexUnlocked(id,this.profile))return false;this.profile.apexForms??=[];this.profile.apexEquipped??=[];this.profile.apexForms.push(id);this.profile.apexEquipped.push(id);this.save();return true;}
 toggleApex(id){if(!apexUnlocked(id,this.profile))return false;const old=[...(this.profile.apexEquipped||[])];this.profile.apexEquipped=old.includes(id)?old.filter(k=>k!==id):[...old,id];if(!this.save()){this.profile.apexEquipped=old;return false;}return true;}
 achievement(id){if(!SLOT_ACHIEVEMENTS.some(a=>a.id===id)||this.profile.achievements.includes(id))return false;this.profile.achievements.push(id);if(id==="labyrinth-victory")this.profile.labyrinthVisited=true;this.save();return true;}
 purchase(id){const item=META_CATALOG.find(x=>x.id===id);if(!item||item.secret||item.retired||this.profile.unlocked.includes(id)||(item.requires&&!this.profile.unlocked.includes(item.requires))||this.profile.superDNA<item.cost)return false;
  const old=normalizeProfile(this.profile);this.profile.superDNA-=item.cost;this.profile.unlocked.push(id);if(!this.save()){this.profile=old;return false;}return true;}
 discover(id){const item=META_CATALOG.find(x=>x.id===id);if(!item?.secret||item.hardReward||this.profile.unlocked.includes(id))return false;this.profile.unlocked.push(id);this.profile.labyrinthVisited=true;this.save();return true;}
}

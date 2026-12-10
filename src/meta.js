// Persistent unlocks are content, not permanent stat increases.
export const META_KEY="echogenesis.meta.v1";
export const META_CATALOG=[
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
 {id:"criticalcore",kind:"passive",cost:3,name:"Critical Core",desc:"Increase critical hit damage."}
];
const integer=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function normalizeProfile(raw){
 raw=raw&&typeof raw==="object"?raw:{};
 return {version:1,superDNA:integer(raw.superDNA),wins:integer(raw.wins),guardians:integer(raw.guardians),labyrinthWins:integer(raw.labyrinthWins),unlocked:[...new Set(Array.isArray(raw.unlocked)?raw.unlocked.filter(id=>META_CATALOG.some(x=>x.id===id)):[])]};
}
export function availableContent(id,profile){return !META_CATALOG.some(x=>x.id===id)||!!profile?.unlocked?.includes(id);}
// Text backups are portable across installs; reject malformed or unsupported data.
export function parseBackup(text){
 let raw;try{raw=JSON.parse(text);}catch{return null;}
 if(!raw||raw.version!==1||!Array.isArray(raw.unlocked)||raw.unlocked.some(id=>typeof id!=="string"))return null;
 for(const k of ["superDNA","wins","guardians","labyrinthWins"])if(!Number.isSafeInteger(raw[k])||raw[k]<0)return null;
 if(raw.unlocked.some(id=>!META_CATALOG.some(x=>x.id===id)))return null;
 return normalizeProfile(raw);
}
export class MetaProgress{
 constructor(storage=null){this.storage=storage;this.saved=true;try{this.profile=normalizeProfile(JSON.parse(storage?.getItem(META_KEY)||"null"));}catch{this.profile=normalizeProfile(null);this.saved=false;}}
 save(){try{if(this.storage)this.storage.setItem(META_KEY,JSON.stringify(this.profile));this.saved=!!this.storage;}catch{this.saved=false;}return this.saved;}
 exportBackup(){return JSON.stringify(this.profile);}
 importBackup(text){const next=parseBackup(text);if(!next)return false;const old=this.profile;this.profile=next;if(!this.save()){this.profile=old;return false;}return true;}
 guardian(){this.profile.superDNA++;this.profile.guardians++;this.save();return 1;}
 victory(){this.profile.wins++;this.save();}
 labyrinthVictory(){this.profile.labyrinthWins++;this.save();}
 purchase(id){const item=META_CATALOG.find(x=>x.id===id);if(!item||item.secret||this.profile.unlocked.includes(id)||this.profile.superDNA<item.cost)return false;
  const old=normalizeProfile(this.profile);this.profile.superDNA-=item.cost;this.profile.unlocked.push(id);if(!this.save()){this.profile=old;return false;}return true;}
 discover(id){const item=META_CATALOG.find(x=>x.id===id);if(!item?.secret||this.profile.unlocked.includes(id))return false;this.profile.unlocked.push(id);this.save();return true;}
}

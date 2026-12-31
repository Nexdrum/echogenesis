import {resonatorTissue,resonatorOutline} from "./resonator.js";
// Functional biological parts, body plans, and combinatorial adaptations.
import { themedHue,metalHabitat,drawMetalProp,drawMetalCarapace } from "./metal.js";
import { jazzHabitat,drawJazzProp,drawJazzOrnament } from "./jazz.js";
import { altHabitat,drawAltProp,drawAltOrnament } from "./alternative.js";
import { indHabitat,drawIndProp,drawIndOrnament } from "./industrial.js";
import { primHabitat,drawPrimProp,drawPrimOrnament } from "./primordial.js";
import { neoHabitat,drawNeoProp,drawNeoOrnament } from "./neoclassical.js";
import { specHabitat,drawSpecProp,drawSpecOrnament } from "./spectral.js";
import { chipHabitat,drawChipProp,drawChipOrnament } from "./chiptune.js";
import { dubHabitat,drawDubProp,drawDubOrnament } from "./dub.js";
import { funkHabitat,drawFunkProp,drawFunkOrnament } from "./funk.js";
import { flamencoHabitat,drawFlamencoProp,drawFlamencoOrnament } from "./flamenco.js";
export const ROW_SIZE=4;
// Preserve the early curve; late costs rise progressively rather than
// being overwhelmed by multiplicative nutrition and depth rewards.
export const dnaCost=p=>{const n=Math.max(0,p.nodes||0),a=Math.max(0,n-20),b=Math.max(0,n-70);return Math.round(32+12*n+18*Math.floor(n/ROW_SIZE)+.90*a*a+.002*b*b*b);};
const count=(p,id)=>p.muts.filter(m=>m.id===id&&!m.super).length;
export function formMultiplier(count,amount){const n=Math.max(0,Number(count)||0);return 1+amount*n/(1+.12*Math.max(0,n-1));}
const formStep=(p,id,amount)=>formMultiplier((formLevels(p)[id]||0)+1,amount)/formMultiplier(formLevels(p)[id]||0,amount);
const FORMS=[
{id:"serpentine",name:"Serpentine",glyph:"〰",desc:"Segmented swimmer · +18% speed",tags:["fins","ghost"],apply(p){p.speedMul*=formStep(p,"serpentine",.18);}},
{id:"carapace",name:"Carapace",glyph:"⬡",desc:"Armored membrane · 20% less damage",tags:["membrane","heart"],apply(p){p.damageTaken=(p.damageTaken||1)/formStep(p,"carapace",.25);}},
{id:"medusoid",name:"Medusoid",glyph:"◉",desc:"Radial bell · +22% weapon reach",tags:["reach","sonar"],apply(p){p.weaponReach=(p.weaponReach||1)*formStep(p,"medusoid",.22);p.lureRange=(p.lureRange||1)*formStep(p,"medusoid",.10);}},
{id:"raptorial",name:"Raptorial",glyph:"⟫",desc:"Predatory head · +20% damage",tags:["damage","crit"],apply(p){p.weaponDamage=(p.weaponDamage||1)*formStep(p,"raptorial",.20);}},
{id:"colonial",name:"Colonial",glyph:"✣",desc:"Symbiotic clusters · 18% faster weapons",tags:["multi","over"],apply(p){if(p.sequence)p.waveSpeed=(p.waveSpeed||1)*formStep(p,"colonial",.18);else p.coolMul/=formStep(p,"colonial",1/.82-1);}}
];
export function formLevels(p){const levels={serpentine:0,carapace:0,medusoid:0,raptorial:0,colonial:0};for(const id of p.forms||[])if(Object.hasOwn(levels,id))levels[id]++;return levels;}
export function formSummary(p){const levels=formLevels(p);return FORMS.filter(f=>levels[f.id]).map(f=>f.name+(levels[f.id]>1?" ×"+levels[f.id]:"")).join(" · ")||"Primitive";}
const FORM_ANATOMY={serpentine:"Adds two flexible spine segments",carapace:"Thickens and extends overlapping shell plates",medusoid:"Expands the radial membrane and adds sensory lobes",raptorial:"Develops the predatory head and jaw",colonial:"Adds symbiotic cells along the body"};
const MODE_FORM_ANATOMY={polyrhythm:{serpentine:"Lengthens all six swimming flagella and adds flexible segments",carapace:"Grows overlapping circular armor plates",medusoid:"Widens the bell and adds radial sensory lobes",raptorial:"Expands the central percussion organ and its radial ridges",colonial:"Grows symmetric clusters of symbiotic resonance sacs"},arco:{serpentine:"Lengthens the trailing fins and adds flexible swimming ribs",carapace:"Grows overlapping cartilage along the longitudinal wing roots",medusoid:"Extends the flowing wing membrane rearward",raptorial:"Grows swept-back predatory jawlets from the head along the shoulders",colonial:"Adds paired resonance sacs along the wings"}};
export function formAnatomyDescription(p,id){return MODE_FORM_ANATOMY[p.weaponId]?.[id]||FORM_ANATOMY[id];}
export function formsFor(p,all=false){const levels=formLevels(p);return FORMS.map(f=>({...f,form:true,level:levels[f.id]+1,desc:(p.sequence&&f.id==="colonial"?"Symbiotic clusters · faster wave propagation":f.desc.split(" · ")[0])+" · "+formAnatomyDescription(p,f.id)+". First bonus: "+(p.sequence&&f.id==="colonial"?"+18% wave propagation":f.desc.split(" · ")[1])+". Repeated stat bonuses diminish.",score:all?0:f.tags.reduce((n,id)=>n+count(p,id),0)+Math.random()*.25})).sort((a,b)=>b.score-a.score).slice(0,all?FORMS.length:3);}
const COMBOS=[
["Predatory Rhythm","damage","over",p=>{p.weaponDamage=(p.weaponDamage||1)*1.15;}],
["Harmonic Bloom","reach","resonance",p=>{p.resonanceMul=1.5;}],
["Toxic Precision","venom","crit",p=>{p.poisonMul=1.5;}],
["Glacial Impact","frost","force",p=>{p.weaponReach=(p.weaponReach||1)*1.12;}],
["Vortex Feeding","maw","sonar",p=>{p.lureRange=(p.lureRange||1)*1.2;p.mawMul*=1.1;}],
["Silent Current","ghost","fins",p=>{p.stealth++;p.speedMul*=1.08;}],
["Living Bastion","membrane","regen",p=>{p.livingBastion=true;}],
["Feast Cycle","gut","scent",p=>{p.killNutrition=(p.killNutrition||1)*1.15;}],
["Crimson Chorus","vampire","choir",p=>{p.weaponDamage=(p.weaponDamage||1)*1.12;}],
["Piercing Chorus","multi","piercing",p=>{p.coolMul*=.88;}],
["Four on the Floor","beatfiber","kickguard",p=>{p.kickGuardMul=1.25;}],
["Syncopated Predator","offbeat","over",p=>{p.offbeatMul=1.3;}],
["Measure of Ruin","downcrit","criticalcore",p=>{p.downCritMul=1.35;}],
["Feeding Fugue","melodyyield","sonar",p=>{p.melodyMul=1.3;p.lureRange=(p.lureRange||1)*1.15;}],
["Vital Counterpoint","backbeatheal","choir",p=>{p.backbeatMul=1.5;}],
["Resonant Aperture","harmonicreach","resonance",p=>{p.harmonicMul=1.3;p.resonanceMul=(p.resonanceMul||1)*1.2;}],
["Polyrhythmic Tissue","offbeat","harmonicreach",p=>{p.offbeatMul=(p.offbeatMul||1)*1.15;p.harmonicMul=(p.harmonicMul||1)*1.15;}]
];
export function synergies(p){const added=[];for(const [name,a,b,apply] of COMBOS)if(count(p,a)&&count(p,b)&&!p.synergies.includes(name)){apply(p);p.synergies.push(name);added.push(name);}return added;}
const TAU=Math.PI*2;
// Pure visual state and geometry: animation does not alter attack timing or stats.
export const WEAPON_PALETTES={cornu:[166,184],scythe:[166,184],needle:[50,32],arc:[195,172],acid:[105,82],lance:[42,24],rail:[275,316],whip:[312,340],broodshot:[222,194],crown:[352,16],mortar:[30,48],prism:[188,215],gravity:[268,310],chorusfan:[156,130],cryospike:[207,180],echobud:[326,282],resonator:[46,46],polyrhythm:[165,320]};
const sat=v=>Math.max(0,Math.min(1,v));
const ease=v=>{v=sat(v);return v*v*(3-2*v);};
// Nine permanent head sockets, independent of the current weapon.
export const CROWN_NODES=9;
export function crownCount(p){const n=(p.muts||[]).filter(m=>m.id==="multi"&&!m.super).length;return (p.muts||[]).some(m=>m.id==="multi"&&m.super)?CROWN_NODES:Math.min(6,1+Math.floor(n/2));}
export function crownAttackPlan(p,aim,count=crownCount(p)){
 const body=p.bodyRig?.angle??p.face??0;
 const slots=Array.from({length:CROWN_NODES},(_,id)=>({id,delta:angleDiff(body+id*TAU/CROWN_NODES,aim)})).sort((a,b)=>Math.abs(a.delta)-Math.abs(b.delta)||a.id-b.id).slice(0,Math.max(1,Math.min(CROWN_NODES,count)));
 const primary=slots[0].id,sorted=[...slots].sort((a,b)=>a.delta-b.delta),idx=sorted.findIndex(x=>x.id===primary);
 return slots.map(s=>({id:s.id,angle:aim+(sorted.findIndex(x=>x.id===s.id)-idx)*.14,primary:s.id===primary}));
}
// Visual-only per-node recovery. A firing handoff never deletes the old
// tendril's pose; it interpolates to the existing partial idle extension.
export const CROWN_RETRACT_SECONDS=.26;
const emptyCrown=()=>Array(CROWN_NODES).fill(null);
function firingNodePose(node,id){
 const u=sat(node.age/Math.max(.04,node.duration)),hot=(1-u)**2;
 return {strength:1-.43*ease(u),hot,swing:id==="scythe"?(-.92+1.84*ease(u))*.70*node.dir:id==="whip"?Math.sin(u*Math.PI)*.48*node.dir:0,bladeSwing:id==="scythe"?(-.92+1.84*ease(u))*.55*node.dir:0,angle:node.angle,blend:1,active:node.age<node.duration};
}
function nodeAnimation(node,id){
 if(!node)return null;
 if(node.release){
  const a=node.release.from,blend=1-ease(node.release.age/CROWN_RETRACT_SECONDS);
  return {...a,strength:a.strength*blend,hot:a.hot*blend,swing:a.swing*blend,bladeSwing:a.bladeSwing*blend,blend:a.blend*blend,active:false};
 }
 const a=firingNodePose(node,id);
 if(node.age<node.duration)return a;
 const blend=1-ease((node.age-node.duration)/CROWN_RETRACT_SECONDS);
 return {...a,strength:a.strength*blend,hot:a.hot*blend,swing:a.swing*blend,bladeSwing:a.bladeSwing*blend,blend,active:false};
}
function retireNode(node,id){
 if(!node||node.release||node.age>=node.duration)return;
 node.release={age:0,from:firingNodePose(node,id)};
}
export function releaseWeaponVisual(p){
 const v=p?.visual;if(!v)return;
 for(const n of v.crownStates||[])retireNode(n,p.weaponId||"scythe");
 v.crownPlan=[];
}
export function initWeaponVisual(p,instant=false){
 const hue=(WEAPON_PALETTES[p.weaponId]||WEAPON_PALETTES.scythe)[0],old=p.visual;
 p.visual={hue:instant||!old?hue:old.hue,targetHue:hue,age:1,duration:.24,dir:old?.dir||1,fireAngle:p.aimFace||0,interval:1,reach:p.r*4,crownAim:old?.crownAim??p.aimFace??p.face??0,crownPlan:[],crownStates:emptyCrown()};
}
export function advanceWeaponVisual(p,dt){
 if(!p.visual)initWeaponVisual(p,true);
 const v=p.visual,delta=((v.targetHue-v.hue+540)%360)-180;
 v.hue=(v.hue+delta*(1-Math.exp(-dt*12))+360)%360;v.age+=dt;const a=p.aimFace??p.face??0;v.crownAim=(v.crownAim??a)+angleDiff(a,v.crownAim??a)*(1-Math.exp(-dt*12));
 v.crownStates=v.crownStates||emptyCrown();for(let i=0;i<CROWN_NODES;i++){const n=v.crownStates[i];if(!n)continue;n.age+=Math.max(0,dt);if(n.release)n.release.age+=Math.max(0,dt);if(n.release?n.release.age>=CROWN_RETRACT_SECONDS:n.age>=Math.max(.04,n.duration)+CROWN_RETRACT_SECONDS)v.crownStates[i]=null;}
}
export function triggerWeaponVisual(p,stats,angle){
 if(!p.visual)initWeaponVisual(p,true);
 const v=p.visual;v.age=0;v.duration=Math.min(stats.interval,.27);v.dir=-v.dir;v.fireAngle=angle;v.reach=stats.reach;v.interval=stats.interval;v.crownPlan=crownAttackPlan(p,angle,stats.count??crownCount(p));
 v.crownStates=v.crownStates||emptyCrown();const next=new Set(v.crownPlan.map(n=>n.id));for(let i=0;i<CROWN_NODES;i++)if(!next.has(i))retireNode(v.crownStates[i],p.weaponId||'scythe');for(const n of v.crownPlan)v.crownStates[n.id]={angle:n.angle,primary:n.primary,age:0,duration:v.duration,dir:v.dir,release:null};
}
// The same pose defines the rendered organ and its muzzle. All dimensions are in body radii.
export function weaponPose(p,t=0,beat=0){
 const id=p.weaponId||"scythe",v=p.visual||{age:1,duration:.24,dir:1,fireAngle:p.aimFace||0,interval:1,reach:p.r*4};
 const u=sat(v.age/Math.max(.04,v.duration)),f=1-u,hot=Math.pow(f,2),idle=Math.sin(t*4+(p.wob||0)),base=p.aimFace??p.face??0;
 const active=u<1,charge=!active&&p.weaponCd>0?sat(1-p.weaponCd/Math.max(.075,v.interval)):0;
 let a=base,x=2,y=0,bend=.12*idle,bulge=1+.055*beat,sweep=0,side=v.dir;
 if(id==="scythe"){
  sweep=active?(-.92+1.84*ease(u)):0;
  a=active?v.fireAngle:base;x=2.75+(active?.60*Math.sin(Math.PI*u):0);y=0;
 }else if(id==="needle"){x=2.25-.55*hot;bulge*=1+.22*hot;}
 else if(id==="arc"){x=2.15+.95*f; y=.18*Math.sin(t*11)+.10*Math.sin(t*22)*f;bend=.40*idle+.22*f;}
 else if(id==="acid"){x=1.95+.24*f;bulge*=1+.24*Math.sin(Math.PI*u)-.24*hot;}
 else if(id==="lance"){a=active?v.fireAngle:base;x=2.25+2.25*Math.pow(f,.65);bulge*=1+.24*hot;}
 else if(id==="rail"){x=2.7-.55*hot;bulge*=1+.22*charge+.12*hot;}
 else if(id==="whip"){x=2.4+1.65*f;y=.30*Math.sin(t*8)*f;bend=.45*idle+.65*f;}
 else if(id==="broodshot"){x=1.9+.25*f;bulge*=1+.25*hot;}
 else if(id==="crown"){x=1.65+.35*f;bulge*=1+.42*hot;}
 else if(id==="mortar"){x=2.2-.45*hot;bulge*=1+.35*hot;}
 else if(id==="prism"){x=2.1+.35*f;bulge*=1+.18*hot;}
 else if(id==="gravity"){x=1.85+.22*f;bulge*=1+.28*charge;}
 else if(id==="chorusfan"){x=2.15+.36*f;bulge*=1+.30*hot;}
 else if(id==="cryospike"){x=2.8-.48*hot;bulge*=1+.12*hot;}
 else if(id==="echobud"){x=1.8+.28*f;bulge*=1+.48*hot;}
 return {id,a,x,y,bend,bulge,hot,charge,u,active,side,sweep,hue:(WEAPON_PALETTES[id]||WEAPON_PALETTES.scythe)[0],accent:(WEAPON_PALETTES[id]||WEAPON_PALETTES.scythe)[1]};
}
// Every passive has a specific persistent anatomical expression. Level increases
// alter size and number; super evolution adds a distinct mature structure.
export const TRAIT_ANATOMY={
 damage:["muscle",25],over:["vein",48],reach:["tendril",184],multi:["sac",310],crit:["spike",43],venom:["gland",102],frost:["crystal",205],resonance:["ring",272],vampire:["gland",345],piercing:["spike",195],force:["muscle",16],
 fins:["fin",165],heart:["heart",345],membrane:["plate",205],regen:["vein",126],sonar:["tendril",190],gut:["sac",38],scent:["cilia",54],maw:["jaw",28],gills:["gill",180],choir:["ring",294],ghost:["veil",215],adhesion:["pad",265],
 beatfiber:["pulse",315],motionfiber:["fin",42],recovery:["veil",155],nutrition:["vein",85],renewal:["gland",138],criticalcore:["crystal",46],kickguard:["plate",315],offbeat:["vein",178],downcrit:["spike",335],melodyyield:["cilia",284],backbeatheal:["heart",152],harmonicreach:["tendril",267]
};
// Shared biological systems for the three specialized bodies. These are
// render-only measurements of purchased mutations, not combat statistics.
// Growth remains incremental even when several related adaptations stack.
export const INSTRUMENT_TISSUES=Object.freeze({
 muscle:["damage","force","beatfiber","motionfiber"],
 conduit:["over","offbeat"],nerve:["reach","harmonicreach","sonar","scent"],
 fin:["fins"],heart:["heart","backbeatheal"],
 membrane:["membrane","kickguard","recovery","ghost"],
 renewal:["regen","renewal","vampire","choir"],
 gill:["gills"],gut:["gut","maw","nutrition","melodyyield"],
 precision:["crit","criticalcore","downcrit","piercing","frost"],
 gland:["adhesion","venom","resonance"],multi:["multi"]
});
const TISSUE_BY_ID=Object.fromEntries(Object.entries(INSTRUMENT_TISSUES).flatMap(([system,ids])=>ids.map(id=>[id,system])));
// Match the original Cornu's living tissue, not opaque ornamentation.
export function livingTissueAlpha(a=1){a=Math.max(0,Math.min(1,Number(a)||0));return a<=.42?a:.42+(a-.42)*.25;}
// Theme tissue is expressed in normalized material coordinates, never in
// absolute body coordinates. Each instrument maps the same biological
// vocabulary onto its own living surfaces. Pulse adds nothing.
const rib=(points,closed=false)=>({points,closed});
const curve=(a,b,d)=>Array.from({length:9},(_,i)=>{const t=i/8,v=1-t;return [v*v*a[0]+2*v*t*b[0]+t*t*d[0],v*v*a[1]+2*v*t*b[1]+t*t*d[1]];});
const leaf=(a,b,d,e)=>rib([...curve(a,b,d),...curve(d,e,a).slice(1)],true);
const oval=(x,y,rx,ry)=>rib(Array.from({length:17},(_,i)=>{const a=i*Math.PI*2/16;return [x+rx*Math.cos(a),y+ry*Math.sin(a)];}),true);
export const LIVING_THEME_TISSUE=Object.freeze({
 metal:{hue:170,sat:42,paths:[rib([[.10,.22],[.76,.12],[.92,.45],[.68,.72],[.10,.82],[.31,.50]],true),rib([[.31,.50],[.76,.12]]),rib([[.31,.50],[.68,.72]])]},
 jazz:{hue:43,sat:62,paths:[rib(curve([.08,.76],[.72,.96],[.91,.18])),rib(curve([.08,.50],[.55,.74],[.81,.12])),oval(.62,.48,.13,.15)]},
 alternative:{hue:115,sat:46,paths:[leaf([.10,.78],[.06,.07],[.88,.20],[.86,.83]),rib(curve([.10,.78],[.48,.50],[.88,.20])),rib(curve([.43,.53],[.27,.30],[.27,.21]))]},
 industrial:{hue:42,sat:42,paths:[rib([[.12,.23],[.84,.23],[.84,.39],[.12,.39]],true),rib([[.20,.52],[.92,.52],[.92,.70],[.20,.70]],true),rib([[.30,.23],[.30,.70]]),rib([[.70,.23],[.70,.70]])]},
 primordial:{hue:48,sat:35,paths:[rib(curve([.09,.50],[.46,.42],[.92,.50])),rib(curve([.34,.47],[.10,.14],[.28,.08])),rib(curve([.55,.46],[.34,.10],[.49,.07])),rib(curve([.76,.47],[.57,.13],[.70,.10])),rib(curve([.34,.47],[.10,.86],[.28,.92])),rib(curve([.55,.46],[.34,.90],[.49,.93])),rib(curve([.76,.47],[.57,.87],[.70,.90]))]},
 neoclassical:{hue:44,sat:54,paths:[leaf([.08,.50],[.50,.01],[.92,.50],[.50,.99]),rib(curve([.08,.50],[.48,.82],[.92,.50])),rib(curve([.08,.50],[.48,.18],[.92,.50])),oval(.50,.50,.10,.12)]},
 spectral:{hue:193,sat:57,paths:[rib([[.08,.50],[.41,.06],[.92,.35],[.72,.91]],true),rib([[.41,.06],[.53,.50],[.72,.91]]),rib([[.08,.50],[.53,.50],[.92,.35]])]},
 chiptune:{hue:152,sat:63,paths:[rib([[.08,.16],[.32,.16],[.32,.40],[.62,.40],[.62,.65],[.91,.65]]),rib([[.08,.55],[.25,.55],[.25,.80],[.51,.80]]),rib([[.66,.12],[.90,.12],[.90,.33],[.66,.33]],true)]},
 dub:{hue:167,sat:44,paths:[oval(.25,.50,.14,.25),oval(.57,.50,.20,.31),rib(curve([.10,.18],[.53,.06],[.92,.38])),rib(curve([.10,.82],[.53,.94],[.92,.62]))]},
 funk:{hue:74,sat:62,paths:[rib(curve([.08,.30],[.37,.85],[.52,.33])),rib(curve([.52,.33],[.75,.02],[.93,.70])),oval(.30,.65,.12,.15),oval(.75,.35,.09,.12)]},
 flamenco:{hue:20,sat:58,paths:[leaf([.08,.82],[.46,.10],[.92,.12],[.70,.87]),rib(curve([.12,.76],[.62,.84],[.82,.26])),rib(curve([.12,.76],[.31,.31],[.60,.18]))]}
});
export function drawLivingThemeTissue(c,theme,map,width=.021,hueOverride=null){
 const q=LIVING_THEME_TISSUE[theme];if(!q)return;
 const hue=hueOverride??q.hue,ink=(l,a)=>"hsla("+hue+","+q.sat+"%,"+l+"%,"+a+")";
 // Subdivide long straight edges as well as curved ribs so that a motif
 // conforms to the actual deforming membrane, including Vox's jaw.
 for(const path of q.paths){c.beginPath();c.moveTo(...map(...path.points[0]));
  const pts=path.closed?[...path.points,path.points[0]]:path.points;
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*6));for(let j=1;j<=n;j++){const t=j/n;c.lineTo(...map(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t));}}
  if(path.closed){c.fillStyle=ink(57,.12);c.fill();}
  c.strokeStyle=ink(84,.40);c.lineWidth=width;c.stroke();
 }
}
export function instrumentMutationAnatomy(p){
 const out=Object.fromEntries(Object.keys(INSTRUMENT_TISSUES).map(id=>[id,{level:0,super:false,growth:0}]));
 for(const m of p.muts||[]){const q=out[TISSUE_BY_ID[m.id]];if(!q)continue;if(m.super){q.super=true;q.level+=5;}else q.level++;}
 for(const q of Object.values(out))q.growth=q.level/(q.level+5);
 return out;
}
export function morphology(p){
 const forms=formLevels(p),levels={};for(const m of p.muts||[]){const x=levels[m.id]||(levels[m.id]={level:0,super:false});if(m.super)x.super=true;else x.level=Math.min(10,x.level+1);}
 const traits=Object.entries(TRAIT_ANATOMY).filter(([id])=>levels[id]).map(([id,[style,hue]],index)=>{const v=levels[id],n=v.level,superForm=v.super;return {id,style,hue,level:n,super:superForm,size:.13+n*.027+(superForm?.18:0),count:Math.min(4,1+Math.floor(n/4)+(superForm?1:0)),slot:Object.keys(TRAIT_ANATOMY).indexOf(id)};});
 const level=id=>levels[id]?.level||0,superOf=id=>levels[id]?.super?1:0;
 return {forms,traits,levels,segments:3+forms.serpentine*2+Math.min(2,forms.colonial),width:.76+Math.min(.40,.055*forms.carapace+.04*forms.medusoid+.012*level("membrane")),length:.91+Math.min(.30,.055*forms.raptorial+.006*level("damage")),spacing:.59+Math.min(.15,.025*forms.serpentine),armor:forms.carapace,radial:forms.medusoid,predator:forms.raptorial,colony:forms.colonial,fin:level("fins")/10+superOf("fins")*.55,stiffness:1+forms.carapace*.22};
}
const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const unit=(x,y,fa=0)=>{const d=Math.hypot(x,y);return d>1e-6?{x:x/d,y:y/d}:{x:Math.cos(fa),y:Math.sin(fa)};};
// A short world-space tangent history propagates turning motion along the
// spine with a finite delay. Angles are unwrapped, so crossing +/-pi cannot
// flip a joint. Old turns expire instead of becoming trapped in the chain.
function cornuTangentHistory(rig,oldAngle,h){
 const history=rig.cornuHistory||(rig.cornuHistory=[{t:0,a:oldAngle}]);
 const t=(rig.cornuClock||0)+h;rig.cornuClock=t;
 if(h>0)history.push({t,a:rig.angle});
 while(history.length>2&&history[1].t<t-.55)history.shift();
 return lag=>{
  const at=t-lag;let j=history.length-1;
  while(j>0&&history[j].t>at)j--;
  const a=history[j],b=history[j+1];if(!b||at<=a.t)return a.a+Math.PI;
  return a.a+(b.a-a.a)*clamp((at-a.t)/Math.max(.000001,b.t-a.t),0,1)+Math.PI;
 };
}
// Limit adjacent bending smoothly and constrain the total tangent span,
// not each link relative to the head. The centerline remains monotone
// along the bisector of its tangent range (< pi), hence cannot self-cross.
// Open curls past 90 degrees remain possible; no discrete angle search.
function cornuDrawHeadings(rig,rest,desired){
 let lead=rest;const bends=[];
 for(let i=0;i<desired.length;i++){
  lead+=clamp(desired[i]-lead,i===0?-.76:-.60,i===0?.76:.60);bends.push(lead-rest);
 }
 const lo=Math.min(0,...bends),hi=Math.max(0,...bends),span=hi-lo;
 const scale=span>2.78?2.78/span:1;
 return bends.map(x=>rest+x*scale);
}
export function resetBodyRig(p){
 const m=morphology(p),a=Number.isFinite(p.face)?p.face:0,r=p.r||20,dx=Math.cos(a),dy=Math.sin(a),nodes=[];
 for(let i=0;i<m.segments;i++){const d=r*(.70+(i+1)*m.spacing),x=p.x-dx*d,y=p.y-dy*d;nodes.push({x,y,px:x,py:y});}
 p.bodyRig={angle:a,x:p.x,y:p.y,r,nodes,stretch:0,turn:0,previousSpeed:Math.hypot(p.vx||0,p.vy||0),launchArmed:Math.hypot(p.vx||0,p.vy||0)<=8,launchAge:1,launchDirection:a,launchBoost:0,swimBurst:0,swimPhase:0,swimRate:0,swimAmplitude:0,morph:m,stamp:(p.muts||[]).length+":"+(p.forms||[]).length};return p.bodyRig;
}
function bodyMorph(p){const rig=p.bodyRig,stamp=(p.muts||[]).length+":"+(p.forms||[]).length;if(rig&&rig.stamp===stamp)return rig.morph;const m=morphology(p);if(rig){rig.morph=m;rig.stamp=stamp;}return m;}
export function advanceBodyRig(p,dt){
 const r=p.r||20;
 if(!p.bodyRig||Math.hypot(p.x-p.bodyRig.x,p.y-p.bodyRig.y)>Math.max(120,r*7))resetBodyRig(p);
 const rig=p.bodyRig,m=bodyMorph(p),h=clamp(dt||0,0,.08),a=Number.isFinite(p.face)?p.face:rig.angle,delta=angleDiff(a,rig.angle);
 const cornu=p.weaponId==="cornu";
 // A sharp turn cannot instantly rotate the whole long Cornu spine.
 const oldAngle=rig.angle,rotation=delta*(1-Math.exp(-h*7));rig.angle+=cornu?clamp(rotation,-h*7,h*7):rotation;rig.turn+=(delta-rig.turn)*(1-Math.exp(-h*4));
 const speed=Math.hypot(p.vx||0,p.vy||0),prevSpeed=rig.previousSpeed??speed,accel=h>0?(speed-prevSpeed)/h:0;
 // Arm only at rest. A real displacement and rising scalar speed start
 // one brief propulsion response. Steering at speed cannot retrigger it.
 const travel=Math.hypot(p.x-rig.x,p.y-rig.y),direction=speed>8?Math.atan2(p.vy||0,p.vx||0):rig.launchDirection;
 if(speed<=8){rig.launchArmed=true;rig.launchAge=1;rig.swimBurst=0;}
 if(h>0&&rig.launchArmed&&speed>8&&prevSpeed<=8&&accel>80&&travel>.002){
   rig.launchArmed=false;rig.launchAge=0;rig.launchDirection=direction;rig.swimBurst=1;
 }
 if(speed>8&&prevSpeed>8)rig.launchArmed=false;
 if(accel<=0||Math.abs(angleDiff(direction,rig.launchDirection))>.28){rig.launchAge=1;rig.swimBurst=0;}
 const launch=p.kind==="player"&&rig.launchAge<.25?sat(1-rig.launchAge/.25)*sat(accel/220):0;
 rig.launchBoost=launch;rig.launchAge+=h;rig.previousSpeed=speed;
 rig.stretch+=(Math.min(.13,speed/2800)-rig.stretch)*(1-Math.exp(-h*7));
 const dx=Math.cos(rig.angle),dy=Math.sin(rig.angle),length=r*m.spacing,root={x:p.x-dx*r*.69,y:p.y-dy*r*.69};
 while(rig.nodes.length<m.segments){const last=rig.nodes.at(-1)||root,prev=rig.nodes.at(-2)||root,v=unit(last.x-prev.x,last.y-prev.y,rig.angle+Math.PI),x=last.x+v.x*length,y=last.y+v.y*length;rig.nodes.push({x,y,px:x,py:y});}
 rig.nodes.length=m.segments;
 // A damped trailing spine. World-space drift contributes only while
 // moving, and global and local angular limits prevent accumulated whipping.
 const rest=rig.angle+Math.PI,drift=Math.min(1,speed/140),sampleCornu=cornu?cornuTangentHistory(rig,oldAngle,h):null;
 let prev=root,heading=rest;
 for(let i=0;i<rig.nodes.length;i++){
  const q=rig.nodes[i],oldX=q.x,oldY=q.y;
  const actual=Math.atan2(q.y-prev.y,q.x-prev.x),carried=Number.isFinite(q.heading)?q.heading:actual;
  if(cornu){
   // Each link remembers a progressively older tangent. Long bodies
   // retain more of a turn, but even the tip forgets it within .40 s.
   q.heading=sampleCornu(Math.min(.40,.018+.028*(i+1)));
   q.x=prev.x+Math.cos(q.heading)*length;q.y=prev.y+Math.sin(q.heading)*length;
   q.px=oldX;q.py=oldY;prev=q;heading=q.heading;continue;
  }
  const target=rest+.55*angleDiff(heading,rest)+.40*drift*clamp(angleDiff(actual,rest),-.72,.72);
  const response=1+launch*Math.max(0,1.15-i*.40),diff=angleDiff(target,carried),next=carried+clamp(diff*(1-Math.exp(-h*(4.8+i*.08)*m.stiffness*response)),-h*4*response,h*4*response);
  const global=rest+clamp(angleDiff(next,rest),-.70,.70);
  heading+=clamp(angleDiff(global,heading),-.24,.24);
  q.x=prev.x+Math.cos(heading)*length;q.y=prev.y+Math.sin(heading)*length;q.heading=heading;
  q.px=oldX;q.py=oldY;prev=q;
 }
 // The propulsion stroke is a separate, muscle-driven traveling wave.
 // Never feed its displaced points back into the passive trailing solver.
 // This preserves the damped spine's inertia and avoids accumulating whip.
 const moving=sat((speed-5)/38),burst=p.kind==="player"?sat(rig.swimBurst||0):0;
 const targetRate=moving*(cornu?1.55+3.9*burst:.95+3.65*burst),targetAmplitude=moving*(cornu?.49+.34*burst:.18+.17*burst);
 rig.swimRate+=(targetRate-rig.swimRate)*(1-Math.exp(-h*(burst>0?24:9)));
 rig.swimAmplitude+=(targetAmplitude-rig.swimAmplitude)*(1-Math.exp(-h*(burst>0?17:7)));
 rig.swimPhase=(rig.swimPhase+TAU*rig.swimRate*h)%TAU;
 rig.swimBurst=Math.max(0,burst-h/.65);
 let drawPrev=root;
 const cornuHeadings=cornu?cornuDrawHeadings(rig,rest,rig.nodes.map((q,i)=>q.heading+rig.swimAmplitude*(.18+.82*(i+1)/rig.nodes.length)*Math.sin(rig.swimPhase-i*Math.min(.91,TAU*1.30/rig.nodes.length)))):null;
 for(let i=0;i<rig.nodes.length;i++){
  const q=rig.nodes[i],u=(i+1)/rig.nodes.length,baseHeading=q.heading;
  // Alternating left/right strokes propagate from the base toward the tip.
  // Root motion is subtle; distal segments have a larger excursion.
  const offset=rig.swimAmplitude*(cornu?(.18+.82*u):(.48+.52*u))*Math.sin(rig.swimPhase-i*(cornu?.91:.62));
  const waveAngle=cornu?cornuHeadings[i]:baseHeading+offset;
  q.drawX=drawPrev.x+Math.cos(waveAngle)*length;
  q.drawY=drawPrev.y+Math.sin(waveAngle)*length;
  drawPrev={x:q.drawX,y:q.drawY};
 }
 rig.x=p.x;rig.y=p.y;rig.r=r;return rig;
}
function bodyTransform(p,beat=0,t=0){
 const m=bodyMorph(p),rig=p.bodyRig,stretch=rig?.stretch||0,breath=.025*Math.sin(t*3+(p.wob||0));
 return {m,a:rig?.angle??p.face??0,sx:(1+stretch+.04*beat+breath),sy:(1-stretch*.46+.065*beat-breath)};
}
const rotatePoint=(x,y,a)=>({x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)});
const add=(p,v)=>({x:p.x+v.x,y:p.y+v.y});
const localWorld=(p,x,y,a)=>add(p,rotatePoint(x*p.r,y*p.r,a));
// Shared anatomy: 35 traits are mapped to a small number of spatially
// reserved systems. No generic passive cells are placed in the torso.
export const ANATOMY_SYSTEMS={
 crown:["damage","over","reach","multi","crit","venom","frost","resonance","vampire","piercing","force","criticalcore","beatfiber","offbeat","downcrit","harmonicreach"],
 locomotion:["fins","motionfiber"],defense:["membrane","ghost","recovery","kickguard"],
 circulation:["heart","regen","renewal","choir","backbeatheal"],
 metabolism:["gut","nutrition","melodyyield","gills","maw"],sensory:["sonar","scent","adhesion"]
};
const levelOf=(m,id)=>m.levels?.[id]?.level||0;
const mature=(m,id)=>!!m.levels?.[id]?.super;
const growth=(m,id)=>Math.min(1.5,levelOf(m,id)/10+(mature(m,id)?.5:0));
const stage=(m,id)=>levelOf(m,id)>0||mature(m,id);
export function integratedAnatomy(m){
 const muscle=growth(m,"damage"),impact=growth(m,"force"),nerve=growth(m,"over"),reach=growth(m,"reach");
 return {socketScale:1+.26*muscle+.10*impact,tendrilWidth:1+.28*muscle,tendrilLength:1+.37*reach,
  spikes:mature(m,"piercing"),nerveCount:stage(m,"over")?1+Math.floor(levelOf(m,"over")/4):0,
  shell:growth(m,"piercing"),crystal:growth(m,"frost"),core:growth(m,"criticalcore"),receptors:growth(m,"crit"),
  resonance:growth(m,"resonance"),venom:growth(m,"venom"),vascular:growth(m,"vampire"),links:growth(m,"multi")};
}
// Same geometry for the defensive crown spikes in render and collision.
function crownRoots(p,body){
 const m=body.m;
 return Array.from({length:CROWN_NODES},(_,i)=>{const angle=i*TAU/CROWN_NODES,root=localWorld(p,Math.cos(angle)*m.length*.87*body.sx,Math.sin(angle)*m.width*.94*body.sy,body.a);return {id:i,angle:angle+body.a,...root};});
}
function nodeSpikes(root,r,a){
 if(!a.spikes)return [];
 return [-1,1].map(side=>{const at=(x,y)=>({x:root.x+r*(x*Math.cos(root.angle)-y*Math.sin(root.angle)),y:root.y+r*(x*Math.sin(root.angle)+y*Math.cos(root.angle))});
 return {root:root.id,side,base:at(.025,side*.155*a.socketScale),edge:at(.12,side*.20*a.socketScale),tip:at(.64,side*.23*a.socketScale)};});
}
export function crownContactSpikes(p,t=0,beat=0){
 const body=bodyTransform(p,beat,t),a=integratedAnatomy(body.m);
 return a.spikes?crownRoots(p,body).flatMap(root=>nodeSpikes(root,p.r,a)):[];
}
export function spikeTouches(spike,x,y,r){
 const a=spike.base,b=spike.tip,dx=b.x-a.x,dy=b.y-a.y,u=sat(((x-a.x)*dx+(y-a.y)*dy)/Math.max(1e-6,dx*dx+dy*dy));
 return Math.hypot(x-a.x-u*dx,y-a.y-u*dy)<=r;
}
const ARM_IDS=["scythe","whip","lance"],EMITTER_IDS=["arc","crown","prism","chorusfan","resonator","polyrhythm"],GLAND_IDS=["acid","broodshot","mortar","gravity","echobud"];
// Permanent anchor positions rotate only with the torso, never with aim.
export function weaponAnatomy(p,t=0,beat=0,aim=null,attackPlan=null){
 const q=weaponPose(p,t,beat),body=bodyTransform(p,beat,t),a=aim??p.aimFace??q.a,m=body.m,id=q.id,r=p.r;
 const family=ARM_IDS.includes(id)?"limb":EMITTER_IDS.includes(id)?"emitter":GLAND_IDS.includes(id)?"gland":"skeletal";
 const roots=crownRoots(p,body),anatomy=integratedAnatomy(m);
 const explicit=attackPlan!==null||aim!==null,plan=attackPlan??(aim!==null?crownAttackPlan(p,a):p.special?.active?crownAttackPlan(p,a,1):[]);
 const selected=new Map(plan.map(v=>[v.id,v])),tracking=p.visual?.crownAim??a;
 const maxLen=({scythe:1.23,whip:1.58,lance:1.32,needle:.94,rail:1.18,cryospike:1.08,arc:1.13,crown:.84,prism:1.04,chorusfan:.98,acid:.92,broodshot:.94,mortar:1.02,gravity:.93,echobud:.93})[id]||1;
 const parts=roots.map(root=>{
   const action=selected.get(root.id),state=p.visual?.crownStates?.[root.id],stored=nodeAnimation(state,id);
   // Explicit poses are used for immediate attack origins; normal rendering
   // reads independent node animation state, including outgoing tendrils.
   const live=action?{strength:1,hot:q.hot,swing:id==="scythe"?q.sweep*.70*q.side:id==="whip"?Math.sin(q.u*Math.PI)*.48*q.side:0,bladeSwing:id==="scythe"?q.sweep*.55*q.side:0,angle:action.angle,blend:1,active:true}:explicit?null:stored;
   const strength=live?.strength||0,blend=live?.blend||0,active=!!live?.active,hot=live?.hot||0;
   const angle=live?tracking+angleDiff(live.angle,tracking)*blend:tracking,delta=angleDiff(angle,root.angle),bias=Math.cos(delta),normal={x:Math.cos(root.angle),y:Math.sin(root.angle)},wob=.13*Math.sin(t*4+root.id*1.9+(p.wob||0));
   const idleLen=.32+.16*(bias+1)/2+.025*Math.sin(t*5+root.id);
   const len=r*maxLen*anatomy.tendrilLength*(idleLen+(1-idleLen)*strength);
   const recoil=["needle","rail","mortar","cryospike"].includes(id)?.13*hot:0;
   const localBend=clamp(delta+(live?.swing||0),-1.38,1.38)*(.39+.61*strength)+wob*(1-strength*.5);
   const bend=root.angle+localBend;
   const elbow={x:root.x+normal.x*len*.48,y:root.y+normal.y*len*.48};
   const tip={x:elbow.x+Math.cos(bend)*len*(.62-recoil),y:elbow.y+Math.sin(bend)*len*(.62-recoil)};
   const orientation=bend+angleDiff(angle,bend)*blend;
   return {root,tip,elbow,active,retracting:!active&&blend>0,primary:!!(active&&(action?.primary??state?.primary)),angle:action?.angle??(active?live.angle:bend),orientation,bladeSwing:live?.bladeSwing||0,hot,blend,strength,extension:idleLen+(1-idleLen)*strength,bend};
 });
 const primary=parts.find(q=>q.primary)||parts.reduce((best,q)=>Math.abs(angleDiff(a,q.root.angle))<Math.abs(angleDiff(a,best.root.angle))?q:best,parts[0]);
 return {q,family,parts,muzzle:{...primary.tip,angle:primary.angle},angle:a,body,anatomy};
}

export function weaponTip(p,t=0,beat=0,aim=null){return weaponAnatomy(p,t,beat,aim).muzzle;}
export function drawWeaponOrgan(c,p,t,beat=0,aiming=false,theme,outline=null){
 const rig=weaponAnatomy(p,t,beat),{q,family,parts,anatomy:bio}=rig,m=rig.body.m,r=p.r,id=q.id,h=p.visual?.hue??q.hue,accent=q.accent;
 const col=(hh,l,a)=>"hsla("+themedHue(hh,theme)+" "+(theme==="metal"?45:theme==="jazz"?49:theme==="alternative"?48:theme==="industrial"?32:66)+"% "+l+"% / "+a+")";
 const baseFill=(hh,l,a)=>outline?resonatorTissue(a):col(hh,l,a),baseStroke=(hh,l,a)=>outline?resonatorOutline(outline,a):col(hh,l,a);
 const oval=(x,y,rx,ry,a,hh,alpha=.6,base=false)=>{const fill=base?baseFill:col,stroke=base?baseStroke:col;c.save();c.translate(x,y);c.rotate(a);const g=c.createRadialGradient(-rx*.2,-ry*.2,0,0,0,Math.max(rx,ry));g.addColorStop(0,fill(hh,73,.48*alpha));g.addColorStop(.6,fill(hh,37,.65*alpha));g.addColorStop(1,fill(hh,26,.5*alpha));c.beginPath();c.ellipse(0,0,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);c.fillStyle=g;c.fill();c.strokeStyle=stroke(hh,77,.65*alpha);c.lineWidth=Math.max(.6,r*.033);c.stroke();c.restore();};
 const tube=(root,elbow,tip,width,endWidth,hue,alpha)=>{const d=unit(elbow.x-root.x,elbow.y-root.y),e=unit(tip.x-elbow.x,tip.y-elbow.y),n={x:-d.y,y:d.x},nn={x:-e.y,y:e.x};c.beginPath();c.moveTo(root.x+n.x*width,root.y+n.y*width);c.quadraticCurveTo(elbow.x+nn.x*width,elbow.y+nn.y*width,tip.x+nn.x*endWidth,tip.y+nn.y*endWidth);c.lineTo(tip.x-nn.x*endWidth,tip.y-nn.y*endWidth);c.quadraticCurveTo(elbow.x-nn.x*width,elbow.y-nn.y*width,root.x-n.x*width,root.y-n.y*width);c.closePath();c.fillStyle=baseFill(hue,45,.28*alpha);c.fill();c.strokeStyle=baseStroke(hue,78,.51*alpha);c.lineWidth=r*.035;c.stroke();c.beginPath();c.moveTo(root.x,root.y);c.quadraticCurveTo(elbow.x,elbow.y,tip.x,tip.y);c.strokeStyle=baseStroke(accent,80,.4*alpha);c.lineWidth=r*.025;c.stroke();};
 const blade=(x,y,a,l,w,hh)=>{c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(-l*.18,-w);c.quadraticCurveTo(l*.48,-w*1.65,l,0);c.quadraticCurveTo(l*.34,w*.8,-l*.18,w);c.closePath();c.fillStyle=col(hh,53,.35);c.fill();c.strokeStyle=col(hh,82,.70);c.lineWidth=r*.038;c.stroke();c.restore();};
 c.save();c.globalCompositeOperation="source-over";c.lineCap="round";c.lineJoin="round";c.globalAlpha=p.iframes>0?.72:1;
 const signal=p.bioSignals||{},off=signal.off||0,kick=beat||0;
 // Connections run behind the sockets, never over the weapon tips.
 if(bio.links||bio.vascular||bio.nerveCount||bio.venom){
  const paths=[["links",bio.links,.83,h],["vascular",bio.vascular,.53,344],["venom",bio.venom,.69,106],["nerve",bio.nerveCount,.92,200]];
  for(const [kind,value,fraction,hh] of paths){if(!value)continue;c.beginPath();for(let i=0;i<=parts.length;i++){const a=parts[i%parts.length].root,x=p.x+(a.x-p.x)*fraction,y=p.y+(a.y-p.y)*fraction;if(i===0)c.moveTo(x,y);else c.lineTo(x,y);}c.closePath();c.strokeStyle=col(hh,72,.23+.12*Math.min(1,value)+(kind==="nerve"?off*.19:kind==="vascular"?(signal.hit||0)*.18:0));c.lineWidth=r*(.018+.012*Math.min(1,value));c.stroke();}
 }
 for(const part of parts){
  const {root,elbow,tip,strength,blend,hot}=part,alpha=.47+.18*blend+.35*strength,angle=part.orientation,k=r*(.52+.48*strength),z=id;
  const dot=(x,y,rx,ry,a=angle,hh=accent)=>oval(x,y,rx,ry,a,hh,alpha);
  const mark=(x,y,hh=accent,rr=k*.12)=>{c.beginPath();c.arc(x,y,rr,0,TAU);c.strokeStyle=col(hh,82,.54*alpha);c.lineWidth=r*.023;c.stroke();};
  const along=u=>({x:(1-u)**2*root.x+2*(1-u)*u*elbow.x+u*u*tip.x,y:(1-u)**2*root.y+2*(1-u)*u*elbow.y+u*u*tip.y});
  const offsetPoint=(p,dx,dy)=>({x:p.x+Math.cos(angle)*dx-Math.sin(angle)*dy,y:p.y+Math.sin(angle)*dx+Math.cos(angle)*dy});
  const line=(a,b,hh=accent,w=.028)=>{c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=col(hh,80,.60*alpha);c.lineWidth=r*w;c.stroke();};
  // All fifteen share exactly the same nine root sockets.
  // A single compound socket: base muscle, paired flanks, outer rim,
  // inner nerve/receptor slots. All nine get exactly the same modifications.
  const ns=r*bio.socketScale,at=(x,y)=>({x:root.x+Math.cos(root.angle)*ns*x-Math.sin(root.angle)*ns*y,y:root.y+Math.sin(root.angle)*ns*x+Math.cos(root.angle)*ns*y});
  const nodeLine=(pts,hh,a=.55,w=.027)=>{c.beginPath();c.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)c.lineTo(pts[i].x,pts[i].y);c.strokeStyle=col(hh,77,a);c.lineWidth=r*w;c.stroke();};
  const rootPulse=1+.09*kick*growth(m,"beatfiber")+.05*strength*growth(m,"force");
  oval(root.x,root.y,ns*.12*rootPulse,ns*.115,root.angle,h,.9,true);
  if(bio.core){const a=at(-.065,0);c.save();c.translate(a.x,a.y);c.rotate(root.angle);const x=ns*(.05+.025*bio.core);c.beginPath();c.moveTo(-x,0);c.lineTo(0,-x*.8);c.lineTo(x,0);c.lineTo(0,x*.8);c.closePath();c.fillStyle=col(43,65,.29);c.fill();c.strokeStyle=col(43,83,.52+(signal.down||0)*.13);c.lineWidth=r*.018;c.stroke();c.restore();}
  for(const side of [-1,1]){
   if(bio.shell||bio.crystal){const a=at(-.11,side*.08),b=at(-.06,side*(.13+.025*bio.shell)),d=at(.075,side*.13),e=at(.11,side*.075);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(d.x,d.y);c.lineTo(e.x,e.y);c.closePath();c.fillStyle=col(bio.crystal?205:h,51,.20+.10*bio.shell);c.fill();c.strokeStyle=col(bio.crystal?205:h,83,.34+.11*bio.crystal);c.lineWidth=r*.025;c.stroke();if(mature(m,"frost"))nodeLine([b,at(-.02,side*.17),d],205,.55,.018);}
   if(bio.venom){const a=at(-.16,side*.085);oval(a.x,a.y,ns*(.036+.025*bio.venom),ns*.045,root.angle,105,.72);nodeLine([a,at(-.08,side*.035),at(.04,side*.02)],105,.42,.018);}
   if(bio.receptors||stage(m,"downcrit")){const a=at(.045,side*.112);oval(a.x,a.y,ns*(.024+.018*bio.receptors),ns*.035,root.angle,45,.64+.25*(signal.down||0));if(mature(m,"crit")){const b=at(.075,side*.145);nodeLine([a,b,at(.04,side*.16)],45,.58,.018);}}
   if(bio.nerveCount||stage(m,"offbeat")){const n=Math.max(1,bio.nerveCount),power=Math.max(growth(m,"over"),growth(m,"offbeat"));for(let i=0;i<n;i++){const a=at(-.16+i*.06,side*.055),b=at(-.17+i*.07,side*(.125+.018*power)),d=at(-.12+i*.07,side*.17);nodeLine([a,b,d],198,.36+off*.24,.017);if(mature(m,"offbeat"))nodeLine([b,at(-.10+i*.07,side*.115)],195,.34+off*.18,.014);}}
   if(bio.resonance||stage(m,"harmonicreach")){const size=.10+.055*Math.max(bio.resonance,growth(m,"harmonicreach"))+.025*off;const a=at(-.02,side*.11);c.beginPath();c.ellipse(a.x,a.y,ns*size,ns*.045,root.angle,0,TAU);c.strokeStyle=col(275,78,.28+.19*hot+.17*off);c.lineWidth=r*.018;c.stroke();if(mature(m,"resonance")||mature(m,"harmonicreach")){const b=at(-.05,side*.14);c.beginPath();c.ellipse(b.x,b.y,ns*size*.82,ns*.034,root.angle,0,TAU);c.strokeStyle=col(275,80,.3+.15*off);c.stroke();}}
   if(bio.vascular){const a=at(-.19,side*.06);nodeLine([a,at(-.13,side*.035),at(-.035,side*.025)],344,.29+(signal.hit||0)*.24,.019+.009*bio.vascular);}
  }
  if(growth(m,"damage")||growth(m,"force")){const n=1+Math.floor(Math.max(levelOf(m,"damage"),levelOf(m,"force"))/4);for(let j=0;j<n;j++){const x=-.10+j*.048;nodeLine([at(x,-.09),at(x-.028,0),at(x,.09)],h,.33+.12*strength,.024);}}
  for(const s of nodeSpikes(root,r,bio)){c.beginPath();c.moveTo(s.base.x,s.base.y);c.quadraticCurveTo(s.edge.x,s.edge.y,s.tip.x,s.tip.y);c.lineTo(s.base.x,s.base.y);c.closePath();c.fillStyle=col(h,65,.26);c.fill();c.strokeStyle=col((h+25)%360,84,.70);c.lineWidth=r*.032;c.stroke();}
  const width=({scythe:.105,whip:.083,lance:.11,needle:.075,rail:.15,cryospike:.095,arc:.065,crown:.095,prism:.11,chorusfan:.10,acid:.125,broodshot:.13,mortar:.16,gravity:.14,echobud:.12})[id]||.1;
  tube(root,elbow,tip,r*width*(.76+.24*strength)*bio.tendrilWidth,r*width*.45*bio.tendrilWidth,h,alpha);
  if(theme==="metal"){for(let j=1;j<=3;j++){const u=.13+j*.16,a=along(u),b=along(u+.065),d=unit(b.x-a.x,b.y-a.y),w=r*width*bio.tendrilWidth*.75;c.beginPath();c.moveTo(a.x-d.y*w,a.y+d.x*w);c.lineTo(b.x,b.y);c.lineTo(a.x+d.y*w,a.y-d.x*w);c.strokeStyle=col(h,78,.34*alpha);c.lineWidth=r*.022;c.stroke();}}
  if(theme==="jazz"){for(let j=1;j<=3;j++){const u=.16+j*.17,a=along(u),d=along(u+.08),angle=Math.atan2(d.y-a.y,d.x-a.x);c.beginPath();c.ellipse(a.x,a.y,r*width*.45,r*width*bio.tendrilWidth*.92,angle,0,TAU);c.strokeStyle=col(43,85,.45*alpha);c.lineWidth=r*.017;c.stroke();}}
  if(theme==="alternative"){const a=along(.18),d=along(.72),e=along(.44),ang=Math.atan2(d.y-a.y,d.x-a.x),w=r*width*.95;c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo(e.x-Math.sin(ang)*w,e.y+Math.cos(ang)*w,d.x,d.y);c.quadraticCurveTo(e.x+Math.sin(ang)*w,e.y-Math.cos(ang)*w,a.x,a.y);c.fillStyle=col(accent,69,.20*alpha);c.fill();c.strokeStyle=col(h,82,.37*alpha);c.lineWidth=r*.015;c.stroke();}
  if(theme==="industrial"){for(let j=1;j<=4;j++){const a=along(.11+j*.15),d=along(.18+j*.15),ang=Math.atan2(d.y-a.y,d.x-a.x),w=r*width*bio.tendrilWidth*.88;c.save();c.translate(a.x,a.y);c.rotate(ang);c.fillStyle=col(h,32,.62*alpha);c.fillRect(-w*.34,-w,w*.68,2*w);c.strokeStyle=col(h,82,.54*alpha);c.lineWidth=r*.017;c.strokeRect(-w*.34,-w,w*.68,2*w);c.fillStyle="rgba(255,191,80,"+(.32+.35*beat)*alpha+")";c.fillRect(-w*.11,-w*.65,w*.22,1.3*w);c.restore();}}
  // Super musculature and synapses may extend onto the shaft, never the tip.
  if(mature(m,"damage")){for(let j=1;j<=3;j++){const u=.13+j*.13,p0=along(u),p1=along(u+.04),dir=unit(p1.x-p0.x,p1.y-p0.y),ww=r*width*bio.tendrilWidth*.84;nodeLine([{x:p0.x-dir.y*ww,y:p0.y+dir.x*ww},p1,{x:p0.x+dir.y*ww,y:p0.y-dir.x*ww}],h,.46,.028);}}
  if(mature(m,"over")){const points=[along(.07),along(.24),along(.42),along(.67)];nodeLine(points,198,.42+.25*hot+.12*off,.018);const u=(t*3+root.id/9)%1,p0=along(.08+u*.58);dot(p0.x,p0.y,r*.025,r*.025,angle,198);}
  if(z==="scythe"){ // One crescent blade on each participating tendril.
   c.save();c.translate(tip.x,tip.y);c.rotate(angle+part.bladeSwing);c.beginPath();c.moveTo(-k*.26,-k*.10);c.quadraticCurveTo(k*.30,-k*.46,k*.47,k*.04);c.quadraticCurveTo(k*.13,-k*.17,-k*.12,k*.13);c.closePath();c.fillStyle=col(accent,57,.45*alpha);c.fill();c.strokeStyle=col(accent,83,.72*alpha);c.lineWidth=r*.032;c.stroke();c.restore();
  }else if(z==="whip"){for(let j=1;j<=5;j++){const p=along(j/5);dot(p.x,p.y,k*.075*(1-j*.1),k*.087*(1-j*.1),part.bend);} }
  else if(z==="lance"){blade(tip.x-Math.cos(angle)*k*.26,tip.y-Math.sin(angle)*k*.26,angle,k*.32,k*.09,accent);}
  else if(z==="needle"){for(let j=-1;j<=1;j++){const p=offsetPoint(tip,-k*.13,j*k*.095);blade(p.x,p.y,angle,k*.18,k*.035,accent);}}
  else if(z==="rail"){for(const side of [-1,1]){const p=offsetPoint(tip,-k*.22,side*k*.12);blade(p.x,p.y,angle,k*.29,k*.08,accent);line(p,tip,h,.035);}dot(tip.x,tip.y,k*.075,k*.08);}
  else if(z==="cryospike"){blade(tip.x-Math.cos(angle)*k*.18,tip.y-Math.sin(angle)*k*.18,angle,k*.27,k*.095,accent);for(const side of [-1,1]){const p=offsetPoint(tip,-k*.19,side*k*.10);blade(p.x,p.y,angle+side*.45,k*.17,k*.055,h);}}
  else if(z==="arc"){for(const side of [-1,1]){const p=offsetPoint(tip,-k*.12,side*k*.15),e=offsetPoint(tip,k*.12,side*k*.20);line(along(.68),p);line(p,e);dot(e.x,e.y,k*.045,k*.045); }dot(tip.x,tip.y,k*.075,k*.075);}
  else if(z==="crown"){dot(tip.x,tip.y,k*.11,k*.11);mark(tip.x,tip.y,accent,k*.20);mark(tip.x,tip.y,h,k*.145);}
  else if(z==="prism"){const p=offsetPoint(tip,-k*.14,0);blade(p.x,p.y,angle,k*.23,k*.12,accent);const p2=offsetPoint(tip,-k*.13,0);line(p2,tip,h,.018);}
  else if(z==="chorusfan"){for(let j=-1;j<=1;j++){const p=offsetPoint(tip,-k*.09,j*k*.105);dot(p.x,p.y,k*.15,k*.06,angle+j*.28,j===0?accent:h);}}
  else if(z==="acid"){const s=1-.29*hot*strength,p=along(.60);dot(p.x,p.y,k*.20*s,k*.15*s,part.bend,h);dot(tip.x,tip.y,k*.10,k*.13);mark(tip.x,tip.y,h,k*.07);}
  else if(z==="broodshot"){for(let j=0;j<3;j++){const p=along(.43+j*.22);dot(p.x,p.y,k*.10,k*.13,part.bend,j%2?h:accent);}dot(tip.x,tip.y,k*.095,k*.105);}
  else if(z==="mortar"){const p=along(.68);dot(p.x,p.y,k*.25*(1+.15*q.charge*strength),k*.17,part.bend,h);dot(tip.x,tip.y,k*.12,k*.14);mark(tip.x,tip.y,h,k*.085);}
  else if(z==="gravity"){dot(tip.x,tip.y,k*.16,k*.16);mark(tip.x,tip.y,accent,k*.18);c.beginPath();c.arc(tip.x,tip.y,k*.095,0,TAU);c.fillStyle=col(h,7,.85*alpha);c.fill();}
  else if(z==="resonator"){oval(tip.x,tip.y,k*.14,k*.13,angle,h,alpha,true);c.beginPath();c.arc(tip.x,tip.y,k*.19,0,TAU);c.strokeStyle=baseStroke(h,82,.54*alpha);c.lineWidth=r*.023;c.stroke();}
  else if(z==="echobud"){for(let j=0;j<4;j++){const a=angle+j*TAU/4,p={x:tip.x+Math.cos(a)*k*.10,y:tip.y+Math.sin(a)*k*.10};dot(p.x,p.y,k*.11,k*.075,a,j%2?h:accent);}dot(tip.x,tip.y,k*.07,k*.07);}
 }
 c.restore();
}
export function drawWeaponSweep(c,s,theme){
 const u=sat(1-s.t/s.max),side=s.dir||1,span=s.arc||1.25,head=s.a+side*(-span+2*span*ease(u)),tail=s.a+side*(-span+2*span*ease(Math.max(0,u-.30))),fade=1-u;
 if(Math.abs(head-tail)<.001||fade<=0)return;
 c.save();c.lineCap="round";c.globalCompositeOperation="source-over";
 for(const [radius,width,alpha] of [[s.r*.96,8,.055],[s.r,3,.29],[s.r*.99,1,.38]]){
   c.beginPath();c.arc(s.x,s.y,radius,Math.min(tail,head),Math.max(tail,head));c.lineWidth=width;c.strokeStyle="hsla("+themedHue(s.hue,theme)+" 76% 70% / "+alpha*fade+")";c.stroke();
 }c.restore();
}

// Player morphology is a separate renderer: the old NPC renderer remains unchanged.
export function drawEvolvedOrganism(c,p,t,beat=0,theme,outline=null){
 const r=p.r,b=bodyTransform(p,beat,t),m=b.m,rig=p.bodyRig||resetBodyRig(p),hue=Math.round(p.visual?.hue??(WEAPON_PALETTES[p.weaponId]||WEAPON_PALETTES.scythe)[0]);
 const color=(hh,l,a)=>"hsla("+themedHue(hh,theme)+" "+(theme==="metal"?42:theme==="jazz"?51:theme==="alternative"?45:theme==="industrial"?30:68)+"% "+l+"% / "+a+")";
 const line=(pts,hh,a=.5,w=.033)=>{c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=color(hh,78,a);c.lineWidth=w;c.stroke();};
 const baseFill=(hh,l,a)=>outline?resonatorTissue(a):color(hh,l,a),baseStroke=(hh,l,a)=>outline?resonatorOutline(outline,a):color(hh,l,a);
 const cell=(x,y,rx,ry,a=0,hh=hue,alpha=1,base=false)=>{const fill=base?baseFill:color,stroke=base?baseStroke:color;c.save();c.translate(x,y);c.rotate(a);rx=Math.max(.015,rx);ry=Math.max(.015,ry);const gr=c.createRadialGradient(-rx*.25,-ry*.25,0,0,0,Math.max(rx,ry));gr.addColorStop(0,fill(hh,79,.42*alpha));gr.addColorStop(.55,fill(hh,43,.36*alpha));gr.addColorStop(1,fill(hh,29,.25*alpha));c.beginPath();c.ellipse(0,0,rx,ry,0,0,TAU);c.fillStyle=gr;c.fill();c.strokeStyle=stroke(hh,82,.48*alpha);c.lineWidth=.027;c.stroke();c.restore();};
 c.save();c.globalCompositeOperation="source-over";c.globalAlpha=p.iframes>0?.72:1;
 // Tail has independent world-space inertia. Segments overlap into continuous tissue.
 const nodes=rig.nodes;
 for(let i=nodes.length-1;i>=0;i--){const q=nodes[i],prev=nodes[i-1]||localWorld(p,-.69,0,rig.angle),qx=q.drawX??q.x,qy=q.drawY??q.y,px=prev.drawX??prev.x,py=prev.drawY??prev.y,a=Math.atan2(py-qy,px-qx),u=(i+1)/nodes.length,sz=.48*(1-u*.78)+.055;
  c.save();c.translate(qx,qy);c.rotate(a);c.scale(r,r);cell(0,0,m.spacing*.64,sz,0,hue,.89,true);if(p.apexSkin){for(const side of [-1,1]){
   const span=sz+.25*(1-u)+.12,tip=-m.spacing*.68;
   c.beginPath();c.moveTo(m.spacing*.36,side*sz*.22);c.quadraticCurveTo(-m.spacing*.08,side*span,tip,side*(sz*.54+.09));c.quadraticCurveTo(-m.spacing*.18,side*sz*.36,m.spacing*.36,side*sz*.22);c.closePath();c.fillStyle=color(hue+42+i*8,58,.30);c.fill();c.strokeStyle=color(hue+85+i*8,85,.49);c.lineWidth=.025;c.stroke();
   line([[m.spacing*.28,side*sz*.30],[0,side*sz*.70],[tip,side*(sz*.54+.09)]],hue+90+i*6,.49,.023);
  }cell(0,0,m.spacing*.44,sz*.66,0,hue+28+i*6,.78);}
  if(theme==="jazz"){for(const side of [-1,1]){c.beginPath();c.moveTo(.13,side*sz*.32);c.quadraticCurveTo(-.13,side*(sz+.12*(1-u)),-.34,side*sz*.43);c.quadraticCurveTo(-.13,side*sz*.65,.13,side*sz*.32);c.strokeStyle=color(43,85,.39);c.lineWidth=.018;c.stroke();}}
  if(theme==="alternative"){for(const side of [-1,1]){c.beginPath();c.moveTo(.10,side*sz*.30);c.quadraticCurveTo(-.15,side*(sz+.15*(1-u)),-.38,side*sz*.48);c.quadraticCurveTo(-.12,side*sz*.65,.10,side*sz*.30);c.fillStyle=color(hue,64,.19);c.fill();c.strokeStyle=color(hue,82,.33);c.lineWidth=.018;c.stroke();}}
  if(theme==="industrial"){c.strokeStyle=color(hue,78,.46);c.lineWidth=.026;c.strokeRect(-m.spacing*.23,-sz*.60,m.spacing*.46,sz*1.2);c.fillStyle="rgba(247,181,65,"+(.26+.28*beat)+")";c.fillRect(-.04,-sz*.34,.08,sz*.68);}
  if(m.forms.serpentine||m.fin){for(const side of [-1,1]){const l=.18+Math.min(.46,m.fin*.3+m.forms.serpentine*.035)*(1-u*.5);c.beginPath();c.moveTo(.15,side*sz*.60);c.quadraticCurveTo(-.15,side*(sz+l),-.39,side*sz*.44);c.closePath();c.fillStyle=color(hue,62,.22);c.fill();c.strokeStyle=color(hue,81,.40);c.lineWidth=.025;c.stroke();}}
  if(m.armor&&i<Math.min(nodes.length,m.armor*2)){cell(.03,0,m.spacing*.49,sz*1.12,0,(hue+25)%360,.70);}
  if(m.colony&&i<m.colony*2)for(const side of [-1,1])cell(-.06,side*sz*.55,.13,.105,0,(hue+55)%360,.64);
  // Repeated paired structures follow each actual articulated segment.
  for(const side of [-1,1]){
   if(growth(m,"motionfiber")){const f=growth(m,"motionfiber"),n=1+Math.floor(levelOf(m,"motionfiber")/4);for(let j=0;j<n;j++){const x=.20-j*.12,y=side*sz*.44;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-.11,side*sz*(.80+.06*Math.sin(t*7+i)),x-.23,y);c.strokeStyle=color(hue,78,.29+.16*f);c.lineWidth=.025+.015*f;c.stroke();}}
   if(growth(m,"gills")&&i<2+Math.floor(levelOf(m,"gills")/2)){c.beginPath();c.moveTo(.10,side*sz*.57);c.quadraticCurveTo(-.04,side*(sz+.09*growth(m,"gills")),-.14,side*sz*.57);c.strokeStyle=color(178,76,.47);c.lineWidth=.027;c.stroke();}
   if(growth(m,"adhesion")&&i%2===0){c.beginPath();c.ellipse(-.05,side*sz*.54,.06+.025*growth(m,"adhesion"),.036,0,0,TAU);c.strokeStyle=color(hue,78,.43);c.lineWidth=.022;c.stroke();}
   if(growth(m,"nutrition")||growth(m,"regen"))line([[.18,side*sz*.20],[0,side*sz*.35],[-.20,side*sz*.18]],growth(m,"regen")>growth(m,"nutrition")?345:82,.30+.10*(p.bioSignals?.dna||0),.021);
  }
  c.restore();
 }
 c.translate(p.x,p.y);c.rotate(b.a);const recoil=Math.max(0,1-(p.visual?.age??1)/Math.max(.06,p.visual?.duration||.24));
 c.scale(r*b.sx*(1-.045*recoil),r*b.sy*(1+.035*recoil));
 const width=m.width,len=m.length;
 if(m.radial){const n=5+m.radial*2;for(let i=0;i<n;i++){const a=i*TAU/n,rr=.63+m.radial*.025,xx=Math.cos(a)*len*rr,yy=Math.sin(a)*width*rr,sz=.18+Math.min(.24,m.radial*.035);cell(xx,yy,sz*(1+beat*.15),sz*.74,a,(hue+32)%360,.85);}}
 cell(0,0,len,width,0,hue,1,true);
 if(p.apexSkin&&p.weaponId==="cornu"){
  // Layered biological crown leaves all horn roots untouched.
  for(const side of [-1,1]){
   for(let j=0;j<3;j++){
    const x=len*(.64-j*.32),y=side*width*(.40+j*.10),tip=x-.45,span=width*(1.06+j*.11);
    c.beginPath();c.moveTo(x+.19,y*.65);c.bezierCurveTo(x+.21,side*span,x-.17,side*(span+.10),tip,side*(span-.06));c.quadraticCurveTo(x-.15,y,x+.19,y*.65);c.closePath();c.fillStyle=color(hue+38+j*23,49,.38);c.fill();c.strokeStyle=color(hue+72+j*18,87,.52);c.lineWidth=.033;c.stroke();
    line([[x+.09,y*.86],[x-.10,side*span*.80],[tip,side*(span-.06)]],hue+95+j*14,.56,.025);
   }
   for(let i=0;i<5;i++){const x=len*(-.62+i*.29),y=side*width*.48;cell(x,y,.17,.10,side*.50,hue+52+i*16,.90);line([[x-.13,y],[x,y+side*.11],[x+.13,y]],hue+105+i*11,.57,.024);}
  }
  cell(len*.40,0,.31,.19,0,hue+55,.94);cell(len*.42,0,.14,.10,0,hue+110,.86);
 }
 if(m.armor){const n=2+m.armor*2;for(let i=0;i<n;i++){const a=(i+.5)*TAU/n,x=Math.cos(a)*len*.75,y=Math.sin(a)*width*.79;cell(x,y,.20+Math.min(.11,m.armor*.013),.14+Math.min(.11,m.armor*.012),a+Math.PI/2,(hue+20)%360,1);line([[x,y],[x+Math.cos(a)*.16,y+Math.sin(a)*.16]],(hue+20)%360,.58);}}
 if(m.colony){for(let i=0;i<m.colony*2;i++){const a=(i%2?1:-1)*(Math.PI*.55+Math.floor(i/2)*.19);cell(Math.cos(a)*len*.87,Math.sin(a)*width*.91,.23+Math.min(.10,i*.02),.20,0,(hue+60)%360,.9);}}
 if(m.predator){const n=Math.min(8,m.predator+1);for(const side of [-1,1])for(let i=0;i<n;i++){const x=len*.53+i*.06,y=side*(.12+i*.048);line([[x,y],[x+.24+m.predator*.014,y+side*.06],[x+.15,y+side*.12]],(hue+35)%360,.68,.048);}}
 const pulse=1+.10*Math.sin(t*4)+beat*.14;cell(-.12,0,.24*pulse,.25*pulse,0,hue,.95,true);
 for(const side of [-1,1])line([[-.70,0],[-.30,side*.30],[.27,side*.32],[.60,side*.17]],hue,.40,.026);
 // Integrated internal and surface systems. Bilateral appendages follow the
 // spine; each shared system has bounded dimensions and a single geometry.
 const sig=p.bioSignals||{},off=sig.off||0,down=sig.down||0,back=sig.back||0,heal=sig.heal||0,hit=sig.hit||0,dna=sig.dna||0,choir=sig.choir||0;
 const G=id=>growth(m,id),S=id=>mature(m,id),L=id=>levelOf(m,id);
 const stroke=(hh,alpha,w)=>{c.strokeStyle=color(hh,78,alpha);c.lineWidth=w;c.stroke();};
 const tissue=(hh,a)=>{c.fillStyle=color(hh,49,a);c.fill();};
 const curve=(x,y,x1,y1,x2,y2,hh,a,w)=>{c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x1,y1,x2,y2);stroke(hh,a,w);};
 // A single outer membrane, not separate shields for each defense.
 const defense=Math.max(G("membrane"),G("recovery"),G("kickguard")),veil=G("ghost");
 if(defense){const ex=.025+.055*defense+.015*beat*G("kickguard");c.beginPath();c.ellipse(0,0,len+ex,width+ex,0,0,TAU);stroke(hue,.33+.15*defense+.12*beat*G("kickguard")+.14*hit,.027+.023*defense);
  if(S("membrane")){const n=16;c.beginPath();for(let j=0;j<=n;j++){const a=j*TAU/n,x=(len+.095)*Math.cos(a),y=(width+.095)*Math.sin(a);if(j===0)c.moveTo(x,y);else c.lineTo(x,y);}c.closePath();stroke((hue+20)%360,.56,.028);}
  if(G("recovery")){c.beginPath();c.ellipse(0,0,len+ex+.035,width+ex+.035,0,0,TAU);stroke(hue,.17+.20*hit+.07*G("recovery"),S("recovery")?.027:.015);}
 }
 if(veil){const ex=.08+.045*veil;for(const side of [-1,1]){c.beginPath();c.moveTo(len*.70,side*width*.60);c.bezierCurveTo(len*.05,side*(width+ex+.04*Math.sin(t*2)),-len*.63,side*(width+ex),-len*.95,side*.34);c.quadraticCurveTo(-len*.40,side*(width*.86),len*.70,side*width*.60);c.closePath();tissue((hue+18)%360,.09+.04*veil);stroke(hue,.24+.12*(sig.phase||0),.018);if(S("ghost"))curve(len*.4,side*width*.78,-len*.2,side*(width+ex*.6),-len*.85,side*.43,hue,.26,.017);}}
 // Heart, blood choir, regeneration, backbeat and vampirism share circulation.
 const cardiac=Math.max(G("heart"),G("backbeatheal"),G("vampire"),G("choir"),G("regen"),G("renewal"));
 if(cardiac){const hx=-.12,hy=0,hs=.20+.11*G("heart")+.035*back*G("backbeatheal"),hp=1+.09*Math.sin(t*5)+.10*back*G("backbeatheal");c.save();c.translate(hx,hy);c.scale(hp,hp);
  c.beginPath();c.moveTo(-hs*.85,0);c.bezierCurveTo(-hs*1.35,-hs*.85,hs*.45,-hs*1.22,hs*.85,-hs*.42);c.quadraticCurveTo(hs*1.45,0,hs*.85,hs*.42);c.bezierCurveTo(hs*.45,hs*1.22,-hs*1.35,hs*.85,-hs*.85,0);c.closePath();tissue(345,.27+.08*choir);stroke(345,.65,.027);
  if(S("heart")||G("backbeatheal"))for(const side of [-1,1])curve(-hs*.68,0,0,side*hs*.75,hs*.80,side*hs*.25,345,.54+.18*back,.028);
  if(S("heart"))curve(-hs*.65,0,0,-hs*.18,hs*.85,0,345,.58,.023);c.restore();
  const n=Math.min(4,1+Math.floor((L("heart")+L("vampire")+L("choir")+L("regen")+L("renewal"))/12));
  for(const side of [-1,1])for(let j=0;j<n;j++){const x=-.68+j*.40,yy=side*width*(.54+.07*(j%2));curve(hx,side*.08,x*.65,side*.20,x,yy,345,.38+.12*hit+.15*choir+.08*heal,.019+.012*cardiac);if(S("vampire")||S("regen")||S("renewal"))curve(x,yy,x+.06,yy-side*.13,x+.16,yy-side*.035,345,.36+.16*heal,.015);}
 }
 // Metabolic coils and nutrient paths run aft of the heart.
 const digestive=Math.max(G("gut"),G("nutrition"),G("melodyyield"));
 if(digestive){const n=1+Math.floor(L("gut")/3)+(S("gut")?1:0),x0=-len*.36,x1=-len*.78,yy=.08+.055*G("gut");c.beginPath();c.moveTo(x0,0);for(let j=0;j<n;j++){const x=x0+(x1-x0)*(j+1)/n;c.quadraticCurveTo(x0+(x1-x0)*(j+.5)/n,(j%2?1:-1)*yy,x,0);}stroke(82,.45+.19*dna,.048+.019*G("gut"));
  if(G("nutrition")||G("melodyyield"))for(const side of [-1,1]){const n=1+Math.floor(Math.max(L("nutrition"),L("melodyyield"))/4);for(let j=0;j<n;j++){const x=-.57+j*.32;curve(x0,0,x,side*.20,x+.08,side*width*.65,82,.30+.32*dna,.018+.007*G("nutrition"));if(S("nutrition")||S("melodyyield"))curve(x,side*.24,x+.15,side*.26,x+.20,side*.40,82,.31+.25*dna,.016);}}
 }
 // Mouth stays centrally aligned at the front, and does not replace a socket.
 if(G("maw")){const x=len*.65,sy=.16+.14*G("maw"),sx=.12+.055*G("maw");c.beginPath();c.ellipse(x,0,sx,sy,0,0,TAU);c.fillStyle=color(hue,12,.55);c.fill();stroke(hue,.63,.032);const n=2+Math.floor(L("maw")/4)+(S("maw")?2:0);for(const side of [-1,1])for(let j=0;j<n;j++){const a=(j+.5)*Math.PI/n,x0=x+Math.cos(a)*sx,y0=side*Math.sin(a)*sy;line([[x0,y0],[x0-.025,y0-side*.04]],hue,.65,.025);}}
 // Symmetric sensory feelers and chemoreceptors occupy the anterior flank,
 // tucked behind the crown rather than competing with weapon tips.
 const sense=Math.max(G("sonar"),G("scent"));
 if(sense)for(const side of [-1,1]){
  const n=1+Math.floor(L("sonar")/4)+(S("sonar")?1:0);
  if(G("sonar"))for(let i=0;i<n;i++){const x=len*(.26-i*.11),y=side*width*.70,xx=x-.12-.035*i,yy=side*(width+.10+.14*G("sonar"));curve(x,y,x+.05,side*(width+.06),xx,yy,190,.42+.11*G("sonar"),.023);if(S("sonar"))curve(xx,yy,xx-.05,yy+side*.04,xx-.09,yy,190,.48,.018);}
  if(G("scent"))for(let i=0;i<2+Math.floor(L("scent")/3);i++){const x=len*.32-i*.085,y=side*width*.76;curve(x,y,x-.04,y+side*.05,x-.09,y+side*(.06+.035*G("scent")),hue,.49,.019);if(S("scent"))curve(x-.03,y+side*.03,x+.02,y+side*.075,x-.04,y+side*.10,hue,.40,.015);}
 }
 // Ribbed pectoral fins: the membrane grows as one surface, while ribs
 // increase gradually. Kinetic cells reinforce the spine rather than add fins.
 if(G("fins"))for(const side of [-1,1]){const f=G("fins"),outer=width+.18+.36*f,wave=.035*Math.sin(t*5)+.055*(rig.turn||0);c.beginPath();c.moveTo(-len*.12,side*width*.66);c.bezierCurveTo(-len*.18,side*(outer+wave),-len*.67,side*(outer+.05),-len*(.92+.18*f),side*width*.54);c.quadraticCurveTo(-len*.45,side*width*.54,-len*.12,side*width*.66);c.closePath();tissue(hue,.16+.06*f);stroke(hue,.48,.025);
  const n=2+Math.floor(L("fins")/3)+(S("fins")?1:0);for(let j=0;j<n;j++){const u=j/n;curve(-len*(.15+.52*u),side*width*.64,-len*(.30+.53*u),side*(width+.14*f),-len*(.34+.64*u),side*(outer-.18*u),hue,.36,.017);}
 }
 // Body side gills/pads share the posterior flank, never the head opening.
 for(const side of [-1,1]){
  if(G("gills"))for(let j=0;j<1+Math.floor(L("gills")/3)+(S("gills")?1:0);j++){const x=-len*.30-j*.12,y=side*width*.66;curve(x+.065,y-side*.04,x-.025,y+side*(.08+.045*G("gills")),x-.055,y-side*.015,178,.50,.025+.008*G("gills"));}
  if(G("adhesion"))for(let j=0;j<1+Math.floor(L("adhesion")/4);j++){const x=-len*.28-j*.18,y=side*width*.48;c.beginPath();c.ellipse(x,y,.055+.026*G("adhesion"),.035+.021*G("adhesion"),0,0,TAU);stroke(hue,.55,.025);if(S("adhesion"))curve(x-.045,y,x,y+side*.037,x+.045,y,hue,.38,.015);}
 }
 c.restore();
}

// Independent ecosystem anatomy. Enemies never use the player's crown,
// mutation organs or facial features. Shape, tissue layering and movement
// identify the species even when their hues coincide.
export const ENEMY_BODY_TYPES={
 grazer:"filter-sac",hunter:"split-predator",lancer:"boring-dart",urchin:"thorn-shell",mite:"microbe",leviathan:"ribbed-giant",pressuretank:"mantled-pressure-beast",sporebastion:"spore-bastion",pulsemaw:"pulse-maw",broodmass:"brood-mass",
 skitter:"dart-fins",burster:"burst-vesicle",leech:"siphon-worm",bulwark:"shield-laminate",harrier:"gliding-kite",brood:"brood-chamber",mimic:"folded-lure",
 sunskater:"solar-sails",veilfin:"veil-wings",bloomspore:"spore-flower",tidebell:"bell-membrane",choralisk:"acoustic-chambers",ventwyrm:"thermal-segments",prismback:"prism-armor",voidsnare:"capture-net",
 "lab-crawler":"jointed-crawler","lab-splitter":"cleaving-lobes","lab-tunneler":"drill-coil","lab-turret":"fixed-nozzle","lab-symbiont":"exchange-fronds","lab-chorister":"fluted-organ","lab-fragment":"torn-fragment","lab-organ":"rooted-organ","lab-carapace":"overlapping-shields","lab-mine":"charged-mine","lab-leech":"hooked-siphon","lab-orbiter":"orbiting-vesicles","lab-sniper":"long-capillary","lab-spawner":"nursery-lattice",
 "guardian-0":"feeding-jaws","guardian-1":"shadow-ribbon","guardian-2":"brood-colony","guardian-3":"pressure-bell","guardian-4":"resonant-star","guardian-5":"vent-colossus","guardian-6":"crystal-fortress","guardian-7":"abyssal-aperture",
 "ancient-prism":"prism-sentinel","ancient-gravity":"gravity-leviathan",architect:"architect"
};
export function enemyBodyType(e){
 const key=e.architect?"architect":e.ancient?"ancient-"+e.weaponId:e.boss?"guardian-"+(e.depthIndex??0):e.labKind?"lab-"+e.labKind:e.kind;
 return ENEMY_BODY_TYPES[key]||ENEMY_BODY_TYPES.hunter;
}
export function drawEnemyOrganism(c,e,t,beat=0,theme){
 const r=Math.max(1,e.r||12),h=((e.hue??.4)*360+360)%360,kind=enemyBodyType(e),wob=e.wob||0,phase=t*4+wob,swim=Math.min(1,Math.hypot(e.vx||0,e.vy||0)/240),pulse=.5+.5*Math.sin(phase),tell=Math.min(1,Math.max(0,e.tell||0,e.labTell||0,e.aimT||0,e.special?.active?.9:0)),flash=Math.max(0,Math.min(1,e.flash||0));
 const col=(l,a,hh=h)=>"hsla("+themedHue(hh,theme)+" "+(theme==="metal"?41:theme==="jazz"?49:theme==="alternative"?43:theme==="industrial"?28:58)+"% "+Math.min(95,l+flash*12)+"% / "+Math.min(1,a)+")";
 c.save();c.translate(e.x,e.y);c.rotate(e.face||0);c.scale(r*(1+.035*beat+.022*Math.sin(phase)),r*(1+.05*beat-.022*Math.sin(phase)));c.globalCompositeOperation="source-over";c.globalAlpha=e.arrivalAlpha??1;c.lineCap="round";c.lineJoin="round";
 const skin=c.createRadialGradient(-.22,-.25,.06,0,0,1.45);skin.addColorStop(0,col(67,.40));skin.addColorStop(.47,col(39,.38));skin.addColorStop(1,col(18,.26));
 const fill=(alpha=.32,light=43,hh=h,w=.026)=>{c.fillStyle=col(light,alpha,hh);c.fill();c.strokeStyle=col(79,.55+tell*.12,hh);c.lineWidth=w;c.stroke();};
 const surface=(a=.60)=>{c.fillStyle=skin;c.fill();c.strokeStyle=col(79,a);c.lineWidth=.035;c.stroke();};
 const curve=(x,y,cx,cy,xx,yy,a=.55,w=.027,hh=h)=>{c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(cx,cy,xx,yy);c.strokeStyle=col(78,a,hh);c.lineWidth=w;c.stroke();};
 const poly=(pts,alpha=.28,hh=h)=>{c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.closePath();fill(alpha,47,hh);};
 const oval=(x,y,rx,ry,a=0,alpha=.28,hh=h)=>{c.beginPath();c.ellipse(x,y,Math.max(.012,rx),Math.max(.012,ry),a,0,TAU);fill(alpha,44,hh);};
 const ring=(x,y,rx,ry,w=.035,alpha=.56,hh=h)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.strokeStyle=col(78,alpha,hh);c.lineWidth=w;c.stroke();};
 const body=(front=1,back=-.9,width=.75,neck=.46)=>{c.beginPath();c.moveTo(front,0);c.bezierCurveTo(front*.80,width*neck,front*.28,width,back*.54,width);c.quadraticCurveTo(back,width*.72,back,0);c.quadraticCurveTo(back,-width*.72,back*.54,-width);c.bezierCurveTo(front*.28,-width,front*.80,-width*neck,front,0);c.closePath();surface();};
 const around=(n,fn,offset=0)=>{for(let i=0;i<n;i++){c.save();c.rotate(i*TAU/n+offset);fn(i);c.restore();}};
 const flank=fn=>{for(const s of [-1,1])fn(s);};
 const fin=(s,x0,x1,width,flutter=.05)=>{const y=s*(width+flutter*Math.sin(phase));c.beginPath();c.moveTo(x0,s*.22);c.quadraticCurveTo(x0-.23,y,x1,y*.84);c.quadraticCurveTo(x1+.13,s*.48,x1+.1,s*.16);c.closePath();fill(.22);for(let i=0;i<3;i++)curve(x0-.10*i,s*.29,x0-.25-.12*i,y*.68,x1+.10*i,y*.80,.37,.018);};
 const gills=(x,y,n,span=.52)=>{flank(s=>{for(let i=0;i<n;i++){const a=x-i*span/Math.max(1,n-1);curve(a,s*y,a-.18,s*(y+.12),a-.13,s*(y-.10),.58,.032);}});};
 const aperture=(x,y,rx,ry)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=col(7,.76);c.fill();c.strokeStyle=col(80,.60);c.lineWidth=.035;c.stroke();};
 const spoke=(x0,y0,x1,y1,w=.06)=>{curve(x0,y0,(x0+x1)*.5,(y0+y1)*.5,x1,y1,.58,w);};
 const shell=(n,width=.74)=>{body(.93,-.91,width,.85);for(let i=0;i<n;i++){const x=.65-i*1.35/Math.max(1,n-1),ww=width*(.72+.20*Math.sin((i+1)*Math.PI/(n+1)));poly([[x+.13,0],[x+.02,-ww],[x-.19,-ww*.83],[x-.25,0],[x-.19,ww*.83],[x+.02,ww]],.31,(h+13)%360);curve(x-.12,-ww*.85,x+.10,0,x-.12,ww*.85,.42,.024);}};
 const vesicle=(x,y,rx,ry,a=0)=>{oval(x,y,rx,ry,a,.30);c.save();c.translate(x,y);c.rotate(a);curve(-rx*.72,0,0,-ry*.48,rx*.72,0,.48,.023);c.restore();};
 const radial=(n,outer,inner=.58)=>{around(n,i=>{const bend=.045*Math.sin(phase+i);c.beginPath();c.moveTo(inner,-.17);c.quadraticCurveTo(outer*.91,-.34,outer,bend);c.quadraticCurveTo(outer*.9,.33,inner,.17);c.closePath();fill(.23);curve(inner,0,outer*.86,-.05,outer-.07,bend,.42,.021);});};
 switch(kind){
 case "filter-sac":{body(.80,-.82,.69,.95);aperture(.42,0,.20,.30);gills(-.03,.44,4,.54);around(12,i=>curve(.67,0,.91,.08*Math.sin(phase+i),.99,.09*Math.cos(phase+i),.39,.017));curve(-.57,0,-.12,-.20,.18,0,.50,.045);break;}
 case "split-predator":{body(.83,-1.0,.62,.52);flank(s=>{c.beginPath();c.moveTo(.34,s*.22);c.quadraticCurveTo(.78,s*.69,1.19,s*.30);c.quadraticCurveTo(.94,s*.17,.50,s*.12);c.closePath();fill(.34);fin(s,-.05,-1.18,.83,.10*swim);});aperture(.56,0,.13,.20);gills(.03,.42,3);break;}
 case "boring-dart":{body(1.20,-1.01,.40,.38);poly([[.48,-.19],[1.48,0],[.48,.19],[.74,0]],.38);flank(s=>fin(s,-.25,-1.25,.63,.05));gills(.04,.25,4);curve(-.74,0,-.03,.09,.91,0,.66,.035);break;}
 case "thorn-shell":{around(11,i=>poly([[.55,-.16],[1.02,-.18],[1.32+.08*Math.sin(i*2),0],[.98,.15],[.55,.16]],.32));oval(0,0,.83,.80,0,.36);ring(0,0,.61,.58,.045);around(6,i=>curve(.22,0,.48,-.15,.78,0,.50,.028));aperture(0,0,.18,.17);break;}
 case "microbe":{body(.67,-.67,.54,1);around(9,i=>curve(.47,0,.74,.10*Math.sin(phase+i),.86,.11*Math.sin(phase+i+.8),.55,.023));curve(-.35,-.15,-.12,.38,.40,.05,.51,.065);break;}
 case "ribbed-giant":{body(1.03,-1.18,.90,.72);flank(s=>fin(s,.20,-1.33,1.08,.08));gills(.35,.57,5,1.04);aperture(.51,0,.26,.34);curve(-.94,0,-.38,.16,.21,0,.52,.065);break;}
 case "mantled-pressure-beast":{body(.90,-1.03,.97,.83);flank(s=>{for(let j=0;j<3;j++){const x=.42-j*.43;oval(x,s*.57,.32,.37,s*.14,.28,(h+12)%360);curve(x-.13,s*.32,x+.17,s*.63,x-.16,s*.89,.58,.05);fin(s,x-.08,x-.45,1.03,.025*swim);}});oval(-.10,0,.69,.58,0,.25);ring(-.10,0,.53,.45,.055,.68);aperture(.65,0,.18,.31);gills(.39,.41,4,.78);curve(-.77,0,-.22,.17,.44,0,.65,.065);break;}
 case "spore-bastion":{body(.80,-1.05,.92,.83);flank(s=>{for(let j=0;j<3;j++){const x=.32-j*.42;vesicle(x,s*.53,.29,.34,s*.23);fin(s,x-.14,x-.52,.93,.02*swim);}c.beginPath();c.moveTo(.20,s*.20);c.quadraticCurveTo(.65,s*.49,1.18,s*.32);c.lineTo(1.18,s*.12);c.quadraticCurveTo(.66,s*.06,.20,s*.20);c.closePath();fill(.36);aperture(1.05,s*.22,.13,.115);});oval(-.29,0,.48,.52,0,.27);aperture(.81,0,.15,.16);gills(.02,.36,4,.65);break;}
 case "pulse-maw":{radial(8,1.05+.04*pulse,.75);oval(0,0,.98,.94,0,.35);ring(0,0,.81,.77,.075,.65);around(8,i=>{vesicle(.63,0,.21,.16);curve(.30,0,.58,-.15,.87,0,.48,.03);});oval(0,0,.44,.44,0,.24);ring(0,0,.40+.08*pulse,.40+.08*pulse,.06);aperture(0,0,.25,.25);break;}
 case "brood-mass":{body(.87,-1.03,.98,.85);flank(s=>{for(let j=0;j<3;j++){const x=.39-j*.41;vesicle(x,s*.49,.30,.32,s*.22);oval(x,s*.49,.13,.15,s*.3,.28);fin(s,x-.10,x-.42,.95,.02*swim);}});oval(-.12,0,.49,.35,0,.28);curve(-.79,0,-.15,-.13,.64,0,.60,.055);aperture(.64,0,.18,.22);break;}
 case "dart-fins":{body(.99,-.76,.34,.30);flank(s=>{poly([[.05,s*.20],[-.44,s*.83],[-.69,s*.30],[-.93,s*.11]],.26);curve(.02,s*.18,-.38,s*.44,-.65,s*.30,.48,.021);});curve(-.65,0,.12,0,.83,0,.65,.036);break;}
 case "burst-vesicle":{around(7,i=>vesicle(.64+.035*pulse,0,.32,.21));oval(0,0,.67,.68,0,.30);ring(0,0,.43+.09*tell,.43+.09*tell,.045,.55);around(7,i=>spoke(.18,0,.84,0,.025));aperture(0,0,.12,.12);break;}
 case "siphon-worm":{for(let i=5;i>=0;i--){const x=.32-i*.27,y=Math.sin(phase-i*.62)*.09*(i/5),sz=.40-i*.045;oval(x,y,.26,sz,0,.31);if(i<5)curve(x-.11,y-sz*.75,x+.06,y,x-.11,y+sz*.75,.46,.025);}aperture(.51,0,.20,.31);ring(.51,0,.26,.36,.045);break;}
 case "shield-laminate":{shell(5,.90);flank(s=>poly([[.42,s*.45],[.79,s*.79],[.05,s*1.0],[-.42,s*.76]],.30));aperture(.73,0,.11,.20);break;}
 case "gliding-kite":{c.beginPath();c.moveTo(1.05,0);c.bezierCurveTo(.48,-.33,-.31,-1.22,-.84,-1.07);c.quadraticCurveTo(-.43,0,-.84,1.07);c.bezierCurveTo(-.31,1.22,.48,.33,1.05,0);c.closePath();surface();flank(s=>{for(let j=0;j<4;j++)curve(.45-j*.21,0,-.24,s*(.28+j*.17),-.69,s*(.56+j*.13),.43,.025);});curve(-.59,0,-.96,.10*Math.sin(phase),-1.46,.17*Math.sin(phase),.46,.04);break;}
 case "brood-chamber":{body(.83,-1.02,.87,.80);flank(s=>{for(let j=0;j<3;j++)vesicle(-.36+j*.31,s*.45,.22,.25,s*.18);});aperture(.49,0,.18,.24);curve(-.69,0,-.12,.15,.29,0,.47,.045);break;}
 case "folded-lure":{body(.78,-.90,.82,.70);around(5,i=>{c.beginPath();c.moveTo(.27,-.16);c.quadraticCurveTo(.56,-.43,.93,0);c.quadraticCurveTo(.65,.38,.27,.16);c.closePath();fill(.16+.15*pulse);});curve(-.64,0,-.26,-.35,.34,.14,.62,.04);break;}
 case "solar-sails":{body(1.05,-.95,.43,.40);flank(s=>{fin(s,.18,-1.05,.87,.12);fin(s,-.38,-1.37,.53,.08);});gills(.35,.30,3,.46);curve(-.76,0,.18,.05,.89,0,.56,.030);break;}
 case "veil-wings":{body(.82,-.88,.44,.60);flank(s=>{c.beginPath();c.moveTo(.45,s*.25);c.bezierCurveTo(.10,s*1.16,-.70,s*1.23,-1.22,s*(.88+.14*Math.sin(phase)));c.quadraticCurveTo(-.71,s*.45,-.67,s*.12);c.closePath();fill(.17);for(let i=0;i<4;i++)curve(.23-i*.19,s*.24,-.38,s*(.61+i*.12),-1.02+i*.1,s*(.88-i*.10),.39,.021);});break;}
 case "spore-flower":{radial(6,1.16+.06*pulse,.39);oval(0,0,.62,.62,0,.25);around(6,i=>{vesicle(.48,0,.20,.12);curve(.20,0,.45,-.10,.77,0,.48,.024);});aperture(0,0,.19,.19);break;}
 case "bell-membrane":{c.beginPath();c.moveTo(.92,0);c.bezierCurveTo(.91,-1.05,-.45,-1.03,-.62,-.73);c.quadraticCurveTo(-.30,0,-.62,.73);c.bezierCurveTo(-.45,1.03,.91,1.05,.92,0);c.closePath();surface();flank(s=>{for(let j=0;j<4;j++)curve(-.38,s*(.18+j*.16),-.88,s*(.20+j*.17),-1.13,s*(.24+j*.18+.06*Math.sin(phase+j)),.49,.028);});ring(.15,0,.43,.58,.045);break;}
 case "acoustic-chambers":{body(.97,-.94,.60,.75);flank(s=>{for(let i=0;i<4;i++){const x=.43-i*.28;oval(x,s*.53,.22,.25+.035*pulse,i*.10,.25);curve(x-.13,s*.57,x,s*(.82+.04*pulse),x+.13,s*.57,.58,.028);}});aperture(.76,0,.13,.21);curve(-.69,0,-.12,.05,.53,0,.50,.04);break;}
 case "thermal-segments":{for(let i=5;i>=0;i--){const x=.55-i*.30,y=.11*Math.sin(phase-i*.7)*(i/5),sz=.47-i*.04;oval(x,y,.29,sz,0,.27);flank(s=>{curve(x-.11,y+s*sz*.70,x-.20,y+s*(sz+.24),x-.31,y+s*(sz+.22),.58,.037);});}aperture(.76,0,.18,.26);ring(.63,0,.25,.33,.04);break;}
 case "prism-armor":{shell(4,.72);flank(s=>{for(let j=0;j<3;j++){const x=.34-j*.36;poly([[x-.19,s*.48],[x-.09,s*.97],[x+.12,s*.79],[x+.17,s*.46]],.30,(h+13)%360);curve(x-.09,s*.97,x-.04,s*.70,x-.19,s*.48,.52,.022);}});break;}
 case "capture-net":{around(9,i=>{const a=.10*Math.sin(phase+i);c.beginPath();c.moveTo(.43,-.13);c.bezierCurveTo(.91,-.24,1.26,-.15,1.32,a);c.quadraticCurveTo(.91,.38,.43,.13);c.closePath();fill(.16);curve(.51,0,1.10,-.20,1.32,a,.58,.024);});ring(0,0,.79,.79,.04,.38);oval(0,0,.59,.59,0,.29);aperture(0,0,.31,.31);around(9,i=>curve(.32,0,.44,-.12,.62,0,.49,.021));break;}
 case "jointed-crawler":{body(.79,-.89,.56,.65);flank(s=>{for(let i=0;i<3;i++){const x=.40-i*.42;poly([[x,s*.32],[x+.11,s*.83],[x-.12,s*1.02],[x-.18,s*.46]],.27);curve(x,s*.33,x+.11,s*.83,x-.12,s*1.02,.56,.035);}});gills(.31,.32,3);break;}
 case "cleaving-lobes":{for(const s of [-1,1]){c.beginPath();c.moveTo(.71,0);c.bezierCurveTo(.92,s*.81,-.64,s*1.0,-.79,s*.24);c.quadraticCurveTo(-.21,s*.03,.71,0);c.closePath();fill(.34);curve(-.62,s*.25,-.12,s*.58,.49,s*.16,.5,.037);}curve(-.78,0,0,.025,.70,0,.65,.045);break;}
 case "drill-coil":{body(1.11,-.92,.57,.38);for(let i=0;i<5;i++){const x=.68-i*.29,ww=.17+i*.065;curve(x,-ww,x-.40,0,x,ww,.64,.052);}poly([[.76,-.18],[1.38,0],[.76,.18]],.40);break;}
 case "fixed-nozzle":{around(4,i=>poly([[.42,-.18],[.95,-.48],[1.08,.10],[.63,.22]],.25));oval(0,0,.75,.75,0,.32);c.save();c.rotate((e.labAngle??e.face??0)-(e.face||0));poly([[.12,-.30],[1.05,-.22],[1.25,0],[1.05,.22],[.12,.30]],.36);aperture(1.06,0,.12,.17);c.restore();break;}
 case "exchange-fronds":{radial(5,1.03,.34);oval(0,0,.48,.47,0,.32);around(5,i=>{for(const s of [-1,1])curve(.48,0,.79,s*.34,.99,s*.22,.50,.027);});curve(-.36,0,-.05,-.18,.34,0,.59,.047);break;}
 case "fluted-organ":{around(7,i=>{oval(.67,0,.37,.16,0,.26);aperture(.91,0,.092,.10);curve(.34,0,.61,.07,.86,0,.58,.025);});oval(0,0,.48,.49,0,.27);ring(0,0,.29+.05*pulse,.29+.05*pulse,.035);break;}
 case "torn-fragment":{poly([[.82,0],[.30,-.46],[-.48,-.40],[-.68,-.05],[-.30,.41],[.31,.30]],.35);flank(s=>{curve(-.25,s*.14,-.59,s*.52,-.83,s*.48,.44,.025);});curve(-.47,0,-.05,-.18,.47,0,.54,.04);break;}
 case "rooted-organ":{around(5,i=>{c.beginPath();c.moveTo(.30,-.16);c.quadraticCurveTo(.91,-.42,1.13,-.09);c.quadraticCurveTo(.94,.19,.30,.16);c.closePath();fill(.23);curve(.31,0,.70,-.04,1.16,-.09,.61,.045);});oval(0,0,.62,.61,0,.30);ring(0,0,.36+.05*pulse,.36,.055);break;}
 case "overlapping-shields":{shell(6,.82);around(5,i=>poly([[.43,-.19],[.83,-.36],[1.03,0],[.83,.36],[.43,.19]],.25,(h+16)%360),.28);ring(0,0,.39,.35,.04,.48);break;}
 case "charged-mine":{around(12,i=>poly([[.53,-.09],[1.02,-.065],[1.29,0],[1.02,.065],[.53,.09]],.30));oval(0,0,.69,.69,0,.32);ring(0,0,.48+.08*pulse,.48+.08*pulse,.06,.52);around(6,i=>spoke(.18,0,.64,0,.036));break;}
 case "hooked-siphon":{for(let i=4;i>=0;i--){const x=.40-i*.32,y=.08*Math.sin(phase-i*.6),sz=.40-i*.05;oval(x,y,.29,sz,0,.30);}aperture(.64,0,.24,.32);flank(s=>{curve(.48,s*.24,1.05,s*.58,1.12,s*.13,.72,.065);curve(-.19,s*.27,-.44,s*.58,-.67,s*.42,.54,.04);});break;}
 case "orbiting-vesicles":{body(.61,-.62,.62,1);around(3,i=>{c.beginPath();c.arc(0,0,.92,-.34,.34);c.strokeStyle=col(76,.36);c.lineWidth=.025;c.stroke();spoke(.42,0,.92,0,.03);vesicle(.98,0,.27,.19);},t*.45);aperture(0,0,.14,.14);break;}
 case "long-capillary":{body(.73,-.91,.49,.62);c.save();c.rotate((e.labTell>0?(e.labAngle??e.face??0):(e.face||0))-(e.face||0));poly([[.13,-.19],[1.46,-.09],[1.63,0],[1.46,.09],[.13,.19]],.27);curve(.24,0,.82,0,1.60,0,.73,.035);c.restore();gills(-.06,.35,3);break;}
 case "nursery-lattice":{body(.83,-.90,.84,.80);around(6,i=>{vesicle(.58,0,.32,.21);spoke(.22,0,.80,0,.026);});oval(0,0,.34,.34,0,.26);around(3,i=>aperture(.33,0,.12,.10));break;}
 case "feeding-jaws":{body(.76,-1.10,.83,.65);flank(s=>{c.beginPath();c.moveTo(.20,s*.33);c.bezierCurveTo(.82,s*1.03,1.37,s*.82,1.35,s*.30);c.quadraticCurveTo(.84,s*.45,.47,s*.16);c.closePath();fill(.40);for(let i=0;i<4;i++)poly([[.61+i*.13,s*(.39-.04*i)],[.68+i*.13,s*(.14-.025*i)],[.76+i*.13,s*(.40-.04*i)]],.36);fin(s,-.20,-1.27,1.05,.07);});aperture(.52,0,.26,.30);gills(.05,.57,4);break;}
 case "shadow-ribbon":{for(let i=7;i>=0;i--){const x=.35-i*.26,y=Math.sin(phase-i*.38)*.13*(i/7),sz=.59-i*.05;oval(x,y,.32,sz,0,.24);flank(s=>curve(x,y+s*sz*.65,x-.15,y+s*(sz+.20),x-.28,y+s*(sz+.06),.43,.027));}body(.94,-.60,.61,.50);flank(s=>fin(s,.30,-1.14,.89,.13));aperture(.65,0,.12,.24);break;}
 case "brood-colony":{around(6,i=>{vesicle(.78,0,.45,.27);vesicle(.58,.25,.22,.15,.4);spoke(.32,0,.93,0,.045);});oval(0,0,.70,.69,0,.37);around(6,i=>aperture(.41,0,.14,.12));ring(0,0,.24,.24,.05);break;}
 case "pressure-bell":{radial(8,1.15+.06*beat,.62);oval(0,0,.99,.87,0,.28);ring(0,0,.78,.68,.08);ring(0,0,.51+.04*pulse,.44+.04*pulse,.044);around(8,i=>curve(.49,0,.83,-.14,1.12,0,.54,.05));aperture(0,0,.32,.29);break;}
 case "resonant-star":{around(6,i=>{c.beginPath();c.moveTo(.28,-.22);c.quadraticCurveTo(.82,-.38,1.37,0);c.quadraticCurveTo(.82,.38,.28,.22);c.closePath();fill(.28);for(let j=0;j<3;j++)curve(.49+j*.22,-.13,.57+j*.22,0,.49+j*.22,.13,.61,.04);});oval(0,0,.65,.65,0,.30);ring(0,0,.37+.05*beat,.37+.05*beat,.05);break;}
 case "vent-colossus":{shell(5,.88);flank(s=>{for(let i=0;i<3;i++){const x=.50-i*.44;poly([[x+.15,s*.43],[x+.23,s*1.07],[x-.18,s*1.07],[x-.24,s*.43]],.30);oval(x,s*1.04,.20,.09,0,.25);curve(x,s*1.05,x-.04,s*(1.18+.08*pulse),x-.12,s*1.34,.54,.04);}});aperture(.72,0,.22,.28);break;}
 case "crystal-fortress":{around(8,i=>poly([[.42,-.21],[.90,-.32],[1.28,0],[.90,.32],[.42,.21]],.36,(h+12)%360));oval(0,0,.77,.77,0,.31);around(8,i=>{poly([[.31,0],[.71,-.19],[1.00,0],[.71,.19]],.19);curve(.31,0,.76,0,1.25,0,.65,.025);});aperture(0,0,.24,.24);if(e.shellT>0)ring(0,0,1.18,1.18,.075,.77);break;}
 case "abyssal-aperture":{around(10,i=>{c.beginPath();c.moveTo(.51,-.16);c.bezierCurveTo(.87,-.45,1.38,-.22,1.44,.07*Math.sin(phase+i));c.quadraticCurveTo(.93,.39,.51,.16);c.closePath();fill(.23);curve(.57,0,.99,-.16,1.38,0,.62,.043);});oval(0,0,.87,.87,0,.29);ring(0,0,.70,.70,.045);aperture(0,0,.45,.45);around(10,i=>poly([[.65,-.07],[.40,0],[.65,.07]],.40));break;}
 case "prism-sentinel":{around(5,i=>{poly([[.31,-.19],[.79,-.28],[1.08,0],[.79,.28],[.31,.19]],.31);curve(.31,0,.75,0,1.08,0,.56,.03);});oval(0,0,.70,.63,0,.31);c.save();c.rotate((e.aimFace??e.face??0)-(e.face||0));poly([[.18,-.28],[.99,-.25],[1.33,0],[.99,.25],[.18,.28]],.35);curve(.25,0,.86,0,1.31,0,.72,.043);c.restore();break;}
 case "gravity-leviathan":{around(4,i=>{c.beginPath();c.moveTo(.38,-.23);c.bezierCurveTo(.75,-.65,1.16,-.60,1.30,0);c.quadraticCurveTo(.75,.52,.38,.23);c.closePath();fill(.28);curve(.46,0,.86,-.27,1.26,0,.56,.036);});oval(0,0,.88,.88,0,.29);aperture(0,0,.39,.39);ring(0,0,.52+.04*pulse,.52+.04*pulse,.05);break;}
 case "architect":{const stage=e.labPhase||0,n=5+stage*2;around(n,i=>{const reach=1.08+stage*.12;c.beginPath();c.moveTo(.39,-.15);c.bezierCurveTo(.68,-.49,reach,-.31,reach,.05*Math.sin(phase+i));c.quadraticCurveTo(.86,.48,.39,.15);c.closePath();fill(.25);curve(.46,0,.88,-.17,reach,0,.64,.039);if(stage>0)poly([[.68,-.13],[reach*.93,0],[.68,.13],[.52,0]],.28);},stage*.13);oval(0,0,.84,.84,0,.34);ring(0,0,.68,.68,.05);around(n,i=>vesicle(.47,0,.17,.085),t*.17);aperture(0,0,.25+.05*stage,.25+.05*stage);if(stage===2)ring(0,0,.98,.98,.04,.46);break;}
 default:body(.93,-.88,.67,.70);gills(.25,.44,3);break;
 }
 c.restore();
}

export function drawOrganism(c,p,t,beat=0,theme,outline=null){
 c.save();c.globalCompositeOperation="source-over";
 if(p.kind==="player")drawEvolvedOrganism(c,p,t,beat,theme,outline);
 else drawEnemyOrganism(c,p,t,beat,theme);
 if(theme==="metal")drawMetalCarapace(c,p,t,beat);
 else if(theme==="jazz")drawJazzOrnament(c,p,t,beat);
 else if(theme==="alternative")drawAltOrnament(c,p,t,beat);
 else if(theme==="industrial")drawIndOrnament(c,p,t,beat);
  else if(theme==="primordial")drawPrimOrnament(c,p,t,beat);
  else if(theme==="neoclassical")drawNeoOrnament(c,p,t,beat);
  else if(theme==="spectral")drawSpecOrnament(c,p,t,beat);
  else if(theme==="chiptune")drawChipOrnament(c,p,t,beat);
  else if(theme==="dub")drawDubOrnament(c,p,t,beat);
  else if(theme==="funk")drawFunkOrnament(c,p,t,beat);
  else if(theme==="flamenco")drawFlamencoOrnament(c,p,t,beat);
 c.restore();
}

const HABITATS=[
 {kinds:["grass","rock","coral"],hues:[151,174,48]},
 {kinds:["kelp","kelp","pods","rock"],hues:[157,191,210]},
 {kinds:["coral","coral","shelf","pods"],hues:[26,42,291]},
 {kinds:["bloom","bloom","pods","kelp"],hues:[282,321,190]},
 {kinds:["rock","crystal","arch"],hues:[190,166,20]},
 {kinds:["vent","vent","shelf","rock"],hues:[16,42,9]},
 {kinds:["arch","crystal","crystal","bloom"],hues:[190,218,270]},
 {kinds:["arch","rib","flesh","rock"],hues:[320,350,270]}
];
export function buildHabitat(zone,world){
 const theme=HABITATS[zone],out=[];
 for(let i=0;i<75+zone*7;i++){const a=Math.random()*TAU,r=Math.sqrt(Math.random())*(world*.5-100);out.push({x:world*.5+Math.cos(a)*r,y:world*.5+Math.sin(a)*r,s:28+Math.random()*85,kind:theme.kinds[i%theme.kinds.length],hue:theme.hues[i%theme.hues.length],seed:Math.random()*TAU,layer:i%3===0?.68:1,angle:Math.random()*TAU});}
 return out;
}
export function drawHabitat(c,props,t,cam,w,h,beat=0,theme,zone=0){
 for(const source of props){
  const p=theme==="metal"?{...source,...metalHabitat(source.kind,source.seed,zone)}:theme==="jazz"?{...source,...jazzHabitat(source.kind,source.seed,zone)}:theme==="alternative"?{...source,...altHabitat(source.kind,source.seed,zone)}:theme==="industrial"?{...source,...indHabitat(source.kind,source.seed,zone)}:theme==="primordial"?{...source,...primHabitat(source.kind,source.seed,zone)}:theme==="neoclassical"?{...source,...neoHabitat(source.kind,source.seed,zone)}:theme==="spectral"?{...source,...specHabitat(source.kind,source.seed,zone)}:theme==="chiptune"?{...source,...chipHabitat(source.kind,source.seed,zone)}:theme==="dub"?{...source,...dubHabitat(source.kind,source.seed,zone)}:theme==="funk"?{...source,...funkHabitat(source.kind,source.seed,zone)}:theme==="flamenco"?{...source,...flamencoHabitat(source.kind,source.seed,zone)}:source;
  const x=cam.x+(p.x-cam.x)*p.layer,y=cam.y+(p.y-cam.y)*p.layer;
  if(Math.abs(x-cam.x)>w*.5+p.s*3||Math.abs(y-cam.y)>h*.5+p.s*3)continue;
  c.save();c.translate(x,y);c.rotate(p.angle);const swell=1+beat*(["rock","shelf","crystal"].includes(p.kind)?.035:.12);c.scale(p.s*swell,p.s*swell);
  const col=(l,a)=>"hsla("+p.hue+" 55% "+Math.min(90,l+beat*9)+"% / "+Math.min(1,a*(1+beat*.25))+")",wave=Math.sin(t*.8+p.seed);
  c.lineCap="round";c.lineJoin="round";c.strokeStyle=col(48,.4);c.fillStyle=col(22,.5);c.lineWidth=.045;
  if(theme==="metal"&&p.kind!=="vent"){drawMetalProp(c,p.kind,col,wave);}
  else if(theme==="jazz"&&p.kind!=="vent"){drawJazzProp(c,p.kind,col,wave);}
  else if(theme==="alternative"&&p.kind!=="vent"){drawAltProp(c,p.kind,col,wave);}
  else if(theme==="industrial"&&p.kind!=="vent"){drawIndProp(c,p.kind,col,wave);}
   else if(theme==="primordial"&&p.kind!=="vent"){drawPrimProp(c,p.kind,col,wave);}
   else if(theme==="neoclassical"&&p.kind!=="vent"){drawNeoProp(c,p.kind,col,wave);}
   else if(theme==="spectral"&&p.kind!=="vent"){drawSpecProp(c,p.kind,col,wave);}
   else if(theme==="chiptune"&&p.kind!=="vent"){drawChipProp(c,p.kind,col,wave);}
   else if(theme==="dub"&&p.kind!=="vent"){drawDubProp(c,p.kind,col,wave);}
   else if(theme==="funk"&&p.kind!=="vent"){drawFunkProp(c,p.kind,col,wave);}
   else if(theme==="flamenco"&&p.kind!=="vent"){drawFlamencoProp(c,p.kind,col,wave);}
  else if(p.kind==="grass"||p.kind==="kelp"){
   for(let i=-3;i<=3;i++){let a=i*.17;const len=(p.kind==="kelp"?1.8:1.05)+.18*Math.cos(i+p.seed),sway=wave*.18;c.beginPath();c.moveTo(i*.08,0);c.bezierCurveTo(a-.18,-len*.4,a+sway,-len*.7,a+sway,-len);c.bezierCurveTo(a+sway+.13,-len*.76,a+.14,-len*.34,i*.08,0);c.fillStyle=col(32+i*2,.40);c.fill();c.strokeStyle=col(55,.34);c.stroke();}
  }else if(p.kind==="coral"){
   for(let i=0;i<7;i++){const a=-Math.PI/2+(i-3)*.28,l=.8+.25*Math.cos(i+p.seed),ex=Math.cos(a)*l,ey=Math.sin(a)*l;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(ex*.3,ey*.65,ex,ey);c.lineWidth=.11;c.strokeStyle=col(45,.45);c.stroke();for(const side of [-1,1]){c.beginPath();c.moveTo(ex*.55,ey*.55);c.lineTo(ex*.8+side*.21,ey*.9);c.lineWidth=.055;c.stroke();}c.beginPath();c.arc(ex,ey,.07,0,TAU);c.fillStyle=col(75,.38);c.fill();}
  }else if(["rock","shelf","crystal"].includes(p.kind)){
   const n=p.kind==="crystal"?5:7;for(let j=0;j<(p.kind==="crystal"?3:1);j++){c.save();c.translate(j*.25-.2,-j*.15);const grad=c.createLinearGradient(-.65,-.8,.6,.6);grad.addColorStop(0,col(48,.47));grad.addColorStop(1,col(9,.65));c.fillStyle=grad;c.beginPath();for(let i=0;i<=n;i++){const a=i*TAU/n,r=.5+.13*Math.sin(i*2.9+p.seed);let xx=Math.cos(a)*r,yy=Math.sin(a)*r*(p.kind==="crystal"?1.8:.65);if(i===0)c.moveTo(xx,yy);else c.lineTo(xx,yy);}c.closePath();c.fill();c.stroke();c.beginPath();c.moveTo(0,-.55);c.lineTo(.18,.15);c.lineTo(-.25,.32);c.strokeStyle=col(68,.22);c.stroke();c.restore();}
  }else if(p.kind==="vent"){
   c.beginPath();c.moveTo(-.6,.25);c.lineTo(-.33,-.65);c.lineTo(.33,-.65);c.lineTo(.58,.25);c.closePath();c.fill();c.stroke();c.beginPath();c.ellipse(0,-.66,.30,.11,0,0,TAU);c.fillStyle=col(62,.65);c.fill();for(let i=0;i<6;i++){const u=((t*.45+i/6+p.seed)%1);c.beginPath();c.arc(Math.sin(i+p.seed+t)*u*.22,-.7-u*1.5,.035+u*.07,0,TAU);c.strokeStyle=col(70,.5*(1-u));c.stroke();}
  }else if(p.kind==="arch"||p.kind==="rib"){
   for(let i=0;i<4;i++){const offset=i*.14;c.beginPath();c.moveTo(-.8+offset,.3);c.bezierCurveTo(-1+offset,-1.3,.85+offset,-1.3,.78+offset,.3);c.lineWidth=.11;c.strokeStyle=col(57,.25);c.stroke();}
  }else{
   const count=p.kind==="pods"?5:p.kind==="flesh"?9:7;
   for(let i=0;i<count;i++){const a=i*TAU/count,r=.48+.07*wave,xx=Math.cos(a)*r,yy=Math.sin(a)*r;c.beginPath();c.ellipse(xx,yy,.28,.14,a,0,TAU);c.fillStyle=col(38,.40);c.fill();c.stroke();c.beginPath();c.arc(xx,yy,.055,0,TAU);c.fillStyle=col(78,.25+.12*wave);c.fill();}c.beginPath();c.arc(0,0,.23+.025*wave,0,TAU);c.fillStyle=col(61,.35);c.fill();
  }
  c.restore();
 }
}

const RIM_THEMES=[
 {h:156,k:["rock","coral","grass"],l:18},{h:195,k:["rock","kelp","pods"],l:16},
 {h:293,k:["shelf","coral","bloom"],l:19},{h:330,k:["shelf","bloom","pods"],l:15},
 {h:171,k:["rock","crystal","arch"],l:19},{h:20,k:["shelf","vent","rock"],l:17},
 {h:202,k:["crystal","rock","arch"],l:22},{h:322,k:["flesh","rib","flesh"],l:14}
];
const rimHash=(i,z)=>{const v=Math.sin(i*127.1+z*311.7)*43758.5453;return v-Math.floor(v);};
export function drawHabitatBoundary(c,zone,world,t,cam,w,h,beat=0,visual,environment="open",breach=null){
 const theme=visual==="metal"?{...RIM_THEMES[zone],h:themedHue(RIM_THEMES[zone].h,visual),l:15}:visual==="jazz"?{...RIM_THEMES[zone],h:themedHue(RIM_THEMES[zone].h,visual),l:23}:visual==="alternative"?{...RIM_THEMES[zone],h:themedHue(RIM_THEMES[zone].h,visual),l:20}:visual==="industrial"?{...RIM_THEMES[zone],h:themedHue(RIM_THEMES[zone].h,visual),l:17}:visual==="primordial"?{...RIM_THEMES[zone],h:themedHue(RIM_THEMES[zone].h,visual),l:21}:visual==="neoclassical"?{...RIM_THEMES[zone],h:themedHue(RIM_THEMES[zone].h,visual),l:24}:visual==="spectral"?{...RIM_THEMES[zone],h:themedHue(RIM_THEMES[zone].h,visual),l:22}:visual==="chiptune"?{...RIM_THEMES[zone],h:themedHue(RIM_THEMES[zone].h,visual),l:25}:visual==="dub"?{...RIM_THEMES[zone],h:themedHue(RIM_THEMES[zone].h,visual),l:19}:visual==="funk"?{...RIM_THEMES[zone],h:themedHue(RIM_THEMES[zone].h,visual),l:24}:visual==="flamenco"?{...RIM_THEMES[zone],h:themedHue(RIM_THEMES[zone].h,visual),l:18}:RIM_THEMES[zone],R=world*.5,C=R,N=Math.max(80,Math.ceil(TAU*R/84)),step=TAU/N;
 if(R-Math.hypot(cam.x-C,cam.y-C)>Math.hypot(w,h)*.5+220)return;
 const col=(l,alpha=1,hue=theme.h)=>"hsla("+hue+" 46% "+l+"% / "+alpha+")";
 c.save();c.globalCompositeOperation="source-over";c.globalAlpha=1;
 if(environment!=="surface"){c.beginPath();c.rect(cam.x-w*.5-250,cam.y-h*.5-250,w+500,h+500);c.moveTo(C+R,C);c.arc(C,C,R,0,TAU);c.fillStyle=col(5);c.fill("evenodd");}
 const props=[];
 for(let i=0;i<N;i++){
  const angle=i*step,xx=C+Math.cos(angle)*R,yy=C+Math.sin(angle)*R;
  if(breach&&Math.hypot(xx-breach.wallX,yy-breach.wallY)<breach.width+38)continue;
  if(Math.abs(xx-cam.x)>w*.5+240||Math.abs(yy-cam.y)>h*.5+240)continue;
  const seed=rimHash(i,zone),next=rimHash((i+1)%N,zone),halfW=R*step*.54,thick=135+seed*100;
  c.save();c.translate(xx,yy);c.rotate(angle+Math.PI*.5);
  const inside=-3-seed*12,grad=c.createLinearGradient(0,-thick,0,inside);
  grad.addColorStop(0,environment==="surface"?col(18,0):col(5));grad.addColorStop(.48,col(theme.l*.64));grad.addColorStop(1,col(theme.l+seed*8+beat*2));
  c.fillStyle=grad;c.strokeStyle=col(theme.l+10,.32);c.lineWidth=1.2;
  // positive local y points inward; thick terrain extends outward.
  c.beginPath();c.moveTo(-halfW-6,inside);if(visual==="jazz"){c.quadraticCurveTo(0,inside+seed*16,halfW+6,-3-next*12);}else if(visual==="alternative"){c.bezierCurveTo(-halfW*.6,inside+seed*18,halfW*.4,inside-next*12,halfW+6,-3-next*12);}else if(visual==="industrial"){c.lineTo(-halfW*.55,inside);c.lineTo(-halfW*.45,inside+8);c.lineTo(halfW*.45,inside+8);c.lineTo(halfW*.55,inside);c.lineTo(halfW+6,-3-next*12);}else{c.lineTo(-halfW*.55,inside-4);c.lineTo(0,inside+seed*8);c.lineTo(halfW*.65,inside-3);c.lineTo(halfW+6,-3-next*12);}c.lineTo(halfW+19,-thick);c.lineTo(-halfW-19,-thick);c.closePath();c.fill();c.stroke();
  for(let j=0;j<3;j++){const k=rimHash(i*7+j+83,zone),x=(k-.5)*halfW*1.8,y=-18-j*33-k*18;c.beginPath();c.moveTo(x-halfW*.24,y-10);c.lineTo(x+halfW*.06,y);c.lineTo(x+halfW*.21,y-13);c.strokeStyle=col(theme.l+15,.18);c.lineWidth=1.4;c.stroke();}
  if(zone===7){for(let j=0;j<3;j++){const x=(j-1)*halfW*.7,y=-24-rimHash(i+j*4,zone)*26;c.beginPath();c.ellipse(x,y,14+seed*12,9+seed*7,seed,0,TAU);c.fillStyle=col(30,.32);c.fill();c.strokeStyle=col(42,.36);c.stroke();}}
  c.restore();
  const offset=18+seed*15;props.push({x:C+Math.cos(angle)*(R+offset),y:C+Math.sin(angle)*(R+offset),angle:angle-Math.PI*.5,layer:1,s:44+seed*43,kind:theme.k[i%theme.k.length],hue:theme.h+(seed-.5)*32,seed:seed*TAU});
 }
 drawHabitat(c,props,t,cam,w,h,beat,visual,zone);c.restore();
}

 export function cornuApertures(p,t=0,beat=0,aim=p.aimFace||0){const body=bodyTransform(p,beat,t);return crownRoots(p,body).sort((a,b)=>Math.abs(angleDiff(a.angle,aim))-Math.abs(angleDiff(b.angle,aim))||a.id-b.id);}
 export function drawCornuApertures(c,p,t,beat,time,theme){const roots=cornuApertures(p,t,beat),bio=integratedAnatomy(bodyMorph(p)),flash=Math.max(0,1-(time-(p.cornuFlash?.time??-10))/.20),r=p.r;
 c.save();c.globalCompositeOperation="source-over";c.globalAlpha=p.iframes>0?.72:1;c.lineJoin="round";for(const q of roots){const active=p.cornuFlash?.ids?.includes(q.id),hot=active?flash:0,h=themedHue(active?p.cornuFlash.hue:166,theme),size=r*.22*bio.socketScale*(1+.18*hot);c.save();c.translate(q.x,q.y);c.rotate(q.angle);c.beginPath();c.ellipse(size*.22,0,size*.92,size*1.1,0,0,TAU);c.fillStyle="hsla("+h+",54%,42%,.12)";c.fill();c.strokeStyle="hsla("+h+",72%,75%,.19)";c.lineWidth=r*.027;c.stroke();c.beginPath();c.ellipse(size*.52,0,size*.45,size*.78,0,0,TAU);c.fillStyle="rgba(10,34,40,.07)";c.fill();c.strokeStyle="hsla("+h+",90%,85%,"+(.14+hot*.42)+")";c.lineWidth=r*.020;c.stroke();if(p.apexSkin){for(const side of [-1,1]){
  c.beginPath();c.moveTo(-size*.70,side*size*.46);c.quadraticCurveTo(size*.10,side*size*1.52,size*1.16,side*size*.91);c.quadraticCurveTo(size*.61,side*size*.60,size*.33,side*size*.51);c.closePath();c.fillStyle="hsla("+themedHue(52,theme)+",72%,54%,.28)";c.fill();c.strokeStyle="hsla("+themedHue(103,theme)+",78%,82%,.47)";c.lineWidth=r*.022;c.stroke();}
  c.beginPath();c.ellipse(size*.35,0,size*.83,size*1.09,0,0,TAU);c.strokeStyle="hsla("+themedHue(52,theme)+",85%,86%,.55)";c.lineWidth=r*.026;c.stroke();}if(hot){c.beginPath();c.ellipse(size*.56,0,size*.26,size*.54,0,0,TAU);c.fillStyle="hsla("+h+",95%,90%,"+hot+")";c.fill();}c.restore();}c.restore();}

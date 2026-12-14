// Functional biological parts, body plans, and combinatorial adaptations.
export const ROW_SIZE=4;
// Preserve the early curve; late costs rise progressively rather than
// being overwhelmed by multiplicative nutrition and depth rewards.
export const dnaCost=p=>{const n=Math.max(0,p.nodes||0),a=Math.max(0,n-20),b=Math.max(0,n-70);return Math.round(32+12*n+18*Math.floor(n/ROW_SIZE)+.90*a*a+.002*b*b*b);};
const count=(p,id)=>p.muts.filter(m=>m.id===id&&!m.super).length;
const FORMS=[
{id:"serpentine",name:"Serpentine",glyph:"〰",desc:"Segmented swimmer · +18% speed",tags:["fins","ghost"],apply(p){p.speedMul*=1.18;}},
{id:"carapace",name:"Carapace",glyph:"⬡",desc:"Armored membrane · 20% less damage",tags:["membrane","heart"],apply(p){p.damageTaken=(p.damageTaken||1)*.8;}},
{id:"medusoid",name:"Medusoid",glyph:"◉",desc:"Radial bell · +22% weapon reach",tags:["reach","sonar"],apply(p){p.weaponReach=(p.weaponReach||1)*1.22;p.lureRange=(p.lureRange||1)*1.1;}},
{id:"raptorial",name:"Raptorial",glyph:"⟫",desc:"Predatory head · +20% damage",tags:["damage","crit"],apply(p){p.weaponDamage=(p.weaponDamage||1)*1.2;}},
{id:"colonial",name:"Colonial",glyph:"✣",desc:"Symbiotic clusters · 18% faster weapons",tags:["multi","over"],apply(p){p.coolMul*=.82;}}
];
export function formLevels(p){const levels={serpentine:0,carapace:0,medusoid:0,raptorial:0,colonial:0};for(const id of p.forms||[])if(Object.hasOwn(levels,id))levels[id]++;return levels;}
export function formSummary(p){const levels=formLevels(p);return FORMS.filter(f=>levels[f.id]).map(f=>f.name+(levels[f.id]>1?" ×"+levels[f.id]:"")).join(" · ")||"Primitive";}
const FORM_ANATOMY={serpentine:"Adds two flexible spine segments",carapace:"Thickens and extends overlapping shell plates",medusoid:"Expands the radial membrane and adds sensory lobes",raptorial:"Develops the predatory head and jaw",colonial:"Adds symbiotic cells along the body"};
export function formsFor(p){const levels=formLevels(p);return FORMS.map(f=>({...f,form:true,level:levels[f.id]+1,desc:f.desc+" · "+FORM_ANATOMY[f.id]+". Stacks with all existing anatomy.",score:f.tags.reduce((n,id)=>n+count(p,id),0)+Math.random()*.25})).sort((a,b)=>b.score-a.score).slice(0,3);}
const COMBOS=[
["Predatory Rhythm","damage","over",p=>{p.weaponDamage=(p.weaponDamage||1)*1.15;}],
["Harmonic Bloom","reach","resonance",p=>{p.resonanceMul=1.5;}],
["Toxic Precision","venom","crit",p=>{p.poisonMul=1.5;}],
["Glacial Impact","frost","force",p=>{p.weaponReach=(p.weaponReach||1)*1.12;}],
["Vortex Feeding","maw","sonar",p=>{p.lureRange=(p.lureRange||1)*1.2;p.mawMul*=1.1;}],
["Silent Current","ghost","fins",p=>{p.stealth++;p.speedMul*=1.08;}],
["Living Bastion","membrane","regen",p=>{p.livingBastion=true;}],
["Feast Cycle","gut","scent",p=>{p.killNutrition=(p.killNutrition||1)*1.3;}],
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
export const WEAPON_PALETTES={scythe:[166,184],needle:[50,32],arc:[195,172],acid:[105,82],lance:[42,24],rail:[275,316],whip:[312,340],broodshot:[222,194],crown:[352,16],mortar:[30,48],prism:[188,215],gravity:[268,310],chorusfan:[156,130],cryospike:[207,180],echobud:[326,282]};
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
export function morphology(p){
 const forms=formLevels(p),levels={};for(const m of p.muts||[]){const x=levels[m.id]||(levels[m.id]={level:0,super:false});if(m.super)x.super=true;else x.level=Math.min(10,x.level+1);}
 const traits=Object.entries(TRAIT_ANATOMY).filter(([id])=>levels[id]).map(([id,[style,hue]],index)=>{const v=levels[id],n=v.level,superForm=v.super;return {id,style,hue,level:n,super:superForm,size:.13+n*.027+(superForm?.18:0),count:Math.min(4,1+Math.floor(n/4)+(superForm?1:0)),slot:Object.keys(TRAIT_ANATOMY).indexOf(id)};});
 const level=id=>levels[id]?.level||0,superOf=id=>levels[id]?.super?1:0;
 return {forms,traits,levels,segments:3+forms.serpentine*2+Math.min(2,forms.colonial),width:.76+Math.min(.40,.055*forms.carapace+.04*forms.medusoid+.012*level("membrane")),length:.91+Math.min(.30,.055*forms.raptorial+.006*level("damage")),spacing:.59+Math.min(.15,.025*forms.serpentine),armor:forms.carapace,radial:forms.medusoid,predator:forms.raptorial,colony:forms.colonial,fin:level("fins")/10+superOf("fins")*.55,stiffness:1+forms.carapace*.22};
}
const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const unit=(x,y,fa=0)=>{const d=Math.hypot(x,y);return d>1e-6?{x:x/d,y:y/d}:{x:Math.cos(fa),y:Math.sin(fa)};};
export function resetBodyRig(p){
 const m=morphology(p),a=Number.isFinite(p.face)?p.face:0,r=p.r||20,dx=Math.cos(a),dy=Math.sin(a),nodes=[];
 for(let i=0;i<m.segments;i++){const d=r*(.70+(i+1)*m.spacing),x=p.x-dx*d,y=p.y-dy*d;nodes.push({x,y,px:x,py:y});}
 p.bodyRig={angle:a,x:p.x,y:p.y,r,nodes,stretch:0,turn:0,morph:m,stamp:(p.muts||[]).length+":"+(p.forms||[]).length};return p.bodyRig;
}
function bodyMorph(p){const rig=p.bodyRig,stamp=(p.muts||[]).length+":"+(p.forms||[]).length;if(rig&&rig.stamp===stamp)return rig.morph;const m=morphology(p);if(rig){rig.morph=m;rig.stamp=stamp;}return m;}
export function advanceBodyRig(p,dt){
 const r=p.r||20;
 if(!p.bodyRig||Math.hypot(p.x-p.bodyRig.x,p.y-p.bodyRig.y)>Math.max(120,r*7))resetBodyRig(p);
 const rig=p.bodyRig,m=bodyMorph(p),h=clamp(dt||0,0,.08),a=Number.isFinite(p.face)?p.face:rig.angle,delta=angleDiff(a,rig.angle);
 rig.angle+=delta*(1-Math.exp(-h*7));rig.turn+=(delta-rig.turn)*(1-Math.exp(-h*4));
 const speed=Math.hypot(p.vx||0,p.vy||0);rig.stretch+=(Math.min(.13,speed/2800)-rig.stretch)*(1-Math.exp(-h*7));
 const dx=Math.cos(rig.angle),dy=Math.sin(rig.angle),length=r*m.spacing,root={x:p.x-dx*r*.69,y:p.y-dy*r*.69};
 while(rig.nodes.length<m.segments){const last=rig.nodes.at(-1)||root,prev=rig.nodes.at(-2)||root,v=unit(last.x-prev.x,last.y-prev.y,rig.angle+Math.PI),x=last.x+v.x*length,y=last.y+v.y*length;rig.nodes.push({x,y,px:x,py:y});}
 rig.nodes.length=m.segments;
 // A damped trailing spine. World-space drift contributes only while
 // moving, and global and local angular limits prevent accumulated whipping.
 const rest=rig.angle+Math.PI,drift=Math.min(1,speed/140);
 let prev=root,heading=rest;
 for(let i=0;i<rig.nodes.length;i++){
  const q=rig.nodes[i],oldX=q.x,oldY=q.y;
  const actual=Math.atan2(q.y-prev.y,q.x-prev.x),carried=Number.isFinite(q.heading)?q.heading:actual;
  const target=rest+.55*angleDiff(heading,rest)+.40*drift*clamp(angleDiff(actual,rest),-.72,.72);
  const diff=angleDiff(target,carried),next=carried+clamp(diff*(1-Math.exp(-h*(4.8+i*.08)*m.stiffness)),-h*4,h*4);
  const global=rest+clamp(angleDiff(next,rest),-.70,.70);
  heading+=clamp(angleDiff(global,heading),-.24,.24);
  q.x=prev.x+Math.cos(heading)*length;q.y=prev.y+Math.sin(heading)*length;q.heading=heading;
  q.px=oldX;q.py=oldY;prev=q;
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
const ARM_IDS=["scythe","whip","lance"],EMITTER_IDS=["arc","crown","prism","chorusfan"],GLAND_IDS=["acid","broodshot","mortar","gravity","echobud"];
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
export function drawWeaponOrgan(c,p,t,beat=0,aiming=false){
 const rig=weaponAnatomy(p,t,beat),{q,family,parts,anatomy:bio}=rig,m=rig.body.m,r=p.r,id=q.id,h=p.visual?.hue??q.hue,accent=q.accent;
 const col=(hh,l,a)=>"hsla("+hh+" 66% "+l+"% / "+a+")";
 const oval=(x,y,rx,ry,a,hh,alpha=.6)=>{c.save();c.translate(x,y);c.rotate(a);const g=c.createRadialGradient(-rx*.2,-ry*.2,0,0,0,Math.max(rx,ry));g.addColorStop(0,col(hh,73,.48*alpha));g.addColorStop(.6,col(hh,37,.65*alpha));g.addColorStop(1,col(hh,26,.5*alpha));c.beginPath();c.ellipse(0,0,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);c.fillStyle=g;c.fill();c.strokeStyle=col(hh,77,.65*alpha);c.lineWidth=Math.max(.6,r*.033);c.stroke();c.restore();};
 const tube=(root,elbow,tip,width,endWidth,hue,alpha)=>{const d=unit(elbow.x-root.x,elbow.y-root.y),e=unit(tip.x-elbow.x,tip.y-elbow.y),n={x:-d.y,y:d.x},nn={x:-e.y,y:e.x};c.beginPath();c.moveTo(root.x+n.x*width,root.y+n.y*width);c.quadraticCurveTo(elbow.x+nn.x*width,elbow.y+nn.y*width,tip.x+nn.x*endWidth,tip.y+nn.y*endWidth);c.lineTo(tip.x-nn.x*endWidth,tip.y-nn.y*endWidth);c.quadraticCurveTo(elbow.x-nn.x*width,elbow.y-nn.y*width,root.x-n.x*width,root.y-n.y*width);c.closePath();c.fillStyle=col(hue,45,.28*alpha);c.fill();c.strokeStyle=col(hue,78,.51*alpha);c.lineWidth=r*.035;c.stroke();c.beginPath();c.moveTo(root.x,root.y);c.quadraticCurveTo(elbow.x,elbow.y,tip.x,tip.y);c.strokeStyle=col(accent,80,.4*alpha);c.lineWidth=r*.025;c.stroke();};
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
  oval(root.x,root.y,ns*.12*rootPulse,ns*.115,root.angle,h,.9);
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
  else if(z==="echobud"){for(let j=0;j<4;j++){const a=angle+j*TAU/4,p={x:tip.x+Math.cos(a)*k*.10,y:tip.y+Math.sin(a)*k*.10};dot(p.x,p.y,k*.11,k*.075,a,j%2?h:accent);}dot(tip.x,tip.y,k*.07,k*.07);}
 }
 c.restore();
}
export function drawWeaponSweep(c,s){
 const u=sat(1-s.t/s.max),side=s.dir||1,span=s.arc||1.25,head=s.a+side*(-span+2*span*ease(u)),tail=s.a+side*(-span+2*span*ease(Math.max(0,u-.30))),fade=1-u;
 if(Math.abs(head-tail)<.001||fade<=0)return;
 c.save();c.lineCap="round";c.globalCompositeOperation="source-over";
 for(const [radius,width,alpha] of [[s.r*.96,8,.055],[s.r,3,.29],[s.r*.99,1,.38]]){
   c.beginPath();c.arc(s.x,s.y,radius,Math.min(tail,head),Math.max(tail,head));c.lineWidth=width;c.strokeStyle="hsla("+s.hue+" 76% 70% / "+alpha*fade+")";c.stroke();
 }c.restore();
}

// Player morphology is a separate renderer: the old NPC renderer remains unchanged.
export function drawEvolvedOrganism(c,p,t,beat=0){
 const r=p.r,b=bodyTransform(p,beat,t),m=b.m,rig=p.bodyRig||resetBodyRig(p),hue=Math.round(p.visual?.hue??(WEAPON_PALETTES[p.weaponId]||WEAPON_PALETTES.scythe)[0]);
 const color=(hh,l,a)=>"hsla("+hh+" 68% "+l+"% / "+a+")";
 const line=(pts,hh,a=.5,w=.033)=>{c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=color(hh,78,a);c.lineWidth=w;c.stroke();};
 const cell=(x,y,rx,ry,a=0,hh=hue,alpha=1)=>{c.save();c.translate(x,y);c.rotate(a);rx=Math.max(.015,rx);ry=Math.max(.015,ry);const gr=c.createRadialGradient(-rx*.25,-ry*.25,0,0,0,Math.max(rx,ry));gr.addColorStop(0,color(hh,79,.42*alpha));gr.addColorStop(.55,color(hh,43,.36*alpha));gr.addColorStop(1,color(hh,29,.25*alpha));c.beginPath();c.ellipse(0,0,rx,ry,0,0,TAU);c.fillStyle=gr;c.fill();c.strokeStyle=color(hh,82,.48*alpha);c.lineWidth=.027;c.stroke();c.restore();};
 c.save();c.globalCompositeOperation="source-over";c.globalAlpha=p.iframes>0?.72:1;
 // Tail has independent world-space inertia. Segments overlap into continuous tissue.
 const nodes=rig.nodes;
 for(let i=nodes.length-1;i>=0;i--){const q=nodes[i],prev=nodes[i-1]||localWorld(p,-.69,0,rig.angle),a=Math.atan2(prev.y-q.y,prev.x-q.x),u=(i+1)/nodes.length,sz=.48*(1-u*.78)+.055;
  c.save();c.translate(q.x,q.y);c.rotate(a);c.scale(r,r);cell(0,0,m.spacing*.64,sz,0,hue,.89);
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
 cell(0,0,len,width,0,hue,1);
 if(m.armor){const n=2+m.armor*2;for(let i=0;i<n;i++){const a=(i+.5)*TAU/n,x=Math.cos(a)*len*.75,y=Math.sin(a)*width*.79;cell(x,y,.20+Math.min(.11,m.armor*.013),.14+Math.min(.11,m.armor*.012),a+Math.PI/2,(hue+20)%360,1);line([[x,y],[x+Math.cos(a)*.16,y+Math.sin(a)*.16]],(hue+20)%360,.58);}}
 if(m.colony){for(let i=0;i<m.colony*2;i++){const a=(i%2?1:-1)*(Math.PI*.55+Math.floor(i/2)*.19);cell(Math.cos(a)*len*.87,Math.sin(a)*width*.91,.23+Math.min(.10,i*.02),.20,0,(hue+60)%360,.9);}}
 if(m.predator){const n=Math.min(8,m.predator+1);for(const side of [-1,1])for(let i=0;i<n;i++){const x=len*.53+i*.06,y=side*(.12+i*.048);line([[x,y],[x+.24+m.predator*.014,y+side*.06],[x+.15,y+side*.12]],(hue+35)%360,.68,.048);}}
 const pulse=1+.10*Math.sin(t*4)+beat*.14;cell(-.12,0,.24*pulse,.25*pulse,0,hue,.95);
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

export function drawOrganism(c,p,t,beat=0){
 if(p.kind==='player'){drawEvolvedOrganism(c,p,t,beat);return;}
 const player=p.kind==="player",r=p.r,hue=player?Math.round(p.visual?.hue??(WEAPON_PALETTES[p.weaponId]||WEAPON_PALETTES.scythe)[0]):Math.round((p.hue??.4)*360);
 const bossForms=["Raptorial","Serpentine","Colonial","Medusoid","Medusoid","Raptorial","Carapace","Medusoid"];
 const form=player?p.form:p.boss?(bossForms[p.depthIndex??0]||"Medusoid"):({grazer:"Serpentine",hunter:"Raptorial",lancer:"Raptorial",urchin:"Carapace",mite:"Colonial",leviathan:"Medusoid",skitter:"Raptorial",burster:"Medusoid",leech:"Serpentine",bulwark:"Carapace",harrier:"Raptorial",brood:"Colonial",mimic:"Medusoid"}[p.kind]||"Primitive");
 const n=id=>player?(id==="pulse"?Math.max(count(p,id),p.arsenal?.pulse||0):count(p,id)):0, color=(l,a=1,h=hue)=>"hsla("+h+" 80% "+l+"% / "+a+")";
 c.save();c.translate(p.x,p.y);c.rotate(p.face||0);c.scale(r*(1+.065*beat+.025*Math.sin(t*3+(p.wob||0))),r*(1+.095*beat-.025*Math.sin(t*3+(p.wob||0))));c.globalCompositeOperation="source-over";
 c.globalAlpha=player&&p.iframes>0?.72:1;
 const glow=c.createRadialGradient(0,0,.1,0,0,2.5);glow.addColorStop(0,color(60,.18+beat*.10+(player?Math.max(0,1-(p.visual?.age??1)/.25)*.08:0)));glow.addColorStop(1,color(60,0));c.fillStyle=glow;c.beginPath();c.arc(0,0,2.5,0,TAU);c.fill();
 const line=(pts,stroke,w=.035)=>{c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=stroke;c.lineWidth=w;c.stroke();};
 const cell=(x,y,rx,ry,angle=0,h=hue,alpha=1)=>{c.save();c.translate(x,y);c.rotate(angle);const g=c.createRadialGradient(-rx*.25,-ry*.3,0,0,0,Math.max(rx,ry));g.addColorStop(0,color(78,.56*alpha,h));g.addColorStop(.25,color(52,.4*alpha,h));g.addColorStop(.72,color(28,.35*alpha,h));g.addColorStop(1,color(55,.22*alpha,h));c.beginPath();c.ellipse(0,0,rx,ry,0,0,TAU);c.fillStyle=g;c.fill();c.lineWidth=.035;c.strokeStyle=color(80,.55*alpha,h);c.stroke();c.beginPath();c.ellipse(-rx*.09,0,rx*.37,ry*.39,0,0,TAU);c.strokeStyle=color(75,.44*alpha,h);c.lineWidth=.022;c.stroke();c.restore();};
 const length=p.boss?3:form==="Serpentine"?5:form==="Colonial"?4:form==="Medusoid"?2:3,grow=player?Math.min(1,(p.stage||1)-1):0;
 for(let i=length+grow;i>=1;i--){const s=Math.max(.12,.55-i*.055),x=-i*.43,y=Math.sin(t*5-i*.68+(p.wob||0))*.075*i;cell(x,y,s*1.2,s);if(form==="Serpentine"||n("fins"))for(const side of [-1,1]){const reach=.24+Math.min(4,n("fins"))*.12;line([[x,y],[x-.13,y+side*(s+reach)],[x-.53,y+side*(s+reach*.6)]],color(80,.65),.026);}}
 const width=p.boss?1.02:form==="Carapace"?1.05:form==="Medusoid"?1.03:form==="Raptorial"?.68:.76;cell(0,0,form==="Raptorial"?1.07:.83,width,0,hue,n("ghost")?.6:1);
 for(let i=0;i<20;i++){const a=i*TAU/20,x=Math.cos(a)*.83,y=Math.sin(a)*width,wig=.10+.06*Math.sin(t*8+i);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a+.5)*wig*2,y+Math.sin(a+.5)*wig*2,x+Math.cos(a)*wig*2,y+Math.sin(a)*wig*2);c.strokeStyle=color(72,.37);c.lineWidth=.018;c.stroke();}
 const pulse=1+.12*Math.sin(t*5)+beat*.15;cell(-.15,0,.20*pulse,.26*pulse,0,n("heart")?340:hue);
 for(const side of [-1,1]){line([[-.6,0],[-.25,side*.30],[.35,side*.32],[.60,side*.19]],color(82,.48),.022);cell(.35,side*.29,.085,.12,0,180);}
 const spokes=p.boss?16:form==="Medusoid"?12:form==="Carapace"?10:6;
 for(let i=0;i<spokes;i++){const a=i*TAU/spokes,x=Math.cos(a)*.68,y=Math.sin(a)*width*.85,tip=1+.12*Math.sin(t*6+i);if(form==="Medusoid"||form==="Carapace"||n("spines")){const l=p.boss?(p.thorned?.66:.45):form==="Medusoid"?.52:p.kind==="urchin"?.56:.22+Math.min(5,n("spines"))*.11;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a+.5)*l,y+Math.sin(a+.5)*l,x+Math.cos(a)*l*tip,y+Math.sin(a)*l*tip);c.strokeStyle=color(80,.8,n("spines")?45:hue);c.lineWidth=.025;c.stroke();}}
 for(const side of [-1,1]){
 if(n("fins")){c.beginPath();c.moveTo(-.1,side*.4);c.quadraticCurveTo(-.6,side*(1.25+.15*Math.sin(t*8)),-1.1,side*.46);c.closePath();c.fillStyle=color(65,.18);c.fill();c.strokeStyle=color(85,.7);c.lineWidth=.025;c.stroke();}
 if(n("sonar")){c.beginPath();c.moveTo(.45,side*.42);c.bezierCurveTo(.9,side*.9,1.2,side*.7,1.4,side*(.65+.1*Math.sin(t*5)));c.strokeStyle=color(80,.85,190);c.stroke();cell(1.4,side*(.65+.1*Math.sin(t*5)),.07,.07,0,190);}
 if(n("needle")||form==="Colonial"){cell(-.45,side*1.04,.23,.20,0,48);line([[-.48,side*.6],[-.45,side*.95]],color(75,.7,48));}
 if(n("rail")||p.kind==="lancer"){line([[.43,side*.18],[1.12,side*.10],[1.36,side*.025]],color(85,.95,45),.06);}
 }
 if(n("pulse")){cell(-.3,0,.38*pulse,.42*pulse,0,275);c.strokeStyle=color(75,.65,275);c.lineWidth=.035;c.beginPath();c.ellipse(-.3,0,.51*pulse,.51*pulse,0,0,TAU);c.stroke();}
 for(const [id,ox,oy,hh] of [["splinter",.12,.55,35],["arc",-.2,.56,195],["acid",-.48,0,105],["mine",-.8,0,32],["parasite",.2,-.54,335],["lance",.76,0,45],["barbs",0,-.56,90],["regen",-.12,0,125],["gills",-.42,.45,180],["choir",-.42,-.45,290]])if(n(id))cell(ox,oy,.13+Math.min(4,n(id))*.035,.18,0,hh,.9);
 if(n("over"))for(let i=0;i<5;i++){const x=-.6+i*.24;line([[x,-.3],[x+.1,0],[x-.04,.3]],color(85,.9,48),.027);}
 if(n("ghost")){c.beginPath();c.ellipse(0,0,1.03,width*1.16,0,0,TAU);c.strokeStyle=color(80,.35,205);c.lineWidth=.018;c.stroke();}
 if(p.boss){for(let i=0;i<8;i++){const a=i*TAU/8;cell(Math.cos(a)*.55,Math.sin(a)*.55,.14,.20,a,350);}}
 if(player&&p.muts.some(m=>m.super)){const n=p.muts.filter(m=>m.super).length;for(let i=0;i<Math.min(12,n*2);i++){const a=i*TAU/Math.min(12,n*2)+t*.3;cell(Math.cos(a)*.77,Math.sin(a)*width,.09,.12,a,45);}}
 const jaw=.24+Math.min(.48,n("maw")*.10)+(form==="Raptorial"?.13:0);c.beginPath();c.ellipse(.74,0,.20,jaw,0,-Math.PI/2,Math.PI/2);c.strokeStyle=color(85,.9);c.lineWidth=.045;c.stroke();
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
export function drawHabitat(c,props,t,cam,w,h,beat=0){
 for(const p of props){
  const x=cam.x+(p.x-cam.x)*p.layer,y=cam.y+(p.y-cam.y)*p.layer;
  if(Math.abs(x-cam.x)>w*.5+p.s*3||Math.abs(y-cam.y)>h*.5+p.s*3)continue;
  c.save();c.translate(x,y);c.rotate(p.angle);const swell=1+beat*(["rock","shelf","crystal"].includes(p.kind)?.035:.12);c.scale(p.s*swell,p.s*swell);
  const col=(l,a)=>"hsla("+p.hue+" 55% "+Math.min(90,l+beat*9)+"% / "+Math.min(1,a*(1+beat*.25))+")",wave=Math.sin(t*.8+p.seed);
  c.lineCap="round";c.lineJoin="round";c.strokeStyle=col(48,.4);c.fillStyle=col(22,.5);c.lineWidth=.045;
  if(p.kind==="grass"||p.kind==="kelp"){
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
export function drawHabitatBoundary(c,zone,world,t,cam,w,h,beat=0){
 const theme=RIM_THEMES[zone],R=world*.5,C=R,N=Math.max(80,Math.ceil(TAU*R/84)),step=TAU/N;
 if(R-Math.hypot(cam.x-C,cam.y-C)>Math.hypot(w,h)*.5+220)return;
 const col=(l,alpha=1,hue=theme.h)=>"hsla("+hue+" 46% "+l+"% / "+alpha+")";
 c.save();c.globalCompositeOperation="source-over";c.globalAlpha=1;
 c.beginPath();c.rect(cam.x-w*.5-250,cam.y-h*.5-250,w+500,h+500);c.moveTo(C+R,C);c.arc(C,C,R,0,TAU);c.fillStyle=col(5);c.fill("evenodd");
 const props=[];
 for(let i=0;i<N;i++){
  const angle=i*step,xx=C+Math.cos(angle)*R,yy=C+Math.sin(angle)*R;
  if(Math.abs(xx-cam.x)>w*.5+240||Math.abs(yy-cam.y)>h*.5+240)continue;
  const seed=rimHash(i,zone),next=rimHash((i+1)%N,zone),halfW=R*step*.54,thick=135+seed*100;
  c.save();c.translate(xx,yy);c.rotate(angle+Math.PI*.5);
  const inside=-3-seed*12,grad=c.createLinearGradient(0,-thick,0,inside);
  grad.addColorStop(0,col(5));grad.addColorStop(.48,col(theme.l*.64));grad.addColorStop(1,col(theme.l+seed*8+beat*2));
  c.fillStyle=grad;c.strokeStyle=col(theme.l+10,.32);c.lineWidth=1.2;
  // positive local y points inward; thick terrain extends outward.
  c.beginPath();c.moveTo(-halfW-6,inside);c.lineTo(-halfW*.55,inside-4);c.lineTo(0,inside+seed*8);c.lineTo(halfW*.65,inside-3);c.lineTo(halfW+6,-3-next*12);c.lineTo(halfW+19,-thick);c.lineTo(-halfW-19,-thick);c.closePath();c.fill();c.stroke();
  for(let j=0;j<3;j++){const k=rimHash(i*7+j+83,zone),x=(k-.5)*halfW*1.8,y=-18-j*33-k*18;c.beginPath();c.moveTo(x-halfW*.24,y-10);c.lineTo(x+halfW*.06,y);c.lineTo(x+halfW*.21,y-13);c.strokeStyle=col(theme.l+15,.18);c.lineWidth=1.4;c.stroke();}
  if(zone===7){for(let j=0;j<3;j++){const x=(j-1)*halfW*.7,y=-24-rimHash(i+j*4,zone)*26;c.beginPath();c.ellipse(x,y,14+seed*12,9+seed*7,seed,0,TAU);c.fillStyle=col(30,.32);c.fill();c.strokeStyle=col(42,.36);c.stroke();}}
  c.restore();
  const offset=18+seed*15;props.push({x:C+Math.cos(angle)*(R+offset),y:C+Math.sin(angle)*(R+offset),angle:angle-Math.PI*.5,layer:1,s:44+seed*43,kind:theme.k[i%theme.k.length],hue:theme.h+(seed-.5)*32,seed:seed*TAU});
 }
 drawHabitat(c,props,t,cam,w,h,beat);c.restore();
}

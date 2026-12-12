// Functional biological parts, body plans, and combinatorial adaptations.
export const ROW_SIZE=4;
export const dnaCost=p=>32+12*p.nodes+18*Math.floor(p.nodes/ROW_SIZE);
const count=(p,id)=>p.muts.filter(m=>m.id===id&&!m.super).length;
const FORMS=[
{id:"serpentine",name:"Serpentine",glyph:"〰",desc:"Segmented swimmer · +18% speed",tags:["fins","ghost"],apply(p){p.speedMul*=1.18;}},
{id:"carapace",name:"Carapace",glyph:"⬡",desc:"Armored membrane · 20% less damage",tags:["membrane","heart"],apply(p){p.damageTaken=(p.damageTaken||1)*.8;}},
{id:"medusoid",name:"Medusoid",glyph:"◉",desc:"Radial bell · +22% weapon reach",tags:["reach","sonar"],apply(p){p.weaponReach=(p.weaponReach||1)*1.22;p.lureRange=(p.lureRange||1)*1.1;}},
{id:"raptorial",name:"Raptorial",glyph:"⟫",desc:"Predatory head · +20% damage",tags:["damage","crit"],apply(p){p.weaponDamage=(p.weaponDamage||1)*1.2;}},
{id:"colonial",name:"Colonial",glyph:"✣",desc:"Symbiotic clusters · 18% faster weapons",tags:["multi","over"],apply(p){p.coolMul*=.82;}}
];
export function formsFor(p){return FORMS.map(f=>({...f,form:true,score:f.tags.reduce((n,id)=>n+count(p,id),0)+Math.random()*.25})).sort((a,b)=>b.score-a.score).slice(0,3);}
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
// Both arms close simultaneously, then reopen gently for the next strike.
const SCYTHE_CLOSE=.72;
export function scytheOpening(u,idle=.91){
 return u<SCYTHE_CLOSE?1.25*(1-ease(u/SCYTHE_CLOSE)):idle*ease((u-SCYTHE_CLOSE)/(1-SCYTHE_CLOSE));
}
export function scytheArms(q){
 const open=q.sweep,len=q.x;
 return [-1,1].map(side=>({side,rootX:.32,rootY:side*.40,
 elbowX:1.45*Math.cos(open+.42),elbowY:side*(.42+1.15*Math.sin(open+.42)),
 tipX:len*Math.cos(open),tipY:side*len*Math.sin(open)}));
}
export function initWeaponVisual(p,instant=false){
 const hue=(WEAPON_PALETTES[p.weaponId]||WEAPON_PALETTES.scythe)[0],old=p.visual;
 p.visual={hue:instant||!old?hue:old.hue,targetHue:hue,age:1,duration:.24,dir:old?.dir||1,fireAngle:p.aimFace||0,interval:1,reach:p.r*4};
}
export function advanceWeaponVisual(p,dt){
 if(!p.visual)initWeaponVisual(p,true);
 const v=p.visual,delta=((v.targetHue-v.hue+540)%360)-180;
 v.hue=(v.hue+delta*(1-Math.exp(-dt*12))+360)%360;v.age+=dt;
}
export function triggerWeaponVisual(p,stats,angle){
 if(!p.visual)initWeaponVisual(p,true);
 const v=p.visual;v.age=0;v.duration=Math.min(stats.interval,.27);v.dir=-v.dir;v.fireAngle=angle;v.reach=stats.reach;v.interval=stats.interval;
}
// The same pose defines the rendered organ and its muzzle. All dimensions are in body radii.
export function weaponPose(p,t=0,beat=0){
 const id=p.weaponId||"scythe",v=p.visual||{age:1,duration:.24,dir:1,fireAngle:p.aimFace||0,interval:1,reach:p.r*4};
 const u=sat(v.age/Math.max(.04,v.duration)),f=1-u,hot=Math.pow(f,2),idle=Math.sin(t*4+(p.wob||0)),base=p.aimFace??p.face??0;
 const active=u<1,charge=!active&&p.weaponCd>0?sat(1-p.weaponCd/Math.max(.075,v.interval)):0;
 let a=base,x=2,y=0,bend=.12*idle,bulge=1+.055*beat,sweep=0,side=v.dir;
 if(id==="scythe"){
  sweep=active?scytheOpening(u):.91+.055*idle;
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
export function weaponTip(p,t=0,beat=0,aim=null){
 const q=weaponPose(p,t,beat),a=aim??q.a,r=p.r;
 return {x:p.x+r*(q.x*Math.cos(a)-q.y*Math.sin(a)),y:p.y+r*(q.x*Math.sin(a)+q.y*Math.cos(a)),angle:a};
}
export function drawWeaponOrgan(c,p,t,beat=0,aiming=false){
 const q=weaponPose(p,t,beat),r=p.r,{id,x,y,hue,accent,hot,charge,bulge,side}=q;
 const h=(l,alpha=1,k=hue)=>"hsla("+k+" 76% "+Math.min(79,l)+"% / "+Math.min(.56,alpha*.64)+")";
 c.save();c.translate(p.x,p.y);c.rotate(q.a);c.scale(r,r);c.lineJoin="round";c.lineCap="round";c.globalCompositeOperation="source-over";c.globalAlpha=p.iframes>0?.72:1;
 const gradient=(x1,y1,x2,y2,k=hue)=>{const g=c.createLinearGradient(x1,y1,x2,y2);g.addColorStop(0,h(28,.40,k));g.addColorStop(.38,h(52,.61,k));g.addColorStop(.68,h(74,.70,k));g.addColorStop(1,h(46,.34,k));return g;};
 const path=(f,k=hue,w=.045)=>{c.beginPath();f();c.closePath();c.fillStyle=gradient(0,-.6,x,.4,k);c.fill();c.strokeStyle=h(79,.8,k);c.lineWidth=w;c.stroke();};
 const vein=(pts,k=accent,w=.035,alpha=.7)=>{c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=h(82,alpha,k);c.lineWidth=w;c.stroke();};
 const sac=(xx,yy,rx,ry,k=hue)=>{const g=c.createRadialGradient(xx-rx*.23,yy-ry*.25,0,xx,yy,Math.max(rx,ry));g.addColorStop(0,h(78,.80,k));g.addColorStop(.35,h(52,.60,k));g.addColorStop(1,h(38,.34,k));c.fillStyle=g;c.strokeStyle=h(77,.65,k);c.lineWidth=.045;c.beginPath();c.ellipse(xx,yy,rx,ry,0,0,TAU);c.fill();c.stroke();};
 const glow=(xx,yy,rr,k=hue,alpha=.35)=>{const g=c.createRadialGradient(xx,yy,0,xx,yy,rr);g.addColorStop(0,h(76,alpha*.48,k));g.addColorStop(.25,h(62,alpha*.26,k));g.addColorStop(1,h(60,0,k));c.fillStyle=g;c.beginPath();c.arc(xx,yy,rr,0,TAU);c.fill();};
 // Muscular roots anchor the independently aimed organ to the body.
 if(id!=="scythe"){sac(.30,0,.46,.38*bulge);sac(.51,-.29,.31,.19,accent);sac(.51,.29,.31,.19,accent);}
 if(id==="scythe"){
  for(const arm of scytheArms(q)){
   const {side:sy,rootX:rx,rootY:ry,elbowX:ex,elbowY:ey,tipX:tx,tipY:ty}=arm;
   sac(rx,ry,.32,.24*bulge,hue);
   // A curved muscular upper arm and a jointed chitin blade on each flank.
   path(()=>{c.moveTo(rx-.16,ry-sy*.17);c.quadraticCurveTo(ex*.48,ey+sy*.24,ex,ey+sy*.16);c.quadraticCurveTo(ex+.23,ey,ex-.10,ey-sy*.18);c.quadraticCurveTo(ex*.54,ey-sy*.33,rx+.14,ry-sy*.12);},hue,.032);
   sac(ex,ey,.23,.20,accent);
   const mx=(ex+tx)*.5,my=(ey+ty)*.5;
   path(()=>{c.moveTo(ex-.10,ey+sy*.13);c.quadraticCurveTo(mx+.22,my+sy*.58,tx,ty);c.quadraticCurveTo(mx+.03,my+sy*.13,ex+.10,ey-sy*.13);c.quadraticCurveTo(ex-.25,ey-sy*.06,ex-.10,ey+sy*.13);},accent,.033);
   c.beginPath();c.moveTo(ex-.10,ey+sy*.13);c.quadraticCurveTo(mx+.22,my+sy*.58,tx,ty);c.strokeStyle=h(78,.69,accent);c.lineWidth=.038;c.stroke();
   vein([[rx,ry],[ex*.65,ey*.70],[ex,ey]],hue,.027,.52);
   for(let j=1;j<=3;j++){const k=j/4,xx=ex+(tx-ex)*k,yy=ey+(ty-ey)*k;vein([[xx,yy+sy*.10],[xx+.08,yy+sy*.22]],hue,.023,.45);}
   glow(tx,ty,.38,accent,.10+hot*.14);
  }
 }else if(id==="needle"){
  for(const s of [-1,1])sac(.67,s*.41,.61,.27*bulge,accent);
  path(()=>{c.moveTo(.25,-.24);c.bezierCurveTo(.75,-.52,x*.68,-.37,x,-.13);c.lineTo(x,.13);c.bezierCurveTo(x*.68,.37,.75,.52,.25,.24);},hue);
  for(let j=0;j<5;j++){const xx=.65+j*(x-.75)/5;c.beginPath();c.ellipse(xx,0,.095,.29*(1-j*.07)*bulge,0,0,TAU);c.strokeStyle=h(80,.55,accent);c.lineWidth=.05;c.stroke();}
  for(const s of [-1,1])vein([[.43,s*.39],[1.07,s*.24],[x-.2,s*.13]],accent,.045);
  sac(x,0,.11,.14+hot*.1,accent);glow(x,0,.45+hot*.45,hue,.12+hot*.65);
  if(aiming&&charge>.5){path(()=>{c.moveTo(x-.04,-.04);c.lineTo(x+.25,0);c.lineTo(x-.04,.04);},accent,.025);}
 }else if(id==="arc"){
  const bend=q.bend;
  for(const s of [-1,1]){path(()=>{c.moveTo(.35,s*.19);c.bezierCurveTo(.95,s*.8+bend,x*.65,s*.55,x-.12,y+s*.07);c.bezierCurveTo(x*.61,s*.13,.8,s*.3,.35,s*.19);},accent,.032);}
  path(()=>{c.moveTo(.25,-.20);c.bezierCurveTo(.95,bend-.36,x*.68,y-.28,x,y-.07);c.lineTo(x,y+.07);c.bezierCurveTo(x*.68,y+.26,.95,bend+.34,.25,.20);},hue);
  for(let j=0;j<5;j++){const u=j/5,xx=.52+(x-.72)*u,yy=Math.sin(u*Math.PI)*bend+y*u;sac(xx,yy,.11,.10,accent);}
  sac(x,y,.13+.08*hot,.13+.08*hot,accent);glow(x,y,.7+.65*hot,accent,.18+hot*.6);
  if(q.active){for(const s of [-1,1])vein([[x-.28,y],[x+.08,y+s*.23],[x+.24,y+s*.09],[x+.42,y+s*.31]],accent,.045,.8*hot);}
 }else if(id==="acid"){
  for(const s of [-1,1]){sac(.72,s*.46,.65*bulge,.42*bulge,accent);sac(.39,s*.22,.25,.17,hue);vein([[.16,s*.25],[.65,s*.49],[1.13,s*.28]],hue,.055,.65);}
  path(()=>{c.moveTo(.37,-.33*bulge);c.bezierCurveTo(.96,-.61*bulge,x*.78,-.29,x,-.10-hot*.09);c.lineTo(x,.10+hot*.09);c.bezierCurveTo(x*.78,.29,.96,.61*bulge,.37,.33*bulge);},hue);
  sac(1.12,0,.34*bulge,.27*bulge,accent);
  c.beginPath();c.ellipse(x,0,.10+hot*.05,.16+hot*.13,0,0,TAU);c.fillStyle=h(8,.95);c.fill();c.strokeStyle=h(88,.85,accent);c.lineWidth=.065;c.stroke();
  glow(x,0,.54+hot*.5,accent,.14+hot*.53);
  for(let j=0;j<3;j++){const u=(j+.5)/3;glow(.57+u*.63,.17*Math.sin(t*6+j),.10,accent,.4);}
 }else if(id==="lance"){
  for(const s of [-1,1]){sac(.75,s*.36,.62,.28*bulge,accent);vein([[.35,s*.45],[1.11,s*.27],[x*.78,s*.10]],accent,.075);}
  for(let j=0;j<4;j++){const start=.50+j*(x-.75)/4,end=start+(x-.55)/3;path(()=>{c.moveTo(start,-.26+j*.035);c.lineTo(end,-.16+j*.023);c.lineTo(end,.16-j*.023);c.lineTo(start,.26-j*.035);},hue,.04);}
  path(()=>{c.moveTo(x*.62,-.16);c.quadraticCurveTo(x*.85,-.13,x,0);c.quadraticCurveTo(x*.85,.13,x*.62,.16);},accent,.045);
  vein([[.55,0],[x*.68,-.035],[x,0]],accent,.05,.88);glow(x-.10,0,.36,accent,.15+hot*.3);
 }else if(id==="whip"){
  path(()=>{c.moveTo(.24,-.24);c.bezierCurveTo(.85,q.bend-.55,x*.66,y-.40,x,y);c.bezierCurveTo(x*.65,y+.26,.8,q.bend+.32,.24,.24);},hue);
  for(let j=0;j<7;j++){const u=j/7,xx=.56+u*(x-.62),yy=Math.sin(u*Math.PI)*q.bend+y*u;sac(xx,yy,.14*(1-u*.6),.15*(1-u*.6),accent);}
  glow(x,y,.45,accent,.15+hot*.24);
 }else if(id==="broodshot"){
  for(const s of [-1,1])for(let j=0;j<3;j++){sac(.65+j*.3,s*(.5-j*.075),.26,.25*bulge,accent);}
  path(()=>{c.moveTo(.38,-.29);c.quadraticCurveTo(x*.7,-.42,x,-.14);c.lineTo(x,.14);c.quadraticCurveTo(x*.7,.42,.38,.29);},hue);
  sac(x-.12,0,.16+.08*hot,.17,accent);
 }else if(id==="crown"){
  for(let j=-2;j<=2;j++){const a=j*.45,xx=x*Math.cos(a),yy=x*Math.sin(a);path(()=>{c.moveTo(.30,-.18);c.quadraticCurveTo(xx*.65,yy+.24,xx,yy);c.quadraticCurveTo(xx*.63,yy-.24,.30,.18);},j%2?accent:hue);sac(xx,yy,.12*bulge,.16*bulge,accent);}
  glow(x,0,.6,accent,.16+hot*.32);
 }else if(id==="mortar"){
  for(const s of [-1,1])sac(.7,s*.43,.52,.38*bulge,accent);
  path(()=>{c.moveTo(.35,-.38);c.quadraticCurveTo(x*.65,-.53,x,-.23);c.lineTo(x,.23);c.quadraticCurveTo(x*.65,.53,.35,.38);},hue);
  sac(x,0,.18,.24,accent);glow(x,0,.55,accent,.2+hot*.3);
 }else if(id==="prism"){
  for(const s of [-1,1]){path(()=>{c.moveTo(.3,s*.34);c.lineTo(1.12,s*.58);c.lineTo(x,s*.04);c.lineTo(.65,s*.12);},accent);vein([[.55,s*.3],[1.2,s*.27],[x,0]],hue,.045,.6);}
  sac(x-.12,0,.15,.19,accent);glow(x,0,.55,accent,.2+hot*.4);
 }else if(id==="gravity"){
  for(const s of [-1,1]){path(()=>{c.moveTo(.3,s*.24);c.bezierCurveTo(.65,s*.80,x*.9,s*.7,x,s*.12);c.quadraticCurveTo(x*.65,s*.13,.3,s*.24);},accent);}
  sac(x-.24,0,.42*bulge,.42*bulge,hue);c.beginPath();c.arc(x-.24,0,.22,0,TAU);c.strokeStyle=h(72,.65,accent);c.stroke();glow(x,0,.62,accent,.15+charge*.3);
 }else if(id==="chorusfan"){
  for(let j=-1;j<=1;j++){const yy=j*.55;path(()=>{c.moveTo(.32,-.20);c.quadraticCurveTo(x*.7,yy-.35,x,yy);c.quadraticCurveTo(x*.64,yy+.28,.32,.20);},j?accent:hue);sac(x-.13,yy,.13,.20*bulge,accent);}
  glow(x,0,.62,accent,.12+hot*.30);
 }else if(id==="cryospike"){
  for(const s of [-1,1]){path(()=>{c.moveTo(.35,s*.35);c.lineTo(1.25,s*.60);c.lineTo(x,s*.07);c.lineTo(1.4,s*.20);},accent);vein([[.5,s*.3],[1.25,s*.43],[x,s*.07]],hue,.045,.6);}
  path(()=>{c.moveTo(.4,-.12);c.lineTo(x,0);c.lineTo(.4,.12);},hue);glow(x,0,.42,accent,.12+hot*.25);
 }else if(id==="echobud"){
  for(const s of [-1,1]){sac(.74,s*.40,.43,.32*bulge,accent);sac(1.15,s*.32,.3,.25*bulge,hue);}
  sac(x-.25,0,.46*bulge,.42*bulge,hue);sac(x-.06,0,.16,.20,accent);glow(x,0,.5,accent,.13+hot*.3);
 }else if(id==="rail"){
  for(const s of [-1,1]){sac(.66,s*.42,.55,.27*bulge,accent);path(()=>{c.moveTo(.42,s*.31);c.bezierCurveTo(1.09,s*(.90+charge*.18),x*.75,s*.50,x,s*.16);c.lineTo(x*.70,s*.15);c.quadraticCurveTo(1.02,s*.30,.42,s*.31);},hue);
   for(let j=0;j<4;j++){const xx=.65+j*.34;vein([[xx,s*.42],[xx+.15,s*(.63+charge*.1)],[xx+.25,s*.32]],accent,.055,.5+charge*.4);}}
  path(()=>{c.moveTo(.45,-.18);c.lineTo(x*.82,-.12);c.lineTo(x,0);c.lineTo(x*.82,.12);c.lineTo(.45,.18);},accent);
  vein([[.5,0],[x,0]],accent,.075,.52+.45*Math.max(hot,charge));glow(x,0,.50+charge*.5+hot*.65,accent,.15+Math.max(hot,charge)*.55);
 }
 c.restore();
}
export function drawWeaponSweep(c,s){
 const u=sat(1-s.t/s.max),head=scytheOpening(Math.min(u,SCYTHE_CLOSE)),tail=scytheOpening(Math.max(0,Math.min(u-.36,SCYTHE_CLOSE))),fade=1-ease(Math.max(0,(u-SCYTHE_CLOSE)/(1-SCYTHE_CLOSE)));
 if(tail-head<.01||fade<=0)return;
 c.save();c.lineCap="round";c.globalCompositeOperation="source-over";
 for(const side of [-1,1]){
  for(const [radius,width,alpha] of [[s.r*.96,8,.055],[s.r,3,.29],[s.r*.99,1,.38]]){
   c.beginPath();c.arc(s.x,s.y,radius,s.a+side*tail,s.a+side*head,side>0);c.lineWidth=width;c.strokeStyle="hsla("+s.hue+" 76% 70% / "+alpha*fade+")";c.stroke();
  }
 }c.restore();
}

export function drawOrganism(c,p,t,beat=0){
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

// Resonator: selection and firing patterns share the actual 16th-note grid.
export const RESONATOR_MODES=Object.freeze([
 {id:"rupture",name:"Rupture",hue:46,color:"#ffd052",speed:310,r:22,damage:4.2,interval:.28,life:1.1,radius:155,steps:[0]},
 {id:"arc",name:"Arc",hue:184,color:"#4ce9ff",speed:760,r:7,damage:1,interval:.30,life:1.5,radius:170,steps:[2,6,10,14]},
 {id:"venom",name:"Venom",hue:114,color:"#77ed61",speed:600,r:8,damage:1.15,interval:.36,life:3,radius:95,steps:[0,4,8,12]},
 {id:"vortex",name:"Vortex",hue:271,color:"#b18aff",speed:340,r:14,damage:1.55,interval:.40,life:1.8,radius:140,steps:[0,6,12]},
 {id:"parasite",name:"Parasite",hue:321,color:"#f563cd",speed:440,r:12,damage:2.0,interval:.44,life:2.4,radius:200,steps:[0,8]},
 {id:"cryostasis",name:"Cryostasis",hue:207,color:"#a6d8ff",speed:510,r:9,damage:.9,interval:.37,life:2,radius:95,steps:[2,6,10,14]},
 {id:"hemorrhage",name:"Hemorrhage",hue:0,color:"#ff4141",speed:690,r:9,damage:1.35,interval:.34,life:3.0,radius:95,steps:[0,6,12]},
 {id:"inferno",name:"Inferno",hue:27,color:"#ff963d",speed:580,r:10,damage:1.0,interval:.36,life:2.2,radius:105,steps:[2,6,10,14]}
].map(m=>Object.freeze({...m,steps:Object.freeze(m.steps)})));
export const RESONATOR_SELECTION=Object.freeze(RESONATOR_MODES.flatMap(m=>[m.id,m.id]));
// The filler is not a selectable ninth mode. Its base damage equals the ordinary Needle Cannon.
export const RESONATOR_FILLER=Object.freeze({id:"universal",name:"Universal",hue:0,color:"#e6edf2",speed:860,r:4,damage:36/155});
export const resonatorMode=id=>id==="universal"?RESONATOR_FILLER:RESONATOR_MODES.find(m=>m.id===id)||RESONATOR_MODES[0];
const barStep=s=>((Math.floor(Number.isFinite(s)?s:0)%16)+16)%16;
export const resonatorModeAt=step=>resonatorMode(RESONATOR_SELECTION[barStep(step)]);
export const resonatorFiresAt=(id,step)=>resonatorMode(id).steps?.includes(barStep(step))===true;
export const resonatorVolleyMode=(id,step,first=false)=>first||resonatorFiresAt(id,step)?id:"universal";
export function resonatorRhythm(music,fallback={},at){
 const r=music?.pulseState?.()||fallback||{},bpm=Number.isFinite(music?.currentBpm)?music.currentBpm:120,grid=music?.resonatorSelectionState?.(at)||music?.resonatorGridState?.();
 return {step:Number.isFinite(grid?.step)?grid.step:Math.max(0,Math.min(15,(r.beat||0)*4+Math.floor((r.valid?r.phase||0:0)*4))),period:Math.max(.12,Number.isFinite(r.period)?r.period:60/bpm),now:music?.ctx?.currentTime,clocked:Number.isFinite(music?.ctx?.currentTime)&&typeof music?.takeResonatorShot==="function"};
}
export function resonatorInterval(mode,rate){return Math.max(.065,mode.interval/Math.max(1,rate||1));}
export function lockResonator(p,r){p.resonatorMode=resonatorModeAt(r.step).id;p.resonatorFallbackStep=barStep(r.step);p.resonatorFallbackFirst=true;p.weaponCd=0;return p.resonatorMode;}
export function releaseResonator(p){if(p){p.resonatorMode=null;p.resonatorFallbackFirst=false;}}
export function resonatorReady(p,r){if(!p.resonatorMode)lockResonator(p,r);return !(p.weaponCd>0);}
export function advanceResonator(p,r,step=0){const hits=resonatorMode(p.resonatorMode).steps,slot=barStep(step),next=hits.find(s=>s>slot)??hits[0]+16;return Math.max(.075,(next-slot)*r.period/4);}
const alive=e=>e&&e.mass>0&&e.kind!=="grazer";
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near=(g,origin,radius)=>g.critters.filter(e=>alive(e)&&dist(e,origin)<radius+e.r*.5&&g._lineClear(origin.x,origin.y,e.x,e.y)).sort((a,b)=>dist(a,origin)-dist(b,origin));
const ring=(g,h,r)=>{if(g.rings.length<100)g.rings.push({x:h.x,y:h.y,r:5,grow:r*3.8,life:.24,max:.24,color:resonatorMode(h.mode).color});};
function damage(g,e,h,amount){if(alive(e))return g._damageCritter(e,h.dmg*amount,0,0,h.stats.bypass)||0;return 0;}
export function resonatorDrain(g,damage,cap=4){
 const p=g.player;if(!p||p.hp<=0||g.over||!Number.isFinite(damage)||damage<=0)return 0;
 const heal=Math.max(0,Math.min(p.maxHp-p.hp,damage*.025,cap));
 if(heal>0){p.hp+=heal;p.bioHealAt=g.time;
  // Display actual recovered HP, including fractions; combine rapid pool ticks.
  const recent=g.floaters?.find(f=>f.vampiric&&f.life>.75);
  if(recent){recent.amount+=heal;recent.text="+"+Number(recent.amount.toFixed(2))+" HP";}
  else if(g._floater){g._floater(p.x,p.y-(p.r||20)-12,"+"+Number(heal.toFixed(2))+" HP","#ff7796");const f=g.floaters?.at(-1);if(f){f.vampiric=true;f.amount=heal;}}
 }
 return heal;
}
const isPool=id=>id==="venom"||id==="hemorrhage";
export function resonatorImpact(g,s,target=null){
 if(s.mode==="universal")return;
 if(s.resonatorChild&&s.mode!=="rupture")return;
 const mode=resonatorMode(s.mode),r=mode.radius*(.7+s.stats.reach/1100),interval=resonatorInterval(mode,s.stats.effectRate);
 if(mode.id==="rupture"){const child=!!s.resonatorChild,rad=r*(child?.36:1),h={...s,mode:mode.id,r:rad};for(const e of near(g,h,rad))damage(g,e,h,child?.90:1.1);ring(g,h,rad);if(child)return;}
 // Poison and blood burst on contact or at maximum range, leaving stationary pools.
 if(isPool(mode.id)){
  const h={kind:"resonator",mode:mode.id,x:s.x,y:s.y,r,dmg:s.dmg,stats:s.stats,angle:s.angle,life:mode.life,tick:interval,interval};
  let dealt=0;for(const e of near(g,h,r))dealt+=damage(g,e,h,.45);
  if(mode.id==="hemorrhage")resonatorDrain(g,dealt,3);
  ring(g,h,r);g._burst?.(h.x,h.y,mode.color,12,180);
  // Refresh substantially coincident pools instead of multiplying damage at one point.
  const old=g.hazards.find(q=>q.kind==="resonator"&&q.mode===mode.id&&dist(q,h)<Math.min(q.r,r)*.4);
  if(old){old.life=Math.max(old.life,h.life);old.dmg=Math.max(old.dmg,h.dmg);old.r=Math.max(old.r,h.r);old.interval=Math.min(old.interval,interval);old.tick=Math.min(old.tick,old.interval);return;}
  if(g.hazards.filter(q=>q.kind==="resonator").length>=24){const i=g.hazards.findIndex(q=>q.kind==="resonator");if(i>=0)g.hazards.splice(i,1);}
  g.hazards.push(h);return;
 }
 // Repeated hits refresh an attached effect, never multiply its per-frame cost.
 if(target&&["arc","cryostasis","parasite","inferno"].includes(mode.id)){
  const old=g.hazards.find(h=>h.kind==="resonator"&&h.mode===mode.id&&h.target===target);
  if(old){old.life=Math.max(old.life,mode.life);old.dmg=Math.max(old.dmg,s.dmg);old.interval=Math.min(old.interval,interval);return;}
 }
 if(g.hazards.filter(h=>h.kind==="resonator").length>=24){const i=g.hazards.findIndex(h=>h.kind==="resonator");if(i>=0)g.hazards.splice(i,1);}
 const h={kind:"resonator",mode:mode.id,x:target?.x??s.x,y:target?.y??s.y,target,r,dmg:s.dmg,stats:s.stats,angle:s.angle,life:mode.life,tick:0,interval};
 g.hazards.push(h);
}
// Offspring can hatch in open water, then seek enemies independently.
function spawnParasite(g,h,target=null){
 const slot=g.shots.length>=200?g.shots.findIndex(s=>s.mode==="universal"):-1;
 if(g.shots.length>=200&&slot<0)return false;
 const mode=resonatorMode("parasite"),a=target?Math.atan2(target.y-h.y,target.x-h.x):(h.angle||0),speed=460,range=Math.max(100,Math.min(h.stats.reach*.55,h.r||mode.radius));
 const child={x:h.x,y:h.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r:5,hue:mode.hue,mode:"parasite",dmg:h.dmg*.48,stats:h.stats,angle:a,organ:"resonator",resonatorChild:true,pierceLeft:0,hit:new Set(),life:range/speed,remaining:range};
 if(slot>=0)g.shots[slot]=child;else g.shots.push(child);
 return true;
}
export function resonatorPulse(g,h){
 if(h.mode==="universal")return;
 const mode=resonatorMode(h.mode),target=alive(h.target)?h.target:null;
 if(isPool(h.mode)){
  let dealt=0;for(const e of near(g,h,h.r))dealt+=damage(g,e,h,h.mode==="venom"?.32:.24);
  if(h.mode==="hemorrhage")resonatorDrain(g,dealt,3);
  ring(g,h,h.r);return;
 }
 if(h.mode==="inferno"){for(const e of near(g,h,h.r))damage(g,e,h,e===target?.42:.26);ring(g,h,h.r);return;}
 if(h.mode==="arc"){
  const targets=near(g,h,h.r).slice(0,Math.min(5,2+h.stats.pierce));
  for(const e of targets){damage(g,e,h,.37);if(g.beams.length<90)g.beams.push({x1:h.x,y1:h.y,x2:e.x,y2:e.y,life:.12,max:.12,color:mode.color,weapon:"arc"});}
  return;
 }
 if(h.mode==="parasite"){
  const e=near(g,h,h.r).find(e=>e!==h.target)||target;
  if(spawnParasite(g,h,e))ring(g,h,28);return;
 }
 const targets=near(g,h,h.r);
 for(const e of targets){
  damage(g,e,h,h.mode==="rupture"?.58:h.mode==="vortex"?.40:.31);
  if(h.mode==="cryostasis"&&alive(e)){e.frostSlow=Math.max(e.frostT>0?e.frostSlow||0:0,e.boss?.28:.68);e.frostT=Math.max(e.frostT||0,.85);}
 }
 ring(g,h,h.r);
}
export function updateResonatorField(g,h,dt){
 if(!isPool(h.mode)&&alive(h.target)){h.x=h.target.x;h.y=h.target.y;}
 if(h.mode==="vortex")for(const e of near(g,h,h.r)){if(e.boss)continue;const d=dist(e,h);if(d>1){e.vx+=(h.x-e.x)/d*dt*480;e.vy+=(h.y-e.y)/d*dt*480;}}
 if(h.life<=0)return;
 if(h.tick<=0){resonatorPulse(g,h);h.tick+=h.interval;if(h.tick<0)h.tick=h.interval;}
}
export function resonatorInFlight(g,s,dt){
 if(s.resonatorChild||s.mode==="universal")return;
 if(s.mode==="rupture"){s.splitTick=(s.splitTick??.10)-dt;if(s.splitTick>0)return;s.splitTick+=resonatorInterval(resonatorMode("rupture"),s.stats.effectRate);if(s.splitTick<0)s.splitTick=.065;if(g.shots.length>=188)return;const k=s.splitSide??0;s.splitSide=k+1;for(const side of [-1,1]){const a=s.angle+side*(.65+(k%3)*.24),speed=520,range=Math.min(220,s.stats.reach*.4);g.shots.push({x:s.x,y:s.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r:7,hue:s.hue,mode:"rupture",dmg:s.dmg*.38,stats:s.stats,angle:a,organ:"resonator",resonatorChild:true,pierceLeft:0,hit:new Set(),life:range/speed,remaining:range});}return;}
 if(s.mode==="parasite"){
  s.hatchTick=(s.hatchTick??.10)-dt;if(s.hatchTick>0)return;
  s.hatchTick+=resonatorInterval(resonatorMode("parasite"),s.stats.effectRate);if(s.hatchTick<0)s.hatchTick=.065;
  const k=s.hatchSide??0;s.hatchSide=k+1;const a=s.angle+(k%2?1:-1)*.85;
  // Offset the child from the parent, so the hatch is visible even without enemies.
  const h={...s,x:s.x+Math.cos(a)*(s.r+5),y:s.y+Math.sin(a)*(s.r+5),angle:a,r:260};
  if(g._lineClear(s.x,s.y,h.x,h.y))spawnParasite(g,h,near(g,h,h.r)[0]||null);return;
 }
 if(s.mode!=="arc")return;
 s.arcTick=(s.arcTick??0)-dt;if(s.arcTick>0)return;
 s.arcTick=resonatorInterval(resonatorMode("arc"),s.stats.effectRate);
 resonatorPulse(g,{...s,r:120*(.7+s.stats.reach/1100)});
}
// Only explicitly tagged base tissue uses these materials. Mutation
// organs, adaptations and thematic ornaments retain their own palettes.
export const resonatorTissue=alpha=>"rgba(3,3,5,"+alpha+")";
export function resonatorOutline(color,alpha){
 const n=parseInt(color.slice(1),16);
 return "rgba("+(n>>16)+","+((n>>8)&255)+","+(n&255)+","+alpha+")";
}
export function drawResonatorProjectile(c,s){
 const m=resonatorMode(s.mode),r=s.r;
 c.save();c.translate(s.x,s.y);c.rotate(s.angle);c.fillStyle=m.color;c.strokeStyle=m.color;c.lineWidth=1.5;
 c.beginPath();
 if(s.mode==="universal"){c.moveTo(r*2.7,0);c.lineTo(-r*1.7,-r*.55);c.lineTo(-r*2.3,0);c.lineTo(-r*1.7,r*.55);c.closePath();}
 else if(s.mode==="arc"){c.moveTo(r*2.3,0);c.lineTo(-r*.1,-r);c.lineTo(r*.15,-r*.2);c.lineTo(-r*2.1,r*.6);c.lineTo(-r*.25,r*.9);c.lineTo(-r*.45,r*.15);c.closePath();}
 else if(s.mode==="cryostasis"){c.moveTo(r*1.8,0);c.lineTo(0,-r);c.lineTo(-r*1.4,0);c.lineTo(0,r);c.closePath();}
 else if(s.mode==="venom"){c.moveTo(r*1.6,0);c.bezierCurveTo(-r*.7,-r*1.5,-r*1.6,-r*.5,-r,0);c.bezierCurveTo(-r*1.6,r*.5,-r*.7,r*1.5,r*1.6,0);}
 else if(s.mode==="hemorrhage"){c.moveTo(r*2,0);c.lineTo(-r*.7,-r);c.lineTo(-r*.15,0);c.lineTo(-r*.7,r);c.closePath();}
 else if(s.mode==="inferno"){c.moveTo(r*1.8,0);c.quadraticCurveTo(-r*.8,-r*1.7,-r*1.4,-r*.45);c.lineTo(-r*.4,0);c.lineTo(-r*1.4,r*.45);c.quadraticCurveTo(-r*.8,r*1.7,r*1.8,0);c.closePath();}
 else if(s.mode==="parasite"){c.ellipse(0,0,r*1.3,r*.65,0,0,Math.PI*2);}
 else if(s.mode==="vortex"){for(let i=0;i<3;i++){const a=i*Math.PI*2/3;c.moveTo(0,0);c.quadraticCurveTo(Math.cos(a)*r*1.8,Math.sin(a)*r*1.8,Math.cos(a+.85)*r,Math.sin(a+.85)*r);c.quadraticCurveTo(Math.cos(a+1.5)*r*.5,Math.sin(a+1.5)*r*.5,0,0);}}
 else{for(let i=0;i<12;i++){const a=i*Math.PI/6,k=i%2?r*.7:r*1.25;if(!i)c.moveTo(Math.cos(a)*k,Math.sin(a)*k);else c.lineTo(Math.cos(a)*k,Math.sin(a)*k);}c.closePath();}
 c.fill();c.restore();
}

export function drawResonatorPool(c,h){
 const red=h.mode==="hemorrhage",m=resonatorMode(h.mode),fade=Math.min(1,Math.max(0,h.life/.65));
 c.save();c.globalCompositeOperation="source-over";c.globalAlpha=fade;
 const gr=c.createRadialGradient(h.x,h.y,0,h.x,h.y,h.r);
 gr.addColorStop(0,red?"rgba(109,3,25,.57)":"rgba(49,124,22,.47)");
 gr.addColorStop(.68,red?"rgba(204,16,47,.42)":"rgba(107,211,51,.34)");
 gr.addColorStop(1,red?"rgba(255,65,65,.04)":"rgba(119,237,97,.04)");
 c.fillStyle=gr;c.beginPath();c.arc(h.x,h.y,h.r,0,Math.PI*2);c.fill();
 c.globalAlpha=fade*.52;c.strokeStyle=m.color;c.lineWidth=1.5;c.stroke();
 c.restore();
}

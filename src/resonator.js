// Resonator: six timing-locked modes on the shared musical heartbeat.
export const RESONATOR_MODES=Object.freeze([
 {id:"rupture",name:"Rupture",phase:0,hue:46,color:"#ffd052",speed:540,r:12,damage:1.20,interval:.42,life:1.6,radius:112},
 {id:"venom",name:"Venom",phase:1/4,hue:114,color:"#77ed61",speed:600,r:8,damage:.85,interval:.36,life:3,radius:0},
 {id:"vortex",name:"Vortex",phase:1/3,hue:271,color:"#b18aff",speed:340,r:14,damage:.95,interval:.40,life:1.8,radius:140},
 {id:"arc",name:"Arc",phase:1/2,hue:184,color:"#4ce9ff",speed:760,r:7,damage:1,interval:.30,life:1.5,radius:170},
 {id:"cryostasis",name:"Cryostasis",phase:2/3,hue:207,color:"#a6d8ff",speed:510,r:9,damage:.9,interval:.37,life:2,radius:95},
 {id:"parasite",name:"Parasite",phase:3/4,hue:321,color:"#f563cd",speed:440,r:10,damage:.92,interval:.44,life:1.8,radius:200}
].map(Object.freeze));
export const resonatorMode=id=>RESONATOR_MODES.find(m=>m.id===id)||RESONATOR_MODES[0];
export function resonatorModeAt(phase=0){
 phase=Number.isFinite(phase)?((phase%1)+1)%1:0;
 let best=RESONATOR_MODES[0],distance=Infinity;
 for(const m of RESONATOR_MODES){const d=Math.abs(phase-m.phase),c=Math.min(d,1-d);if(c<distance-1e-9){distance=c;best=m;}}
 return best;
}
export function resonatorRhythm(music,fallback={}){
 const r=music?.pulseState?.()||fallback||{},bpm=Number.isFinite(music?.currentBpm)?music.currentBpm:120;
 return {phase:r.valid?r.phase:0,period:Math.max(.12,Number.isFinite(r.period)?r.period:60/bpm),now:music?.ctx?.currentTime};
}
export function resonatorInterval(mode,rate){return Math.max(.065,mode.interval/Math.max(1,rate||1));}
export function lockResonator(p,r){p.resonatorMode=resonatorModeAt(r.phase).id;p.resonatorNext=Number.isFinite(r.now)?r.now:null;p.weaponCd=0;return p.resonatorMode;}
export function releaseResonator(p){if(p){p.resonatorMode=null;p.resonatorNext=null;}}
export function resonatorReady(p,r){
 if(!p.resonatorMode)lockResonator(p,r);
 if(Number.isFinite(r.now)&&Number.isFinite(p.resonatorNext))return r.now+1e-6>=p.resonatorNext;
 return !(p.weaponCd>0);
}
export function advanceResonator(p,r){const interval=r.period*.5;if(Number.isFinite(r.now)){const prev=p.resonatorNext??r.now;p.resonatorNext=prev+interval;if(p.resonatorNext<=r.now)p.resonatorNext=r.now+interval;}return interval;}
const alive=e=>e&&e.mass>0&&e.kind!=="grazer";
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near=(g,origin,radius)=>g.critters.filter(e=>alive(e)&&dist(e,origin)<radius+e.r*.5&&g._lineClear(origin.x,origin.y,e.x,e.y)).sort((a,b)=>dist(a,origin)-dist(b,origin));
const ring=(g,h,r)=>{if(g.rings.length<100)g.rings.push({x:h.x,y:h.y,r:5,grow:r*3.8,life:.24,max:.24,color:resonatorMode(h.mode).color});};
function damage(g,e,h,amount){if(alive(e))g._damageCritter(e,h.dmg*amount,0,0,h.stats.bypass);}
export function resonatorImpact(g,s,target=null){
 if(s.resonatorChild)return;
 const mode=resonatorMode(s.mode),r=mode.radius*(.7+s.stats.reach/1100),interval=resonatorInterval(mode,s.stats.effectRate);
 // Repeated hits refresh an attached effect, never multiply its per-frame cost.
 if(target&&["venom","arc","cryostasis","parasite"].includes(mode.id)){
  const old=g.hazards.find(h=>h.kind==="resonator"&&h.mode===mode.id&&h.target===target);
  if(old){old.life=Math.max(old.life,mode.life);old.dmg=Math.max(old.dmg,s.dmg);old.interval=Math.min(old.interval,interval);return;}
 }
 if(mode.id==="venom"&&!target)return;
 if(g.hazards.filter(h=>h.kind==="resonator").length>=24){const i=g.hazards.findIndex(h=>h.kind==="resonator");if(i>=0)g.hazards.splice(i,1);}
 const h={kind:"resonator",mode:mode.id,x:target?.x??s.x,y:target?.y??s.y,target,r,dmg:s.dmg,stats:s.stats,angle:s.angle,life:mode.life,tick:0,interval};
 g.hazards.push(h);
}
export function resonatorPulse(g,h){
 const mode=resonatorMode(h.mode),target=alive(h.target)?h.target:null;
 if(h.mode==="venom"){if(target){damage(g,target,h,.32);ring(g,h,Math.max(16,target.r*.75));}return;}
 if(h.mode==="arc"){
  const targets=near(g,h,h.r).slice(0,Math.min(5,2+h.stats.pierce));
  for(const e of targets){damage(g,e,h,.37);if(g.beams.length<90)g.beams.push({x1:h.x,y1:h.y,x2:e.x,y2:e.y,life:.12,max:.12,color:mode.color,weapon:"arc"});}
  return;
 }
 if(h.mode==="parasite"){
  const e=near(g,h,h.r).find(e=>e!==h.target)||target;
  if(!e||g.shots.length>=190)return;
  const a=Math.atan2(e.y-h.y,e.x-h.x),speed=460,range=Math.max(80,Math.min(h.stats.reach*.48,h.r));
  g.shots.push({x:h.x,y:h.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r:5,hue:mode.hue,mode:h.mode,dmg:h.dmg*.48,stats:h.stats,angle:a,organ:"resonator",resonatorChild:true,pierceLeft:0,hit:new Set(),life:range/speed,remaining:range});ring(g,h,28);return;
 }
 const targets=near(g,h,h.r);
 for(const e of targets){
  damage(g,e,h,h.mode==="rupture"?.58:h.mode==="vortex"?.40:.31);
  if(h.mode==="cryostasis"&&alive(e)){e.frostSlow=Math.max(e.frostT>0?e.frostSlow||0:0,e.boss?.28:.68);e.frostT=Math.max(e.frostT||0,.85);}
 }
 ring(g,h,h.r);
}
export function updateResonatorField(g,h,dt){
 if(alive(h.target)){h.x=h.target.x;h.y=h.target.y;}else if(h.mode==="venom"){h.life=0;return;}
 if(h.mode==="vortex")for(const e of near(g,h,h.r)){if(e.boss)continue;const d=dist(e,h);if(d>1){e.vx+=(h.x-e.x)/d*dt*480;e.vy+=(h.y-e.y)/d*dt*480;}}
 if(h.life<=0)return;
 if(h.tick<=0){resonatorPulse(g,h);h.tick+=h.interval;if(h.tick<0)h.tick=h.interval;}
}
export function resonatorArcInFlight(g,s,dt){
 if(s.mode!=="arc"||s.resonatorChild)return;
 s.arcTick=(s.arcTick??0)-dt;if(s.arcTick>0)return;
 s.arcTick=resonatorInterval(resonatorMode("arc"),s.stats.effectRate);
 resonatorPulse(g,{...s,r:120*(.7+s.stats.reach/1100)});
}
// Only the organism is black. Retain all theme and mutation geometry, remap
// every painted surface to black and every outline to the selected mode.
const contexts=new WeakMap();
export function tissueAlpha(style){
 if(typeof style!=="string")return 1;
 const s=style.trim().toLowerCase();if(s==="transparent")return 0;
 const h=s.match(/^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i);
 if(h){if(s.length===5)return parseInt(s[4]+s[4],16)/255;if(s.length===9)return parseInt(s.slice(-2),16)/255;return 1;}
 const match=s.match(/\/\s*([\d.]+%?)\s*\)$/)||s.match(/^(?:rgba|hsla)\([^,]+,[^,]+,[^,]+,\s*([\d.]+%?)\s*\)$/);
 return match?Math.max(0,Math.min(1,parseFloat(match[1])/(match[1].endsWith("%")?100:1))):1;
}
const blackTissue=s=>"rgba(3,3,5,"+tissueAlpha(s)+")";
function coloredOutline(color,style){const h=color.match(/^#([\da-f]{6})$/i);if(!h)return color;const n=parseInt(h[1],16);return "rgba("+(n>>16)+","+((n>>8)&255)+","+(n&255)+","+tissueAlpha(style)+")";}
export function resonatorCanvas(ctx,color){
 let state=contexts.get(ctx);
 if(!state){state={color,methods:new Map(),gradients:new WeakMap()};state.proxy=new Proxy(ctx,{
  get(o,k){if(k==="createRadialGradient"||k==="createLinearGradient"||k==="createConicGradient")return (...args)=>{const original=o[k](...args),wrapper={addColorStop(at,s){original.addColorStop(at,blackTissue(s));}};state.gradients.set(wrapper,original);return wrapper;};const v=Reflect.get(o,k,o);if(typeof v!=="function")return v;if(!state.methods.has(k))state.methods.set(k,v.bind(o));return state.methods.get(k);},
  set(o,k,v){if(k==="fillStyle")v=typeof v==="object"&&v!==null&&state.gradients.has(v)?state.gradients.get(v):blackTissue(v);else if(k==="strokeStyle")v=coloredOutline(state.color,v);return Reflect.set(o,k,v,o);}
 });contexts.set(ctx,state);}state.color=color;return state.proxy;
}
export function drawResonatorProjectile(c,s){
 const m=resonatorMode(s.mode),r=s.r;
 c.save();c.translate(s.x,s.y);c.rotate(s.angle);c.fillStyle=m.color;c.strokeStyle=m.color;c.lineWidth=1.5;
 c.beginPath();
 if(s.mode==="arc"){c.moveTo(r*2.3,0);c.lineTo(-r*.1,-r);c.lineTo(r*.15,-r*.2);c.lineTo(-r*2.1,r*.6);c.lineTo(-r*.25,r*.9);c.lineTo(-r*.45,r*.15);c.closePath();}
 else if(s.mode==="cryostasis"){c.moveTo(r*1.8,0);c.lineTo(0,-r);c.lineTo(-r*1.4,0);c.lineTo(0,r);c.closePath();}
 else if(s.mode==="venom"){c.moveTo(r*1.6,0);c.bezierCurveTo(-r*.7,-r*1.5,-r*1.6,-r*.5,-r,0);c.bezierCurveTo(-r*1.6,r*.5,-r*.7,r*1.5,r*1.6,0);}
 else if(s.mode==="parasite"){c.ellipse(0,0,r*1.3,r*.65,0,0,Math.PI*2);}
 else if(s.mode==="vortex"){for(let i=0;i<3;i++){const a=i*Math.PI*2/3;c.moveTo(0,0);c.quadraticCurveTo(Math.cos(a)*r*1.8,Math.sin(a)*r*1.8,Math.cos(a+.85)*r,Math.sin(a+.85)*r);c.quadraticCurveTo(Math.cos(a+1.5)*r*.5,Math.sin(a+1.5)*r*.5,0,0);}}
 else{for(let i=0;i<12;i++){const a=i*Math.PI/6,k=i%2?r*.7:r*1.25;if(!i)c.moveTo(Math.cos(a)*k,Math.sin(a)*k);else c.lineTo(Math.cos(a)*k,Math.sin(a)*k);}c.closePath();}
 c.fill();c.restore();
}

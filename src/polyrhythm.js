// Audible bar recorder and autonomous four-measure colonies.
export const POLY_STYLES=Object.freeze({
 heavy:{name:"Half-time",hue:46,speed:360,r:12,damage:1.55},
 rapid:{name:"Double-time",hue:320,speed:820,r:5,damage:.85},
 hybrid:{name:"Normal time",hue:165,speed:590,r:8,damage:1.1},
 syncopated:{name:"Syncopated",hue:265,speed:510,r:9,damage:1.2},
 harmonic:{name:"Harmonic",hue:194,speed:640,r:10,damage:1.35}
});
export function analyzePattern(kick,snare){
 const k=kick.filter(Boolean).length,s=snare.filter(Boolean).length,n=k+s;if(!n)return null;
 // Only the snare establishes the rhythmic feel. The kick is free to
 // embellish any groove, including simultaneous hits, without changing its type.
 // Recognize the full backbeat first, then permit a small number of ghost notes.
 const matches=(steps,ghosts)=>steps.every(i=>!!snare[i])&&s-steps.length<=ghosts;
 const style=s===0?"heavy"
  :matches([2,6,10,14],2)?"rapid"      // eighth-note offbeats
  :matches([0,4,8,12],2)?"harmonic"    // four quarter notes
  :matches([4,12],1)?"hybrid"          // beats 2 and 4
  :matches([8],1)?"heavy"              // beat 3
  :"syncopated";
 return {style,kick:[...kick],snare:[...snare],density:n,power:Math.min(1.8,Math.sqrt(6/n))};
}
export const newPolyState=()=>({bars:new Map(),last:null,turrets:[],waves:[]});
export function recordPolyHit(state,entry,pad,accuracy){
 if(!entry||!Number.isFinite(entry.id)||accuracy<.45)return false;
 const key=entry.id-entry.step;let bar=state.bars.get(key);
 if(!bar){bar={kick:Array(16).fill(0),snare:Array(16).fill(0)};state.bars.set(key,bar);}
 bar[pad][entry.step]=Math.max(bar[pad][entry.step],accuracy);return true;
}
export function polyStep(g,entry,stats){
 if(!entry||!Number.isFinite(entry.id))return;
 const state=g.poly||(g.poly=newPolyState());if(state.last?.id===entry.id)return;
 const key=entry.id-entry.step,old=state.last&&state.last.id-state.last.step;
 if(old!==null&&old!==key){
  const bar=state.bars.get(old),pattern=bar&&analyzePattern(bar.kick,bar.snare);
  if(pattern&&g.player.weaponId==="polyrhythm"){const acc=[...bar.kick,...bar.snare].filter(Boolean);state.turrets.push({...pattern,x:g.player.x,y:g.player.y,age:0,accuracy:acc.reduce((a,b)=>a+b,0)/acc.length,stats:{...stats},phase:0});}
  for(const k of state.bars.keys())if(k<key)state.bars.delete(k);
 }
 state.last=entry;
 for(let i=state.turrets.length-1;i>=0;i--){
  const q=state.turrets[i];if(q.age>=64){state.turrets.splice(i,1);continue;}
  const step=entry.step,style=POLY_STYLES[q.style],hits=Number(!!q.kick[step])+Number(!!q.snare[step]);
  q.age++;q.phase=step;if(!hits)continue;
  const st=q.stats,targets=g.critters.filter(e=>e.mass>0&&e.kind!=="grazer"&&Math.hypot(e.x-q.x,e.y-q.y)<=st.reach+e.r*.5&&g._lineClear(q.x,q.y,e.x,e.y)).sort((a,b)=>Math.hypot(a.x-q.x,a.y-q.y)-Math.hypot(b.x-q.x,b.y-q.y));
  g.music.polyVoice?.(q.style,entry);
  if(!targets.length)continue;
  q.firedAt=Number.isFinite(g.time)?g.time:0;
  const rate=Math.max(1,st.effectRate||1),repeats=Math.floor(rate);q.extra=(q.extra||0)+rate-repeats;const volleyCount=repeats+(q.extra>=1?1:0);if(q.extra>=1)q.extra--;
  for(let v=0;v<volleyCount;v++)for(let n=0;n<st.count;n++){
   const e=targets[n%targets.length],angle=Math.atan2(e.y-q.y,e.x-q.x)+(v-(volleyCount-1)/2)*.045,speed=style.speed,range=st.reach;
   g.shots.push({x:q.x,y:q.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r:style.r,hue:style.hue,angle,organ:"polyrhythm",polyStyle:q.style,stats:st,dmg:st.damage*style.damage*q.power*(.55+.45*q.accuracy)*hits,pierceLeft:st.pierce+(q.style==="rapid"?1:0),hit:new Set(),remaining:range,life:range/speed});
  }
 }
}
export function polyWave(g,pad,st){
 const p=g.player,state=g.poly||(g.poly=newPolyState());
 state.waves.push({x:p.x,y:p.y,r:0,max:st.reach*(pad==="kick"?.58:.43),speed:pad==="kick"?360:820,dmg:st.damage*(pad==="kick"?.8:.5),stats:st,pad,hit:new Set()});
}
export function updatePolyWaves(g,dt){
 const state=g.poly;if(!state)return;
 for(let i=state.waves.length-1;i>=0;i--){const w=state.waves[i],prev=w.r;w.r=Math.min(w.max,w.r+w.speed*dt);
  for(const e of g.critters){if(e.mass<=0||e.kind==="grazer"||w.hit.has(e))continue;const d=Math.hypot(e.x-w.x,e.y-w.y);if(d-e.r*.65<=w.r&&d+e.r*.65>=prev&&g._lineClear(w.x,w.y,e.x,e.y)){w.hit.add(e);g._weaponHit(e,w.dmg,w.stats,Math.atan2(e.y-w.y,e.x-w.x));}}
  if(w.r>=w.max)state.waves.splice(i,1);
 }
}
export function polyImpact(g,s,target){
 if(!["heavy","syncopated","harmonic"].includes(s.polyStyle))return;
 const r=s.polyStyle==="heavy"?85:s.polyStyle==="harmonic"?65:48;
 for(const e of g.critters)if(e!==target&&e.mass>0&&e.kind!=="grazer"&&Math.hypot(e.x-s.x,e.y-s.y)<r+e.r*.5&&g._lineClear(s.x,s.y,e.x,e.y))g._weaponHit(e,s.dmg*.35,s.stats,s.angle);
 g.rings.push({x:s.x,y:s.y,r:5,grow:r*4,life:.25,max:.25,color:"hsl("+s.hue+" 85% 65%)"});
}
// All visual structures remain inside a circular, non-rotating firing organ.
// These dimensions are cosmetic; the actual targeting range and damage are unchanged.
export function polyOrganGeometry(q,time=0){
 const st=q.stats||{},finite=(v,d)=>Number.isFinite(v)?v:d,cap=(v,a,b)=>Math.min(b,Math.max(a,v));
 const damage=cap(Math.log2(Math.max(1,finite(st.damage,85)/85)),0,4),
 rate=cap(finite(st.effectRate,1),1,6),reach=cap(Math.log2(Math.max(1,finite(st.reach,650)/650)),0,3),
 pierce=cap(finite(st.pierce,0),0,6),count=Math.round(cap(finite(st.count,1),1,9)),
 elapsed=Number.isFinite(q.firedAt)?Math.max(0,time-q.firedAt):Infinity,
 flash=Math.max(0,1-elapsed/.19),breath=1+.022*Math.sin(time*(3+rate*2)),
 core=(17+damage*1.15)*breath*(1-.12*flash),pool=43+reach*8,
 poreRadius=count===1?core*.14:Math.min(core*.11,core*.55*Math.sin(Math.PI/count)*.45);
 const pores=Array.from({length:count},(_,i)=>{const a=-Math.PI/2+i*Math.PI*2/count,orbit=count===1?0:core*.55;return {x:Math.cos(a)*orbit,y:Math.sin(a)*orbit,r:poreRadius};});
 return {core,pool,pores,flash,damage,rate,reach,pierce,fade:cap((64-finite(q.age,0))/8,0,1)};
}
export function drawPoly(c,state,time=0){
 if(!state)return;
 const tau=Math.PI*2;
 for(const w of state.waves){c.save();c.strokeStyle=w.pad==="kick"?"#ffd052":"#f563cd";c.globalAlpha=.85*(1-w.r/w.max*.75);c.lineWidth=w.pad==="kick"?5:2;c.beginPath();c.arc(w.x,w.y,w.r,0,tau);c.stroke();c.restore();}
 for(const q of state.turrets){
  const st=q.stats||{},h=POLY_STYLES[q.style].hue,{core,pool,pores,flash,damage,rate,reach,pierce,fade}=polyOrganGeometry(q,time);
  const col=(l,a=1,hue=h)=>"hsla("+hue+" 78% "+l+"% / "+a+")";
  const disk=(r,fill)=>{c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=fill;c.fill();};
  const ring=(r,stroke,width)=>{c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=stroke;c.lineWidth=width;c.stroke();};
  c.save();c.translate(q.x,q.y);c.globalAlpha=fade;
  // A translucent round pool with perfectly concentric membranes.
  const fluid=c.createRadialGradient(0,0,0,0,0,pool);
  fluid.addColorStop(0,col(48,.25));fluid.addColorStop(.65,col(42,.17));fluid.addColorStop(.9,col(55,.10));fluid.addColorStop(1,col(65,.035));
  disk(pool,fluid);ring(pool,col(70,.48),1.2);ring(pool*.84,col(64,.18),1);
  if(reach>.05)ring(pool*.93,col(77,.24+Math.min(.28,reach*.09)),1.1);
  if(flash>0)ring(core+(pool-core)*(1-flash),col(84,.75*flash),1.8);
  // Single central circular tissue organ. No barrel, tendril, rotation or aiming part.
  const tissue=c.createRadialGradient(0,0,0,0,0,core);
  tissue.addColorStop(0,col(53+damage*5+flash*10,.92));tissue.addColorStop(.55,col(35+damage*4,.92));tissue.addColorStop(1,col(19,.96));
  disk(core,tissue);ring(core,col(79,.85),1.5+damage*.45);
  ring(core*.84,col(65,.35+damage*.10),.9+damage*.18);
  // Fire-rate detail is a concentric membrane; breathing remains smooth.
  if(rate>1.01)ring(core*.72,col(82,.23+.28*(.5+.5*Math.sin(time*(4+rate*4)))),.8);
  // Multishot grows flush pores entirely within the core, evenly spaced and fixed.
  for(const pore of pores){
   c.beginPath();c.arc(pore.x,pore.y,pore.r,0,tau);c.fillStyle=col(16,.88);c.fill();
   c.strokeStyle=col(88,.72+.22*flash);c.lineWidth=.75;c.stroke();
   c.beginPath();c.arc(pore.x,pore.y,pore.r*.43,0,tau);c.fillStyle=col(87,.42+.5*flash);c.fill();
  }
  // Other offensive mutations color concentric tissue layers, not appendages.
  if(st.poison>0)ring(core*.96,col(72,.65,115),1);
  if(st.slow>0)ring(core*.90,col(80,.58,200),1);
  if(st.drain>0)ring(core*.32,col(73,.64,344),1);
  if(st.resonance>0)ring(core*.41,col(82,.62,275),.9);
  if(st.crit>0)ring(core*.23,col(86,.48,46),.9);
  if(pierce>0||st.bypass>0){ring(core*.18,col(92,.8),1+Math.min(1,pierce*.12));ring(core*.12,col(95,.55),.65);}
  c.restore();
 }
}
export const DEFAULT_PAD_LAYOUT={portrait:{kick:{x:.65,y:.73},snare:{x:.85,y:.73},size:64,opacity:.82},landscape:{kick:{x:.78,y:.68},snare:{x:.90,y:.68},size:64,opacity:.82}};
const clamp=(n,lo,hi,f)=>Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):f;
export function normalizePadLayout(raw){
 return Object.fromEntries(Object.entries(DEFAULT_PAD_LAYOUT).map(([o,d])=>{const r=raw?.[o];return [o,{kick:{x:clamp(r?.kick?.x,0,1,d.kick.x),y:clamp(r?.kick?.y,0,1,d.kick.y)},snare:{x:clamp(r?.snare?.x,0,1,d.snare.x),y:clamp(r?.snare?.y,0,1,d.snare.y)},size:clamp(r?.size,42,110,d.size),opacity:clamp(r?.opacity,.3,1,d.opacity)}];}));
}

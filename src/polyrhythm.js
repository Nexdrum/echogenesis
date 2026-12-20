// Audible bar recorder and autonomous four-measure colonies.
export const POLY_STYLES=Object.freeze({
 heavy:{name:"Heavy",hue:46,speed:360,r:12,damage:1.55},
 rapid:{name:"Rapid",hue:320,speed:820,r:5,damage:.85},
 hybrid:{name:"Hybrid",hue:165,speed:590,r:8,damage:1.1},
 syncopated:{name:"Syncopated",hue:265,speed:510,r:9,damage:1.2},
 harmonic:{name:"Harmonic",hue:194,speed:640,r:10,damage:1.35}
});
export function analyzePattern(kick,snare){
 const k=kick.filter(Boolean).length,s=snare.filter(Boolean).length,n=k+s;if(!n)return null;
 const both=kick.filter((v,i)=>v&&snare[i]).length,off=kick.reduce((v,x,i)=>v+(i%4?Number(!!x)+Number(!!snare[i]):0),0);
 const style=both>=2||both/n>=.25?"harmonic":off/n>=.5?"syncopated":k>s*1.5?"heavy":s>k*1.5?"rapid":"hybrid";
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
export function drawPoly(c,state){
 if(!state)return;
 for(const w of state.waves){c.save();c.strokeStyle=w.pad==="kick"?"#ffd052":"#f563cd";c.globalAlpha=.85*(1-w.r/w.max*.75);c.lineWidth=w.pad==="kick"?5:2;c.beginPath();c.arc(w.x,w.y,w.r,0,Math.PI*2);c.stroke();c.restore();}
 for(const q of state.turrets){const col="hsl("+POLY_STYLES[q.style].hue+" 85% 65%)";c.save();c.translate(q.x,q.y);c.fillStyle=col;c.strokeStyle=col;c.beginPath();c.arc(0,0,43,0,Math.PI*2);c.globalAlpha=.15*Math.min(1,(64-q.age)/8);c.fill();c.globalAlpha=Math.min(1,(64-q.age)/8);c.stroke();for(let i=0;i<q.stats.count;i++){const a=i*Math.PI*2/q.stats.count+q.phase*.12;c.beginPath();c.ellipse(Math.cos(a)*21,Math.sin(a)*21,12,5,a,0,Math.PI*2);c.fill();}c.beginPath();c.arc(0,0,13,0,Math.PI*2);c.fill();c.restore();}
}
export const DEFAULT_PAD_LAYOUT={portrait:{kick:{x:.65,y:.73},snare:{x:.85,y:.73},size:64,opacity:.82},landscape:{kick:{x:.78,y:.68},snare:{x:.90,y:.68},size:64,opacity:.82}};
const clamp=(n,lo,hi,f)=>Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):f;
export function normalizePadLayout(raw){
 return Object.fromEntries(Object.entries(DEFAULT_PAD_LAYOUT).map(([o,d])=>{const r=raw?.[o];return [o,{kick:{x:clamp(r?.kick?.x,0,1,d.kick.x),y:clamp(r?.kick?.y,0,1,d.kick.y)},snare:{x:clamp(r?.snare?.x,0,1,d.snare.x),y:clamp(r?.snare?.y,0,1,d.snare.y)},size:clamp(r?.size,42,110,d.size),opacity:clamp(r?.opacity,.3,1,d.opacity)}];}));
}

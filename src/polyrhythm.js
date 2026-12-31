import {canHitEnemy} from "./enemy-effects.js";
import {componentStats,playableNote,rhythmLayer,describeComponent,instrumentBeatStats,multistrikeGain} from "./sequence.js";
import {formLevels,instrumentMutationAnatomy,livingTissueAlpha,drawLivingThemeTissue} from "./biology.js";
// Audible bar recorder and persistent rhythmic colonies.
export const POLY_STYLES=Object.freeze({
 heavy:{name:"Half-time",hue:46,speed:360,r:12,damage:1.55},
 rapid:{name:"Double-time",hue:320,speed:820,r:5,damage:.85},
 hybrid:{name:"Normal time",hue:165,speed:590,r:8,damage:1.1}
});
export function analyzePattern(kick,snare){
 const k=kick.filter(Boolean).length,s=snare.filter(Boolean).length,n=k+s;
 // A complete backbeat may be up to one sixteenth early/late; ghost
 // notes are allowed, but each required beat needs a distinct snare hit.
 const actual=snare.map((v,i)=>v?i:-1).filter(i=>i>=0);
 const score=(steps,ghosts,tolerance)=>{if(actual.length<steps.length||actual.length>steps.length+ghosts)return false;const used=new Set();for(const target of steps){const best=actual.filter(i=>!used.has(i)&&Math.abs(i-target)<=tolerance).sort((a,b)=>Math.abs(a-target)-Math.abs(b-target))[0];if(best===undefined)return false;used.add(best);}return true;};
 const patterns=[["rapid",[2,6,10,14],2],["hybrid",[4,12],1],["heavy",[8],1]];
 const exact=patterns.find(([,beats,ghosts])=>score(beats,ghosts,0)),near=exact||patterns.find(([,beats,ghosts])=>score(beats,ghosts,1));
 if(!near)return null;
 return {style:near[0],kick:[...kick],snare:[...snare],density:n,power:1,timing:exact?1:.85};

}
export const POLY_EGG_DISSOLVE=.65;
export const newPolyState=()=>({bars:new Map(),last:null,turrets:[],waves:[],amp:null,retiring:[]});
// Only a snapshot of the shell remains. It is never a member of the live
// turret list and cannot be scheduled, target prey, or mirror a drum hit.
function retireEgg(state,q,time,amp=false){
 if(!q)return;const retiring=state.retiring||(state.retiring=[]);
 retiring.push({...q,stats:q.stats?{...q.stats}:undefined,amp,retiredAt:Number.isFinite(time)?time:0});
 if(retiring.length>12)retiring.splice(0,retiring.length-12);
}
function pruneRetiring(state,time){if(Number.isFinite(time)&&state.retiring)state.retiring=state.retiring.filter(q=>time-q.retiredAt<POLY_EGG_DISSOLVE);}
export function polyEggFade(q,time){return Number.isFinite(q.retiredAt)?Math.max(0,1-Math.max(0,time-q.retiredAt)/POLY_EGG_DISSOLVE)**1.4:1;}
// The three earned colonies follow the swimmer into a new arena or chamber;
// only the local position, old attacks and incomplete drum bar reset.
export function carryPolyState(previous,player){const next=newPolyState();if(player?.weaponId==="polyrhythm"){next.turrets=(previous?.turrets||[]).filter(q=>!q.fallback).map(q=>({...q,x:player.x,y:player.y,phase:0,firedAt:undefined}));if(previous?.amp)next.amp={x:player.x,y:player.y,firedAt:undefined,pad:null};}return next;}
export function polyProximityVolume(player,colony){const d=Math.hypot(player.x-colony.x,player.y-colony.y);return Number.isFinite(d)?1/(1+(d/400)**2):0;}
export function recordPolyHit(state,entry,pad,accuracy){
 if(!entry||!Number.isFinite(entry.id)||accuracy<.45)return false;
 const key=entry.id-entry.step;let bar=state.bars.get(key);
 if(!bar){bar={kick:Array(16).fill(0),snare:Array(16).fill(0)};state.bars.set(key,bar);}
 bar[pad][entry.step]=Math.max(bar[pad][entry.step],accuracy);return true;
}
export function polyStep(g,entry,stats){
 if(!entry||!Number.isFinite(entry.id))return;
 const state=g.poly||(g.poly=newPolyState());pruneRetiring(state,g.time);if(state.last?.id===entry.id){g.music.syncPolyTurrets?.(g);return;}
 const key=entry.id-entry.step,old=state.last&&state.last.id-state.last.step;
 // A single stationary amplifier is planted on each downbeat, independently of rhythm grading.
 if(g.player.weaponId==="polyrhythm"&&((old===null&&entry.step===0)||(old!==null&&old!==key))){retireEgg(state,state.amp,g.time,true);state.amp={x:g.player.x,y:g.player.y,firedAt:undefined,pad:null};}
 if(old!==null&&old!==key){
  const bar=state.bars.get(old)||{kick:Array(16).fill(0),snare:Array(16).fill(0)},pattern=analyzePattern(bar.kick,bar.snare);
  if(pattern&&g.player.weaponId==="polyrhythm"){const acc=[...bar.kick,...bar.snare].filter(Boolean);const colony={...pattern,x:g.player.x,y:g.player.y,age:0,accuracy:acc.length?acc.reduce((a,b)=>a+b,0)/acc.length:1,stats:{...stats},phase:0};const existing=state.turrets.findIndex(q=>q.style===pattern.style);if(existing>=0){retireEgg(state,state.turrets[existing],g.time);state.turrets[existing]=colony;}else state.turrets.push(colony);}
  for(const k of state.bars.keys())if(k<key)state.bars.delete(k);
 }
 state.last=entry;
 const audioScheduled=g.music.syncPolyTurrets?.(g,entry)===true;
 for(let i=state.turrets.length-1;i>=0;i--){
  const q=state.turrets[i];
  const step=entry.step,style=POLY_STYLES[q.style],layer={heavy:0,hybrid:1,rapid:2}[q.style];
  q.age=(q.age||0)+1;q.phase=step;if(rhythmLayer(step)!==layer)continue;
  const note=playableNote(g,entry);if(g.player.sequence&&!note?.enabled)continue;
  q.stats={...stats};const st=componentStats(instrumentBeatStats(q.stats,entry),note?.component),targets=g.critters.filter(e=>canHitEnemy(e,st)&&Math.hypot(e.x-q.x,e.y-q.y)<=st.reach+e.r*.5&&g._lineClear(q.x,q.y,e.x,e.y)).sort((a,b)=>Math.hypot(a.x-q.x,a.y-q.y)-Math.hypot(b.x-q.x,b.y-q.y));
  if(!audioScheduled)g.music.polyVoice?.(q.style,entry,note?.pitch,note?.component,polyProximityVolume(g.player,q));
  q.firedAt=Number.isFinite(g.time)?g.time:0;
  if(!targets.length)continue;
  for(let n=0;n<st.count;n++){
   const e=targets[n%targets.length],angle=Math.atan2(e.y-q.y,e.x-q.x),speed=style.speed*(st.propagation||1),range=st.reach;
   g.shots.push({x:q.x,y:q.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r:style.r,hue:note?.component?describeComponent(note.component).hue:style.hue,angle,organ:"polyrhythm",polyStyle:q.style,stats:st,dmg:st.damage*style.damage*(q.power??1)*(q.timing??1)*(.55+.45*q.accuracy)/multistrikeGain(st.count),pierceLeft:st.pierce+(q.style==="rapid"?1:0),hit:new Set(),remaining:range,life:range/speed});
  }
 }
}
export function polyWave(g,pad,st){
 const p=g.player,state=g.poly||(g.poly=newPolyState());
 const wave={x:p.x,y:p.y,r:0,max:st.reach*(pad==="kick"?.58:.43)/3,speed:(pad==="kick"?360:820)*(st.propagation||1),dmg:st.damage*(pad==="kick"?.46:.2875)*multistrikeGain(st.count),stats:st,pad,hit:new Set()};
 state.waves.push(wave);
 // Mirror each actual pad attack, not the sequencer or the previous measure.
 // Independent hit sets let both waves damage the same enemy if they overlap.
 if(state.amp){const a=state.amp;state.waves.push({...wave,x:a.x,y:a.y,max:wave.max*.5,dmg:wave.dmg*.5,hit:new Set(),amp:true});a.firedAt=Number.isFinite(g.time)?g.time:0;a.pad=pad;}
}
export function updatePolyWaves(g,dt){
 const state=g.poly;if(!state)return;pruneRetiring(state,g.time);
 for(let i=state.waves.length-1;i>=0;i--){const w=state.waves[i],prev=w.r;w.r=Math.min(w.max,w.r+w.speed*dt);
  for(const e of g.critters){if(!canHitEnemy(e,w.stats)||w.hit.has(e))continue;const d=Math.hypot(e.x-w.x,e.y-w.y);if(d-e.r*.65<=w.r&&d+e.r*.65>=prev&&g._lineClear(w.x,w.y,e.x,e.y)){w.hit.add(e);g._weaponHit(e,w.dmg,w.stats,Math.atan2(e.y-w.y,e.x-w.x));}}
  if(w.r>=w.max)state.waves.splice(i,1);
 }
}
export function polyImpact(g,s,target){
 if(s.polyStyle!=="heavy")return;
 const r=85;
 for(const e of g.critters)if(e!==target&&e.mass>0&&e.kind!=="grazer"&&Math.hypot(e.x-s.x,e.y-s.y)<r+e.r*.5&&g._lineClear(s.x,s.y,e.x,e.y))g._weaponHit(e,s.dmg*.35,{...s.stats,component:null},s.angle);
 g.rings.push({x:s.x,y:s.y,r:5,grow:r*4,life:.25,max:.25,color:"hsl("+s.hue+" 85% 65%)"});
}
// All visual structures remain inside a circular, non-rotating firing organ.
// These dimensions are cosmetic; the actual targeting range and damage are unchanged.
export function polyOrganGeometry(q,time=0){
 const st=q.stats||{},finite=(v,d)=>Number.isFinite(v)?v:d,cap=(v,a,b)=>Math.min(b,Math.max(a,v));
 const damage=cap(Math.log2(Math.max(1,finite(st.damage,56)/56)),0,4),
 rate=cap(finite(st.propagation,finite(st.effectRate,1)),1,6),reach=cap(Math.log2(Math.max(1,finite(st.reach,650)/650)),0,3),
 pierce=cap(finite(st.pierce,0),0,6),count=Math.round(cap(finite(st.count,1),1,9)),
 elapsed=Number.isFinite(q.firedAt)?Math.max(0,time-q.firedAt):Infinity,
 flash=Math.max(0,1-elapsed/.19),breath=1+.022*Math.sin(time*(3+rate*2)),
 core=(7.6+damage*.52)*breath*(1-.08*flash),pool=core*1.28+reach*.48,
 poreRadius=count===1?core*.14:Math.min(core*.11,core*.55*Math.sin(Math.PI/count)*.45);
 const pores=Array.from({length:count},(_,i)=>{const a=-Math.PI/2+i*Math.PI*2/count,orbit=count===1?0:core*.55;return {x:Math.cos(a)*orbit,y:Math.sin(a)*orbit,r:poreRadius};});
 return {core,pool,pores,flash,damage,rate,reach,pierce,fade:polyEggFade(q,time)};
}
// Short, gently flexing filaments on the egg chorion. Their roots stay
// fixed, so stationary eggs read as living colonies rather than floating DNA.
export function polyEggTendrils(r,time=0,flash=0){
 const n=6,tau=Math.PI*2;
 return Array.from({length:n},(_,i)=>{
  const a=i*tau/n-Math.PI/2,len=r*(.65+.10*Math.sin(i*2.4))*(1+.10*flash);
  const pt=(u)=>{const d=r*.92+len*u,side=r*.25*u*u*Math.sin(time*3.2+i*1.9-u*2.2);
   return {x:Math.cos(a)*d-Math.sin(a)*side,y:Math.sin(a)*d+Math.cos(a)*side};};
  return [pt(0),pt(.32),pt(.72),pt(1)];
 });
}
export function drawPoly(c,state,time=0,theme="original"){
 if(!state)return;
 const tau=Math.PI*2;
 for(const w of state.waves){c.save();c.strokeStyle=w.pad==="kick"?"#ffd052":"#f563cd";c.globalAlpha=(w.amp?.62:.85)*(1-w.r/w.max*.75);c.lineWidth=(w.pad==="kick"?5:2)*(w.amp?.65:1);c.beginPath();c.arc(w.x,w.y,w.r,0,tau);c.stroke();c.restore();}
 // Egg shells are small and translucent, with a soft yolk/nucleus instead
 // of a large targeting pool. Retired shells render behind new living eggs.
 const disk=(x,y,r,fill)=>{c.beginPath();c.arc(x,y,Math.max(0,r),0,tau);c.fillStyle=fill;c.fill();};
 const ring=(x,y,r,stroke,width)=>{c.beginPath();c.arc(x,y,Math.max(0,r),0,tau);c.strokeStyle=stroke;c.lineWidth=width;c.stroke();};
 const fluid=(x,y,r,h,opaque)=>{const col=(l,a)=>"hsla("+h+" 72% "+l+"% / "+a+")";if(!c.createRadialGradient)return col(58,.52);
  const gr=c.createRadialGradient(x-r*.24,y-r*.32,0,x,y,r);gr.addColorStop(0,col(91,.60));gr.addColorStop(.42,col(64,opaque?.65:.37));gr.addColorStop(.78,col(42,opaque?.48:.24));gr.addColorStop(1,col(70,.24));return gr;};
 const tendrils=(r,h,flash)=>{
  c.lineCap="round";c.lineJoin="round";
  for(const points of polyEggTendrils(r,time,flash)){
   const [a,b,d,e]=points;
   c.beginPath();c.moveTo(a.x,a.y);c.bezierCurveTo(b.x,b.y,d.x,d.y,e.x,e.y);
   c.strokeStyle="hsla("+h+" 73% 69% / "+(.32+.12*flash)+")";c.lineWidth=Math.max(.85,r*.14);c.stroke();
   c.beginPath();c.moveTo(a.x,a.y);c.bezierCurveTo(b.x,b.y,d.x,d.y,e.x,e.y);
   c.strokeStyle="hsla("+h+" 82% 89% / "+(.58+.15*flash)+")";c.lineWidth=Math.max(.45,r*.055);c.stroke();
  }
 };
 const drawAmp=a=>{const fade=polyEggFade(a,time);if(fade<=0)return;const flash=Number.isFinite(a.firedAt)?Math.max(0,1-Math.max(0,time-a.firedAt)/.19):0,r=(8.4+.35*Math.sin(time*3))*(.84+.16*fade),h=a.pad==="kick"?46:320;
  c.save();c.translate(a.x,a.y);c.globalAlpha=fade;
  // Unfertilized egg: pale, homogeneous yolk, no embryo or firing pores.
  disk(0,0,r,fluid(0,0,r,153,false));ring(0,0,r,"rgba(200,244,210,.72)",.85);
  disk(.7,1,r*.63,fluid(.7,1,r*.63,58,true));disk(-r*.31,-r*.40,r*.15,"rgba(255,255,220,.55)");
  // Keep the unfertilized yolk intact; theme structures belong to the chorion.
  if(theme!=="original")for(let i=0;i<3;i++){const a=i*tau/3;drawLivingThemeTissue(c,theme,(u,v)=>{const rr=r*(.70+.24*u),b=a+(v-.5)*.83;return [rr*Math.cos(b),rr*Math.sin(b)];},.35,153);}
  if(flash>0)ring(0,0,r*(1.12+.30*(1-flash)),"hsla("+h+" 85% 74% / "+(.8*flash)+")",1.1);
  c.restore();};
 const drawColony=q=>{const st=q.stats||{},style=POLY_STYLES[q.style];if(!style)return;
  const {core,pool,pores,flash,damage,rate,pierce,fade}=polyOrganGeometry(q,time);if(fade<=0)return;
  const h=style.hue,scale=.84+.16*fade,r=pool*scale,n=core*scale,col=(l,a=1,hue=h)=>"hsla("+hue+" 78% "+l+"% / "+a+")";
  c.save();c.translate(q.x,q.y);c.globalAlpha=fade;
  tendrils(r,h,flash);
  disk(0,0,r,fluid(0,0,r,h,false));ring(0,0,r,col(84,.78),.9);
  // Embryo and yolk are visible through the chorion; no mechanical shell.
  disk(.7,.6,n,fluid(.7,.6,n,h,true));ring(.7,.6,n*.88,col(72,.32),.6);
  disk(-n*.33,-n*.36,n*.20,col(94,.46));
  disk(0,0,n*.31,col(31,.62));ring(0,0,n*.34,col(82,.48),.65);
  if(rate>1.01)ring(0,0,n*.73,col(83,.18+.22*(.5+.5*Math.sin(time*(4+rate*4)))),.65);
  for(const pore of pores){const x=pore.x*scale,y=pore.y*scale,z=pore.r*scale;disk(x,y,z,col(20,.66));ring(x,y,z,col(88,.64+.25*flash),.5);disk(x,y,z*.47,col(90,.48+.45*flash));}
  if(st.poison>0)ring(0,0,n*.96,col(72,.60,115),.65);
  if(st.slow>0)ring(0,0,n*.88,col(80,.55,200),.65);
  if(st.drain>0)ring(0,0,n*.35,col(73,.62,344),.65);
  if(st.resonance>0)ring(0,0,n*.43,col(82,.59,275),.65);
  if(st.crit>0)ring(0,0,n*.25,col(86,.48,46),.65);
  if(pierce>0||st.bypass>0){ring(0,0,n*.20,col(92,.8),.75);ring(0,0,n*.12,col(95,.55),.5);}
  if(theme!=="original")for(let i=0;i<3;i++){const a=i*tau/3;drawLivingThemeTissue(c,theme,(u,v)=>{const rr=r*(.72+.24*u),b=a+(v-.5)*.90;return [rr*Math.cos(b),rr*Math.sin(b)];},.36,h);}
  if(flash>0)ring(0,0,r*(1.08+.24*(1-flash)),col(90,.76*flash),1.2);
  c.restore();};
 for(const q of state.retiring||[]){if(q.amp)drawAmp(q);else drawColony(q);}
 if(state.amp)drawAmp(state.amp);
 for(const q of state.turrets)drawColony(q);
}
// Polyrhythm is a distinct radial swimmer, not a directional weapon chassis.
const PLAYER_PALETTES=Object.freeze({
 original:[276,188,73,48],metal:[278,184,61,36],jazz:[268,177,56,48],
 alternative:[283,190,49,65],industrial:[267,189,36,43],primordial:[39,91,43,52],neoclassical:[275,44,49,53],spectral:[305,187,70,55],chiptune:[315,152,78,55],dub:[46,166,65,47],funk:[321,78,73,49],flamenco:[352,31,70,44]
});
const P_TAU=Math.PI*2,pSat=v=>Math.max(0,Math.min(1,v)),pNum=(v,d=0)=>Number.isFinite(v)?v:d;
export function markPolyPulse(p,entry,time){
 const pulse=p.polyPulse;
 if(!pulse||pulse.id!==entry.id)p.polyPulse={id:entry.id,kick:false,snare:false,at:time};
 p.polyPulse[entry.pad]=true;p.polyPulse.at=time;
}
export function polyPlayerGeometry(p,st={},time=0,motionTime=time,beat=0){
 const forms=formLevels(p),tissue=instrumentMutationAnatomy(p),rig=p.bodyRig||{},speed=Math.hypot(pNum(p.vx),pNum(p.vy)),moving=pSat((speed-5)/100),
  burst=pSat(pNum(rig.swimBurst)),phase=pNum(rig.swimPhase),amplitude=pNum(rig.swimAmplitude),
  pulse=p.polyPulse,age=Math.max(0,time-pNum(pulse?.at,-100)),
  kick=pulse?.kick?pSat(1-age/.30):0,snare=pulse?.snare?pSat(1-age/.16):0,both=pulse?.kick&&pulse?.snare?pSat(1-age/.19):0,
  damage=Math.min(4,Math.max(0,Math.log2(Math.max(1,pNum(st.damage,56)/56)))),
  reach=Math.min(3,Math.max(0,Math.log2(Math.max(1,pNum(st.reach,650)/650)))),
  rate=Math.min(6,Math.max(1,pNum(st.propagation,pNum(st.effectRate,1)))),
  body=(1+.075*forms.medusoid)*(1+.025*Math.sin(motionTime*(2.8+rate*.7))+.025*pSat(beat)-.075*kick+.035*snare+.035*both),
  chambers=6+2*Math.max(0,Math.round(Math.min(9,pNum(st.count,1)))-1),
  fins=tissue.fin.growth,
  pods=Array.from({length:chambers},(_,i)=>{const a=i*P_TAU/chambers;return {a,x:Math.cos(a)*.65*body,y:Math.sin(a)*.65*body,r:Math.min(.185,.57*Math.sin(Math.PI/chambers))*(1+.08*snare)};}),
  flagella=[],flagellaSegments=10+2*forms.serpentine,
  radial=(n,r,offset=0)=>Array.from({length:n},(_,i)=>{const a=i*P_TAU/n+offset;return {a,x:r*Math.cos(a),y:r*Math.sin(a)};}),
  armorPlates=Array.from({length:forms.carapace},(_,level)=>radial(12,body*(.99+.085*level),level*Math.PI/12)),
  sensoryLobes=Array.from({length:forms.medusoid},(_,level)=>radial(6,body*(1.05+.10*level),Math.PI/6+level*Math.PI/6)),
  colonySacs=Array.from({length:forms.colonial},(_,level)=>radial(6,body*(.84+.115*level),level*Math.PI/6)),
  percussionRidges=Array.from({length:forms.raptorial},(_,level)=>radial(8,body*(.43+.075*level),level*Math.PI/8));
 // Six evenly spaced roots. Mirror each pair across the swimmer's forward axis.
 // All geometry is body-local; the renderer rotates the entire animal once.
 for(const side of [-1,1])for(let j=0;j<3;j++){
  const a=side*(Math.PI/6+j*Math.PI/3),cx=Math.cos(a),cy=Math.sin(a),length=1.05+.55*fins+.20*moving+.22*forms.serpentine;
  const points=[];
  for(let n=0;n<=flagellaSegments;n++){
   const u=n/flagellaSegments,radial=body*.96+length*u*(1-.62*moving*u),
    wave=side*(.07+amplitude*.8+.035*burst)*u*u*Math.sin(motionTime*1.9*(1-moving)+phase-j*.46-u*5.4),
    swell=(kick*.12+snare*.08+both*.13)*Math.sin(Math.PI*u);
   const x=cx*(radial+swell)-1.18*moving*u*u,
    y=cy*(radial+swell)+wave;
   points.push({x,y});
  }
  flagella.push(points);
 }
 return {body,damage,reach,rate,tissue,pods,flagella,kick,snare,both,forms,flagellaSegments,armorPlates,sensoryLobes,colonySacs,percussionRidges};
}
export function drawPolyPlayer(c,p,st,time=0,motionTime=time,beat=0,theme="original"){
 const geom=polyPlayerGeometry(p,st,time,motionTime,beat),{body,damage,reach,rate,tissue,pods,flagella,kick,snare,both,forms,flagellaSegments,armorPlates,sensoryLobes,colonySacs,percussionRidges}=geom,
  [violet,cyan,sat,light]=PLAYER_PALETTES[theme]||PLAYER_PALETTES.original,
  r=Math.max(1,pNum(p.r,20)),sig=p.bioSignals||{},hit=pSat(pNum(sig.hit)),heal=pSat(pNum(sig.heal)),
  signal=(h,l,a=1,s=sat)=>"hsla("+h+" "+s+"% "+Math.min(96,Math.max(4,l))+"% / "+pSat(a)+")",col=(h,l,a=1,s=sat)=>signal(h,l,livingTissueAlpha(a),s),
  disk=(x,y,rr,fill)=>{c.beginPath();c.arc(x,y,rr,0,P_TAU);c.fillStyle=fill;c.fill();},
  ring=(rr,color,width)=>{c.beginPath();c.arc(0,0,rr,0,P_TAU);c.strokeStyle=color;c.lineWidth=width;c.stroke();},
  grad=(rr,stops)=>{const g=c.createRadialGradient(0,0,0,0,0,rr);for(const [pos,color] of stops)g.addColorStop(pos,color);return g;};
 c.save();c.globalCompositeOperation="source-over";c.translate(p.x,p.y);c.rotate(pNum(p.bodyRig?.angle,pNum(p.face)));c.scale(r,r);c.globalAlpha=p.iframes>0?.75:1;c.lineCap="round";c.lineJoin="round";
 // Delicate tapered swimming filaments behind the bell; no aiming or weapons.
 for(const points of flagella)for(let j=1;j<points.length;j++){
  const u=j/(points.length-1),a=points[j-1],b=points[j],h=violet+(cyan-violet)*u;
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);
  c.strokeStyle=col(h,76+u*8,(.68-.48*u)*(1+.25*kick+.2*snare),72);c.lineWidth=.085*(1-u)+.012;c.stroke();
 }
 // Each Serpentine metamorphosis adds a pair of visible joints to all six filaments.
 if(forms.serpentine)for(const points of flagella)for(let j=1;j<=2*forms.serpentine;j++){const q=points[Math.round(j*flagellaSegments/(2*forms.serpentine+1))],size=.064-.023*j/(2*forms.serpentine+1);disk(q.x,q.y,size,col(violet,80,.85));disk(q.x,q.y,size*.48,col(cyan,94,.85));}
 // The Apex bell grows six pulsing petal lobes and membrane-bearing filaments.
 if(p.apexSkin){
  for(let j=0;j<6;j++){
   const a=j*P_TAU/6,at=(rr,off=0)=>[body*rr*Math.cos(a+off),body*rr*Math.sin(a+off)],extent=1.52+.09*kick+.06*snare;
   c.beginPath();c.moveTo(...at(.69,-.37));c.bezierCurveTo(...at(1.25,-.51),...at(extent,-.20),...at(extent,0));c.bezierCurveTo(...at(extent,.20),...at(1.25,.51),...at(.69,.37));c.quadraticCurveTo(...at(.91),...at(.69,-.37));c.closePath();
   c.fillStyle=col(violet+38,light+15,.37,78);c.fill();c.strokeStyle=col(cyan+22,89,.62,82);c.lineWidth=.035;c.stroke();
   for(const off of [-.15,.15]){c.beginPath();c.moveTo(...at(.86,off));c.quadraticCurveTo(...at(1.24,off*1.8),...at(extent-.10,off*.46));c.strokeStyle=col(cyan+45,90,.51,80);c.lineWidth=.024;c.stroke();}
   disk(...at(1.25),.092*body,col(cyan+30,82,.48,82));disk(...at(1.25),.041*body,col(cyan+30,95,.62,82));
  }
  for(const points of flagella)for(let i=1;i<points.length-1;i+=2){
   const a=points[i-1],q=points[i],b=points[i+1],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,u=i/(points.length-1),w=.16*(1-u)+.035,nx=-dy/d*w,ny=dx/d*w;
   c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo(q.x+nx,q.y+ny,b.x,b.y);c.quadraticCurveTo(q.x-nx,q.y-ny,a.x,a.y);c.closePath();c.fillStyle=col(violet+55+u*35,68,.31,78);c.fill();c.strokeStyle=col(cyan+30,89,.43,80);c.lineWidth=.019;c.stroke();
  }
 }
 // All membranes are concentric; theme materials change without changing anatomy.
 const aura=body*(1.25+.09*reach);
 disk(0,0,aura,grad(aura,[[0,col(violet,light,.10)],[.7,col(304,60,.075)],[1,col(cyan,65,0)]]));
 ring(body*(1.09+.06*reach),col(violet,77,.17+.07*reach),.022);
 const G=id=>tissue[id].growth,S=id=>tissue[id].super;
 disk(0,0,body,grad(body,[[0,col(violet,light+13,.42)],[.61,col(violet,light,.36)],[.88,col(violet,light-10,.30)],[1,col(304,light+17,.25)]]));
 ring(body,col(violet,light+27,.65),.042);
 if(G("membrane")){const g=G("membrane");ring(body*(.94-.07*g),col(violet,light+22,.30+.16*g),body*(.035+.09*g));}
 ring(body*.91,col(cyan,light+23,.29),.024);
 // Each Medusoid layer adds six translucent sensory lobes around the bell.
 for(const layer of sensoryLobes)for(const q of layer){const rr=.13*body;disk(q.x,q.y,rr,col(violet,light+10,.70));disk(q.x,q.y,rr*.78,col(cyan,80,.48));disk(q.x,q.y,rr*.32,col(cyan,94,.85));}
 // Staggered, overlapping shell plates follow the bell rather than a front-facing head.
 for(const layer of armorPlates)for(const q of layer){const rr=Math.hypot(q.x,q.y);c.beginPath();c.arc(0,0,rr,q.a-.29,q.a+.29);c.strokeStyle=col(violet,light-10,.94);c.lineWidth=.14;c.stroke();c.beginPath();c.arc(0,0,rr+.024,q.a-.24,q.a+.24);c.strokeStyle=col(cyan,light+28,.84);c.lineWidth=.045;c.stroke();}
 // Six primary resonance sacs, with paired additions for each multishot increase.
 for(const pod of pods){
  const rr=pod.r;
  c.save();c.translate(pod.x,pod.y);
  disk(0,0,rr,grad(rr,[[0,col(307,86,.42+.15*snare)],[.55,col(293,light+16,.36)],[1,col(violet,light-7,.25)]]));
  ring(rr,col(302,87,.58+.35*snare+.18*G("multi")),.022+.025*G("multi"));
  disk(0,0,rr*(.42+.19*G("multi")),col(cyan,87,.48+.38*snare+.22*G("multi")));
  c.restore();
 }
 if(p.apexSkin){for(let j=0;j<6;j++){const a=j*P_TAU/6;for(let k=0;k<2;k++){c.beginPath();c.arc(0,0,body*(.87+k*.10),a-.23,a+.23);c.strokeStyle=signal(violet+50+j*30+k*60,87,.72,82);c.lineWidth=.027;c.stroke();}const x=Math.cos(a)*body*.79,y=Math.sin(a)*body*.79;disk(x,y,.046,signal(cyan+j*30,94,.88,84));}for(const points of flagella)for(let j=2;j<points.length;j+=2){const q=points[j],prev=points[j-1];c.beginPath();c.moveTo(prev.x,prev.y);c.lineTo(q.x,q.y);c.strokeStyle=signal(cyan+j*18,86,.66,80);c.lineWidth=.026;c.stroke();disk(q.x,q.y,.027,signal(violet+j*24,94,.8,82));}}
 // Six identical patches conform to the bell and pulse with its radius.
 // The filaments use their actual bending centerlines, not static spokes.
 if(theme!=="original"){
  for(let i=0;i<6;i++){const a=i*P_TAU/6;drawLivingThemeTissue(c,theme,(u,v)=>{const rr=body*(.74+.22*u),b=a+(v-.5)*.72;return [rr*Math.cos(b),rr*Math.sin(b)];},.018);}
  for(const points of flagella){drawLivingThemeTissue(c,theme,(u,v)=>{const at=(.14+.38*u)*(points.length-1),i=Math.floor(at),t=at-i,a=points[i],b=points[Math.min(i+1,points.length-1)],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,offset=(v-.5)*.055;return [a.x+dx*t-dy/d*offset,a.y+dy*t+dx/d*offset];},.012);}
 }
 // Symbiotic satellite sacs remain separate from the normal Multistrike chambers.
 for(const layer of colonySacs)for(const q of layer){const rr=.092*body;disk(q.x,q.y,rr,col(violet,light-9,.95));disk(q.x,q.y,rr*.75,col(154,77,.82));disk(q.x,q.y,rr*.30,col(cyan,94,.88));}
 // Radial predatory ridges reinforce the percussion organ without creating a front.
 for(const layer of percussionRidges)for(const q of layer){const rr=Math.hypot(q.x,q.y);c.beginPath();c.moveTo(Math.cos(q.a-.12)*rr,Math.sin(q.a-.12)*rr);c.lineTo(Math.cos(q.a)*(rr+.12),Math.sin(q.a)*(rr+.12));c.lineTo(Math.cos(q.a+.12)*rr,Math.sin(q.a+.12)*rr);c.strokeStyle=col(violet,85,.90);c.lineWidth=.055;c.stroke();}
 if(p.apexSkin)for(let j=0;j<6;j++){const a=j*P_TAU/6,pt=(r,o)=>[body*r*Math.cos(a+o),body*r*Math.sin(a+o)];c.beginPath();c.moveTo(...pt(.34,0));c.lineTo(...pt(.61,-.24));c.lineTo(...pt(.89,0));c.lineTo(...pt(.61,.24));c.closePath();c.fillStyle=col(violet+70,light+12,.25,75);c.fill();c.strokeStyle=col(cyan+20,87,.51,80);c.lineWidth=.025;c.stroke();}
 const core=body*(.31+.115*G("muscle")+.025*forms.raptorial)*(1-.10*kick+.06*snare+.10*both);
 disk(0,0,core*1.20,col(violet,light-14,.28));ring(core*1.20,col(violet,79,.78),.028+damage*.008);
 disk(0,0,core,grad(core,[[0,col(cyan,94,.42,90)],[.42,col(cyan,72+damage*4,.36,86)],[1,col(cyan,34,.25,80)]]));
 ring(core,col(cyan,91,.88),.028);ring(core*.60,col(cyan,93,.5+.32*(.5+.5*Math.sin(motionTime*(4+rate*2)))),.021);
 disk(0,0,core*.23,col(cyan,96,.88));
 // All new organs remain radial, aligned to the existing six chambers.
 // Layered tissue is contained in the bell; sensory fibers grow on the
 // existing flagella, never into a full-screen aura.
 const segment=(x1,y1,x2,y2,color,width)=>{c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
 for(let i=0;i<6;i++){
  const a=i*P_TAU/6,at=(r,offset=0)=>[body*r*Math.cos(a+offset),body*r*Math.sin(a+offset)];
  if(G("muscle")){for(const off of [-.15,.15]){segment(...at(.32,off),...at(.60,off),col(25,79,.73+.18*G("muscle")),.035+.095*G("muscle"));}if(S("muscle"))disk(...at(.47),.068,col(25,94,.92));}
  if(G("conduit")){segment(...at(.42),...at(.86),col(49,88,.77),.025+.065*G("conduit"));disk(...at(.86),.033+.055*G("conduit"),col(49,94,.91));}
  if(G("gill")){const n=1+Math.min(3,Math.floor(tissue.gill.level/3));for(let j=0;j<n;j++){const rr=body*(.94-j*.075);c.beginPath();c.arc(0,0,rr,a-.16,a+.16);c.strokeStyle=col(176,85,.76+.15*G("gill"));c.lineWidth=.025+.052*G("gill");c.stroke();}}
  if(G("renewal")){const rr=.047+.096*G("renewal");disk(...at(.83,.26),rr,col(137,65,.86));disk(...at(.83,.26),rr*.43,col(145,94,.95));if(S("renewal"))disk(...at(.83,-.26),rr*.63,col(145,93,.91));}
  if(G("gut"))disk(...at(.50,.29),.043+.087*G("gut"),col(85,75,.85));
  if(G("precision"))disk(...at(.95,-.27),.035+.072*G("precision"),col(46,94,.91));
  if(G("gland"))disk(...at(.56,-.27),.038+.081*G("gland"),col(275,84,.88));
 }
 if(G("nerve"))for(const points of flagella){const j=Math.max(1,Math.round((points.length-1)*(.28+.58*G("nerve")))),q=points[j],prev=points[j-1];segment(prev.x,prev.y,q.x,q.y,col(185,89,.86),.034+.045*G("nerve"));disk(q.x,q.y,.048+.065*G("nerve"),col(185,92,.91));}
 if(G("heart")){const rr=(.105+.17*G("heart"))*(1+.10*Math.sin(motionTime*5));disk(0,0,rr,col(345,58,.91));ring(rr,col(345,89,.94),.031);disk(0,0,rr*(S("heart")?.57:.34),col(350,95,.93));}
 if(S("membrane"))ring(body*.91,col(cyan,94,.84),.053);
 // Integrated mutation layers remain radial rather than sprouting weapon limbs.
 if(st.pierce>0||st.bypass>0)ring(core*.78,col(cyan,96,.87),.026+Math.min(.04,pNum(st.pierce)*.004));
 if(st.poison>0)ring(body*.86,col(118,74,.52),.025);
 if(st.slow>0)ring(body*.80,col(202,85,.55),.023);
 if(st.drain>0)ring(core*1.10,col(341,76,.65),.03);
 if(st.resonance>0)ring(core*1.35,col(282,86,.65),.022);
 if(st.crit>0)ring(core*.45,col(46,90,.50),.022);
 if(kick>0){ring(body*(1+.16*(1-kick)),signal(46,82,kick*.90,95),.055);ring(body*.94,signal(46,76,kick*.58,95),.035);}
 if(snare>0){ring(body*.73,signal(320,83,snare*.92,96),.052);ring(core*1.2,signal(320,89,snare*.8,96),.035);}
 if(both>0){disk(0,0,core*1.10,signal(188,96,both*.83,90));ring(body*(1.03+.12*(1-both)),signal(185,96,both*.92,90),.055);}
 if(hit>0)ring(body*1.04,signal(350,78,.72*hit,90),.05);
 if(heal>0)ring(body*1.13,signal(145,79,.68*heal,85),.04);
 if(sig.phase>0)ring(body*1.19,signal(cyan,94,.6*sig.phase),.028);
 if(sig.dna>0)ring(body*.98,signal(52,88,.48*sig.dna,85),.025);
 c.restore();
}

export const DEFAULT_PAD_LAYOUT={portrait:{kick:{x:.65,y:.73},snare:{x:.85,y:.73},size:64,opacity:.82},landscape:{kick:{x:.78,y:.68},snare:{x:.90,y:.68},size:64,opacity:.82}};
const clamp=(n,lo,hi,f)=>Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):f;
export function normalizePadLayout(raw){
 return Object.fromEntries(Object.entries(DEFAULT_PAD_LAYOUT).map(([o,d])=>{const r=raw?.[o];return [o,{kick:{x:clamp(r?.kick?.x,0,1,d.kick.x),y:clamp(r?.kick?.y,0,1,d.kick.y)},snare:{x:clamp(r?.snare?.x,0,1,d.snare.x),y:clamp(r?.snare?.y,0,1,d.snare.y)},size:clamp(r?.size,42,110,d.size),opacity:clamp(r?.opacity,.3,1,d.opacity)}];}));
}

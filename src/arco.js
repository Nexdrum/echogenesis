import {canHitEnemy} from "./enemy-effects.js";
import {mutationFX,mutationVoice,mutationSlot,mutationPitch,mutationEnvelope,sustainMutation,mutationRack,scheduleMutationRack,stopMutationRack,finishMutationRack,disposeMutationNodes} from "./mutation-audio.js";
import {instrumentTimbre,applyInstrumentWave,ARCO_MIX_GAIN} from "./instrument-timbres.js";
import {componentStats,playableNote,describeComponent,instrumentBeatStats,componentTimbre,drawComponentEffect,multistrikeGain} from "./sequence.js";
import {formLevels,instrumentMutationAnatomy,livingTissueAlpha,drawLivingThemeTissue} from "./biology.js";
// Arco: melodic strings, forward swimming and a self-recovering bow.
export const ARCO_WEAPON=Object.freeze({id:"arco",name:"Arco",glyph:"♪",desc:"Swim to bow; release movement to recover. Hold strings to play the sequenced melody.",damage:45,interval:.18,range:845,speed:820,hue:165});
export const ARCO_STRINGS=[{name:"Low",hue:43,color:"#ffd37b"},{name:"Middle",hue:177,color:"#67f2df"},{name:"High",hue:306,color:"#e6a0fa"}];
export const ARCO_STROKE_DISTANCE=2400;
export const ARCO_IMPALE_DAMAGE=.45,ARCO_BOW_OFFSET=1.02,ARCO_BOW_HALF=1.43,ARCO_SPIKE_EXPOSED=1.29;
export const ARCO_NOTE_DAMAGE=2.25,ARCO_PLUCK_FACTOR=.70,ARCO_RECOVERY_SECONDS=.32,ARCO_TRANSPOSE=[0,2,4];
export const ARCO_PENTATONIC_TRANSPOSE=[0,1,2],ARCO_PITCH_GLIDE=.003;
// Keep pluck gain identical in the lookahead and fallback audio paths.
export function arcoPluckGain(level,count=1){return 1.6*Math.min(1,.85*level*1.15/Math.sqrt(Math.max(1,count)));}
export const ARCO_LAYOUT_KEY="echogenesis.arcoPads.v1";
export const DEFAULT_ARCO_LAYOUT={portrait:{low:{x:.56,y:.77},mid:{x:.73,y:.77},high:{x:.90,y:.77},size:56,opacity:1},landscape:{low:{x:.73,y:.72},mid:{x:.84,y:.72},high:{x:.94,y:.72},size:56,opacity:1}};
export const ARCO_PAD_IDS=["low","mid","high"];
export function normalizeArcoLayout(raw){const bounded=(v,a,b,d)=>typeof v==="number"&&Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;return Object.fromEntries(Object.entries(DEFAULT_ARCO_LAYOUT).map(([orientation,d])=>{const r=raw?.[orientation];return [orientation,{...Object.fromEntries(ARCO_PAD_IDS.map(id=>[id,{x:bounded(r?.[id]?.x,0,1,d[id].x),y:bounded(r?.[id]?.y,0,1,d[id].y)}])),size:bounded(r?.size,42,110,d.size),opacity:bounded(r?.opacity,.3,1,d.opacity)}];}));}
export function loadArcoLayout(storage){try{return normalizeArcoLayout(JSON.parse(storage?.getItem(ARCO_LAYOUT_KEY)||"null"));}catch{return normalizeArcoLayout(null);}}
export function saveArcoLayout(storage,layout){try{if(!storage)return false;storage.setItem(ARCO_LAYOUT_KEY,JSON.stringify(normalizeArcoLayout(layout)));return true;}catch{return false;}}
const TAU=Math.PI*2,clamp=(n,l,h)=>Math.max(l,Math.min(h,n)),diff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export function newArcoState(){return {axis:-Math.PI/2,lead:1,bow:1,held:[false,false,false],sounding:[false,false,false],level:0,wingPhase:0,wingRate:0,wingAmplitude:0,wingFlow:1,speed:0,lastBowGrid:null,lastSeenGrid:null,wasHeld:false,fallbackClock:0,waves:[],pluckFlash:[0,0,0],note:null,noteMode:null,tailRig:null,impaleCharge:0,impalePower:0,recovering:false,recoverySweep:null,impaleHit:new Set(),impaleFlash:0};}
export function steerArco(s,x,y,dt){
 s.lead=1;if(Math.hypot(x,y)>.01)s.axis+=clamp(diff(Math.atan2(y,x),s.axis),-8*dt,8*dt);return 1;
}
export function advanceArco(s,x,y,dx,dy,dt){
 const h=Math.max(0,dt),movingInput=Math.hypot(x,y)>.01;steerArco(s,x,y,h);
 const before=s.bow,travel=Math.hypot(dx,dy);
 s.bow=movingInput?clamp(before-2*travel/ARCO_STROKE_DISTANCE,-1,1):Math.min(1,before+2*h/ARCO_RECOVERY_SECONDS);
 const swept=movingInput?Math.max(0,(before-s.bow)*ARCO_STROKE_DISTANCE/2):0;
 s.recoverySweep=null;s.impaleFlash=Math.max(0,s.impaleFlash-h);
 if(movingInput){s.recovering=false;s.impaleCharge=clamp(s.impaleCharge+Math.max(0,before-s.bow)/2,0,1);}
 else if(s.bow>before){
  if(!s.recovering){s.recovering=true;s.impalePower=s.impaleCharge;s.impaleCharge=0;s.impaleHit.clear();}
  if(s.impalePower>0)s.recoverySweep={from:ARCO_BOW_HALF+ARCO_BOW_OFFSET*before,to:ARCO_BOW_HALF+ARCO_BOW_OFFSET*s.bow,dx,dy};
 }else s.recovering=false;
 const speed=h>0?travel/h:0,strokeSpeed=h>0?swept/h:0;
 // Both strokes bow. The forward return stops sounding when it reaches rest.
 s.level=!movingInput&&h>0&&s.bow>before&&s.bow<1?1:strokeSpeed>3&&s.bow>-1+1e-8?clamp(strokeSpeed/260,0,1):0;
 for(let i=0;i<3;i++)s.pluckFlash[i]=Math.max(0,s.pluckFlash[i]-h);
 const accel=clamp((speed-s.speed)/Math.max(.001,h)/1000,0,1),moving=clamp(speed/90,0,1);
 s.wingRate+=(moving*(1.35+2.9*accel)-s.wingRate)*(1-Math.exp(-h*9));
 s.wingAmplitude+=(moving*(.105+.095*accel)-s.wingAmplitude)*(1-Math.exp(-h*8));
 s.wingFlow+=(1-s.wingFlow)*(1-Math.exp(-h*6));
 s.wingPhase=(s.wingPhase+TAU*s.wingRate*h)%TAU;s.speed=speed;return swept;
}
export function setArcoHeld(s,i,held){s.held[i]=!!held;if(!held)s.sounding[i]=false;}
export function releaseArco(s){if(!s)return;s.held.fill(false);s.sounding.fill(false);s.level=0;s.wasHeld=false;s.note=null;s.noteMode=null;s.pluckFlash.fill(0);s.recoverySweep=null;s.impalePower=0;s.impaleCharge=0;s.recovering=false;s.impaleHit.clear();}
// Only the exposed forward tip can impale. The swept segment follows its
// visible travel (including the player's drift) and never repeats a hit
// within one recovery. Damage is funded by the preceding draw distance.
export function arcoRecoveryHit(g,s,base){
 const sweep=s.recoverySweep;s.recoverySweep=null;
 if(!sweep||s.impalePower<=0||sweep.to<=ARCO_SPIKE_EXPOSED)return 0;
 const p=g.player,r=p.r||20,fx=Math.cos(s.axis),fy=Math.sin(s.axis);
 const start=Math.max(sweep.from,ARCO_SPIKE_EXPOSED),fraction=clamp((start-sweep.from)/(sweep.to-sweep.from),0,1);
 const ax=p.x-sweep.dx*(1-fraction)+fx*start*r,ay=p.y-sweep.dy*(1-fraction)+fy*start*r;
 const bx=p.x+fx*sweep.to*r,by=p.y+fy*sweep.to*r,vx=bx-ax,vy=by-ay,len=vx*vx+vy*vy;
 const damage=base.damage*ARCO_NOTE_DAMAGE*ARCO_IMPALE_DAMAGE*s.impalePower*multistrikeGain(base.count);
 const st={...base,component:null,force:0,resonance:0,arcoImpale:true};
 let hits=0;
 for(const e of g.critters){
  if(!canHitEnemy(e,st)||s.impaleHit.has(e))continue;
  const u=len>1e-9?clamp(((e.x-ax)*vx+(e.y-ay)*vy)/len,0,1):0;
  if(Math.hypot(e.x-ax-u*vx,e.y-ay-u*vy)>(e.r||0)*.65+r*.055||!g._lineClear(p.x,p.y,e.x,e.y))continue;
  s.impaleHit.add(e);s.impaleFlash=.12;hits++;g._weaponHit(e,damage,st,s.axis);if(g.labyrinth?.finale)break;
 }
 return hits;
}
const ARCO_TAIL_LINKS=16,ARCO_TAIL_STEP=.25,ARCO_TAIL_ROOT_X=.32,ARCO_TAIL_ROOT_Y=.89;
function arcoTailRoot(s,p,side){
 const a=s.axis+Math.PI/2,c=Math.cos(a),d=Math.sin(a),x=side*ARCO_TAIL_ROOT_X,y=ARCO_TAIL_ROOT_Y;
 return {x:p.x+p.r*(x*c-y*d),y:p.y+p.r*(x*d+y*c)};
}
export function resetArcoTails(s,p){
 if(!s||!p||![p.x,p.y,p.r].every(Number.isFinite)||p.r<=0)return null;
 const length=p.r*ARCO_TAIL_STEP;
 return s.tailRig={x:p.x,y:p.y,r:p.r,axis:s.axis,idle:0,phase:0,tails:[-1,1].map(side=>{
  const root=arcoTailRoot(s,p,side),heading=s.axis+Math.PI-side*.22;
  return {root,nodes:Array.from({length:ARCO_TAIL_LINKS},(_,i)=>({x:root.x+Math.cos(heading)*length*(i+1),y:root.y+Math.sin(heading)*length*(i+1),heading,vx:0,vy:0}))};
 })};
}
// World-space, damped, tension-only rope. Slack links never push a
// downstream point or inherit the body's orientation.
export function advanceArcoTails(s,p,dt){
 if(!s||!p||![p.x,p.y,p.r,s.axis].every(Number.isFinite)||p.r<=0)return;
 let rig=s.tailRig;
 if(!rig||Math.hypot(p.x-rig.x,p.y-rig.y)>Math.max(110,p.r*6)||Math.abs(p.r-rig.r)>p.r*.20)rig=resetArcoTails(s,p);
 const h=clamp(dt||0,0,.08),length=p.r*ARCO_TAIL_STEP,steps=Math.max(1,Math.ceil(h/.016)),step=h/steps,drag=Math.exp(-9*step);
 const angle=s.axis+Math.PI/2,ca=Math.cos(angle),sa=Math.sin(angle);
 const stationary=h>0&&Math.hypot(p.x-rig.x,p.y-rig.y)/h<9&&Math.abs(diff(s.axis,rig.axis??s.axis))/h<.18;
 rig.idle=stationary?(rig.idle||0)+h:0;rig.phase=((rig.phase||0)+h*2.1)%TAU;
 const settle=clamp((rig.idle-.25)/.8,0,1);
 for(let k=0;k<2;k++){
  const side=k===0?-1:1,tail=rig.tails[k],root=arcoTailRoot(s,p,side),oldRoot={...tail.root};
  for(let sub=0;sub<steps;sub++){
   const u=(sub+1)/steps,anchor={x:oldRoot.x+(root.x-oldRoot.x)*u,y:oldRoot.y+(root.y-oldRoot.y)*u};
   const old=tail.nodes.map(q=>({x:q.x,y:q.y}));
   // Very gentle resting extension: only after both turning and translation stop.
   // The moving rope remains entirely driven by momentum and tension.
   let tx=anchor.x,ty=anchor.y;
   for(let i=0;i<tail.nodes.length;i++){const q=tail.nodes[i],v=(i+1)/ARCO_TAIL_LINKS;
    const heading=s.axis+Math.PI-side*.13+.065*v*Math.sin(rig.phase-i*.43+side*.9);
    tx+=Math.cos(heading)*length;ty+=Math.sin(heading)*length;
    q.x+=(q.vx||0)*drag*step+(tx-q.x)*5*settle*step*step;
    q.y+=(q.vy||0)*drag*step+(ty-q.y)*5*settle*step*step;
   }
   // Soft central-body collision; never force a distal heading.
   if(sub===steps-1)for(const q of tail.nodes){
    const dx=(q.x-p.x)/p.r,dy=(q.y-p.y)/p.r,lx=dx*ca+dy*sa,ly=-dx*sa+dy*ca,d=Math.hypot(lx/1.02,ly/1.06);
    if(d<1&&d>1e-5){const push=(1/d-1)*.75;q.x+=(lx*ca-ly*sa)*p.r*push;q.y+=(lx*sa+ly*ca)*p.r*push;}
   }
   // Relax tension in both directions; the attachment stays pinned.
   for(let pass=0;pass<8;pass++)for(let j=0;j<ARCO_TAIL_LINKS;j++){
    const i=pass%2?ARCO_TAIL_LINKS-1-j:j,b=tail.nodes[i],a=i?tail.nodes[i-1]:anchor,dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
    if(d<=length||d<1e-8)continue;
    const q=(d-length)/d,share=i?.5:1;b.x-=dx*q*share;b.y-=dy*q*share;if(i){a.x+=dx*q*.5;a.y+=dy*q*.5;}
   }
   let prev=anchor;
   for(let i=0;i<ARCO_TAIL_LINKS;i++){
    const q=tail.nodes[i],dx=q.x-prev.x,dy=q.y-prev.y,d=Math.hypot(dx,dy);
    if(d>length){q.x=prev.x+dx*length/d;q.y=prev.y+dy*length/d;}
    if(d>1e-6)q.heading=Math.atan2(dy,dx);
    if(step>0){const vx=(q.x-old[i].x)/step,vy=(q.y-old[i].y)/step,v=Math.hypot(vx,vy),cap=p.r*22,scale=v>cap?cap/v:1;q.vx=vx*scale;q.vy=vy*scale;}
    prev=q;
   }
  }
  tail.root=root;
 }
 rig.x=p.x;rig.y=p.y;rig.r=p.r;rig.axis=s.axis;return rig;
}
export function arcoTailGeometry(s,time=0,p=null){
 const rig=s.tailRig,use=!!(p&&p.r>0&&rig&&Math.hypot(p.x-rig.x,p.y-rig.y)<Math.max(110,p.r*6)&&Math.abs(p.r-rig.r)<p.r*.20),a=s.axis+Math.PI/2,c=Math.cos(a),d=Math.sin(a);
 return [-1,1].map((side,k)=>{
  let x=side*ARCO_TAIL_ROOT_X,y=ARCO_TAIL_ROOT_Y;const points=[{x,y}];
  if(use){for(const q of rig.tails[k].nodes){const dx=(q.x-p.x)/p.r,dy=(q.y-p.y)/p.r;points.push({x:dx*c+dy*d,y:-dx*d+dy*c});}}
  else for(let i=0;i<ARCO_TAIL_LINKS;i++){const u=(i+1)/ARCO_TAIL_LINKS,angle=side*(.22-.10*u)+.055*u*Math.sin(time*3-i*.52+side*.9);x+=Math.sin(angle)*ARCO_TAIL_STEP;y+=Math.cos(angle)*ARCO_TAIL_STEP;points.push({x,y});}
  return points;
 });
}
export function arcoJawPath(q){
 const x=Math.abs(q.x),y=q.y,side=q.sx;
 return {start:[side*.13,y+.12],outer:[side*(x+.12),y-.04,side*.095,y-.19],inner:[side*(x+.025),y-.015,side*.13,y+.12]};
}
export function arcoWaveShape(strings,axis=0){
 const n=strings.length,low=strings.includes(0),mid=strings.includes(1),high=strings.includes(2);
 const bias=n===3||!n?0:.45*((high?1:0)-(low?1:0))/n;
 const side=n===3||!n?0:mid?-.38/n:low&&high?.18:0;
 return {axis,bias,side,norm:Math.sqrt(1+(bias*bias+side*side)/2)};
}
export function arcoWaveFactor(shape,angle){if(!shape)return 1;const a=angle-shape.axis;return (1+shape.bias*Math.cos(a)+shape.side*Math.cos(2*a))/shape.norm;}
function emitArcoNote(g,s,base,entry,note,strings,bowed){
 const p=g.player,factor=bowed?1:ARCO_PLUCK_FACTOR;
 s.lastBowGrid=entry.id;
 const st=note.component?componentStats(instrumentBeatStats(base,entry),note.component):instrumentBeatStats(base,entry),damage=st.damage*ARCO_NOTE_DAMAGE*factor*multistrikeGain(st.count);
 const shape=arcoWaveShape(strings,s.axis),range=st.reach*.63/3*factor;
 s.note={entry,pitch:note.pitch||0,component:note.component||null,strings:[...strings]};s.noteMode=bowed?"bow":"pluck";
 s.waves.push({string:strings[0],strings:[...strings],shares:strings.map(()=>damage/strings.length),shape,pizzicato:!bowed,x:p.x,y:p.y,r:0,max:range,speed:775*(st.propagation||1),dmg:damage,stats:{...st},hit:new Set()});
 if(!bowed)for(const i of strings)s.pluckFlash[i]=.14;
}
export function arcoCombat(g,s,base,dt,entry=null){
 // Production combat uses the same lookahead clock as the backing track.
 // Only the wave/animation is delivered at the audible time; never replay audio.
 if(g.player.sequence&&g.music?.ctx&&typeof g.music.syncArcoHold==="function"&&typeof g.music.takeArcoNotes==="function"){
  g.music.syncArcoHold(g.player,g.meta?.profile,s);
  for(const e of g.music.takeArcoNotes()||[])if(e.id!==s.lastBowGrid)emitArcoNote(g,s,base,e,e.note,e.strings,e.bowed);
  if(!s.held.some(Boolean)||!s.note||entry&&s.note.entry.id!==entry.id){s.note=null;s.noteMode=null;}
  s.sounding=s.held.map((v,i)=>!!(v&&s.noteMode==="bow"&&s.note?.strings.includes(i)));
  return;
 }

 const p=g.player,period=Number.isFinite(entry?.period)&&entry.period>0?entry.period:60/(Number(g.music?.currentBpm)||120);
 if(!entry&&!g.music?.ctx){const step=Math.floor(s.fallbackClock/(period/4));s.fallbackClock+=Math.max(0,dt);entry={id:"silent:"+step,step:step%16,bar:Math.floor(step/16),period};}
 const strings=[0,1,2].filter(i=>s.held[i]),held=strings.length>0,continuing=s.wasHeld;s.wasHeld=held;
 const note=entry?(p.sequence?playableNote(g,entry):{enabled:true,pitch:0}):null;
 const fresh=entry?.id!=null&&entry.id!==s.lastSeenGrid;
 if(fresh){s.lastSeenGrid=entry.id;s.note=null;s.noteMode=null;}
 if(!held||!note?.enabled||entry?.id==null){
  s.note=null;s.noteMode=null;s.sounding.fill(false);g.music.updateArcoVoice?.(s.sounding,0);
  if(fresh||!held&&continuing)g.music.stopArcoPluck?.();
  return;
 }
 const heard=g.music?.resonatorAudibleTime?.(),age=Number.isFinite(entry.t)&&Number.isFinite(heard)?heard-entry.t:typeof entry.id==="string"&&entry.id.startsWith("silent:")?Math.max(0,s.fallbackClock-Math.max(0,dt)-Number(entry.id.slice(7))*period/4):null;
 const grace=Math.min(.045,g.music?._gridTapWindow?.(entry,heard)??period/8);
 if(entry.id!==s.lastBowGrid&&((fresh&&continuing)||age===null||age>=-1e-9&&age<=grace+1e-9)){
  const bowed=s.level>0&&s.bow>-1+1e-8;
  emitArcoNote(g,s,base,entry,note,strings,bowed);
  g.music.stopArcoPluck?.();
  if(!bowed)for(const i of strings){s.pluckFlash[i]=.14;g.music.arcoPizzicato?.(i,note.component,entry,note.pitch||0,strings.length);}
 }
 const voiced=s.note&&s.noteMode==="bow"&&s.level>0;
 s.sounding=s.held.map((v,i)=>!!(voiced&&v&&s.note.strings.includes(i)));
 g.music.updateArcoVoice?.(s.sounding,voiced?s.level:0,s.sounding.map(v=>v?s.note.component:null),s.note?.entry,s.note?.pitch);
}
export function updateArcoWaves(g,s,dt){for(let i=s.waves.length-1;i>=0;i--){const w=s.waves[i],prev=w.r;w.r=Math.min(w.max,w.r+w.speed*dt);
 for(const e of g.critters){if(!canHitEnemy(e,w.stats)||w.hit.has(e))continue;const dx=e.x-w.x,dy=e.y-w.y,angle=Math.atan2(dy,dx),factor=arcoWaveFactor(w.shape,angle),d=Math.hypot(dx,dy)/factor,margin=e.r*.65/factor;if(d-margin<=w.r&&d+margin>=prev&&g._lineClear(w.x,w.y,e.x,e.y)){w.hit.add(e);g._weaponHit(e,w.dmg,w.stats,angle);}}
 if(w.r>=w.max)s.waves.splice(i,1);}}
function arcoWaveColor(strings){const colors=[[255,211,123],[103,242,223],[230,160,250]],n=strings.length||1;return "rgb("+[0,1,2].map(j=>Math.round(strings.reduce((s,i)=>s+colors[i][j],0)/n)).join(",")+")";}
export function drawArcoWaves(c,s,time=0){if(!s)return;for(const w of s.waves){if(![w.x,w.y,w.r,w.max].every(Number.isFinite)||w.r<0||w.max<=0)continue;c.save();c.globalAlpha=.8*(1-.7*w.r/w.max);c.strokeStyle=w.stats?.component?"hsl("+describeComponent(w.stats.component).hue+",85%,72%)":arcoWaveColor(w.strings||[w.string]);c.lineWidth=w.pizzicato?1.8:3.3;c.beginPath();
 if(!w.shape||!w.shape.bias&&!w.shape.side)c.arc(w.x,w.y,w.r,0,TAU);else{for(let j=0;j<=64;j++){const a=j*TAU/64,r=w.r*arcoWaveFactor(w.shape,a),x=w.x+Math.cos(a)*r,y=w.y+Math.sin(a)*r;if(j===0)c.moveTo(x,y);else c.lineTo(x,y);}c.closePath();}
 c.stroke();if(w.stats?.component)drawComponentEffect(c,w.stats.component,w.x,w.y,w.r,time);c.restore();}}
export function arcoGeometry(s,t=0,p={}){
 const forms=formLevels(p),tissue=instrumentMutationAnatomy(p),span=1+.10*forms.medusoid+.32*tissue.fin.growth,length=1+.065*forms.serpentine,wingSamples=24+4*forms.serpentine;
 const wings=[-1,1].map(side=>Array.from({length:wingSamples+1},(_,i)=>{const u=i/wingSamples,baseY=-1.16+2.32*u,shape=Math.pow(Math.max(0,Math.sin(Math.PI*u)),1.25),y=baseY*(1+(length-1)*shape),wave=shape*(s.wingAmplitude*Math.sin(s.wingPhase-s.wingFlow*baseY*4.3)+.012*Math.sin(t*2-baseY*2));return {x:side*(.16+1.40*shape*span+wave),y};}));
 const mirror=(x,y)=>[-1,1].flatMap(sx=>[-1,1].map(sy=>({x:sx*x,y:sy*y,sx,sy})));
 // Flexible ribs follow the wing edge; the six string anchors never move.
 const wingRibs=wings.flatMap(points=>Array.from({length:5+2*forms.serpentine},(_,i)=>points[Math.round((i+1)*wingSamples/(6+2*forms.serpentine))]));
 const armorPlates=Array.from({length:forms.carapace},(_,level)=>mirror(.46+.065*level,.78+.033*level));
 const colonySacs=Array.from({length:forms.colonial},(_,level)=>mirror(1.20+.032*(level%3),.16+.085*Math.floor(level/3)));
 const jaws=Array.from({length:forms.raptorial},(_,level)=>[-1,1].map(sx=>({x:sx*(.18+.047*level),y:-(1.07+.030*level),sx,sy:-1})));
 return {wings,wingRibs,forms,armorPlates,colonySacs,jaws,tissue,tails:arcoTailGeometry(s,t,p),strings:[.32,0,-.32].map((y,i)=>({y,left:-1.13,right:1.13,held:s.held[i],sounding:s.sounding[i],pluck:s.pluckFlash[i]/.14})),bowY:-s.bow*ARCO_BOW_OFFSET,bowHalf:ARCO_BOW_HALF};
}
const PALETTE={original:[167,66,43],metal:[172,40,29],jazz:[160,54,41],alternative:[157,39,58],industrial:[175,30,38],primordial:[82,39,48],neoclassical:[273,49,54],spectral:[193,65,55],chiptune:[263,72,55],dub:[168,59,43],funk:[317,64,49],flamenco:[12,62,42]};
export function drawArcoPlayer(c,p,s,st,time=0,theme="original"){
 if(!s||![p.x,p.y,p.r,s.axis,s.bow].every(Number.isFinite)||p.r<=0)return;
 const [h,sat,light]=PALETTE[theme]||PALETTE.original,{wings,wingRibs,forms,armorPlates,colonySacs,jaws,tissue,tails,strings,bowY,bowHalf}=arcoGeometry(s,time,p),r=p.r||20;
 const signal=(h,l,a=1,s=sat)=>"hsla("+h+","+s+"%,"+clamp(l,5,96)+"%,"+clamp(Number.isFinite(a)?a:0,0,1)+")",col=(h,l,a=1,s=sat)=>signal(h,l,livingTissueAlpha(a),s);
 const disk=(x,y,rr,fill,stroke,width=.025)=>{c.beginPath();c.arc(x,y,rr,0,TAU);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}};
 const line=(x1,y1,x2,y2,color,width)=>{c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
 c.save();c.globalCompositeOperation="source-over";c.translate(p.x,p.y);c.rotate(s.axis+Math.PI/2);c.scale(r,r);c.lineCap="round";c.lineJoin="round";c.globalAlpha=p.iframes>0?.75:1;
 // Two delicate membrane filaments emerge from the rear body. Draw behind
 // the wing mesh; tapered strands follow their physical rope positions.
 for(const tail of tails){for(let i=1;i<tail.length;i++){const q=tail[i-1],v=tail[i],u=(i-1)/(tail.length-1),width=.064*(1-u)**1.45+.009;
  line(q.x,q.y,v.x,v.y,signal(h+18,light+22,.22*(1-u)+.09),width*1.65);
  line(q.x,q.y,v.x,v.y,signal(p.apexSkin?h+65+u*100:h+8,light+36,.62*(1-u)+.14),width*.55);
 }}
 for(const points of wings){
  const gr=c.createRadialGradient(0,0,.2,0,0,1.7);gr.addColorStop(0,col(h,light+12,.42));gr.addColorStop(.55,col(h,light,.32));gr.addColorStop(1,col(h+13,light+22,.20));
  c.beginPath();c.moveTo(0,-1.16);for(const q of points)c.lineTo(q.x,q.y);c.lineTo(0,1.16);c.closePath();c.fillStyle=gr;c.fill();c.strokeStyle=col(h,light+28,.72);c.lineWidth=.037;c.stroke();
  if(tissue.membrane.growth){const g=tissue.membrane.growth;c.beginPath();for(let i=0;i<points.length;i++){const q=points[i],x=q.x*(.94-.14*g);if(i===0)c.moveTo(x,q.y);else c.lineTo(x,q.y);}for(let i=points.length-1;i>=0;i--){const q=points[i];c.lineTo(q.x*.96,q.y);}c.closePath();c.fillStyle=col(h,light+22,.14+.13*g);c.fill();c.strokeStyle=col(h,light+30,.30+.15*g);c.lineWidth=.018;c.stroke();}
 }
 if(p.apexSkin)for(const points of wings){for(let j=1;j<points.length-1;j+=3){const q=points[j];c.beginPath();c.moveTo(q.x*.36,q.y*.75);c.quadraticCurveTo(q.x*.64,q.y*.84,q.x*.94,q.y);c.strokeStyle=signal(h+42+j*9,85,.65,78);c.lineWidth=.023;c.stroke();disk(q.x*.86,q.y,.041,signal(h+90+j*7,88,.76,82));}}
 // Theme ribs are attached to the moving wing mesh, mirrored over both
 // axes. The string anchors and bow stay exactly where they were.
 if(theme!=="original")for(const points of wings)for(const sy of [-1,1]){
  drawLivingThemeTissue(c,theme,(u,v)=>{const at=(.5+sy*(.11+.28*v))*(points.length-1),i=Math.floor(at),t=at-i,a=points[i],b=points[Math.min(i+1,points.length-1)];return [(a.x+(b.x-a.x)*t)*(.40+.51*u),a.y+(b.y-a.y)*t];},.020);
 }
 // Additional Serpentine ribs follow the flexible wing membrane rather than the strings.
 for(const q of wingRibs){const side=Math.sign(q.x);c.beginPath();c.moveTo(side*.48,q.y*.72);c.quadraticCurveTo(q.x*.77,q.y*.55,q.x*.95,q.y);c.strokeStyle=col(43,73,forms.serpentine?.57:.32);c.lineWidth=forms.serpentine?.034:.022;c.stroke();if(forms.serpentine)disk(q.x*.9,q.y,.035,col(h,85,.66));}
 const gr=c.createRadialGradient(0,0,0,0,0,1.05);gr.addColorStop(0,col(h,light+18,.42));gr.addColorStop(.55,col(h,light,.36));gr.addColorStop(1,col(h,light-12,.25));
 c.beginPath();c.ellipse(0,0,.99,1.03,0,0,TAU);c.fillStyle=gr;c.fill();c.strokeStyle=col(h,light+25,.65);c.lineWidth=.035;c.stroke();
 const pairs=Math.min(9,Math.max(1,Math.round(st.count||1))),damage=tissue.muscle.growth*4;
 // Mirrored internal organs follow the wing membrane. Keep all growth away
 // from the bow channel and draw the strings over it, at their fixed anchors.
 const G=id=>tissue[id].growth,S=id=>tissue[id].super;
 for(const points of wings){
  const side=Math.sign(points[Math.floor(points.length/2)].x);
  for(const sy of [-1,1]){
   const edge=points[Math.round((sy<0?.30:.70)*(points.length-1))],y=edge.y;
   if(G("muscle")){
    const n=1+Math.min(3,Math.floor(tissue.muscle.level/4));for(let j=0;j<n;j++){const u=(j+1)/(n+1),x=side*(.37+.66*u),yy=sy*(.46+.23*u);
     c.beginPath();c.moveTo(side*.20,sy*.40);c.quadraticCurveTo(x,yy,edge.x*.91,y*.94);
     c.strokeStyle=col(25,71,.60+.27*G("muscle"));c.lineWidth=.034+.11*G("muscle");c.stroke();}
   }
   if(G("conduit")){const n=1+Math.min(3,Math.floor(tissue.conduit.level/4));for(let j=0;j<n;j++){const q=points[Math.round((sy<0?.21+j*.07:.79-j*.07)*(points.length-1))];
    c.beginPath();c.moveTo(side*.30,sy*.22);c.quadraticCurveTo(side*.72,q.y*.58,q.x*.85,q.y*.93);c.strokeStyle=col(49,86,.58+.30*G("conduit"));c.lineWidth=.023+.045*G("conduit");c.stroke();
    disk(q.x*.85,q.y*.93,.035+.055*G("conduit"),col(49,91,.83));}}
   if(G("nerve")){for(let j=0;j<2;j++){const q=points[Math.round((sy<0?.34+j*.10:.66-j*.10)*(points.length-1))];
    const x=q.x+side*(.08+.34*G("nerve")),yy=q.y+sy*.06;
    c.beginPath();c.moveTo(q.x*.90,q.y);c.quadraticCurveTo(q.x,yy,x,yy);c.strokeStyle=col(188,83,.66+.26*G("nerve"));c.lineWidth=.034+.035*G("nerve");c.stroke();disk(x,yy,.036+.045*G("nerve"),col(188,90,.87));}}
   if(G("gill")){const n=1+Math.min(3,Math.floor(tissue.gill.level/3));for(let j=0;j<n;j++){const x=side*(.82+j*.12),yy=sy*(.63-j*.05);
    c.beginPath();c.moveTo(x,yy-.08);c.quadraticCurveTo(x+side*.15,yy,x,yy+.08);c.strokeStyle=col(176,84,.62+.28*G("gill"));c.lineWidth=.029+.06*G("gill");c.stroke();}}
   if(G("renewal")){const x=side*.54,yy=sy*.83,rr=.06+.13*G("renewal");
    disk(x,yy,rr,col(137,57,.72),col(137,89,.90),.026);disk(x,yy,rr*.42,col(148,92,.91));
    line(x,yy,side*.28,sy*.61,col(145,81,.73),.027+.045*G("renewal"));}
   if(G("gut"))disk(side*.91,sy*.46,.045+.10*G("gut"),col(85,62,.74),col(85,88,.85));
   if(G("precision"))disk(side*1.03,sy*.27,.037+.075*G("precision"),col(46,90,.90),col(46,66,.85));
   if(G("gland"))disk(side*.81,sy*.72,.036+.085*G("gland"),col(275,68,.81),col(275,90,.85));
   if(S("membrane")){c.beginPath();c.moveTo(edge.x*.65,y*.93);c.quadraticCurveTo(edge.x*.84,y*.76,edge.x*.97,y*.88);c.strokeStyle=col(h+22,94,.85);c.lineWidth=.047;c.stroke();}
   if(S("renewal"))disk(side*.67,sy*.79,.063,col(148,96,.90));
   if(S("muscle"))disk(side*.70,sy*.54,.07,col(25,93,.88));
  }
 }
 if(G("heart")){for(const sx of [-1,1])for(const sy of [-1,1]){const rr=(.065+.14*G("heart"))*(1+.10*Math.sin(time*5));disk(sx*.32,sy*.69,rr,col(345,56,.85),col(345,88,.94),.034);disk(sx*.32,sy*.69,rr*(S("heart")?.58:.36),col(350,94,.9));}}

 for(let j=0;j<pairs;j++){const x=.18+(j%3)*.22,y=.43+Math.floor(j/3)*.14;for(const sx of [-1,1])for(const sy of [-1,1])disk(sx*x,sy*y,.065+damage*.006+.025*G("multi"),col(43,70,.42+.37*G("multi")),col(h+20,80,.5+.32*G("multi")),S("multi")?.039:.025);}
 // Paired cartilage plates leave the central shaft and string lanes unobstructed.
 for(const layer of armorPlates)for(const q of layer){c.save();c.translate(q.x,q.y);c.rotate(-q.sx*q.sy*.48);c.beginPath();c.ellipse(0,0,.20,.105,0,0,TAU);c.fillStyle=col(h,24,.93);c.fill();c.strokeStyle=col(43,78,.90,48);c.lineWidth=.038;c.stroke();c.restore();}
 // Colonies are placed outside the original string-bearing frame.
 for(const layer of colonySacs)for(const q of layer){disk(q.x,q.y,.07,col(h,25,.93),col(145,76,.9),.025);disk(q.x,q.y,.044,col(145,76,.83));disk(q.x,q.y,.021,col(43,91,.95));}
 line(0,-1.16,0,1.16,col(h,25,.83),.20);
 {const y=-1.08;disk(0,y,.205+.012*forms.raptorial,col(h,light+8,.94),col(h,80,.8),.036);for(const dx of [-.085,.085])disk(dx,y,.041,col(43,91,.98,90));disk(0,y-.07,.045,col(177,94,.86,85));}
 // Only the forward head grows paired jaw structures; the rear carries filaments.
 for(const layer of jaws)for(const q of layer){const path=arcoJawPath(q);c.beginPath();c.moveTo(...path.start);c.quadraticCurveTo(...path.outer);c.quadraticCurveTo(...path.inner);c.closePath();c.fillStyle=col(50,72,.89,48);c.fill();c.strokeStyle=col(h,85,.86);c.lineWidth=.027;c.stroke();}
 const top=bowY-bowHalf,bottom=bowY+bowHalf;
 c.beginPath();c.moveTo(0,top);c.bezierCurveTo(-.09,top+.30,-.075,bottom-.30,0,bottom);c.bezierCurveTo(.075,bottom-.30,.09,top+.30,0,top);c.closePath();c.fillStyle=col(50,84,.93,35);c.fill();c.strokeStyle=col(176,85,.82);c.lineWidth=.023;c.stroke();
 line(0,top+.08,0,bottom-.08,col(50,96,.78,25),.029);
 if(s.impaleFlash>0)line(0,top,0,Math.min(-ARCO_SPIKE_EXPOSED,top+.32),signal(50,96,s.impaleFlash/.12,90),.047);
 for(let i=0;i<3;i++){const q=strings[i],palette=ARCO_STRINGS[i],amplitude=q.sounding?.065*s.level:.075*q.pluck;
  for(const side of [-1,1])disk(side*1.13,q.y,.085,col(h,24,.98),col(palette.hue,82,q.held?1:.85,85),.042);
  c.beginPath();c.moveTo(q.left,q.y);for(let j=1;j<=28;j++){const u=j/28;c.lineTo(q.left+(q.right-q.left)*u,q.y+amplitude*Math.sin(u*Math.PI)*Math.sin(u*TAU*3-time*(45+12*i)));}
  c.strokeStyle="rgba(16,36,45,.38)";c.lineWidth=q.held?.17:.11;c.stroke();
  if(q.held){c.strokeStyle=col(palette.hue,74,.4,92);c.lineWidth=.18;c.stroke();}
  c.strokeStyle=q.held||q.pluck>0?palette.color:col(palette.hue,69,.88,85);c.lineWidth=q.held||q.pluck>0?.105:.065;c.stroke();
  if(p.apexSkin){c.strokeStyle=signal(h+60+i*45,93,.8,80);c.lineWidth=.025;c.stroke();}
  if(q.held||q.pluck>0){c.strokeStyle=signal(palette.hue,96,1,85);c.lineWidth=.036;c.stroke();disk(0,q.y,q.sounding||q.pluck>0?.105:.065,signal(palette.hue,96,1,90));}
 }
 if(G("membrane")){c.beginPath();c.ellipse(0,0,.95-.12*G("membrane"),.99-.12*G("membrane"),0,0,TAU);c.strokeStyle=col(h+12,83,.28+.28*G("membrane"));c.lineWidth=.025;c.stroke();}
 if(st.pierce>0){for(const side of [-1,1])line(0,side*.57,0,side*.88,col(306,84,.65,85),.027);}
 if(st.poison>0||st.slow>0||st.drain>0){for(const sx of [-1,1])for(const sy of [-1,1])disk(sx*.58,sy*.45,.077,col(st.poison>0?115:st.slow>0?195:345,75,.65));}
 if(p.bioSignals?.hit>0){c.beginPath();c.ellipse(0,0,1.02,1.07,0,0,TAU);c.strokeStyle=col(350,80,p.bioSignals.hit*.7,90);c.lineWidth=.05;c.stroke();}c.restore();
}
// Keep at most three persistent voices. Reversals, button releases and
// pauses only close gain envelopes; they never churn oscillator graphs.
function silenceVoice(c,v){if(!v||!v.active)return;const t=c.currentTime;v.gain.gain.cancelScheduledValues?.(t);v.gain.gain.setTargetAtTime(0,t,.014);stopMutationRack(v.mutationRack,t);v.mutationKey=null;v.active=false;}
function disposeVoice(c,v){if(!v)return;try{v.gain.gain.setTargetAtTime(0,c.currentTime,.008);}catch{}stopMutationRack(v.mutationRack,c.currentTime);if(v.o)v.o.onended=()=>{finishMutationRack(v.mutationRack,c.currentTime);disposeMutationNodes([v.o,v.f,v.gain,v.dry,v.wet,v.shaper,v.chorusOsc,v.chorusGain]);};for(const o of [v.o,v.vibrato,v.chorusOsc]){try{o?.stop(c.currentTime+.05);}catch{}}}
export function stopArcoAudio(m,dispose=false){
 if(!m.ctx||!m.arcoVoices)return;
 for(const v of m.arcoVoices)if(v){try{if(dispose)disposeVoice(m.ctx,v);else silenceVoice(m.ctx,v);}catch{}}
 if(dispose)m.arcoVoices=[null,null,null];
}
export function updateArcoAudio(m,active,level,components=[],pitches=null,entry=null){
 const c=m.ctx,out=m.weaponInstrumentBus||m.weaponOut;if(!c||!out)return;
 if(m.muted||!Array.isArray(active)||!active.some(Boolean)||!Number.isFinite(level)||level<=0){stopArcoAudio(m);return;}
 // A device-specific Web Audio failure must never stop simulation or combat.
 try{
  const z=m.score(),grid=entry||m.resonatorGridState?.(),chord=Array.isArray(grid?.chord)?grid.chord:z?.pad?.[0],root=Number.isFinite(grid?.root)?grid.root:z?.root,t=c.currentTime;
  if(!Number.isFinite(root)||!Array.isArray(chord)||!Number.isFinite(t)){stopArcoAudio(m);return;}
  m.arcoVoices=m.arcoVoices||[null,null,null];
  const count=active.filter(Boolean).length,pressure=clamp(level,0,1),timbre=instrumentTimbre(m,"arco");
  for(let i=0;i<3;i++){
   let v=m.arcoVoices[i];
   if(!active[i]){silenceVoice(c,v);continue;}
   const interval=Number.isFinite(chord[i])?chord[i]:Number.isFinite(chord[0])?chord[0]:0,
    note=clamp(Number.isFinite(pitches?.[i])?pitches[i]:root+interval+[0,12,12][i],24,96),freq=440*Math.pow(2,(note-69)/12),
    fx=mutationFX(components[i]),mod=mutationVoice(componentTimbre(components[i]),fx),cutoff=((i===0?650:i===1?1150:1850)+pressure*1400)*mod.brightness*timbre.brightness,volume=(.08+.30*pressure)/Math.sqrt(count)*timbre.level*ARCO_MIX_GAIN*1.35;
   if(!v){
    const o=c.createOscillator(),filter=c.createBiquadFilter(),gain=c.createGain();
    applyInstrumentWave(m,o,"arco");o.frequency.value=freq;filter.type="lowpass";filter.Q.value=.8*timbre.q;filter.frequency.value=cutoff;gain.gain.value=0;
    // One oscillator per string; avoid an additional audio-rate modulation graph
    // on mobile WebView. Bow pressure controls the continuous filter envelope.
    o.connect(filter);gain.connect(out);o.start(t);
    v={o,f:filter,gain,note,active:false,cutoff,volume:0,drive:0,chorus:0};
    if(c.createWaveShaper){const sh=c.createWaveShaper(),dry=c.createGain(),wet=c.createGain();sh.curve=Float32Array.from({length:129},(_,i)=>Math.tanh(2.8*(i/64-1))/Math.tanh(2.8));dry.gain.value=1;wet.gain.value=0;filter.connect(dry);filter.connect(sh);sh.connect(wet);dry.connect(gain);wet.connect(gain);Object.assign(v,{dry,wet,shaper:sh});}else filter.connect(gain);m.arcoVoices[i]=v;
   }
   if(mod.chorus>0&&!v.chorusOsc){const o=c.createOscillator(),mix=c.createGain();applyInstrumentWave(m,o,"arco");o.frequency.value=freq*mod.ratio;mix.gain.value=0;o.connect(mix);mix.connect(v.f);o.start(t);v.chorusOsc=o;v.chorusGain=mix;}
   const effectGrid=grid||{id:Math.floor(t/mutationSlot(null,m.currentBpm)),period:60/(m.currentBpm||120)};const changed=sustainMutation(m,v,v.gain,out,fx,components[i],effectGrid,t),span=mutationSlot(effectGrid,m.currentBpm);
   if(v.note!==note||changed&&(fx.tether||v.bent)||v.ratio!==mod.ratio){
    if(fx.tether){mutationPitch(v.o.frequency,freq,t,span,fx,true);if(v.chorusOsc)mutationPitch(v.chorusOsc.frequency,freq*mod.ratio,t,span,fx,true);}else{if(v.bent){v.o.frequency.cancelScheduledValues?.(t);v.chorusOsc?.frequency.cancelScheduledValues?.(t);}if(v.note!==note||v.bent)v.o.frequency.setTargetAtTime(freq,t,ARCO_PITCH_GLIDE);v.chorusOsc?.frequency.setTargetAtTime(freq*mod.ratio,t,ARCO_PITCH_GLIDE);}v.note=note;v.ratio=mod.ratio;v.bent=!!fx.tether;
   }
   if(v.wet&&Math.abs(v.drive-mod.drive)>.001){v.wet.gain.setTargetAtTime(mod.drive*.65,t,.012);v.dry.gain.setTargetAtTime(1-mod.drive*.65,t,.012);v.drive=mod.drive;}
   if(v.chorusGain&&Math.abs(v.chorus-mod.chorus)>.001){v.chorusGain.gain.setTargetAtTime(mod.chorus*.22,t,.012);v.chorus=mod.chorus;}
   if(Math.abs(v.cutoff-cutoff)>12){v.f.frequency.setTargetAtTime(cutoff,t,.04);v.cutoff=cutoff;}
   if(!v.active||Math.abs(v.volume-volume)>.008){v.gain.gain.setTargetAtTime(volume,t,.018);v.volume=volume;}
   v.active=true;
  }
 }catch(error){
  stopArcoAudio(m,true);
  if(!m.arcoAudioError){m.arcoAudioError=String(error);globalThis.console?.warn?.("Arco audio unavailable",error);}
 }
}

 // Separate reusable plucked voices: brief resonant envelopes, independent of
 // sustained bowed audio. At most one pluck oscillator per string.
 export function playArcoPizzicato(m,i,component=null,pitch=null,entry=null,count=1){
  const c=m.ctx,out=m.weaponInstrumentBus||m.weaponOut;if(!c||!out||m.muted||i<0||i>2)return;
  try{
   const z=m.score(),grid=entry||m.resonatorGridState?.(),chord=Array.isArray(grid?.chord)?grid.chord:z?.pad?.[0],root=Number.isFinite(grid?.root)?grid.root:z?.root;
   if(!Number.isFinite(root)||!Array.isArray(chord))return;
   const interval=Number.isFinite(chord[i])?chord[i]:0,note=clamp(Number.isFinite(pitch)?pitch:root+interval+[0,12,12][i],24,96),freq=440*Math.pow(2,(note-69)/12),t=c.currentTime,timbre=instrumentTimbre(m,"arco");
   m.arcoPluckVoices=m.arcoPluckVoices||[null,null,null];let v=m.arcoPluckVoices[i];
   if(!v){const o=c.createOscillator(),f=c.createBiquadFilter(),gain=c.createGain();applyInstrumentWave(m,o,"arco","triangle",true);o.frequency.value=freq;f.type="lowpass";f.Q.value=1.1*timbre.q;f.frequency.value=2000;gain.gain.value=0;o.connect(f);f.connect(gain);gain.connect(out);o.start(t);v={o,f,gain};m.arcoPluckVoices[i]=v;}
   const envelope=v.gain.gain,filter=v.f.frequency,fx=mutationFX(component),mod=mutationVoice(componentTimbre(component),fx),slot=mutationSlot(grid,m.currentBpm),duration=Math.min(slot,fx.fission?slot:.19*mod.tail);
   mutationPitch(v.o.frequency,freq,t,Math.min(slot,duration),fx);envelope.cancelScheduledValues(t);mutationEnvelope(envelope,t,duration,arcoPluckGain(timbre.level,count),.005,fx,slot);envelope.setValueAtTime(0,t+duration+.005);
   // Reuse a single optional secondary oscillator for pluck harmonics
   // or subharmonics. The ordinary pluck still has one oscillator.
   if((fx.parasite||fx.harmonic||fx.frost)&&!v.twin&&c.createOscillator){const twin=c.createOscillator(),mix=c.createGain();applyInstrumentWave(m,twin,"arco","triangle",true);mix.gain.value=0;twin.connect(mix);mix.connect(v.f);twin.start(t);v.twin=twin;v.twinMix=mix;}
   if(v.twin){mutationPitch(v.twin.frequency,freq*mod.ratio,t,Math.min(slot,duration),fx);v.twinMix.gain.setTargetAtTime((fx.parasite||fx.harmonic||fx.frost)?mod.chorus*.24:0,t,.009);}
   if(fx.inferno&&!v.shaper&&v.f.disconnect&&c.createWaveShaper){const sh=c.createWaveShaper(),dry=c.createGain(),wet=c.createGain();sh.curve=Float32Array.from({length:129},(_,j)=>Math.tanh(3*(j/64-1))/Math.tanh(3));dry.gain.value=1;wet.gain.value=0;v.f.disconnect(v.gain);v.f.connect(dry);dry.connect(v.gain);v.f.connect(sh);sh.connect(wet);wet.connect(v.gain);Object.assign(v,{shaper:sh,dry,wet});}
   if(v.wet){const drive=fx.inferno?mod.drive*.65:0;v.wet.gain.setTargetAtTime(drive,t,.009);v.dry.gain.setTargetAtTime(1-drive,t,.009);}
   const rack=mutationRack(m,v.gain,out,fx,v);scheduleMutationRack(m,rack,fx,t,slot,grid?.period||60/(m.currentBpm||120),true);
   filter.cancelScheduledValues(t);filter.setValueAtTime((2000+i*600)*mod.brightness*timbre.brightness,t);filter.exponentialRampToValueAtTime((350+i*240)*mod.brightness*timbre.brightness,t+.13);
  }catch(error){stopArcoPizzicato(m,true);if(!m.arcoPluckError){m.arcoPluckError=String(error);globalThis.console?.warn?.("Arco pizzicato unavailable",error);}}
 }
 export function stopArcoPizzicato(m,dispose=false){
  if(!m.ctx||!m.arcoPluckVoices)return;
  const t=m.ctx.currentTime;
  for(const v of m.arcoPluckVoices)if(v){try{v.gain.gain.cancelScheduledValues(t);v.gain.gain.setTargetAtTime(0,t,.008);}catch{}stopMutationRack(v.mutationRack,t);if(dispose){v.o.onended=()=>{finishMutationRack(v.mutationRack,m.ctx.currentTime);disposeMutationNodes([v.o,v.f,v.gain,v.twin,v.twinMix,v.dry,v.wet,v.shaper]);};for(const o of [v.o,v.twin])try{o?.stop(t+.03);}catch{}}}
  if(dispose)m.arcoPluckVoices=[null,null,null];
 }

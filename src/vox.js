import {canHitEnemy} from "./enemy-effects.js";
import {mutationFX,mutationVoice,mutationSlot,mutationPitch,sustainMutation,stopMutationRack,finishMutationRack} from "./mutation-audio.js";
import {instrumentTimbre,applyInstrumentWave} from "./instrument-timbres.js";
import {activeSequencePositions,noteAt,componentStats,instrumentBeatStats,describeComponent,drawDirectionalWave,componentTimbre,multistrikeGain} from "./sequence.js";
import {formLevels,instrumentMutationAnatomy,livingTissueAlpha,drawLivingThemeTissue} from "./biology.js";
import {themedHue} from "./metal.js";
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2;
export const VOX_WEAPON={id:"vox",name:"Vox",glyph:"◖",hue:322,damage:158,range:400,interval:.25,speed:610};
export const VOX_BREATH_MAX=16;
export const VOX_BREATH_DAMAGE=.40;
export const VOX_PASSIVE_BREATH_MAX=4;
export function newVoxState(){return {breath:0,breathVisual:0,breathGrid:null,breathCredit:0,inhaling:false,inhaleVisual:0,open:0,front:0,active:false,waves:[],prey:[],jaw:0,finPhase:0,finDrive:0,finTurn:0,flashAt:-100,swallowAt:-100};}
export function voxShape(x=0,y=0,active=true){x=clamp(Number(x)||0,-1,1);y=clamp(Number(y)||0,-1,1);const open=active?.28+.72*(y+1)/2:0,front=-x;return {open,front,active,halfAngle:.52+open*.72,rangeMul:1.10-.47*open,damageMul:1.13-.23*open,formants:[190+open*720,1440+front*(930-210*open)+open*100,2750+front*520],cutoff:420+4800*Math.pow(open,1.65)};}
export function setVoxShape(p,x,y,active=true){const s=p.vox||(p.vox=newVoxState());Object.assign(s,voxShape(x,y,active));if(!active)s.inhaling=false;return s;}
export function voxCanSwallow(p,e,lineClear=()=>true){
 const s=p.vox;if(!s?.active||s.open<.32||!e||e.mass<=0||e.arrival||e.boss||e.ancient||e.training||e.guardianBrood||e.tank||e.labResident||e.labKind==="organ"||e.labKind==="mine"||e.labKind==="splitter"||(e.kind==="urchin"&&!e.defeated&&e.mass>=12))return false;
 const a=p.face||0,dx=e.x-p.x,dy=e.y-p.y,forward=dx*Math.cos(a)+dy*Math.sin(a),side=Math.abs(-dx*Math.sin(a)+dy*Math.cos(a)),maw=p.mawMul||1,opening=p.r*(.28+.70*s.open)*Math.sqrt(maw);
 return forward>p.r*.35&&forward<p.r*1.30+e.r*.48&&side+e.r*.45<=opening&&e.mass<=p.mass*(.48+1.24*s.open)*maw&&lineClear(p.x,p.y,e.x,e.y);
}
export const VOX_PREY_LINGER=2;
export function leaveVoxPrey(g,e){
 const p=g.player,s=p?.vox;if(!s||e.tank||e.labResident||e.boss||e.ancient||e.training||e.guardianBrood||e.kind==="grazer"||["organ","mine","splitter"].includes(e.labKind))return false;
 (s.prey||(s.prey=[])).push({...e,mass:Math.min(Math.max(5,e.mass),p.mass*.62),r:Math.min(e.r,p.r*.76),vx:(e.vx||0)*.28,vy:(e.vy||0)*.28,flash:0,tell:0,labTell:0,life:VOX_PREY_LINGER,bodyRig:null,defeated:true});
 e.mass=0;return true;
}
// Weak, local suction applies only to detached defeated prey in front of
// the open mouth, never living enemies or targets across a wall.
export function voxInhalePull(p,e,lineClear=()=>true){
 const s=p.vox;if(!s?.active||!s.inhaling||!e?.defeated||e.tank||e.labResident||e.mass<=0||!(p.r>0))return {x:0,y:0};
 const a=p.face||0,ca=Math.cos(a),sa=Math.sin(a),dx=e.x-p.x,dy=e.y-p.y,forward=dx*ca+dy*sa,side=-dx*sa+dy*ca;
 const reach=p.r*(3.3+.7*s.open),width=p.r*(.45+.85*s.open)+Math.max(0,forward-p.r)*.45;
 if(forward<p.r*.55||forward>=reach||Math.abs(side)>width||!lineClear(p.x,p.y,e.x,e.y))return {x:0,y:0};
 const mx=p.x+ca*p.r*.94,my=p.y+sa*p.r*.94,x=mx-e.x,y=my-e.y,d=Math.hypot(x,y);
 if(d<.001)return {x:0,y:0};
 const speed=Math.min(42,p.r*1.8)*(.35+.65*s.open)*clamp(1-(forward-p.r)/(reach-p.r),0,1)*clamp(1-Math.abs(side)/width,0,1);
 return {x:x/d*speed,y:y/d*speed};
}
export function updateVoxPrey(g,dt,moveDt=dt){
 const p=g.player,list=p?.vox?.prey;if(!list)return;
 for(let i=list.length-1;i>=0;i--){const e=list[i];e.life-=dt;const decay=Math.exp(-moveDt*2.8);const pull=voxInhalePull(p,e,(...args)=>g._lineClear(...args));e.x+=(e.vx+pull.x)*moveDt;e.y+=(e.vy+pull.y)*moveDt;e.vx*=decay;e.vy*=decay;g._contain?.(e,Math.max(12,e.r));
  if(e.life>0&&voxCanSwallow(p,e,(...args)=>g._lineClear(...args))){const hp=p.hp;g._eatCritter(e);voxHeal(p,hp);p.bioHealAt=g.time;p.vox.swallowAt=g.time;list.splice(i,1);}
  else if(e.life<=0){list.splice(i,1);g._killCritter(e,true);}
 }
}
export function advanceVoxMotion(p,x,y,dt){
 const s=p.vox;if(!s)return;const h=Math.max(0,Math.min(.08,dt)),a=p.face||0;
 if(Math.hypot(x,y)>.01){const target=Math.atan2(y,x),diff=Math.atan2(Math.sin(target-a),Math.cos(target-a));p.face=a+diff*(1-Math.exp(-h*22));}
 s.jaw=(s.jaw||0)+((s.open||0)-(s.jaw||0))*(1-Math.exp(-h*26));
 s.inhaleVisual=(s.inhaleVisual||0)+((s.inhaling&&s.active?1:0)-(s.inhaleVisual||0))*(1-Math.exp(-h*20));
 s.breathVisual=(s.breathVisual||0)+(clamp((s.breath||0)/VOX_BREATH_MAX,0,1)-(s.breathVisual||0))*(1-Math.exp(-h*11));
}
// An independent world-space chain. Never reconstruct the tail on the
// current head axis: each link follows the previous link with inertia.
const TAIL_LINKS=12,TAIL_ROOT=.98,TAIL_JOINT_WIDTH=.28;
const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export function resetVoxTail(p){
 if(!p.vox||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!(p.r>0))return;
 const a=(p.face||0)+Math.PI,root={x:p.x+Math.cos(a)*p.r*TAIL_ROOT,y:p.y+Math.sin(a)*p.r*TAIL_ROOT},
 length=p.r*(2.7+Math.min(4,formLevels(p).serpentine)*.38)/TAIL_LINKS;
 const nodes=Array.from({length:TAIL_LINKS},(_,i)=>({x:root.x+Math.cos(a)*length*(i+1),y:root.y+Math.sin(a)*length*(i+1),heading:a}));
 return p.vox.tailRig={x:p.x,y:p.y,root,nodes,length};
}
export function advanceVoxTail(p,dt){
 if(!p.vox||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!(p.r>0))return;
 const h=clamp(dt||0,0,.08),a=(p.face||0)+Math.PI,root={x:p.x+Math.cos(a)*p.r*TAIL_ROOT,y:p.y+Math.sin(a)*p.r*TAIL_ROOT},
 length=p.r*(2.7+Math.min(4,formLevels(p).serpentine)*.38)/TAIL_LINKS;
 let rig=p.vox.tailRig;if(!rig||Math.hypot(p.x-rig.x,p.y-rig.y)>Math.max(120,p.r*7))rig=resetVoxTail(p);
 const speed=Math.hypot(p.vx||0,p.vy||0),moving=clamp(speed/150,0,1);
 let prev=root,lead=a;
 for(let i=0;i<TAIL_LINKS;i++){
  const q=rig.nodes[i],u=(i+1)/TAIL_LINKS,dx=q.x-prev.x,dy=q.y-prev.y,
    pull=Math.hypot(dx,dy)>.001?Math.atan2(dy,dx):q.heading;
  // Translation pulls the old position toward the new anchor, while the
  // local tangent gradually propagates the head's turn down the chain.
  // There is deliberately no global angle clamp relative to the head.
  const target=lead+angleDelta(pull,lead)*moving*(.22+.38*u);
  const rate=i===0?19:9-4*u;
  q.heading+=angleDelta(target,q.heading)*(1-Math.exp(-rate*h));
  q.x=prev.x+Math.cos(q.heading)*length;q.y=prev.y+Math.sin(q.heading)*length;
  prev=q;lead=q.heading;
 }
 rig.x=p.x;rig.y=p.y;rig.root=root;rig.length=length;return rig;
}
// Render the swim stroke on top of the physical chain, without feeding the
// visual offsets back into the solver. Both coordinates remain world-based.
// The lateral fins are the primary propulsors; the rope tail is passive
// apart from its existing gentle travelling wave. Drive responds to actual
// motion and initial acceleration, while differential strokes assist turns.
export function advanceVoxFins(p,dt){
 const s=p.vox;if(!s)return;const h=clamp(dt||0,0,.08),speed=Math.hypot(p.vx||0,p.vy||0),
 moving=clamp((speed-3)/95,0,1),burst=clamp(p.bodyRig?.swimBurst||0,0,1),
 turn=Number.isFinite(s.finHeading)?angleDelta(p.face||0,s.finHeading):0;
 s.finHeading=p.face||0;
 s.finTurn=(s.finTurn||0)+(clamp(turn/Math.max(.001,h)*.16,-1,1)-(s.finTurn||0))*(1-Math.exp(-h*12));
 const drive=Math.max(moving,Math.abs(s.finTurn)*.65),rate=drive*(1.65+2.1*burst);
 s.finDrive=(s.finDrive||0)+(drive-(s.finDrive||0))*(1-Math.exp(-h*(drive>(s.finDrive||0)?18:7)));
 s.finPhase=((s.finPhase||0)+TAU*rate*h)%TAU;
}
export function voxFinGeometry(p,side,tissue=instrumentMutationAnatomy(p)){
 const s=p.vox||{},drive=clamp(s.finDrive||0,0,1),phase=s.finPhase||0,turn=clamp(s.finTurn||0,-1,1),
 span=1.18+Math.min(3,formLevels(p).medusoid)*.15+.46*tissue.fin.growth,
 power=clamp(drive*(1+side*turn*.32),0,1.25),shift=side*turn*.16*drive;
 // Sweep backwards on the power stroke, fold inward on recovery, with
 // a phase delay toward the trailing edge to make a travelling membrane wave.
 const deform=(x,y)=>{const u=clamp((y-.44)/Math.max(.1,span-.44),0,1),phi=phase+1.7*x;
  return {x:x+u*power*(.39*Math.sin(phi)-shift),y:side*(y+u*power*(.30*Math.cos(phi)+.13*Math.sin(phi-.9)))};
 };
 return {deform,span,side};
}
export function voxTailPoints(p){
 const a=p.face||0,ca=Math.cos(a),sa=Math.sin(a),r=p.r,rig=p.vox?.tailRig,
 length=2.7+Math.min(4,formLevels(p).serpentine)*.38,phase=p.bodyRig?.swimPhase||0,amplitude=p.bodyRig?.swimAmplitude??0;
 const pts=[{x:-TAIL_ROOT,y:0}];
 if(!rig){for(let i=1;i<=TAIL_LINKS;i++)pts.push({x:-TAIL_ROOT-length*i/TAIL_LINKS,y:0});return pts;}
 let wx=rig.root.x,wy=rig.root.y;
 for(let i=0;i<rig.nodes.length;i++){
  const q=rig.nodes[i],u=(i+1)/rig.nodes.length,wave=amplitude*(.35+.85*u)*Math.sin(phase-i*.70),desired=q.heading+wave;
  // Keep only the two visible attachment links rear-facing. Distal links
  // retain the freely trailing world-space headings and swim stroke.
  const rear=a+Math.PI,limit=i===0?.86:i===1?1.22:Math.PI;
  const heading=rear+clamp(angleDelta(desired,rear),-limit,limit);
  wx+=Math.cos(heading)*rig.length;wy+=Math.sin(heading)*rig.length;
  const dx=(wx-p.x)/r,dy=(wy-p.y)/r;pts.push({x:dx*ca+dy*sa,y:-dx*sa+dy*ca});
 }
 return pts;
}
// Shared seam-free body/tail outline. The attachment cross-section is
// fixed in head space; the remaining cross-sections follow local tangents.
export function voxTailRibbon(p){
 const points=voxTailPoints(p),segments=points.length-1,forms=formLevels(p);
 const widthAt=u=>{const width=(.32*Math.pow(1-u,.8)+.055+.13*Math.sin(u*Math.PI*3)**2*(1-u))*(1+.08*forms.serpentine),blend=clamp(u*4,0,1);return TAIL_JOINT_WIDTH*(1-blend)+width*blend;};
 const normals=points.map((q,i)=>{if(i===0)return {x:0,y:1};const before=points[i-1],after=points[Math.min(segments,i+1)],dx=after.x-before.x,dy=after.y-before.y,d=Math.hypot(dx,dy)||1;return {x:dy/d,y:-dx/d};});
 const edges=[-1,1].map(side=>points.map((q,i)=>({x:q.x+side*normals[i].x*widthAt(i/segments),y:q.y+side*normals[i].y*widthAt(i/segments)})));
 // The proximal membrane may not protrude in front of its attachment
 // plane, even when the tail is folding back during a rapid reversal.
 for(const edge of edges)for(let i=1;i<=2;i++)edge[i].x=Math.min(edge[i].x,-TAIL_ROOT);
 const last=points.at(-1),before=points.at(-2),dx=last.x-before.x,dy=last.y-before.y,d=Math.hypot(dx,dy)||1,tip={x:last.x+.25*dx/d,y:last.y+.25*dy/d};
 return {points,segments,normals,edges,tip,widthAt};
}
// Each held sixteenth-note rest stores one damage tick (16 maximum).
// Idle breathing stores one tick on quarter-note downbeats (4 maximum).
// Neither mode repeats a slot, and idling never drains stored breath.
export function advanceVoxBreath(p,entry,held,profile){
 const s=p?.vox;if(!s)return 0;
 const note=held&&p.sequence&&entry?noteAt(p.sequence,entry,activeSequencePositions(p,profile)):null;
 s.inhaling=!!(held&&entry?.id!=null&&!note?.enabled);
 if(entry?.id==null||s.breathGrid===entry.id)return 0;
 s.breathGrid=entry.id;s.breathCredit=0;
 if(held?note?.enabled:entry.step%4!==0)return 0;
 const before=clamp(s.breath||0,0,VOX_BREATH_MAX),cap=held?VOX_BREATH_MAX:VOX_PASSIVE_BREATH_MAX;
 const gain=Math.max(0,Math.min(cap-before,1));
 s.breath=before+gain;s.breathCredit=gain;return gain;
}
export function voxHeal(p,preHp){p.hp=Math.min(p.maxHp,Math.max(p.hp,preHp+p.maxHp*.12));}
export function fireVox(g,entry,base){
 const p=g.player,s=p.vox;if(!s?.active)return false;const positions=activeSequencePositions(p,g.meta?.profile),note=noteAt(p.sequence,entry,positions);if(!note?.enabled)return false;
 const shape={...voxShape(-s.front,((s.open-.28)/.72)*2-1),...s},st=componentStats(instrumentBeatStats(base,entry),note.component),a=p.face||0,
 active=positions.filter(i=>p.sequence[i]?.enabled).length,bars=positions.some(i=>i>=16)?2:1,energy=Math.pow(4*bars/Math.max(1,active),.55),x=p.x+Math.cos(a)*p.r*.92,y=p.y+Math.sin(a)*p.r*.92;
 if(!g._lineClear(p.x,p.y,x,y))return false;
 st.force=(st.force||100)*(1-.28*shape.front);st.bypass=Math.min(1,(st.bypass||0)+Math.max(0,shape.front)*.18);
 const count=Math.max(1,st.count||1),split=Math.min(3,Math.ceil(Math.log2(1+(note.component?.fission||0)))),half=clamp(shape.halfAngle+.035*(count-1),.45,1.38),range=st.reach*shape.rangeMul;
 const normalDamage=st.damage*shape.damageMul*energy*multistrikeGain(count);
 // Stored units represent ordinary sixteenth-note damage, not the sparse
 // sequence energy multiplier. Undo any passive credit on this same slot
 // when the existing late-onset forgiveness turns it into a sung note.
 const breath=clamp((s.breath||0)-(s.breathGrid===entry.id?(s.breathCredit||0):0),0,VOX_BREATH_MAX);
 const dmg=normalDamage+st.damage*shape.damageMul*multistrikeGain(count)*breath*VOX_BREATH_DAMAGE;
 s.breath=0;s.breathGrid=entry.id;s.breathCredit=0;s.inhaling=false;
 s.waves.push({x,y,angle:a,half,r:0,max:range,speed:VOX_WEAPON.speed*(st.propagation||1),dmg,breath,stats:st,hue:note.component?describeComponent(note.component).hue:322,hit:new Set()});
 // Fission on a vocal wave gives a slightly delayed trailing front, not a new glyph.
 if(split>0)s.waves.push({x,y,angle:a,half:half*.92,r:-24,max:range*.84,speed:VOX_WEAPON.speed*(st.propagation||1),dmg:normalDamage*.34*Math.sqrt(split),stats:{...st,component:null},hue:note.component?describeComponent(note.component).hue:322,hit:new Set()});
 if(s.waves.length>90)s.waves.splice(0,s.waves.length-90);s.flashAt=g.time;
 if(!entry.audioScheduled)g.music.voxNote?.(entry,note.pitch,note.component,s);
 return true;
}
export function updateVoxWaves(g,dt){
 const waves=g.player?.vox?.waves;if(!waves)return;
 for(let i=waves.length-1;i>=0;i--){const w=waves[i],old=w.r;w.r=Math.min(w.max,w.r+w.speed*dt);if(w.r<0)continue;
  for(const e of g.critters){if(!canHitEnemy(e,w.stats)||w.hit.has(e))continue;const dx=e.x-w.x,dy=e.y-w.y,d=Math.hypot(dx,dy),angle=Math.atan2(dy,dx),diff=Math.abs(Math.atan2(Math.sin(angle-w.angle),Math.cos(angle-w.angle)));
   if(d+e.r*.65<Math.max(0,old)||d-e.r*.65>w.r||diff>w.half+Math.asin(Math.min(1,e.r*.55/Math.max(1,d)))||!g._lineClear(w.x,w.y,e.x,e.y))continue;
   w.hit.add(e);g._weaponHit(e,w.dmg,w.stats,angle);
  }if(w.r>=w.max)waves.splice(i,1);
 }
}
export function drawVoxWaves(c,p,time,theme){
 for(const w of p?.vox?.waves||[]){if(w.r<=0)continue;const depth=Math.max(.5,w.r*(1-Math.cos(w.half))),offset=w.r*Math.cos(w.half);
  drawDirectionalWave(c,{x:w.x+Math.cos(w.angle)*offset,y:w.y+Math.sin(w.angle)*offset,r:Math.max(1,w.r*Math.sin(w.half)),waveDepth:depth,angle:w.angle,stats:w.stats,organ:"vox",waveCharge:clamp((w.breath||0)/VOX_BREATH_MAX,0,1),waveFade:Math.max(.12,1-w.r/w.max*.75)},themedHue(w.hue,theme),time);
 }
}
// Air streamlines travel from the surrounding water toward the open
// intake. They stay in front of the organism and do not alter hit geometry.
export function voxInhaleLines(open,time=0){
 const mouth=clamp(open||0,0,1),span=.52+.72*mouth;
 return Array.from({length:7},(_,i)=>{
  const lane=(i-3)/3,u=((time*1.8+i*.173)%1+1)%1;
  const point=k=>{const d=1-clamp(k,0,1);return {x:1.04+(1.8+.55*mouth)*d,y:lane*span*(.20+.95*d)*d+.06*Math.sin(d*5+i)*d};};
  return {a:point(u),b:point(u+.11),c:point(u+.22),alpha:Math.sin(Math.PI*u)*clamp((1-u)*8,0,1)};
 });
}
export function drawVoxInhale(c,s,time,theme){
 const level=clamp(s?.inhaleVisual||0,0,1);if(level<.005)return;
 const open=s.jaw??s.open??0,h=themedHue(187,theme);
 c.save();c.lineCap="round";c.lineWidth=.028;
 c.strokeStyle="hsl("+h+" 75% 85%)";
 for(const {a,b,c:d,alpha} of voxInhaleLines(open,time)){
  c.globalAlpha=level*alpha*.52;c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo(b.x,b.y,d.x,d.y);c.stroke();
 }
 c.restore();
}
// Same curves as the moving body and intake. u=0 is the inner lip;
// u=1 is the outer skin. Attached tissue uses material coordinates.
export function voxJawGeometry(open=0,inflation=0){
 const wide=.12+.86*clamp(Number(open)||0,0,1),bulge=.20*clamp(Number(inflation)||0,0,1),cache=new Map();
 const cubic=(a,b,c,d,t)=>{const v=1-t;return v*v*v*a+3*v*v*t*b+3*v*t*t*c+t*t*t*d;};
 const quad=(a,b,c,t)=>{const v=1-t;return v*v*a+2*v*t*b+t*t*c;};
 const solve=(x,fn)=>{let lo=0,hi=1;for(let i=0;i<14;i++){const mid=(lo+hi)/2;if(fn(mid)<x)lo=mid;else hi=mid;}return (lo+hi)/2;};
 function section(x){
  x=clamp(x,-.48,1.10);if(cache.has(x))return cache.get(x);
  const t=solve(x,v=>cubic(-.48,-.13,.50,1.10,v)),outer=x===1.10?wide:x===-.48?.53+bulge:cubic(.53+bulge,.75+bulge*.85,.88+bulge*.25,wide,t);
  const q=x<=.12?0:solve(x,v=>quad(.12,.15,1.10,v)),inner=x===1.10?wide:quad(0,wide*.74,wide,q);
  const result={x,inner,outer:Math.max(inner,outer),thickness:Math.max(0,outer-inner)};cache.set(x,result);return result;
 }
 const point=(x,u,side=1)=>{const q=section(x);return [q.x,side*(q.inner+q.thickness*u)];};
 return {wide,bulge,section,point};
}
// Top-down filter-feeding shark: translucent cartilage, paired gills, broad jaw,
// flexible swimming tail. The same opening variable drives the swallow geometry.
export function drawVoxPlayer(c,p,st,time,theme){
 const s=p.vox||newVoxState(),r=p.r,forms=formLevels(p),tissue=instrumentMutationAnatomy(p),h=themedHue(322,theme),open=s.jaw??s.open??0,inflation=clamp(s.breathVisual||0,0,1),jaw=voxJawGeometry(open,inflation),wide=jaw.wide,bulge=jaw.bulge,
 speed=Math.min(1,Math.hypot(p.vx||0,p.vy||0)/180),phase=p.bodyRig?.swimPhase??time*5,tail=Math.sin(phase)*.30*speed,
 flash=clamp(1-(time-s.flashAt)/.18,0,1),eat=clamp(1-(time-s.swallowAt)/.32,0,1),col=(l,alpha)=>"hsla("+h+",64%,"+l+"%,"+livingTissueAlpha(alpha)+")";
 c.save();c.globalCompositeOperation="source-over";c.translate(p.x,p.y);c.rotate(p.face||0);c.scale(r,r);c.lineJoin="round";c.lineCap="round";c.globalAlpha=p.iframes>0?.72:1;
 const membrane=(fill,stroke,width=.035)=>{c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=width;c.stroke();};
 const line=(x1,y1,x2,y2,color,width)=>{c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
 const ellipse=(x,y,rx,ry,fill,stroke,width=.025)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}};
 const G=id=>tissue[id].growth,S=id=>tissue[id].super,tone=(h,l,a)=>"hsla("+themedHue(h,theme)+",64%,"+l+"%,"+livingTissueAlpha(a)+")";
 const jp=(side,x,u)=>jaw.point(x,u,side);
 const jawCurve=(side,a,b,d,color,width)=>{c.beginPath();c.moveTo(...jp(side,...a));
  for(let i=1;i<=10;i++){const t=i/10,v=1-t,x=v*v*a[0]+2*v*t*b[0]+t*t*d[0],u=v*v*a[1]+2*v*t*b[1]+t*t*d[1];c.lineTo(...jp(side,x,u));}
  c.strokeStyle=color;c.lineWidth=width;c.stroke();};
 const jawCell=(side,x,u,rx,ru,fill,stroke,width=.025)=>{c.beginPath();for(let i=0;i<=16;i++){const a=i*TAU/16,q=jp(side,x+rx*Math.cos(a),u+ru*Math.sin(a));if(i===0)c.moveTo(...q);else c.lineTo(...q);}c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}};
 const {points,segments,normals,edges,tip,widthAt}=voxTailRibbon(p);
 function smoothEdge(edge){for(let i=1;i<edge.length-1;i++){const q=edge[i],next=edge[i+1];c.quadraticCurveTo(q.x,q.y,(q.x+next.x)/2,(q.y+next.y)/2);}const q=edge.at(-1);c.lineTo(q.x,q.y);}
 for(const side of [-1,1]){
  const {deform,span}=voxFinGeometry(p,side,tissue),xy=(x,y)=>{const q=deform(x,y);return [q.x,q.y];};
  if(p.apexSkin){
   c.beginPath();c.moveTo(...xy(.30,.52));c.bezierCurveTo(...xy(.02,span+.43),...xy(-.68,span+.65),...xy(-1.52,span+.17));c.quadraticCurveTo(...xy(-1.01,.80),...xy(-1.47,.65));c.quadraticCurveTo(...xy(-.55,.46),...xy(.30,.52));membrane(tone(268,58,.37),tone(190,88,.58),.034);
   for(let i=0;i<4;i++){const x=-.10-i*.24;c.beginPath();c.moveTo(...xy(x,.51));c.quadraticCurveTo(...xy(x-.30,.90),...xy(x-.55,span+.19-.07*i));c.strokeStyle=tone(195+i*16,88,.51);c.lineWidth=.024;c.stroke();}
  }
  c.beginPath();c.moveTo(...xy(.08,.52));c.bezierCurveTo(...xy(-.14,span),...xy(-.58,span+.22),...xy(-1.04,span-.1));
  c.quadraticCurveTo(...xy(-.90,.72),...xy(-1.26,.83));c.quadraticCurveTo(...xy(-.86,.50),...xy(-.61,.35));membrane(col(50,.19),col(82,.32));
  if(G("membrane")){const g=G("membrane"),inset=(x,y)=>xy(-.54+(x+.54)*(.82+.07*g),.48+(y-.48)*(.66+.22*g));c.beginPath();c.moveTo(...inset(.08,.52));c.bezierCurveTo(...inset(-.14,span),...inset(-.58,span+.22),...inset(-1.04,span-.1));c.quadraticCurveTo(...inset(-.90,.72),...inset(-1.26,.83));c.quadraticCurveTo(...inset(-.86,.50),...inset(-.61,.35));membrane(col(75,.10+.16*g),col(86,.28+.18*g),.019);if(S("membrane"))for(let i=0;i<3;i++){const x=-.27-i*.24,y=.64+(span-.64)*.36;const a=inset(x-.07,y),b=inset(x+.07,y),d=inset(x,y+.085),e=inset(x,y-.085);c.beginPath();c.moveTo(...a);c.lineTo(...d);c.lineTo(...b);c.lineTo(...e);membrane(col(78,.22),col(91,.42),.015);}}
  // Ornament follows the very same fin deformation as the outer skin.
  // Interpolate inside the fin's leading cubic and posterior return edge,
  // rather than placing a rigid decal on top of the swimming appendage.
  if(theme!=="original")drawLivingThemeTissue(c,theme,(u,v)=>{
   const t=.22+.53*u,k=1-t,x=k*k*k*.08+3*k*k*t*(-.14)+3*k*t*t*(-.58)+t*t*t*(-1.04),y=k*k*k*.52+3*k*k*t*span+3*k*t*t*(span+.22)+t*t*t*(span-.1);
   const innerX=-.30-.46*t,innerY=.43+.16*t,f=.30+.53*v;return xy(innerX+(x-innerX)*f,innerY+(y-innerY)*f);
  },.018);
  // Internal membrane ribs bend with the same stroke instead of sliding
  // independently of the skin.
  for(let j=0;j<3;j++){c.beginPath();c.moveTo(...xy(-.23-j*.18,.48));c.quadraticCurveTo(...xy(-.35-j*.24,.85),...xy(-.50-j*.22,span-.04));c.strokeStyle=col(82,.23);c.lineWidth=.022;c.stroke();}
 }
 // Apex caudal sail bends with the actual tail ribbon.
 if(p.apexSkin)for(const side of [-1,1]){
  const a=Math.max(2,Math.floor(segments*.45)),b=Math.max(a+1,Math.floor(segments*.76)),q=points[a],m=points[b],last=points.at(-1),n=normals[b],endN=normals.at(-1);
  const tipX=last.x+side*endN.x*.55,tipY=last.y+side*endN.y*.55;
  c.beginPath();c.moveTo(q.x,q.y);c.quadraticCurveTo(m.x+side*n.x*.59,m.y+side*n.y*.59,tipX,tipY);c.quadraticCurveTo(last.x,last.y,tip.x,tip.y);c.lineTo(q.x,q.y);membrane(tone(268,64,.37),tone(188,89,.55),.028);
  line(q.x,q.y,tipX,tipY,tone(190,88,.45),.022);
 }
 // One continuous translucent membrane, from the mouth through the
 // tapered peduncle to the trailing tip. No overlapping rear bulb, no
 // internal tail outline and no opaque mask over the biological tissue.
 const gr=c.createLinearGradient(-TAIL_ROOT,0,1.15,0);gr.addColorStop(0,col(48,.20));gr.addColorStop(.55,col(57,.32));gr.addColorStop(1,col(65,.23));
 const upper=edges[0][0];
 c.beginPath();c.moveTo(1.10,-wide);
 c.bezierCurveTo(.50,-.88-bulge*.25,-.13,-.75-bulge*.85,-.48,-.53-bulge);
 c.quadraticCurveTo(-.76,-.30-bulge*.35,upper.x,upper.y);
 smoothEdge(edges[0]);c.quadraticCurveTo(tip.x,tip.y,edges[1].at(-1).x,edges[1].at(-1).y);
 smoothEdge([...edges[1]].reverse());
 c.quadraticCurveTo(-.76,.30+bulge*.35,-.48,.53+bulge);
 c.bezierCurveTo(-.13,.75+bulge*.85,.50,.88+bulge*.25,1.10,wide);c.quadraticCurveTo(.76,0,1.10,-wide);membrane(gr,col(80,.43),.032);
 // Reinforcement is a translucent internal lamina, not a heavier outline.
 // Its front shares the jaw map and its rear follows the articulated tail.
 if(G("membrane")){const g=G("membrane"),u=.90-.25*g;
  for(const side of [-1,1]){
   const edge=edges[side<0?0:1],inner=edge.map((q,i)=>({x:points[i].x+(q.x-points[i].x)*u,y:points[i].y+(q.y-points[i].y)*u}));
   c.beginPath();c.moveTo(...jp(side,1.10,1));for(let i=1;i<=18;i++)c.lineTo(...jp(side,1.10-1.58*i/18,.97));
   c.quadraticCurveTo(-.76,side*(.29+bulge*.35),edge[0].x,edge[0].y);smoothEdge(edge);c.lineTo(inner.at(-1).x,inner.at(-1).y);smoothEdge([...inner].reverse());
   c.quadraticCurveTo(-.76,side*(.29+bulge*.35)*u,...jp(side,-.48,u));for(let i=1;i<=18;i++)c.lineTo(...jp(side,-.48+1.58*i/18,u));
   membrane(col(76,.12+.19*g),col(88,.22+.17*g),.014);
   if(S("membrane")){for(let i=0;i<7;i++)jawCell(side,-.34+i*.16,.84,.063,.095,col(80,.22),col(92,.42),.014);
    for(let i=1;i<points.length-1;i+=2){const q=points[i],n=normals[i],prev=points[i-1],a=Math.atan2(q.y-prev.y,q.x-prev.x),w=widthAt(i/segments),x=q.x+n.x*w*side*.81,y=q.y+n.y*w*side*.81;c.save();c.translate(x,y);c.rotate(a);ellipse(0,0,.08,w*.16,col(80,.19),col(92,.38),.013);c.restore();}
   }
  }
 }
 // Tail ribs stop at the narrow joint rather than passing through the body.
 for(let i=1;i<points.length;i++){const q=points[i],prev=points[i-1],n=normals[i],w=widthAt(i/segments)*.82;line(prev.x,prev.y,q.x,q.y,col(76,.22),.026);if(forms.serpentine&&i%2===0)line(q.x-n.x*w,q.y-n.y*w,q.x+n.x*w,q.y+n.y*w,col(83,.42),.035);}
 // Motifs on the tail are carried by the existing ribbon edges. Sample
 // interpolated material coordinates, not the resting body centerline.
 if(theme!=="original")for(const side of [0,1])for(let patch=0;patch<2;patch++){
  const edge=edges[side];drawLivingThemeTissue(c,theme,(u,v)=>{const at=(.18+.34*patch+.23*u)*segments,i=Math.floor(at),t=at-i,a=points[i],b=points[i+1],e=edge[i],f=edge[i+1],k=.24+.60*v;
   const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,ex=e.x+(f.x-e.x)*t,ey=e.y+(f.y-e.y)*t;return [x+(ex-x)*k,y+(ey-y)*k];},.013);
 }
 if(p.apexSkin){
  for(const side of [-1,1]){
   for(let j=0;j<4;j++){
    const x=.91-j*.30;
    c.beginPath();c.moveTo(...jp(side,x,.62));c.quadraticCurveTo(...jp(side,x+.03,1.02),...jp(side,x-.27,1.21));c.quadraticCurveTo(...jp(side,x-.30,.75),...jp(side,x,.62));membrane(tone(270+j*14,59,.39),tone(185+j*14,88,.64),.031);
    jawCell(side,x-.07,.72,.073,.14,tone(197+j*20,76,.43),tone(53+j*25,91,.60),.019);
   }
   jawCell(side,-.15,.48,.29+.06*inflation,.27+.14*inflation,tone(185,83,.25),tone(58,94,.65),.025);
   jawCurve(side,[-.40,.39],[.20,.69],[.96,.78],tone(195,92,.56),.032);
  }
  for(const side of [0,1]){const edge=edges[side];for(let j=1;j<edge.length-1;j++){const q=edge[j],prev=edge[j-1];line(prev.x,prev.y,q.x,q.y,tone(48+j*24,88,.58),.018);}}
 }
 // Visible inner vocal chambers and gill rakers.
 for(const side of [-1,1]){
  jawCell(side,-.15,.48,.26+.055*inflation,.25+.13*inflation,col(60,.17+flash*.17+.10*inflation),col(80,.25+.15*inflation));
  if(inflation>.005)jawCell(side,-.15,.48,.17+.05*inflation,.12+.07*inflation,col(76,.06+.12*inflation),col(86,.14+.16*inflation),.013);
  for(let j=0;j<5;j++){const x=.42-j*.15;jawCurve(side,[x,.27],[x-.10,.53],[x-.06,.82],col(78,.28+flash*.26),.025);}
  for(let j=0;j<3;j++){const x=.69-j*.095;jawCurve(side,[x,.31],[x-.07,.66],[x-.17,.80],col(85,.22+flash*.15),.022);}
 }
 // The wide frontal intake is an open bowl, not a circular ornament.
 c.beginPath();c.moveTo(1.10,-wide);c.quadraticCurveTo(.15,-wide*.74,.12,0);c.quadraticCurveTo(.15,wide*.74,1.10,wide);c.quadraticCurveTo(.76,0,1.10,-wide);membrane("rgba(9,18,30,.27)",col(78,.48+flash*.24),.042);
 c.beginPath();for(let i=0;i<=24;i++){const a=i*TAU/24,x=.39+.14*Math.cos(a),y=jaw.section(x).inner*.74*Math.sin(a);if(i===0)c.moveTo(x,y);else c.lineTo(x,y);}membrane(col(55,.30+flash*.40+eat*.15),col(88,.38),.024);
 for(const side of [-1,1])for(let j=0;j<5;j++){const x=.50+j*.10,q=jaw.section(x),end=jaw.section(x-.04);line(x,side*q.inner,x-.04,side*end.inner*.76,col(85,.35+flash*.14),.020);}
 // Cheek ornaments use the actual inner/outer jaw walls. Every vertex
 // stays within the jaw material during the entire opening animation.
 if(theme!=="original")for(const side of [-1,1]){
  drawLivingThemeTissue(c,theme,(u,v)=>jp(side,-.36+.63*u,.22+.56*v),.019);
  drawLivingThemeTissue(c,theme,(u,v)=>jp(side,.36+.49*u,.23+.54*v),.017);
 }
 // Guardian metamorphoses visibly add tissue without obscuring the mouth.
 if(forms.carapace)for(const side of [-1,1]){const n=Math.min(6,forms.carapace+2);for(let i=0;i<n;i++){const x=.53-i*.86/Math.max(1,n-1);jawCell(side,x,.68,.10,.23,col(30,.30),col(85,.55),.029);}}
 
 if(forms.raptorial)for(const side of [-1,1]){c.beginPath();c.moveTo(1.1,side*wide);c.lineTo(1.24,side*(wide+.025));c.lineTo(...jp(side,.94,.62));membrane(col(73,.42),col(87,.55));}
 if(forms.colonial)for(const side of [-1,1])for(let j=0;j<Math.min(6,forms.colonial+1);j++)jawCell(side,-.35+j*.13,.83,.058,.12,col(75,.34),col(90,.44));
 if(forms.medusoid)for(const side of [-1,1])for(let j=0;j<Math.min(5,2+forms.medusoid);j++){c.beginPath();c.moveTo(-.38-j*.14,side*.62);c.bezierCurveTo(-1.1-j*.13,side*(1.05+tail*.3),-1.9-j*.18,side*(.9+tail*.5),-2.2-j*.25,side*(.7+tail*.7));c.strokeStyle=col(83,.38);c.lineWidth=.04;c.stroke();}
 // Mutations develop within the deforming jaw tissue instead of floating
 // in front of the intake. Internal structures remain behind the lip.
 for(const side of [-1,1]){
  if(G("muscle")){const g=G("muscle"),n=1+Math.min(3,Math.floor(tissue.muscle.level/4));jawCell(side,-.16,.45,.16+.13*g,.13+.11*g,tone(25,59,.24+.16*g),tone(25,84,.53),.023);
   for(let i=0;i<n;i++){const x=-.37+i*.18;jawCurve(side,[x,.23],[x+.12,.45],[x+.20,.70],tone(25,83,.39+.16*g),.026+.042*g);}if(S("muscle"))jawCell(side,-.14,.66,.07,.07,tone(25,94,.4),tone(25,84,.52));}
  if(G("conduit")){const g=G("conduit"),n=1+Math.min(3,Math.floor(tissue.conduit.level/4));for(let j=0;j<n;j++){const u=.24+j*.14;jawCurve(side,[-.40,u],[-.09,u*.8],[.40,u],tone(49,86,.42+.13*g),.020+.035*g);jawCell(side,.40,u,.032+.028*g,.055+.03*g,tone(49,90,.40),tone(49,90,.52));}}
  if(G("nerve")){const g=G("nerve"),n=1+Math.min(2,Math.floor(tissue.nerve.level/4));for(let j=0;j<n;j++){const x=.48+j*.17,root=[x,.76],tip=[x+.06,1.05+.20*g];jawCurve(side,root,[x+.07,.95],tip,tone(185,85,.52),.024+.022*g);jawCell(side,tip[0],tip[1],.030+.022*g,.055+.04*g,tone(185,91,.42),tone(185,91,.53));}}
  if(G("gill")){const g=G("gill"),n=1+Math.min(3,Math.floor(tissue.gill.level/3));for(let j=0;j<n;j++){const x=.28-j*.19;jawCurve(side,[x,.45],[x-.05,.87],[x-.14,.70],tone(178,82,.52),.025+.042*g);}}
  if(G("renewal")){const g=G("renewal"),rr=.05+.075*g;jawCell(side,-.29,.70,rr,.09+.08*g,tone(138,59,.38),tone(145,89,.55));jawCell(side,-.29,.70,rr*.45,.045,tone(145,94,.45));if(S("renewal"))jawCell(side,-.40,.54,.038,.08,tone(145,96,.42));}
  if(G("gut"))jawCell(side,-.36,.23,.07+.06*G("gut"),.08+.08*G("gut"),tone(85,65,.38),tone(85,90,.54));
  if(G("precision"))jawCell(side,.66,.43,.035+.035*G("precision"),.07+.06*G("precision"),tone(46,93,.43),tone(46,90,.55));
  if(G("gland"))jawCell(side,-.11,.77,.04+.05*G("gland"),.07+.07*G("gland"),tone(275,69,.38),tone(275,91,.53));
 }
 if(G("heart")){const rr=(.065+.13*G("heart"))*(1+.10*Math.sin(time*5));ellipse(-.24,0,rr*1.13,rr,tone(345,55,.36),tone(345,89,.56),.026);ellipse(-.24,0,rr*(S("heart")?.60:.36),rr*.40,tone(350,94,.42));}
 // Multistrike enlarges the vocal resonance nodes as well as adding them.
 const chambers=Math.min(9,Math.max(1,Math.round(st.count||1))),rr=.046+.041*G("multi"),chamber=(x,y)=>ellipse(x,y,rr,rr,col(86,.25+flash*.4+.38*G("multi")),G("multi")?col(92,.76):undefined,S("multi")?.037:.025);
 if(chambers%2)chamber(-.48,0);
 for(let j=0;j<Math.floor(chambers/2);j++){const x=-.39+(j%2)*.20,u=.27+Math.floor(j/2)*.25;for(const side of [-1,1])jawCell(side,x,u,rr*.78,.09+.06*G("multi"),col(86,.25+flash*.4+.38*G("multi")),G("multi")?col(92,.56):undefined,S("multi")?.027:.019);}

 drawVoxInhale(c,s,time,theme);
 c.restore();
}
// Continuous glottal source per held phrase, with a separate preview voice.
// A held rest crossfades to unpitched inhalation on the same musical grid.
const OPEN_SWEEP=.085,BREATH_SWEEP=.045,VOX_RETARGET_INTERVAL=1/30;
function target(param,value,t,tau=.018){if(param.setTargetAtTime)param.setTargetAtTime(value,t,tau);else param.value=value;}
function at(param,value,t){if(param.setValueAtTime)param.setValueAtTime(value,t);else param.value=value;}
function sweep(param,from,to,t,duration=OPEN_SWEEP){at(param,from,t);if(param.exponentialRampToValueAtTime)param.exponentialRampToValueAtTime(Math.max(1,to),t+duration);else target(param,to,t,.025);}
// Only submit meaningful changes. Caches track scheduled targets, not the
// instantaneous AudioParam value (which may still be in a previous ramp).
function changedTarget(cache,param,value,t,tau,epsilon=0,cancel=false){
 const previous=cache.get(param);if(previous!==undefined&&Math.abs(value-previous)<=epsilon)return false;
 if(cancel)param.cancelScheduledValues?.(t);target(param,value,t,tau);cache.set(param,value);return true;
}
function holdParam(param,t){if(param.cancelAndHoldAtTime){try{param.cancelAndHoldAtTime(t);return;}catch{}}param.cancelScheduledValues?.(t);}
function disconnectNodes(nodes){for(const n of nodes)try{n.disconnect?.();}catch{}}
function voiceShape(v,shape,now,opening=false,fromBreath=false){
 const s=shape?.formants?shape:voxShape(0,0),t=opening?now:Math.max(now,v.sweepEnd,v.lastScheduledTime||0),duration=fromBreath?BREATH_SWEEP:OPEN_SWEEP;
 const closed=opening&&!fromBreath?voxShape(0,0,false):null;
 if(opening)v.sweepEnd=t+duration;
 const shapeParam=(param,to,from)=>{if(opening){param.cancelScheduledValues?.(t);sweep(param,from,to,t,duration);v.targets.set(param,to);}else changedTarget(v.targets,param,to,t,.024,Math.max(2,to*.005),true);};
 for(let i=0;i<3;i++){const to=s.formants[i]*v.timbre.formants[i],start=fromBreath?to*.82:(closed?closed.formants[i]*v.timbre.formants[i]:to);shapeParam(v.filters[i].frequency,to,start);}
 shapeParam(v.mouth.frequency,s.cutoff,fromBreath?Math.max(170,s.cutoff*.62):170);
}
function ensureVoxVoice(m,freq,t,output){
 const c=m.ctx,out=output||m.weaponInstrumentBus||m.weaponOut;if(!out)return;
 const key=output||"combat",voices=m.voxSustains||(m.voxSustains=new Map());let v=voices.get(key);if(v)return v;
 const timbre=instrumentTimbre(m,"vox"),o=c.createOscillator(),twin=c.createOscillator(),blend=c.createGain(),g=c.createGain(),mix=c.createGain(),mouth=c.createBiquadFilter(),tone=c.createBiquadFilter(),dry=c.createGain(),wet=c.createGain(),filters=[];
 applyInstrumentWave(m,o,"vox");applyInstrumentWave(m,twin,"vox");o.frequency.value=freq;twin.frequency.value=freq*2**(8/1200);blend.gain.value=0;
 const nodes=[o,twin,blend,g,mix,mouth,tone,dry,wet];mouth.type="lowpass";mouth.Q.value=.8;o.connect(mouth);twin.connect(blend);blend.connect(mouth);
 for(let j=0;j<3;j++){const filter=c.createBiquadFilter(),level=c.createGain();filter.type="bandpass";filter.Q.value=[7.5,10,13][j]*timbre.q;level.gain.value=[1.35,.95,.58][j];mouth.connect(filter);filter.connect(level);level.connect(mix);filters.push(filter);nodes.push(filter,level);}
 tone.type="lowpass";tone.frequency.value=5200;mix.connect(tone);tone.connect(dry);dry.connect(g);dry.gain.value=1;wet.gain.value=0;
 if(c.createWaveShaper){const sh=c.createWaveShaper();sh.curve=Float32Array.from({length:129},(_,i)=>Math.tanh(3*(i/64-1))/Math.tanh(3));tone.connect(sh);sh.connect(wet);wet.connect(g);nodes.push(sh);}
 g.connect(out);g.gain.value=0;
 const oscillators=[o,twin];
 if(o.detune&&twin.detune){const lfo=c.createOscillator(),depth=c.createGain();lfo.type="sine";lfo.frequency.value=timbre.vibrato[0];depth.gain.value=timbre.vibrato[1];lfo.connect(depth);depth.connect(o.detune);depth.connect(twin.detune);oscillators.push(lfo);nodes.push(lfo,depth);}
 v={o,twin,blend,g,mouth,tone,dry,wet,filters,oscillators,nodes,timbre,freq:undefined,ratio:2**(8/1200),targets:new Map(),lastRetarget:-Infinity,start:t,sweepEnd:t,lastScheduledTime:t,mode:null,out};voices.set(key,v);
 for(const osc of oscillators)osc.start(t);return v;
}
function ensureVoxInhale(m,v,t){
 if(v.inhale)return v.inhale;const c=m.ctx;if(!c.createBufferSource||!c.createBuffer)return null;
 // One seamless noise loop per phrase, softened by two airway filters.
 // It is not restarted for consecutive rests and shares the weapon bus.
 const buffer=m.voxInhaleBuffer||(m.voxInhaleBuffer=c.createBuffer(1,Math.max(1,Math.floor(c.sampleRate||44100)),c.sampleRate||44100));
 if(!m.voxInhaleReady){const data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;m.voxInhaleReady=true;}
 const source=c.createBufferSource(),band=c.createBiquadFilter(),air=c.createBiquadFilter(),gain=c.createGain();
 source.buffer=buffer;source.loop=true;band.type="bandpass";band.frequency.value=950;band.Q.value=.65;air.type="lowpass";air.frequency.value=3200;air.Q.value=.45;gain.gain.value=0;
 source.connect(band);band.connect(air);air.connect(gain);gain.connect(v.out);source.start(t);return v.inhale={source,band,air,gain,start:t,targets:new Map()};
}
// Airflow uses a broad, unpitched version of the vocal tract's shape:
// narrow openings sound focused and muffled, wide openings more airy.
export function voxInhaleFilter(shape){
 const s=shape?.formants?shape:voxShape(0,0),open=clamp(s.open||0,0,1),front=clamp(s.front||0,-1,1);
 return {band:680+420*open+front*100,cutoff:1500+2300*open+front*180,q:.88-.28*open};
}
function shapeVoxInhale(inhale,shape,t){
 if(!inhale)return;const f=voxInhaleFilter(shape);
 changedTarget(inhale.targets,inhale.band.frequency,f.band,t,.025,3);changedTarget(inhale.targets,inhale.band.Q,f.q,t,.025,.005);changedTarget(inhale.targets,inhale.air.frequency,f.cutoff,t,.025,8);
}
export function playVoxRest(m,entry,shape,when,output){
 if(!m.ctx||m.muted)return;const c=m.ctx,t=Math.max(c.currentTime,when??c.currentTime+.004),v=ensureVoxVoice(m,110,t,output);if(!v)return;
 if(v.mode==="inhale"){v.lastScheduledTime=t;shapeVoxInhale(v.inhale,shape,t);return;}
 const inhale=ensureVoxInhale(m,v,t);v.mode="inhale";v.lastScheduledTime=t;
 target(v.g.gain,0,t,.008);stopMutationRack(v.mutationRack,t);v.mutationKey=null;
 if(inhale){shapeVoxInhale(inhale,shape,t);target(inhale.gain.gain,.06*v.timbre.level,t,.018);}
 return ()=>{}; // Release cancels the whole phrase, including future automation.
}
export function playVoxVoice(m,entry,midi,component,shape,when,output){
 if(!m.ctx||m.muted)return;const c=m.ctx,t=Math.max(c.currentTime,when??c.currentTime+.004),fx=mutationFX(component),mod=mutationVoice(componentTimbre(component),fx),freq=440*2**((midi-69)/12),v=ensureVoxVoice(m,freq,t,output);if(!v)return;
 const previous=v.mode,fromBreath=previous==="inhale"||(!previous&&(shape?.breath||0)>0);
 if(previous!=="sing"){
  if(v.inhale)target(v.inhale.gain.gain,0,t,.008);
  voiceShape(v,shape,t,true,fromBreath);
  // Approach the new gain continuously, rather than resetting it to .001
  // while the previous release may still be sounding.
  target(v.g.gain,.82*v.timbre.level,t,fromBreath?.0093:.015);
 }else voiceShape(v,shape,t);
 v.mode="sing";v.lastScheduledTime=t;
 const ratio=fx.parasite||fx.harmonic?mod.ratio:2**(8/1200),span=mutationSlot(entry,m.currentBpm);
 if(v.freq!==freq||v.ratio!==ratio||fx.tether||v.bent){if(fx.tether||v.bent){mutationPitch(v.o.frequency,freq,t,span,fx,true);mutationPitch(v.twin.frequency,freq*ratio,t,span,fx,true);}else{if(v.freq!==freq)target(v.o.frequency,freq,t,.012);if(v.freq!==freq||v.ratio!==ratio)target(v.twin.frequency,freq*ratio,t,.012);}v.freq=freq;v.ratio=ratio;v.bent=!!fx.tether;}
 sustainMutation(m,v,v.g,v.out,fx,component,entry,t);
 changedTarget(v.targets,v.tone.frequency,clamp(5200*mod.brightness*v.timbre.brightness,500,9500),t,.016,1);changedTarget(v.targets,v.blend.gain,mod.chorus*.26,t,.016,.001);
 const drive=clamp(mod.drive*.65,0,.85);changedTarget(v.targets,v.wet.gain,drive,t,.016,.001);changedTarget(v.targets,v.dry.gain,1-drive*.6,t,.016,.001);
 return ()=>{};
}
export function stopVoxVoice(m,output){
 const key=output||"combat",v=m.voxSustains?.get(key);if(!v||!m.ctx)return;
 m.voxSustains.delete(key);const t=m.ctx.currentTime;
 holdParam(v.g.gain,t);target(v.g.gain,0,t,.023);
 holdParam(v.mouth.frequency,t);target(v.mouth.frequency,170,t,.026);
 // Keep the release tail, then disconnect the complete graph rather than
 // leaving internal source/filter connections behind.
 stopMutationRack(v.mutationRack,t);v.o.onended=()=>{finishMutationRack(v.mutationRack,m.ctx.currentTime);disconnectNodes(v.nodes);};
 for(const o of v.oscillators)try{o.stop(v.start>t?t:t+.13);}catch{}
 if(v.inhale){const n=v.inhale;holdParam(n.gain.gain,t);target(n.gain.gain,0,t,.012);n.source.onended=()=>disconnectNodes([n.source,n.band,n.air,n.gain]);try{n.source.stop(n.start>t?t:t+.08);}catch{}}
}
export function retargetVoxVoice(m,shape){
 const v=m.voxSustains?.get("combat");if(!v||!m.ctx||!shape?.formants)return;
 const now=m.ctx.currentTime;if(now-v.lastRetarget<VOX_RETARGET_INTERVAL)return;v.lastRetarget=now;
 // Respect the scheduler's latest state and never insert automation ahead
 // of already queued transitions. The next note/rest samples the live
 // mouth position again. Only the active branch receives live updates.
 const t=Math.max(now,v.lastScheduledTime);
 if(v.mode==="sing")voiceShape(v,shape,t);
 else if(v.mode==="inhale")shapeVoxInhale(v.inhale,shape,t);
}

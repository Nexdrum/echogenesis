import {activeSequencePositions,noteAt,componentStats,instrumentBeatStats,describeComponent,drawDirectionalWave,componentTimbre} from "./sequence.js";
import {formLevels} from "./biology.js";
import {themedHue} from "./metal.js";
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2;
export const VOX_WEAPON={id:"vox",name:"Vox",glyph:"◖",hue:322,damage:76,range:470,interval:.25,speed:610};
export function newVoxState(){return {open:0,front:0,active:false,waves:[],prey:[],jaw:0,flashAt:-100,swallowAt:-100};}
export function voxShape(x=0,y=0,active=true){x=clamp(Number(x)||0,-1,1);y=clamp(Number(y)||0,-1,1);const open=active?.28+.72*(y+1)/2:0,front=-x;return {open,front,active,halfAngle:.52+open*.72,rangeMul:1.10-.47*open,damageMul:1.13-.23*open,formants:[190+open*720,1440+front*(930-210*open)+open*100,2750+front*520],cutoff:420+4800*Math.pow(open,1.65)};}
export function setVoxShape(p,x,y,active=true){const s=p.vox||(p.vox=newVoxState());Object.assign(s,voxShape(x,y,active));return s;}
export function voxCanSwallow(p,e,lineClear=()=>true){
 const s=p.vox;if(!s?.active||s.open<.32||!e||e.mass<=0||e.boss||e.ancient||e.training||e.guardianBrood||e.labKind==="organ"||e.labKind==="mine"||e.labKind==="splitter"||(e.kind==="urchin"&&!e.defeated&&e.mass>=12))return false;
 const a=p.face||0,dx=e.x-p.x,dy=e.y-p.y,forward=dx*Math.cos(a)+dy*Math.sin(a),side=Math.abs(-dx*Math.sin(a)+dy*Math.cos(a)),maw=p.mawMul||1,opening=p.r*(.28+.70*s.open)*Math.sqrt(maw);
 return forward>p.r*.35&&forward<p.r*1.30+e.r*.48&&side+e.r*.45<=opening&&e.mass<=p.mass*(.48+1.24*s.open)*maw&&lineClear(p.x,p.y,e.x,e.y);
}
export const VOX_PREY_LINGER=4;
export function leaveVoxPrey(g,e){
 const p=g.player,s=p?.vox;if(!s||e.boss||e.ancient||e.training||e.guardianBrood||e.kind==="grazer"||["organ","mine","splitter"].includes(e.labKind))return false;
 (s.prey||(s.prey=[])).push({...e,mass:Math.min(Math.max(5,e.mass),p.mass*.62),r:Math.min(e.r,p.r*.76),vx:(e.vx||0)*.28,vy:(e.vy||0)*.28,flash:0,tell:0,labTell:0,life:VOX_PREY_LINGER,bodyRig:null,defeated:true});
 e.mass=0;return true;
}
export function updateVoxPrey(g,dt,moveDt=dt){
 const p=g.player,list=p?.vox?.prey;if(!list)return;
 for(let i=list.length-1;i>=0;i--){const e=list[i];e.life-=dt;const decay=Math.exp(-moveDt*2.8);e.x+=e.vx*moveDt;e.y+=e.vy*moveDt;e.vx*=decay;e.vy*=decay;g._contain?.(e,Math.max(12,e.r));
  if(e.life>0&&voxCanSwallow(p,e,(...args)=>g._lineClear(...args))){const hp=p.hp;g._eatCritter(e);voxHeal(p,hp);p.bioHealAt=g.time;p.vox.swallowAt=g.time;list.splice(i,1);}
  else if(e.life<=0){list.splice(i,1);g._killCritter(e,true);}
 }
}
export function advanceVoxMotion(p,x,y,dt){
 const s=p.vox;if(!s)return;const h=Math.max(0,Math.min(.08,dt)),a=p.face||0;
 if(Math.hypot(x,y)>.01){const target=Math.atan2(y,x),diff=Math.atan2(Math.sin(target-a),Math.cos(target-a));p.face=a+diff*(1-Math.exp(-h*22));}
 s.jaw=(s.jaw||0)+((s.open||0)-(s.jaw||0))*(1-Math.exp(-h*26));
}
export function voxHeal(p,preHp){p.hp=Math.min(p.maxHp,Math.max(p.hp,preHp+p.maxHp*.12));}
export function fireVox(g,entry,base){
 const p=g.player,s=p.vox;if(!s?.active)return false;const positions=activeSequencePositions(p,g.meta?.profile),note=noteAt(p.sequence,entry,positions);if(!note?.enabled)return false;
 const shape={...voxShape(-s.front,((s.open-.28)/.72)*2-1),...s},st=componentStats(instrumentBeatStats(base,entry),note.component),a=p.face||0,
 active=positions.filter(i=>p.sequence[i]?.enabled).length,bars=positions.some(i=>i>=16)?2:1,energy=Math.pow(4*bars/Math.max(1,active),.55),x=p.x+Math.cos(a)*p.r*.92,y=p.y+Math.sin(a)*p.r*.92;
 if(!g._lineClear(p.x,p.y,x,y))return false;
 st.force=(st.force||100)*(1-.28*shape.front);st.bypass=Math.min(1,(st.bypass||0)+Math.max(0,shape.front)*.18);
 const count=Math.max(1,st.count||1),split=Math.min(3,Math.ceil(Math.log2(1+(note.component?.fission||0)))),half=clamp(shape.halfAngle+.035*(count-1),.45,1.38),range=st.reach*shape.rangeMul;
 const dmg=st.damage*shape.damageMul*energy*(1+.18*(count-1));
 s.waves.push({x,y,angle:a,half,r:0,max:range,speed:VOX_WEAPON.speed*(st.propagation||1),dmg,stats:st,hue:note.component?describeComponent(note.component).hue:322,hit:new Set()});
 // Fission on a vocal wave gives a slightly delayed trailing front, not a new glyph.
 if(split>0)s.waves.push({x,y,angle:a,half:half*.92,r:-24,max:range*.84,speed:VOX_WEAPON.speed*(st.propagation||1),dmg:dmg*.34*Math.sqrt(split),stats:{...st,component:null},hue:note.component?describeComponent(note.component).hue:322,hit:new Set()});
 if(s.waves.length>90)s.waves.splice(0,s.waves.length-90);s.flashAt=g.time;
 if(!entry.audioScheduled)g.music.voxNote?.(entry,note.pitch,note.component,s);
 return true;
}
export function updateVoxWaves(g,dt){
 const waves=g.player?.vox?.waves;if(!waves)return;
 for(let i=waves.length-1;i>=0;i--){const w=waves[i],old=w.r;w.r=Math.min(w.max,w.r+w.speed*dt);if(w.r<0)continue;
  for(const e of g.critters){if(e.mass<=0||e.kind==="grazer"||w.hit.has(e))continue;const dx=e.x-w.x,dy=e.y-w.y,d=Math.hypot(dx,dy),angle=Math.atan2(dy,dx),diff=Math.abs(Math.atan2(Math.sin(angle-w.angle),Math.cos(angle-w.angle)));
   if(d+e.r*.65<Math.max(0,old)||d-e.r*.65>w.r||diff>w.half+Math.asin(Math.min(1,e.r*.55/Math.max(1,d)))||!g._lineClear(w.x,w.y,e.x,e.y))continue;
   w.hit.add(e);g._weaponHit(e,w.dmg,w.stats,angle);
  }if(w.r>=w.max)waves.splice(i,1);
 }
}
export function drawVoxWaves(c,p,time,theme){
 for(const w of p?.vox?.waves||[]){if(w.r<=0)continue;const depth=Math.max(.5,w.r*(1-Math.cos(w.half))),offset=w.r*Math.cos(w.half);
  drawDirectionalWave(c,{x:w.x+Math.cos(w.angle)*offset,y:w.y+Math.sin(w.angle)*offset,r:Math.max(1,w.r*Math.sin(w.half)),waveDepth:depth,angle:w.angle,stats:w.stats,organ:"vox",waveFade:Math.max(.12,1-w.r/w.max*.75)},themedHue(w.hue,theme),time);
 }
}
// Top-down filter-feeding shark: translucent cartilage, paired gills, broad jaw,
// flexible swimming tail. The same opening variable drives the swallow geometry.
export function drawVoxPlayer(c,p,st,time,theme){
 const s=p.vox||newVoxState(),r=p.r,forms=formLevels(p),h=themedHue(322,theme),open=s.jaw??s.open??0,wide=.12+.86*open,
 speed=Math.min(1,Math.hypot(p.vx||0,p.vy||0)/180),phase=p.bodyRig?.swimPhase??time*5,tail=Math.sin(phase)*.30*speed,
 flash=clamp(1-(time-s.flashAt)/.18,0,1),eat=clamp(1-(time-s.swallowAt)/.32,0,1),col=(l,alpha)=>"hsla("+h+",64%,"+l+"%,"+alpha+")";
 c.save();c.translate(p.x,p.y);c.rotate(p.face||0);c.scale(r,r);c.lineJoin="round";c.lineCap="round";c.globalAlpha=p.iframes>0?.72:1;
 const membrane=(fill,stroke,width=.035)=>{c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=width;c.stroke();};
 const line=(x1,y1,x2,y2,color,width)=>{c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
 const ellipse=(x,y,rx,ry,fill,stroke,width=.025)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}};
 // A flexible tapering membrane following the inertial swimming spine.
 const ca=Math.cos(p.face||0),sa=Math.sin(p.face||0),nodes=p.bodyRig?.nodes||[],points=[{x:-.57,y:0}],segments=12,tailLength=2.7+Math.min(4,forms.serpentine)*.38;
 for(let i=1;i<=segments;i++){const u=i/segments,q=nodes[Math.min(nodes.length-1,Math.floor(u*Math.max(0,nodes.length-1)))],dx=q?((q.drawX??q.x)-p.x)/r:0,dy=q?((q.drawY??q.y)-p.y)/r:0,lag=(-dx*sa+dy*ca)*.72;
  points.push({x:-.57-tailLength*u,y:lag*u+(.08+.48*u)*Math.sin(phase-u*5.8)*speed});}
 const widthAt=u=>(.40*Math.pow(1-u,.8)+.055+.16*Math.sin(u*Math.PI*3)**2*(1-u))*(1+.08*forms.serpentine);
 for(const side of [-1,1]){
  c.beginPath();c.moveTo(points[0].x,0);
  for(let i=0;i<points.length;i++){const q=points[i],w=widthAt(i/segments);if(i===0)c.lineTo(q.x,q.y+side*w);else{const prev=points[i-1],pw=widthAt((i-1)/segments);c.quadraticCurveTo(prev.x,prev.y+side*pw,(prev.x+q.x)/2,(prev.y+side*pw+q.y+side*w)/2);}}
  const last=points.at(-1);c.lineTo(last.x-.25,last.y);for(let i=points.length-1;i>=0;i--)c.lineTo(points[i].x,points[i].y);membrane(col(48,.20),col(80,.30),.025);
 }
 for(let i=1;i<points.length;i++){const q=points[i],prev=points[i-1];line(prev.x,prev.y,q.x,q.y,col(76,.22),.026);if(forms.serpentine&&i%2===0)line(q.x,q.y-widthAt(i/segments)*.82,q.x,q.y+widthAt(i/segments)*.82,col(83,.42),.035);}
 for(const side of [-1,1]){const sway=.13*Math.sin(phase-side*.2)*speed,span=1.18+Math.min(3,forms.medusoid)*.15;c.beginPath();c.moveTo(.08,side*.52);c.bezierCurveTo(-.14,side*(span+sway),-.58,side*(span+.22),-1.04,side*(span-.1));c.quadraticCurveTo(-.90,side*.72,-1.26,side*(.83+sway));c.quadraticCurveTo(-.86,side*.50,-.61,side*.35);membrane(col(50,.19),col(82,.32));for(let j=0;j<3;j++){c.beginPath();c.moveTo(-.23-j*.18,side*.48);c.quadraticCurveTo(-.35-j*.24,side*.85,-.50-j*.22,side*(span-.04));c.strokeStyle=col(82,.23);c.lineWidth=.022;c.stroke();}}
 const gr=c.createLinearGradient(-1,0,1.15,0);gr.addColorStop(0,col(38,.18));gr.addColorStop(.55,col(57,.32));gr.addColorStop(1,col(65,.23));
 c.beginPath();c.moveTo(1.10,-wide);c.bezierCurveTo(.50,-.88,-.52,-.79,-1.35,-.17);c.quadraticCurveTo(-1.53,0,-1.35,.17);c.bezierCurveTo(-.52,.79,.50,.88,1.10,wide);c.quadraticCurveTo(.76,0,1.10,-wide);membrane(gr,col(80,.48));
 // Visible inner vocal chambers and gill rakers.
 for(const side of [-1,1]){
  ellipse(-.22,side*.29,.42,.20,col(60,.17+flash*.17),col(80,.25));
  for(let j=0;j<5;j++){const x=.42-j*.16;c.beginPath();c.moveTo(x,side*.34);c.quadraticCurveTo(x-.12,side*.52,x-.08,side*.68);c.strokeStyle=col(78,.28+flash*.26);c.lineWidth=.032;c.stroke();}
  for(let j=0;j<3;j++){const x=.62-j*.095;c.beginPath();c.moveTo(x,side*(.51+.1*open));c.quadraticCurveTo(x-.08,side*.66,x-.20,side*.68);c.strokeStyle=col(85,.22+flash*.15);c.lineWidth=.022;c.stroke();}
 }
 // The wide frontal intake is an open bowl, not a circular ornament.
 c.beginPath();c.moveTo(1.12,-wide);c.quadraticCurveTo(.15,-wide*.74,.12,0);c.quadraticCurveTo(.15,wide*.74,1.12,wide);c.quadraticCurveTo(.83,0,1.12,-wide);membrane("rgba(9,18,30,.27)",col(78,.48+flash*.24),.055);
 ellipse(.39,0,.16,.15+.26*open,col(55,.30+flash*.40+eat*.15),col(88,.38));
 for(const side of [-1,1])for(let j=0;j<5;j++){const y=side*wide*(.20+j*.14),x=.69+.30*Math.abs(y)/Math.max(.15,wide);line(x,y,x-.18, y*.72,col(85,.35+flash*.14),.023);}
 // Guardian metamorphoses visibly add tissue without obscuring the mouth.
 if(forms.carapace)for(const side of [-1,1])for(let i=0;i<Math.min(6,forms.carapace+2);i++){const x=.42-i*.25;c.beginPath();c.moveTo(x+.13,side*.30);c.quadraticCurveTo(x+.30,side*.74,x-.05,side*.83);c.quadraticCurveTo(x-.23,side*.68,x-.12,side*.33);membrane(col(30,.40),col(85,.55),.042);}
 
 if(forms.raptorial)for(const side of [-1,1]){c.beginPath();c.moveTo(1.1,side*wide);c.lineTo(1.24,side*wide*.85);c.lineTo(.94,side*wide*.73);membrane(col(73,.42),col(87,.55));}
 if(forms.colonial)for(const side of [-1,1])for(let j=0;j<Math.min(6,forms.colonial+1);j++)ellipse(-.35+j*.13,side*.73,.065,.065,col(75,.34),col(90,.44));
 if(forms.medusoid)for(const side of [-1,1])for(let j=0;j<Math.min(5,2+forms.medusoid);j++){c.beginPath();c.moveTo(-.38-j*.14,side*.62);c.bezierCurveTo(-1.1-j*.13,side*(1.05+tail*.3),-1.9-j*.18,side*(.9+tail*.5),-2.2-j*.25,side*(.7+tail*.7));c.strokeStyle=col(83,.38);c.lineWidth=.04;c.stroke();}
 for(let j=0;j<Math.min(9,st.count||1);j++)ellipse(-.48+(j%3)*.24,(Math.floor(j/3)-1)*.18,.046,.046,col(86,.25+flash*.4));
 c.restore();
}
// Continuous glottal source per held phrase, with a separate preview voice.
const OPEN_SWEEP=.085;
function target(param,value,t,tau=.018){if(param.setTargetAtTime)param.setTargetAtTime(value,t,tau);else param.value=value;}
function at(param,value,t){if(param.setValueAtTime)param.setValueAtTime(value,t);else param.value=value;}
function sweep(param,from,to,t){at(param,from,t);if(param.exponentialRampToValueAtTime)param.exponentialRampToValueAtTime(Math.max(1,to),t+OPEN_SWEEP);else target(param,to,t,.025);}
function voiceShape(v,shape,now,opening=false){
 const s=shape?.formants?shape:voxShape(0,0),closed=voxShape(0,0,false),t=opening?v.start:Math.max(now,v.sweepEnd);
 for(let i=0;i<3;i++){if(opening)sweep(v.filters[i].frequency,closed.formants[i],s.formants[i],t);else{v.filters[i].frequency.cancelScheduledValues?.(t);target(v.filters[i].frequency,s.formants[i],t,.024);}}
 if(opening)sweep(v.mouth.frequency,170,s.cutoff,t);else{v.mouth.frequency.cancelScheduledValues?.(t);target(v.mouth.frequency,s.cutoff,t,.024);}
}
export function playVoxVoice(m,entry,midi,component,shape,when,output){
 if(!m.ctx||m.muted)return;const c=m.ctx,t=Math.max(c.currentTime,when??c.currentTime+.004),mod=componentTimbre(component),freq=440*2**((midi-69)/12),out=output||m.weaponInstrumentBus||m.weaponOut;
 if(!out)return;const key=output||"combat",voices=m.voxSustains||(m.voxSustains=new Map());let v=voices.get(key);
 if(!v){
  const o=c.createOscillator(),twin=c.createOscillator(),blend=c.createGain(),g=c.createGain(),mix=c.createGain(),mouth=c.createBiquadFilter(),tone=c.createBiquadFilter(),dry=c.createGain(),wet=c.createGain(),filters=[];
  o.type="sawtooth";twin.type="sawtooth";o.frequency.value=freq;twin.frequency.value=freq*2**(8/1200);blend.gain.value=0;
  mouth.type="lowpass";mouth.Q.value=.8;o.connect(mouth);twin.connect(blend);blend.connect(mouth);
  for(let j=0;j<3;j++){const filter=c.createBiquadFilter(),level=c.createGain();filter.type="bandpass";filter.Q.value=[7.5,10,13][j];level.gain.value=[1.35,.95,.58][j];mouth.connect(filter);filter.connect(level);level.connect(mix);filters.push(filter);}
  tone.type="lowpass";tone.frequency.value=5200;mix.connect(tone);tone.connect(dry);dry.connect(g);dry.gain.value=1;wet.gain.value=0;
  if(c.createWaveShaper){const sh=c.createWaveShaper();sh.curve=Float32Array.from({length:129},(_,i)=>Math.tanh(3*(i/64-1))/Math.tanh(3));tone.connect(sh);sh.connect(wet);wet.connect(g);}
  g.connect(out);g.gain.value=0;at(g.gain,.001,t);g.gain.linearRampToValueAtTime(.82,t+.045);
  const oscillators=[o,twin];
  if(o.detune&&twin.detune){const lfo=c.createOscillator(),depth=c.createGain();lfo.type="sine";lfo.frequency.value=4.8;depth.gain.value=9;lfo.connect(depth);depth.connect(o.detune);depth.connect(twin.detune);oscillators.push(lfo);}
  v={o,twin,blend,g,mouth,tone,dry,wet,filters,oscillators,start:t,sweepEnd:t+OPEN_SWEEP};voices.set(key,v);voiceShape(v,shape,t,true);
  for(const osc of oscillators)osc.start(t);
 }
 if(v.freq!==freq){target(v.o.frequency,freq,t,.012);target(v.twin.frequency,freq*2**(8/1200),t,.012);v.freq=freq;}
 target(v.tone.frequency,clamp(5200*mod.brightness,500,9500),t,.016);target(v.blend.gain,mod.chorus*.26,t,.016);
 const drive=clamp(mod.drive*.65,0,.85);target(v.wet.gain,drive,t,.016);target(v.dry.gain,1-drive*.6,t,.016);
 return ()=>{}; // Stop the phrase, not individual notes.
}
export function stopVoxVoice(m,output){
 const key=output||"combat",v=m.voxSustains?.get(key);if(!v||!m.ctx)return;
 m.voxSustains.delete(key);const t=m.ctx.currentTime;
 v.g.gain.cancelScheduledValues?.(t);target(v.g.gain,0,t,.023);
 v.mouth.frequency.cancelScheduledValues?.(t);target(v.mouth.frequency,170,t,.026);
 v.o.onended=()=>{try{v.g.disconnect?.();}catch{}};
 for(const o of v.oscillators)try{o.stop(v.start>t?t:t+.13);}catch{}
}
export function retargetVoxVoice(m,shape){const v=m.voxSustains?.get("combat");if(v&&m.ctx&&shape?.formants)voiceShape(v,shape,m.ctx.currentTime);}

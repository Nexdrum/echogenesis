import {activeSequencePositions,noteAt,componentStats,instrumentBeatStats,describeComponent,drawDirectionalWave,componentTimbre} from "./sequence.js";
import {formLevels} from "./biology.js";
import {themedHue} from "./metal.js";
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2;
export const VOX_WEAPON={id:"vox",name:"Vox",glyph:"◖",hue:322,damage:76,range:470,interval:.25,speed:610};
export function newVoxState(){return {open:0,front:0,active:false,waves:[],flashAt:-100,swallowAt:-100};}
export function voxShape(x=0,y=0,active=true){x=clamp(Number(x)||0,-1,1);y=clamp(Number(y)||0,-1,1);const open=active?.28+.72*(y+1)/2:0,front=-x;return {open,front,active,halfAngle:.52+open*.72,rangeMul:1.10-.47*open,damageMul:1.13-.23*open,formants:[260+open*590,1200+front*650+open*180,2650+front*330]};}
export function setVoxShape(p,x,y,active=true){const s=p.vox||(p.vox=newVoxState());Object.assign(s,voxShape(x,y,active));return s;}
export function voxCanSwallow(p,e,lineClear=()=>true){
 const s=p.vox;if(!s?.active||s.open<.32||!e||e.mass<=0||e.boss||e.ancient||e.training||e.guardianBrood||e.labKind==="organ"||e.labKind==="mine"||e.labKind==="splitter"||(e.kind==="urchin"&&e.mass>=12))return false;
 const a=p.face||0,dx=e.x-p.x,dy=e.y-p.y,forward=dx*Math.cos(a)+dy*Math.sin(a),side=Math.abs(-dx*Math.sin(a)+dy*Math.cos(a)),maw=p.mawMul||1,opening=p.r*(.28+.70*s.open)*Math.sqrt(maw);
 return forward>p.r*.35&&forward<p.r*1.30+e.r*.48&&side+e.r*.45<=opening&&e.mass<=p.mass*(.48+1.24*s.open)*maw&&lineClear(p.x,p.y,e.x,e.y);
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
 const s=p.vox||newVoxState(),r=p.r,forms=formLevels(p),h=themedHue(322,theme),open=s.open||0,wide=.28+.70*open,
 speed=Math.min(1,Math.hypot(p.vx||0,p.vy||0)/180),phase=p.bodyRig?.swimPhase??time*5,tail=Math.sin(phase)*.30*speed,
 flash=clamp(1-(time-s.flashAt)/.18,0,1),eat=clamp(1-(time-s.swallowAt)/.32,0,1),col=(l,alpha)=>"hsla("+h+",64%,"+l+"%,"+alpha+")";
 c.save();c.translate(p.x,p.y);c.rotate(p.face||0);c.scale(r,r);c.lineJoin="round";c.lineCap="round";c.globalAlpha=p.iframes>0?.72:1;
 const membrane=(fill,stroke,width=.035)=>{c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=width;c.stroke();};
 const line=(x1,y1,x2,y2,color,width)=>{c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
 const ellipse=(x,y,rx,ry,fill,stroke,width=.025)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}};
 // Tail and fins flex independently of the head.
 c.beginPath();c.moveTo(-.58,-.45);c.bezierCurveTo(-1.35,-.32,-1.7,tail-.22,-2.16,tail);c.quadraticCurveTo(-2.55,tail-.68,-2.88,tail-.62);c.quadraticCurveTo(-2.55,tail,-2.86,tail+.58);c.quadraticCurveTo(-2.48,tail+.61,-2.16,tail);c.bezierCurveTo(-1.70,tail+.22,-1.35,.32,-.58,.45);membrane(col(46,.19),col(78,.30));
 for(const side of [-1,1]){c.beginPath();c.moveTo(.05,side*.55);c.quadraticCurveTo(-.58,side*(1.35+.08*Math.sin(phase)), -1.17,side*1.36);c.quadraticCurveTo(-.86,side*.72,-.67,side*.39);membrane(col(48,.20),col(80,.33));}
 const gr=c.createLinearGradient(-1,0,1.15,0);gr.addColorStop(0,col(38,.18));gr.addColorStop(.55,col(57,.32));gr.addColorStop(1,col(65,.23));
 c.beginPath();c.moveTo(1.10,-wide);c.bezierCurveTo(.50,-.88,-.52,-.79,-1.35,-.17);c.quadraticCurveTo(-1.53,0,-1.35,.17);c.bezierCurveTo(-.52,.79,.50,.88,1.10,wide);c.quadraticCurveTo(.76,0,1.10,-wide);membrane(gr,col(80,.48));
 // Visible inner vocal chambers and gill rakers.
 for(const side of [-1,1]){
  ellipse(-.22,side*.29,.42,.20,col(60,.17+flash*.17),col(80,.25));
  for(let j=0;j<5;j++){const x=.42-j*.16;c.beginPath();c.moveTo(x,side*.34);c.quadraticCurveTo(x-.12,side*.52,x-.08,side*.68);c.strokeStyle=col(78,.28+flash*.26);c.lineWidth=.032;c.stroke();}
  ellipse(.65,side*(.55+.10*open),.08,.055,col(90,.68),col(90,.38));
 }
 // The wide frontal intake is an open bowl, not a circular ornament.
 c.beginPath();c.moveTo(1.12,-wide);c.quadraticCurveTo(.15,-wide*.74,.12,0);c.quadraticCurveTo(.15,wide*.74,1.12,wide);c.quadraticCurveTo(.83,0,1.12,-wide);membrane("rgba(9,18,30,.27)",col(78,.48+flash*.24),.055);
 ellipse(.39,0,.16,.15+.26*open,col(55,.30+flash*.40+eat*.15),col(88,.38));
 for(const side of [-1,1])for(let j=0;j<5;j++){const y=side*wide*(.20+j*.14),x=.69+.30*Math.abs(y)/Math.max(.15,wide);line(x,y,x-.18, y*.72,col(85,.35+flash*.14),.023);}
 // Guardian metamorphoses visibly add tissue without obscuring the mouth.
 if(forms.carapace)for(const side of [-1,1])for(let i=0;i<Math.min(4,forms.carapace+1);i++)ellipse(-.18-i*.19,side*.56,.13,.10,col(31,.48),col(81,.50));
 if(forms.serpentine)for(let j=0;j<Math.min(8,3+forms.serpentine);j++)line(-1.2-j*.12,tail*.3-.13,-1.2-j*.12,tail*.3+.13,col(82,.32),.03);
 if(forms.raptorial)for(const side of [-1,1]){c.beginPath();c.moveTo(1.1,side*wide);c.lineTo(1.24,side*wide*.85);c.lineTo(.94,side*wide*.73);membrane(col(73,.42),col(87,.55));}
 if(forms.colonial)for(const side of [-1,1])for(let j=0;j<Math.min(6,forms.colonial+1);j++)ellipse(-.35+j*.13,side*.73,.065,.065,col(75,.34),col(90,.44));
 if(forms.medusoid)for(const side of [-1,1]){c.beginPath();c.moveTo(-.58,side*.57);c.quadraticCurveTo(-1.1,side*1.12,-1.5,side*(.9+tail*.2));c.strokeStyle=col(83,.40);c.lineWidth=.04;c.stroke();}
 for(let j=0;j<Math.min(9,st.count||1);j++)ellipse(-.48+(j%3)*.24,(Math.floor(j/3)-1)*.18,.046,.046,col(86,.25+flash*.4));
 c.restore();
}
// Parallel vocal formants are applied to a harmonic-rich glottal source.
// Parameters can move during a held note, without changing its musical pitch.
export function playVoxVoice(m,entry,midi,component,shape,at,output){
 if(!m.ctx||m.muted)return;const c=m.ctx,t=at??c.currentTime+.004,mod=componentTimbre(component),v=shape?.formants?shape:voxShape(0,0),freq=440*2**((midi-69)/12),
 duration=Math.max(.075,Math.min(.65,(entry.period||.5)*.84*mod.tail)),out=output||m.weaponInstrumentBus||m.weaponOut;
 const o=c.createOscillator(),g=c.createGain(),mix=c.createGain(),glottal=c.createBiquadFilter();o.type="sawtooth";o.frequency.value=freq;glottal.type="lowpass";glottal.frequency.value=3200*mod.brightness;o.connect(glottal);const voices=[o],filters=[];
 if(mod.chorus>.02){const twin=c.createOscillator(),level=c.createGain();twin.type="sawtooth";twin.frequency.value=freq*2**(9/1200);level.gain.value=mod.chorus*.25;twin.connect(level);level.connect(glottal);voices.push(twin);}
 for(let i=0;i<3;i++){const f=c.createBiquadFilter(),level=c.createGain();f.type="bandpass";f.frequency.value=v.formants[i]*mod.brightness;f.Q.value=[4.5,7,9][i];level.gain.value=[1,.65,.35][i];glottal.connect(f);f.connect(level);level.connect(mix);filters.push(f);}
 if(mod.drive>0&&c.createWaveShaper){const sh=c.createWaveShaper(),k=1+mod.drive*3;sh.curve=Float32Array.from({length:129},(_,i)=>Math.tanh(k*(i/64-1))/Math.tanh(k));mix.connect(sh);sh.connect(g);}else mix.connect(g);
 g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.65,t+.018);g.gain.exponentialRampToValueAtTime(.001,t+duration);g.connect(out);
 for(const voice of voices){voice.start(t);voice.stop(t+duration+.025);}
 const live={filters,brightness:mod.brightness,end:t+duration+.025};if(!output){m.voxVoices=(m.voxVoices||[]).filter(v=>v.end>c.currentTime);m.voxVoices.push(live);}
 return ()=>{for(const voice of voices)try{voice.stop(c.currentTime);}catch{}live.end=c.currentTime;};
}
export function retargetVoxVoice(m,shape){if(!m.ctx||!shape?.formants)return;const now=m.ctx.currentTime;m.voxVoices=(m.voxVoices||[]).filter(v=>v.end>now);for(const v of m.voxVoices)for(let i=0;i<3;i++)v.filters[i].frequency.setTargetAtTime(shape.formants[i]*v.brightness,now,.025);}

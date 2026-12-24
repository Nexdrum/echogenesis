import { menuScore, scheduleMenuMusic } from "./menu-music.js";
import { compositeWave, playComposite } from "./audio-waves.js";
// Chamber score: independent voices over the original sixteenth-note transport.
const MA=[0,2,4,5,7,9,11],MI=[0,2,3,5,7,8,10],HM=[0,2,3,5,7,8,11],DO=[0,2,3,5,7,9,10],LY=[0,2,4,6,7,9,11];
const make=(name,root,bpm,scale,pad,style,lead,counter,bass,orch)=>({name,root,bpm,scale,pad,style,sub:style+' · '+bpm+' BPM',lead,counter,bass,orch,brightness:.66});
const N=null;
export const NEO_SCORES=[
 make('Sunlit Shallows',48,90,MA,[[0,4,7],[5,9,12],[9,12,16],[7,11,14]],'Prelude of Light',[0,N,2,N,4,N,2,N,1,N,3,N,2,N,0,N],[N,N,N,2,N,N,N,1,N,N,N,0,N,N,N,2],[0,8],0),
 make('Twilight Drift',45,98,HM,[[0,3,7],[5,8,12],[8,12,15],[7,11,14]],'Invention in Shadow',[0,N,1,2,N,4,N,3,2,N,1,0,N,2,N,4],[N,4,N,N,3,N,2,N,N,1,N,N,2,N,3,N],[0,6,12],1),
 make('Midnight Bloom',50,106,DO,[[0,3,7],[3,7,10],[5,9,12],[7,10,14]],'Sarabande of Tides',[0,N,N,2,4,N,N,3,1,N,N,2,4,N,5,N],[N,N,4,N,N,3,N,N,2,N,1,N,N,0,N,2],[0,4,10],2),
 make('The Abyss',43,112,HM,[[0,3,7],[8,12,15],[2,5,8],[7,11,14]],'Fugue of the Abyss',[0,1,2,N,4,N,3,2,1,N,0,N,2,4,N,3],[N,N,N,N,0,1,2,N,4,N,3,2,1,N,0,N],[0,4,8,12],3),
 make('Core Chorus',48,120,LY,[[0,4,7],[2,6,9],[9,12,16],[7,11,14]],'Luminous Concerto',[0,2,4,N,6,4,2,N,1,3,5,N,4,2,1,N],[N,4,N,3,N,2,N,1,N,0,N,1,N,2,N,3],[0,6,8,14],4),
 make('Ember Vents',42,128,HM,[[0,3,7],[5,8,12],[2,5,8],[7,11,14]],'Toccata of Embers',[0,4,2,4,1,4,3,4,2,5,3,5,1,4,2,6],[N,N,4,N,3,N,2,N,N,N,1,N,2,N,4,N],[0,4,7,8,12,15],5),
 make('Crystal Hush',50,134,MA,[[0,4,7],[4,7,11],[9,12,16],[5,9,12]],'Glass Counterpoint',[0,N,4,2,N,5,3,N,1,4,N,2,5,N,3,6],[4,N,2,N,1,3,N,4,N,2,N,1,3,N,2,N],[0,3,8,11],6),
 make('The Maw Beyond',40,140,HM,[[0,3,7],[2,5,8],[5,8,12],[7,11,14]],'Final Requiem',[0,2,4,6,5,4,2,1,0,3,5,4,2,1,6,4],[N,4,3,N,2,1,N,0,N,3,2,N,1,0,N,2],[0,4,6,8,12,14],7)
];
export const NEO_MENU=menuScore(make('Echogenesis',48,100,MA,[[0,4,7],[9,12,16],[5,9,12],[7,11,14]],'Overture',[0,N,2,4,N,2,N,1,0,N,3,5,N,4,N,2],[N,4,N,N,3,N,2,N,N,1,N,N,2,N,3,N],[0,8],1),"neoclassical");
export const NEO_LAB=[
 make('The Labyrinth',45,144,HM,[[0,3,7],[2,5,8],[8,12,15],[7,11,14]],'Catacomb Canon',[0,2,1,N,4,2,3,N,1,0,2,N,5,4,6,N],[N,N,0,2,1,N,4,2,3,N,1,0,2,N,5,4],[0,4,8,12],5),
 make('The Labyrinth',45,144,DO,[[0,3,7],[5,9,12],[3,7,10],[7,10,14]],'Chamber of Mirrors',[0,4,2,N,5,3,1,N,6,4,2,N,3,1,0,N],[6,N,2,4,N,1,3,N,0,2,N,4,3,N,5,6],[0,6,8,14],6),
 make('The Labyrinth',45,144,HM,[[0,3,7],[5,8,12],[2,5,8],[7,11,14]],'The Last Cadence',[0,2,4,6,5,3,1,2,0,4,2,5,3,1,6,4],[N,4,N,3,2,N,1,N,0,N,3,2,N,1,N,4],[0,4,7,8,12,15],7)
];
const hz=m=>440*2**((m-69)/12);
const env=(p,t,v,d,a=.005)=>{p.setValueAtTime(.0001,t);p.linearRampToValueAtTime(Math.max(.0002,v),t+Math.min(a,d*.28));p.exponentialRampToValueAtTime(.0001,t+d);};
// Each bank has its own partial spectrum, decay, and articulation.
const shapes={harpsichord:{p:[[1,1],[2,.52],[3,.29],[5,.15]],a:.003,cut:5600,pluck:true},harp:{p:[[1,1],[2,.30],[3,.13],[4,.07]],a:.005,cut:3900,pluck:true},cello:{p:[[1,.70],[2,.40],[3,.26],[4,.15]],a:.075,cut:1900},violin:{p:[[1,.68],[2,.36],[3,.32],[5,.18]],a:.045,cut:4200},organ:{p:[[1,.72],[2,.36],[3,.19],[4,.12]],a:.024,cut:3800},woodwind:{p:[[1,1],[2,.09],[3,.30]],a:.037,cut:2500},horn:{p:[[1,.78],[2,.45],[3,.28],[4,.12]],a:.035,cut:3000},bass:{p:[[1,1],[2,.22]],a:.028,cut:850}};
export function neoVoice(m,t,midi,duration,peak,kind='harpsichord',out=m.musicBus){
 const c=m.ctx;if(!out||!c?.createOscillator||!Number.isFinite(midi))return;
 const sh=shapes[kind]||shapes.harpsichord,d=Math.max(.065,Math.min(3.5,duration)),f=hz(midi),amp=c.createGain(),tone=c.createBiquadFilter(),voices=[];
 tone.type='lowpass';tone.frequency.value=sh.cut;tone.Q.value=.7;tone.connect(amp);amp.connect(out);env(amp.gain,t,peak*.65,d,sh.a);
 const parts=sh.p.map(([r,w])=>["sine",r,w]),glide=kind==="cello"||kind==="violin"?[.998,Math.min(.06,d*.3)]:null;
 const groups=sh.pluck?[parts.slice(0,1),parts.slice(1)]:[parts];
 if(groups.every((g,i)=>compositeWave(m,"neo:"+kind+":"+i,g))){
  for(const [i,g] of groups.entries()){const contour=i?p=>env(p,t,1,d/2.1,.003):null;const o=playComposite(m,"neo:"+kind+":"+i,g,t,f,d+.02,tone,contour,glide);if(o)voices.push(o);}
 }else for(const [i,[ratio,weight]] of sh.p.entries()){
  const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f*ratio;
  if(sh.pluck&&i>0)env(g.gain,t,weight,d/(1+i*.55),.003);else g.gain.value=weight;
  if(kind==='cello'||kind==='violin'){o.frequency.setValueAtTime(f*ratio*.998,t);o.frequency.linearRampToValueAtTime(f*ratio,t+Math.min(.06,d*.3));}
  o.connect(g);g.connect(tone);o.start(t);o.stop(t+d+.02);voices.push(o);
 }
 return ()=>{for(const o of voices)try{o.stop(c.currentTime);}catch{}};
}
export function neoDrum(m,t,kind,level,out=m.drumBus){
 const c=m.ctx;if(!out||!c?.createOscillator)return;
 const d=kind==='timpani'?.30:kind==='side'?.14:kind==='cymbal'?.24:.08,voices=[],bank=m.neoNoise||(m.neoNoise=new Map());let buf=bank.get(kind);
 if(!buf&&c.createBuffer){const n=Math.max(1,Math.floor(c.sampleRate*d));buf=c.createBuffer(1,n,c.sampleRate);const a=buf.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/n,kind==='cymbal'?1.2:3);bank.set(kind,buf);}
 if(buf){const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=buf;f.type=kind==='cymbal'||kind==='tick'?'highpass':'bandpass';f.frequency.value={timpani:440,side:2200,cymbal:6100,tick:7800}[kind];f.Q.value=.85;env(g.gain,t,level*(kind==='timpani'?.22:.73),d,.003);s.connect(f);f.connect(g);g.connect(out);s.start(t);s.stop(t+d);voices.push(s);}
 for(const [a,b,w] of kind==='timpani'?[[114,58,1],[172,102,.29],[251,172,.13]]:kind==='side'?[[210,145,.35]]:[]){const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+.055);env(g.gain,t,level*w,d,.004);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.015);voices.push(o);}
 return ()=>{for(const o of voices)try{o.stop(c.currentTime);}catch{}};
}
// At structural accents land on a chord tone; moving voices use scale steps.
function note(z,chord,degree,oct,structural){const n=structural?chord[degree%chord.length]:z.scale[degree];return z.root+oct+n;}
export function scheduleNeo(m,s,t,z){
 if(z.menuArrangement)return scheduleMenuMusic(m,s,t,z,neoVoice,neoDrum);
 const i=s%16,bar=Math.floor(s/16),beat=60/z.bpm,step=beat/4,chord=z.pad[Math.floor(s/32)%z.pad.length],boss=!!m.bossActive,heavy=boss||z.orch>=5,out=m.themeModBus||m.musicBus;
 if(!m.polyrhythmMode){if(i%4===0)neoDrum(m,t,'timpani',(i===0?.17:.11)*(boss?1.45:1));if(i===4||i===12||heavy&&i===15)neoDrum(m,t,'side',i===15?.075:.15);}
 // The unchanged Polyrhythm player supplies kick and snare equivalents.
 if(i===0||i%4===2)neoDrum(m,t,'cymbal',i===0?.065:.035);else if(heavy&&i%2===1)neoDrum(m,t,'tick',.023);
 if(z.bass.includes(i)){const b=i===0?chord[0]:i===8?chord[2]:chord[(Math.floor(i/3)+bar)%chord.length];neoVoice(m,t,z.root-12+b,step*(heavy?2.1:3.7),.19,'bass',out);}
 const a=z.lead[i],b=z.counter[i],main=z.orch===0?'harp':z.orch===2?'woodwind':z.orch===6?'violin':'harpsichord';
 if(a!==null)neoVoice(m,t,note(z,chord,a,24,i%4===0),step*(main==='woodwind'||main==='violin'?1.75:.94),heavy?.113:.10,main,out);
 if(b!==null)neoVoice(m,t,note(z,chord,b,12,i%4===0),step*1.5,.083,z.orch>=4?'violin':'woodwind',out);
 if(i===0||i===8){const n=chord[(bar+(i===8?1:0))%chord.length];neoVoice(m,t,z.root+n,beat*1.8,.09,'cello',out);}
 if(s%32===0){for(const n of chord.slice(0,3))neoVoice(m,t,z.root+n,beat*3.4,z.orch>=5?.044:.036,z.orch>=3?'organ':'cello',out);}
 if(boss&&[0,6,10,14].includes(i))neoVoice(m,t,z.root+12+chord[i===0?0:2],step*1.85,.145,'horn',out);
}
export const NEO_WEAPONS={scythe:'harpsichord',needle:'woodwind',arc:'violin',acid:'cello',lance:'horn',rail:'organ',whip:'violin',broodshot:'harp',crown:'horn',mortar:'bass',prism:'harp',gravity:'bass',chorusfan:'organ',cryospike:'harpsichord',echobud:'woodwind'};

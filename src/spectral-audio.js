import { menuScore, scheduleMenuMusic } from "./menu-music.js";
import { compositeWave, playComposite } from "./audio-waves.js";
// Spectral: tuned resonators, sparse attacks and overlapping harmonic tails.
// The shared 12-TET note grid remains intact; partials inside each voice use real ratios.
const HP=[0,2,4,6,7,8,10],LY=[0,2,4,6,7,9,11],MP=[0,2,4,7,9],DP=[0,2,3,5,7,9,10],WT=[0,2,4,6,8,10],N=null;
const make=(name,root,bpm,scale,pad,style,lead,echo,bass,layer)=>({name,root,bpm,scale,pad,style,sub:style+' · '+bpm+' BPM',lead,echo,bass,layer,brightness:.72});
export const SPEC_SCORES=[
 make('Sunlit Shallows',48,84,MP,[[0,4,7],[2,7,9],[4,7,12],[0,7,14]],'First Harmonic',[0,N,N,N,2,N,N,4,N,N,3,N,N,1,N,N],[N,N,3,N,N,N,N,N,N,2,N,N,N,N,4,N],[0,8],0),
 make('Twilight Drift',45,92,HP,[[0,4,7,10],[2,6,10],[4,8,14],[0,7,14]],'Sympathetic Light',[0,N,2,N,N,4,N,N,6,N,N,3,N,N,1,N],[N,N,N,4,N,N,2,N,N,N,N,5,N,3,N,N],[0,6,12],1),
 make('Midnight Bloom',43,100,LY,[[0,4,7,11],[2,6,9],[7,11,14],[0,6,11]],'Glass Tide',[0,N,3,N,4,N,1,N,2,N,5,N,4,N,6,N],[N,4,N,N,N,2,N,3,N,1,N,N,N,4,N,2],[0,8],2),
 make('The Abyss',40,108,DP,[[0,3,7,10],[5,9,12],[3,7,10],[7,10,14]],'Interference',[0,N,N,4,N,N,2,N,N,5,N,N,1,N,6,N],[N,3,N,N,5,N,N,2,N,N,4,N,N,1,N,3],[0,6,10],3),
 make('Core Chorus',48,116,HP,[[0,4,7,10],[2,6,10],[6,10,14],[4,8,12]],'Limit Seven',[0,2,N,4,N,6,3,N,1,N,5,N,2,N,4,0],[N,N,4,N,1,N,N,5,N,2,N,6,N,3,N,N],[0,4,8,12],4),
 make('Ember Vents',42,124,WT,[[0,4,8],[2,6,10],[4,8,12],[6,10,14]],'Fractured Spectrum',[0,N,3,2,N,4,N,5,1,N,3,N,4,2,N,5],[N,4,N,N,2,N,5,N,N,3,N,1,N,N,4,N],[0,3,8,11],5),
 make('Crystal Hush',50,132,LY,[[0,4,7,11],[6,9,12],[2,6,9],[7,11,14]],'Prismatic Lattice',[0,4,N,3,1,N,5,2,N,6,4,N,3,2,N,5],[N,N,2,N,4,N,N,1,N,3,N,5,N,N,2,N],[0,6,8,14],6),
 make('The Maw Beyond',40,140,HP,[[0,4,7,10],[6,10,14],[2,6,8],[4,8,12]],'The Resonant Singularity',[0,4,2,N,6,3,N,5,1,4,N,2,6,3,5,N],[N,2,N,5,N,4,1,N,N,3,6,N,2,N,4,1],[0,4,7,8,12,15],7)
];
export const SPEC_MENU=menuScore(make('Echogenesis',48,96,HP,[[0,4,7,10],[2,6,10],[4,8,12],[0,7,14]],'Spectrum of Life',[0,N,2,N,N,4,N,3,N,N,6,N,1,N,4,N],[N,4,N,N,2,N,N,N,3,N,N,5,N,N,N,2],[0,8],2),"spectral");
export const SPEC_LAB=[
 make('The Labyrinth',41,144,HP,[[0,4,7,10],[2,6,10],[6,10,14],[4,8,12]],'Cymatic Vault',[0,N,3,4,N,6,N,2,1,N,5,N,3,2,N,4],[N,4,N,N,2,N,5,N,N,3,N,1,N,N,6,N],[0,6,8,14],5),
 make('The Labyrinth',41,144,WT,[[0,4,8],[4,8,12],[2,6,10],[6,10,14]],'Inharmonic Refraction',[0,2,N,4,N,3,5,N,1,N,4,2,N,5,3,N],[N,4,2,N,5,N,N,1,N,3,N,4,2,N,1,N],[0,3,8,11],6),
 make('The Labyrinth',41,144,LY,[[0,4,7,11],[6,9,12],[2,6,9],[7,11,14]],'Infinite Resonance',[0,4,2,6,N,5,3,N,1,4,6,2,N,3,5,N],[N,2,4,N,3,N,1,5,N,2,N,4,6,N,3,1],[0,4,7,8,12,15],7)
];
const hz=m=>440*2**((m-69)/12);
const env=(p,t,v,d,a=.005)=>{p.setValueAtTime(.0001,t);p.linearRampToValueAtTime(Math.max(.0002,v),t+Math.min(a,d*.28));p.exponentialRampToValueAtTime(.0001,t+d);};
// True harmonic ratios for harmonic resonators; intentionally inharmonic modes for struck solids.
const shapes={clear:{p:[[1,.85],[2,.16],[3,.06]],a:.085,cut:3600},bowl:{p:[[1,.72],[2.01,.33],[2.76,.18],[5.13,.08]],a:.014,cut:5500,tail:true},glass:{p:[[1,.78],[2,.22],[3.006,.12],[4.004,.07]],a:.105,cut:6800},stone:{p:[[1,.82],[2.39,.20],[3.91,.12],[5.43,.06]],a:.003,cut:5100,tail:true},bowmetal:{p:[[1,.65],[2.01,.24],[3.02,.15],[4.87,.12]],a:.085,cut:5600},overtone:{p:[[1,.55],[2,.34],[3,.24],[5,.16],[7,.09]],a:.06,cut:4900},chime:{p:[[1,.70],[2.01,.31],[3.98,.15],[5.42,.08]],a:.003,cut:7500,tail:true},horn:{p:[[1,.72],[2,.36],[3,.26],[5,.13]],a:.028,cut:3500},bass:{p:[[1,1],[2,.21]],a:.026,cut:900}};
export function specVoice(m,t,midi,duration,peak,kind='bowl',out=m.musicBus){
 const c=m.ctx;if(!out||!c?.createOscillator||!Number.isFinite(midi)||!(peak>0))return;
 const sh=shapes[kind]||shapes.bowl,d=Math.max(.065,Math.min(3.5,duration)),f=hz(midi),amp=c.createGain(),tone=c.createBiquadFilter(),voices=[];
 tone.type='lowpass';tone.frequency.value=Math.min(sh.cut,c.sampleRate*.45);tone.Q.value=.65;tone.connect(amp);amp.connect(out);env(amp.gain,t,peak*.62,d,sh.a);
 const parts=sh.p.map(([r,w])=>["sine",r,w]).filter(([,r])=>f*r<c.sampleRate*.45);
 const groups=(sh.tail?[parts.slice(0,1),parts.slice(1)]:[parts]).filter(g=>g.length);
 // Frequency-dependent Nyquist truncation is reflected in the cache key.
 const key=(i,g)=>"spec:"+kind+":"+i+":"+g.map(p=>p[1]).join(",");
 if(groups.length&&groups.every((g,i)=>compositeWave(m,key(i,g),g))){
  for(const [i,g] of groups.entries()){const contour=i&&sh.tail?p=>env(p,t,1,d/1.88,.004):null;const o=playComposite(m,key(i,g),g,t,f,d+.02,tone,contour);if(o)voices.push(o);}
 }else for(const [i,[ratio,weight]] of sh.p.entries()){
  if(f*ratio>=c.sampleRate*.45)continue;
  const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f*ratio;
  if(sh.tail&&i>0)env(g.gain,t,weight,d/(1+i*.44),.004);else g.gain.value=weight;
  o.connect(g);g.connect(tone);o.start(t);o.stop(t+d+.02);voices.push(o);
 }
 return ()=>{for(const o of voices)try{o.stop(c.currentTime);}catch{}};
}
export function specDrum(m,t,kind,level,out=m.drumBus){
 const c=m.ctx;if(!out||!c?.createOscillator||!(level>0))return;
 const d=kind==='pulse'?.24:kind==='crack'?.12:kind==='cymbal'?.26:.075,voices=[],bank=m.specNoise||(m.specNoise=new Map()),key=kind+':'+c.sampleRate;let buf=bank.get(key);
 if(!buf&&c.createBuffer){const n=Math.max(1,Math.floor(c.sampleRate*d));buf=c.createBuffer(1,n,c.sampleRate);const a=buf.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/n,kind==='cymbal'?1.2:3.1);bank.set(key,buf);}
 if(buf){const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=buf;f.type=kind==='cymbal'||kind==='tick'?'highpass':'bandpass';f.frequency.value=Math.min(c.sampleRate*.44,{pulse:350,crack:2450,cymbal:6200,tick:7200}[kind]);f.Q.value=kind==='crack'?2:.8;env(g.gain,t,level*(kind==='pulse'?.12:.55),d,.003);s.connect(f);f.connect(g);g.connect(out);s.start(t);s.stop(t+d);voices.push(s);}
 for(const [a,b,w] of kind==='pulse'?[[98,43,1],[196,86,.24]]:kind==='crack'?[[380,275,.24],[741,612,.13]]:[]){const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+.045);env(g.gain,t,level*w,d,.003);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.015);voices.push(o);}
 return ()=>{for(const o of voices)try{o.stop(c.currentTime);}catch{}};
}
const note=(z,chord,degree,oct,accent)=>z.root+oct+(accent?chord[degree%chord.length]:z.scale[degree]);
export function scheduleSpec(m,s,t,z){
 if(z.menuArrangement)return scheduleMenuMusic(m,s,t,z,specVoice,specDrum);
 const i=s%16,bar=Math.floor(s/16),beat=60/z.bpm,step=beat/4,chord=z.pad[Math.floor(s/32)%z.pad.length],boss=!!m.bossActive,heavy=boss||z.layer>=5,out=m.themeModBus||m.musicBus;
 if(!m.polyrhythmMode){if(i%4===0)specDrum(m,t,'pulse',(i===0?.18:.12)*(boss?1.45:1));if(i===4||i===12||heavy&&i===15)specDrum(m,t,'crack',i===15?.06:.12);}
 if(i===0||i%4===2)specDrum(m,t,'cymbal',i===0?.057:.032);else if(heavy&&i%2===1)specDrum(m,t,'tick',.021);
 if(z.bass.includes(i)){const b=i===0?chord[0]:chord[(Math.floor(i/4)+bar)%chord.length];specVoice(m,t,z.root-12+b,step*(heavy?2.2:4),.21,'bass',out);}
 const a=z.lead[i],b=z.echo[i],main=['bowl','stone','glass','bowmetal','overtone','stone','chime','bowmetal'][z.layer];
 if(a!==null)specVoice(m,t,note(z,chord,a,24,i%4===0),step*(heavy?2.4:4.2),.103,main,out);
 if(b!==null)specVoice(m,t,note(z,chord,b,12,i%4===0),step*(heavy?2.7:4.8),.075,z.layer%2?'bowl':'glass',out);
 if(i===0||i===8){const n=chord[(bar+(i===8?1:0))%chord.length];specVoice(m,t,z.root+n,beat*1.75,.082,'overtone',out);}
 if(s%32===0){for(const n of chord.slice(0,4))specVoice(m,t,z.root+n,beat*4.4,.037,z.layer>=4?'bowmetal':'glass',out);}
 if(boss&&[0,6,10,14].includes(i))specVoice(m,t,z.root+12+chord[i===0?0:chord.length-1],step*2,.125,'horn',out);
}
export const SPEC_WEAPONS={scythe:'stone',needle:'chime',arc:'glass',acid:'bowmetal',lance:'horn',rail:'overtone',whip:'bowmetal',broodshot:'bowl',crown:'horn',mortar:'bass',prism:'glass',gravity:'bass',chorusfan:'overtone',cryospike:'chime',echobud:'bowl'};

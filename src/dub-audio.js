import { menuScore, scheduleMenuMusic } from "./menu-music.js";
import { compositeWave, playComposite } from "./audio-waves.js";
// Dub: bass and dry percussion stay outside the modulated echo bus.
const MA=[0,2,4,5,7,9,11],MI=[0,2,3,5,7,8,10],DO=[0,2,3,5,7,9,10],MX=[0,2,4,5,7,9,10],PH=[0,1,3,5,7,8,10],HM=[0,2,3,5,7,8,11];
const make=(name,root,bpm,scale,pad,style,bass,stabs,lead,drums,layer)=>({name,root,bpm,scale,pad,style,sub:style+' · '+bpm+' BPM',bass:bass.split(' ').map(v=>v==='-'?null:+v),stabs,lead:lead.split(' ').map(v=>v==='-'?null:+v),drums,layer,brightness:.57});
export const DUB_SCORES=[
 make('Sunlit Shallows',43,86,MX,[[0,4,7],[5,9,12],[0,4,7],[10,14,17]],'Surface Drift','0 - - 4 - - 0 - 2 - - - 0 - 4 -',[2,6,10,14],'- - 4 - - - - - - 5 - - - - - -','one',0),
 make('Twilight Drift',45,92,DO,[[0,3,7],[5,9,12],[3,7,10],[7,10,14]],'Bubble Current','0 - - 4 - 2 - - 0 - 5 - - - 2 -',[2,6,10,14],'- - - 2 - - - 4 - - - - - 5 - -','one',1),
 make('Midnight Bloom',40,100,MI,[[0,3,7],[8,12,15],[3,7,10],[7,10,14]],'Midnight Sound System','0 - 4 - - - 3 - 0 - - 5 - 4 - -',[2,6,10,15],'0 - - - - - 4 - - - - 3 - - - -','rock',2),
 make('The Abyss',42,108,PH,[[0,3,7],[1,5,8],[8,12,15],[7,10,13]],'Pressure Chamber','0 - - 1 - 4 - - 0 - - 5 - - 1 -',[2,7,10],'- - - 1 - - 4 - - - - - - 2 - -','half',3),
 make('Core Chorus',43,116,DO,[[0,3,7,10],[5,9,12],[3,7,10],[7,10,14]],'Echo Colony','0 - 4 - - 2 - 5 0 - - 4 - - 6 -',[2,6,10,14],'- - 4 - - 5 - - 2 - - - - 3 - -','rock',4),
 make('Ember Vents',40,124,HM,[[0,3,7],[5,8,12],[8,12,15],[7,11,14]],'Thermal Dub','0 - 4 - 6 - - 4 0 - 2 - - 5 - -',[2,6,11,14],'0 - - 2 - - - 6 - - 4 - - - - -','step',5),
 make('Crystal Hush',45,130,MA,[[0,4,7,11],[9,12,16],[5,9,12],[7,11,14]],'Prismatic Delay','0 - - 4 - 5 - - 0 - 2 - - 4 - -',[2,6,10,14],'- - 6 - - 4 - - - - 2 - - 5 - -','rock',6),
 make('The Maw Beyond',41,138,PH,[[0,3,7],[1,5,8],[7,10,13],[8,12,15]],'Submerged Monolith','0 - 1 - - 4 - 5 0 - 4 - 1 - 2 -',[2,6,10,14],'0 - - 1 - - 4 - - 2 - - - 5 - -','step',7)
];
export const DUB_MENU=menuScore(make('Echogenesis',43,96,MX,[[0,4,7],[5,9,12],[10,14,17],[0,4,7]],'Tidal Transmission','0 - - 4 - - 2 - 0 - - 5 - 4 - -',[2,6,10,14],'- - 4 - - - 5 - - - - - - 2 - -','one',1),"dub");
export const DUB_LAB=[
 make('The Labyrinth',40,136,MI,[[0,3,7],[8,12,15],[7,10,14],[5,8,12]],'Sunken Relay','0 - - 4 - 2 - - 0 - 5 - - 4 - -',[2,6,10,15],'- - 4 - - - 3 - - - - - - 5 - -','half',5),
 make('The Labyrinth',40,136,DO,[[0,3,7],[5,9,12],[3,7,10],[7,10,14]],'Echo Vault','0 - 4 - - 5 - 2 0 - - 6 - 4 - -',[2,6,10,14],'0 - - 4 - - - - - 5 - - 2 - - -','rock',6),
 make('The Labyrinth',40,136,PH,[[0,3,7],[1,5,8],[8,12,15],[7,10,13]],'Last Transmission','0 - 1 - 4 - - 5 0 - 2 - - 4 - -',[2,6,11,14],'- - 1 - - 4 - - 0 - - 5 - - 2 -','step',7)
];
const hz=m=>440*2**((m-69)/12);
const env=(p,t,v,d,a=.006,hold=.25)=>{p.setValueAtTime(.0001,t);p.linearRampToValueAtTime(Math.max(.0002,v),t+Math.min(a,d*.22));p.exponentialRampToValueAtTime(Math.max(.00015,v*hold),t+d*.65);p.exponentialRampToValueAtTime(.0001,t+d);};
const profiles={bass:[['sine',1,.75],['triangle',1,.25]],organ:[['sine',1,.54],['sine',2,.23],['sine',3,.13],['sine',4,.10]],skank:[['triangle',1,.65],['sine',3,.23],['sine',5,.12]],melodica:[['triangle',1,.64],['sine',2,.18],['sine',3,.18]],pluck:[['triangle',1,.72],['sine',2,.28]],bubble:[['sine',1,.70],['sine',2,.30]],horn:[['triangle',1,.69],['sine',3,.31]]};
export function dubVoice(m,t,midi,duration,peak,kind='organ',out=m.musicBus){
 const c=m.ctx;if(!out||!c?.createOscillator||!Number.isFinite(midi)||!(peak>0))return;
 const d=Math.max(.055,Math.min(1.8,duration)),f=hz(midi),amp=c.createGain(),tone=c.createBiquadFilter(),voices=[];
 tone.type='lowpass';tone.Q.value=kind==='bubble'?2.4:.75;const cutoff=kind==='bass'?480:kind==='melodica'?2400:kind==='bubble'?1800:kind==='skank'?3400:2200;tone.frequency.setValueAtTime(cutoff,t);tone.frequency.exponentialRampToValueAtTime(kind==='bass'?170:kind==='bubble'?330:kind==='skank'?650:cutoff*.7,t+d*.92);
 tone.connect(amp);amp.connect(out);env(amp.gain,t,peak,d,kind==='melodica'?.035:kind==='bass'?.009:.004,kind==='bass'?.68:kind==='melodica'?.65:.20);
 const parts=profiles[kind]||profiles.organ,packed=playComposite(m,"dub:"+kind,parts,t,f,d+.015,tone);
 if(packed)voices.push(packed);else for(const [type,ratio,level] of profiles[kind]||profiles.organ){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f*ratio;g.gain.value=level;o.connect(g);g.connect(tone);o.start(t);o.stop(t+d+.015);voices.push(o);}
 return ()=>{for(const v of voices)try{v.stop(c.currentTime);}catch{}};
}
export function dubDrum(m,t,kind,level,out=m.drumBus){
 const c=m.ctx;if(!out||!c?.createOscillator||!(level>0))return;const d={kick:.19,snare:.16,hat:.055,cymbal:.25,shaker:.085,rim:.09}[kind]||.08,voices=[];
 const bank=m.dubNoise||(m.dubNoise=new Map()),key=kind+':'+c.sampleRate;let buf=bank.get(key);
 if(!buf&&c.createBuffer){buf=c.createBuffer(1,Math.max(1,Math.floor(c.sampleRate*d)),c.sampleRate);const a=buf.getChannelData(0);let seed=17381;for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;a[i]=seed/2147483648-1;}bank.set(key,buf);}
 if(buf){const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=buf;f.type=['hat','cymbal','shaker'].includes(kind)?'highpass':'bandpass';f.frequency.value=Math.min(c.sampleRate*.44,{kick:1100,snare:1850,hat:7200,cymbal:5500,shaker:4100,rim:2700}[kind]);f.Q.value=kind==='rim'?5:.9;env(g.gain,t,level*(kind==='kick'?.10:.65),d,.002,.12);s.connect(f);f.connect(g);g.connect(out);s.start(t);s.stop(t+d);voices.push(s);}
 if(['kick','snare','rim'].includes(kind)){const o=c.createOscillator(),g=c.createGain();o.type=kind==='rim'?'triangle':'sine';o.frequency.setValueAtTime(kind==='kick'?115:kind==='rim'?780:175,t);o.frequency.exponentialRampToValueAtTime(kind==='kick'?43:kind==='rim'?510:115,t+.045);env(g.gain,t,level*(kind==='kick'?1:.28),d,.003,.10);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.015);voices.push(o);}
 return ()=>{for(const o of voices)try{o.stop(c.currentTime);}catch{}};
}
const fit=(n,lo,hi)=>{while(n<lo)n+=12;while(n>hi)n-=12;return n;};
export function scheduleDub(m,s,t,z){
 const i=s%16,bar=Math.floor(s/16),beat=60/z.bpm,step=beat/4,ch=z.pad[Math.floor(s/32)%z.pad.length],boss=!!m.bossActive,out=m.themeModBus||m.musicBus,heavy=boss||z.layer>=5;
 // Keep delays synchronized to the actual transport tempo, including pressure changes.
 const p=m.themeModulation?.id==='dub'?m.themeModulation.parameters:null;
 if(p&&p.beat!==beat){p.beat=beat;const at=Math.max(m.ctx.currentTime,t);p.eighth.delayTime.setTargetAtTime(beat*.5,at,.08);p.dotted.delayTime.setTargetAtTime(beat*.75,at,.08);}
 if(z.menuArrangement)return scheduleMenuMusic(m,s,t,z,dubVoice,dubDrum);
 if(!m.polyrhythmMode){const kicks=z.drums==='one'?[8]:z.drums==='half'?[0,10]:z.drums==='step'?[0,4,8,12]:[0,8,11];if(kicks.includes(i)||boss&&i===14)dubDrum(m,t,'kick',i%4===0?.29:.16);if((z.drums==='one'||z.drums==='half'?[8]:[4,12]).includes(i))dubDrum(m,t,'snare',.21);if(heavy&&[7,15].includes(i))dubDrum(m,t,'rim',.095);}
 if(i===0)dubDrum(m,t,'cymbal',.054);else if(i%2===0)dubDrum(m,t,'hat',i%4===2?.058:.028);else if(z.layer>=2&&i%4===3)dubDrum(m,t,'shaker',.038);
 const b=z.bass[i];if(b!==null){const n=i===0?ch[0]:b===0?ch[0]:z.scale[b],next=z.bass.slice(i+1).findIndex(v=>v!==null),length=next<0?16-i:next+1;dubVoice(m,t,fit(z.root-12+n,29,43),step*Math.max(.8,length*.88),.30,'bass',m.musicBus);}
 // Drop out the stabs periodically so the echo becomes the arrangement.
 const dropout=!boss&&bar%4===3&&i>=8;
 if(!dropout&&z.stabs.includes(i))for(const n of ch.slice(0,3))dubVoice(m,t,z.root+12+n,step*.78,.064,'skank',out);
 if(!dropout&&z.layer>=1&&[3,7,11,15].includes(i))dubVoice(m,t,z.root+12+ch[(Math.floor(i/4)+bar)%ch.length],step*.56,.062,'organ',out);
 const a=z.lead[i];if(a!==null&&(!dropout||i===13))dubVoice(m,t,z.root+24+(i%4===0?ch[a%ch.length]:z.scale[a]),step*(z.layer<3?2.3:1.5),.106,'melodica',out);
 if(boss&&[0,6,10,14].includes(i))dubVoice(m,t,z.root+ch[(i/2|0)%ch.length],step*1.9,.12,'horn',out);
}
export const DUB_WEAPONS={scythe:'skank',needle:'pluck',arc:'bubble',acid:'organ',lance:'horn',rail:'melodica',whip:'bubble',broodshot:'pluck',crown:'organ',mortar:'bass',prism:'melodica',gravity:'bass',chorusfan:'skank',cryospike:'bubble',echobud:'organ'};

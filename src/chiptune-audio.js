import { menuScore, scheduleMenuMusic } from "./menu-music.js";
// Progressive cartridge-style synth score. No changes to shared transport.
const MA=[0,2,4,5,7,9,11],MI=[0,2,3,5,7,8,10],DO=[0,2,3,5,7,9,10],LY=[0,2,4,6,7,9,11],PH=[0,1,3,5,7,8,10],HM=[0,2,3,5,7,8,11],WT=[0,2,4,6,8,10];
const make=(name,root,bpm,scale,pad,style,lead,echo,bass,layer)=>({name,root,bpm,scale,pad,style,sub:style+' · '+bpm+' BPM',lead:lead.split(' ').map(x=>x==='-'?null:+x),echo:echo.split(' ').map(x=>x==='-'?null:+x),bass,layer,brightness:.83});
export const CHIP_SCORES=[
 make('Sunlit Shallows',48,96,MA,[[0,4,7],[5,9,12],[9,12,16],[7,11,14]],'Boot Sequence','0 - 2 - 4 - 5 4 - 2 - 1 2 - 4 -','- 4 - - - 2 - - 0 - - 4 - - - 3',[0,4,8,12],0),
 make('Twilight Drift',45,106,DO,[[0,3,7,10],[5,9,12],[3,7,10],[7,10,14]],'Bitstream Drift','0 2 - 4 - 3 2 - 5 - 4 2 - 1 - 3','- - 3 - 5 - - 2 - 4 - - 1 - 4 -',[0,3,6,8,11,14],1),
 make('Midnight Bloom',43,116,LY,[[0,4,7,11],[2,6,9],[7,11,14],[6,9,12]],'Pixel Aurora','0 - 3 4 6 - 4 2 1 - 3 5 4 - 2 6','- 4 - 2 - 6 - 3 - 5 - 1 - 4 - 2',[0,4,7,8,12,15],2),
 make('The Abyss',40,124,PH,[[0,3,7],[1,5,8],[8,12,15],[7,10,13]],'Glitch Cavern','0 1 - 4 2 - 1 0 - 5 3 - 2 1 4 -','- 3 5 - - 2 - 4 1 - 6 - 3 - - 2',[0,3,6,8,10,13],3),
 make('Core Chorus',48,132,MI,[[0,3,7],[8,12,15],[3,7,10],[10,14,17]],'Cartridge Concerto','0 2 4 - 6 5 4 2 1 - 3 4 5 2 6 4','- 4 - 2 3 - 5 - - 2 - 6 4 - 1 -',[0,2,5,8,10,14],4),
 make('Ember Vents',42,140,HM,[[0,3,7],[5,8,12],[7,11,14],[8,12,15]],'Overclock','0 1 2 4 - 6 4 2 0 3 5 - 6 4 1 2','- 3 - 5 2 - 4 - 6 - 3 - 2 5 - 4',[0,3,6,9,12,14],5),
 make('Crystal Hush',50,146,WT,[[0,4,8],[2,6,10],[4,8,12],[6,10,14]],'Prism Circuit','0 2 4 1 - 3 5 2 4 1 3 - 5 2 0 4','- 5 3 - 2 4 - 1 - 3 5 - 0 4 - 2',[0,4,7,10,13],6),
 make('The Maw Beyond',40,154,HM,[[0,3,7],[8,12,15],[5,8,12],[7,11,14]],'Final Frame','0 2 4 6 5 3 1 4 0 3 5 2 6 4 2 1','- 4 2 - 6 1 - 3 5 - 2 4 - 1 6 -',[0,2,4,7,8,10,12,15],7)
];
export const CHIP_MENU=menuScore(make('Echogenesis',48,112,MA,[[0,4,7],[9,12,16],[5,9,12],[7,11,14]],'Insert DNA','0 - 2 4 - 3 2 - 5 - 4 2 - 1 3 -','- 4 - - 2 - - 5 - - 3 - - 4 - 1',[0,4,8,12],2),"chiptune");
export const CHIP_LAB=[
 make('The Labyrinth',41,150,DO,[[0,3,7],[5,9,12],[7,10,14],[3,7,10]],'Hidden Cartridge','0 2 - 4 5 - 3 2 - 6 4 - 3 1 5 -','- 4 2 - - 3 - 5 1 - 3 - 6 - - 2',[0,3,6,8,11,14],5),
 make('The Labyrinth',41,150,WT,[[0,4,8],[4,8,12],[2,6,10],[6,10,14]],'Memory Corruption','0 1 4 2 - 5 3 1 4 - 2 5 3 0 4 1','- 3 - 5 1 - 4 - 2 5 - 3 - 4 1 -',[0,3,7,10,12,15],6),
 make('The Labyrinth',41,150,HM,[[0,3,7],[5,8,12],[8,12,15],[7,11,14]],'Last Continue','0 2 4 6 3 5 2 1 4 6 2 0 5 3 1 4','- 4 2 - 6 - 3 5 - 1 4 - 2 6 - 3',[0,2,4,7,8,10,12,15],7)
];
const hz=m=>440*2**((m-69)/12);
const env=(p,t,v,d,a=.004)=>{p.setValueAtTime(.0001,t);p.linearRampToValueAtTime(Math.max(.0002,v),t+Math.min(a,d*.25));p.exponentialRampToValueAtTime(.0001,t+d);};
// Band-limited Fourier pulse waves, cached per context and note register.
export function chipPulse(m,o,f,duty=m.themeModulation?.parameters?.duty??.5){
 const c=m.ctx;if(!c?.createPeriodicWave||!o.setPeriodicWave){o.type='square';return;}
 const q=Math.round(Math.max(.125,Math.min(.5,duty))*16)/16,n=Math.max(1,Math.min(48,Math.floor(c.sampleRate*.44/f))),key=q+':'+n,cache=m.chipWaves||(m.chipWaves=new Map());
 if(!cache.has(key)){const re=new Float32Array(n+1),im=new Float32Array(n+1);for(let k=1;k<=n;k++)re[k]=2*Math.sin(Math.PI*k*q)/(Math.PI*k);cache.set(key,c.createPeriodicWave(re,im));}o.setPeriodicWave(cache.get(key));
}
export function chipVoice(m,t,midi,duration,peak,kind='pulse',out=m.musicBus){
 const c=m.ctx;if(!out||!c?.createOscillator||!Number.isFinite(midi)||!(peak>0))return;
 const d=Math.max(.045,Math.min(1.8,duration)),f=hz(midi),o=c.createOscillator(),amp=c.createGain(),tone=c.createBiquadFilter(),voices=[o];
 if(kind==='pulse'||kind==='arp'||kind==='blip')chipPulse(m,o,f,kind==='blip'?.125:undefined);else o.type=kind==='fm'?'sine':'triangle';o.frequency.value=f;
 if(kind==='fm'){const mod=c.createOscillator(),g=c.createGain(),index=m.themeModulation?.parameters?.fmIndex??1.2;mod.type='sine';mod.frequency.value=f*2;g.gain.setValueAtTime(Math.min(f*index,c.sampleRate*.12),t);g.gain.exponentialRampToValueAtTime(Math.max(.001,f*.025),t+d*.87);mod.connect(g);g.connect(o.frequency);mod.start(t);mod.stop(t+d+.015);voices.push(mod);}
 tone.type='lowpass';tone.frequency.value=Math.min(c.sampleRate*.44,kind==='bass'?1900:kind==='fm'?9500:6500);tone.Q.value=.7;o.connect(tone);tone.connect(amp);amp.connect(out);env(amp.gain,t,peak,d,kind==='bass'?.006:.003);o.start(t);o.stop(t+d+.015);
 return ()=>{for(const v of voices)try{v.stop(c.currentTime);}catch{}};
}
export function chipDrum(m,t,kind,level,out=m.drumBus){
 const c=m.ctx;if(!out||!c?.createOscillator||!(level>0))return;
 const d=kind==='kick'?.17:kind==='snare'?.13:kind==='cymbal'?.20:.045,voices=[],bank=m.chipNoise||(m.chipNoise=new Map()),key=kind+':'+c.sampleRate;let buf=bank.get(key);
 if(!buf&&c.createBuffer){const n=Math.max(1,Math.floor(c.sampleRate*d));buf=c.createBuffer(1,n,c.sampleRate);const a=buf.getChannelData(0);let lfsr=0x7fff,v=1;const stride=kind==='cymbal'?2:kind==='hat'?3:5;for(let i=0;i<n;i++){if(i%stride===0){const bit=(lfsr^(lfsr>>1))&1;lfsr=(lfsr>>1)|(bit<<14);v=(lfsr&1)?1:-1;}a[i]=v;}bank.set(key,buf);}
 if(buf){const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=buf;f.type=kind==='hat'||kind==='cymbal'?'highpass':'bandpass';f.frequency.value=Math.min(c.sampleRate*.44,{kick:900,snare:2200,cymbal:5300,hat:6500}[kind]);f.Q.value=.8;env(g.gain,t,level*(kind==='kick'?.11:.65),d,.002);s.connect(f);f.connect(g);g.connect(out);s.start(t);s.stop(t+d);voices.push(s);}
 if(kind==='kick'||kind==='snare'){const o=c.createOscillator(),g=c.createGain();o.type=kind==='kick'?'triangle':'square';o.frequency.setValueAtTime(kind==='kick'?155:210,t);o.frequency.exponentialRampToValueAtTime(kind==='kick'?43:115,t+.05);env(g.gain,t,level*(kind==='kick'?.93:.16),d,.003);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.015);voices.push(o);}
 return ()=>{for(const o of voices)try{o.stop(c.currentTime);}catch{}};
}
const note=(z,ch,deg,oct,accent)=>z.root+oct+(accent?ch[deg%ch.length]:z.scale[deg]);
export function scheduleChip(m,s,t,z){
 if(z.menuArrangement)return scheduleMenuMusic(m,s,t,z,chipVoice,chipDrum);
 const i=s%16,bar=Math.floor(s/16),beat=60/z.bpm,step=beat/4,ch=z.pad[Math.floor(s/32)%z.pad.length],boss=!!m.bossActive,heavy=boss||z.layer>=5,out=m.themeModBus||m.musicBus;
 if(!m.polyrhythmMode){if(i%4===0||heavy&&i===11)chipDrum(m,t,'kick',i%4===0?.22:.12);if(i===4||i===12||boss&&i===15)chipDrum(m,t,'snare',i===15?.09:.18);}
 if(i===0)chipDrum(m,t,'cymbal',.045);else if(i%2===0||heavy&&i%4===3)chipDrum(m,t,'hat',i%4===2?.045:.023);
 if(z.bass.includes(i)){const n=ch[i===0?0:(Math.floor(i/3)+bar)%ch.length];chipVoice(m,t,z.root-12+n,step*(heavy?.86:1.8),.22,'bass',out);}
 const a=z.lead[i],b=z.echo[i];if(a!==null)chipVoice(m,t,note(z,ch,a,24,i%4===0),step*(z.layer<3?1.65:.87),.10,z.layer===3||z.layer===6?'fm':'pulse',out);
 if(b!==null)chipVoice(m,t,note(z,ch,b,12,i%4===0),step*.85,.066,z.layer>=4?'fm':'pulse',out);
 // Three-note rapid arpeggio, not simultaneous chord stacking. Every onset stays on grid.
 if(z.layer>=2&&(i%2===0||heavy)){const n=ch[(s+Math.floor(s/16))%ch.length];chipVoice(m,t,z.root+12+n,step*.60,.055,'arp',out);}
 if(boss&&[0,3,6,9,12,15].includes(i))chipVoice(m,t,z.root+ch[(Math.floor(i/3))%ch.length],step*1.7,.13,'fm',out);
}
export const CHIP_WEAPONS={scythe:'pulse',needle:'blip',arc:'fm',acid:'fm',lance:'pulse',rail:'arp',whip:'fm',broodshot:'blip',crown:'pulse',mortar:'bass',prism:'fm',gravity:'bass',chorusfan:'arp',cryospike:'blip',echobud:'pulse'};

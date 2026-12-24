import { menuScore, scheduleMenuMusic } from "./menu-music.js";
import { compositeWave, playComposite } from "./audio-waves.js";
// Funk: syncopated bass, dry ghost notes and interlocking pitched parts on the shared grid.
const DO=[0,2,3,5,7,9,10],MX=[0,2,4,5,7,9,10],MI=[0,2,3,5,7,8,10],PH=[0,1,3,5,7,8,10];
const seq=s=>s.split(' ').map(n=>n==='-'?null:+n);
const make=(name,root,bpm,scale,pad,style,bass,clav,guitar,brass,kick,layer)=>({name,root,bpm,scale,pad,style,sub:style+' · '+bpm+' BPM',bass:seq(bass),clav,guitar,brass,kick,layer,brightness:.72});
export const FUNK_SCORES=[
 make('Sunlit Shallows',40,98,MX,[[0,4,7,10,14],[5,9,12,16,19],[0,4,7,10],[10,14,17,21]],'Pocket Genesis','0 - - 0 4 - 0 - 5 - 3 - 0 - 6 -',[3,7,10,15],[2,6,14],[0,12],[0,6,10],0),
 make('Twilight Drift',45,104,DO,[[0,3,7,10,14],[5,9,12,15,19],[3,7,10,14],[7,10,14,17]],'Neon Pocket','0 - 4 - - 0 5 - 0 - 6 - 2 - 4 -',[1,5,9,14],[2,7,11,15],[0,8],[0,3,8,11],1),
 make('Midnight Bloom',38,112,MX,[[0,4,7,10,14,21],[10,14,17,21],[5,9,12,16],[0,4,7,10]],'Slap Colony','0 0 - 4 - 0 - 6 0 - 5 - 3 4 - 0',[2,5,8,13,15],[3,7,11],[6,14],[0,6,8,14],2),
 make('The Abyss',40,118,MI,[[0,3,7,10],[8,12,15,19],[5,8,12,15],[7,10,14,17]],'Ghost in the Groove','0 - 3 4 - 0 - 5 0 - - 6 4 - 2 -',[1,4,7,10,14],[2,6,11,15],[0,10],[0,5,8,11],3),
 make('Core Chorus',43,124,DO,[[0,3,7,10,14],[5,9,12,15,19,21],[3,7,10,14],[7,10,14,17]],'Clavinet Current','0 - 4 0 - 5 - 6 0 - 2 - 4 5 - 0',[1,3,6,9,11,14],[2,5,10,15],[0,7,12],[0,3,7,10,14],4),
 make('Ember Vents',42,130,PH,[[0,3,7,10],[1,5,8,12],[8,12,15,19],[7,10,13,17]],'Molten Backbeat','0 1 - 4 - 0 5 - 0 - 6 0 - 4 2 -',[2,5,7,10,13,15],[3,6,11,14],[0,6,13],[0,6,8,11,15],5),
 make('Crystal Hush',45,136,MX,[[0,4,7,10,14,21],[5,9,12,16,19],[9,12,16,19],[10,14,17,21]],'Prism Funk','0 - 4 5 - 0 - 6 0 3 - 4 - 2 5 -',[1,4,6,9,12,15],[2,7,10,14],[0,8,14],[0,3,8,10,13],6),
 make('The Maw Beyond',40,142,DO,[[0,3,7,10,14],[3,7,10,14],[5,9,12,15,19],[7,10,14,17]],'The Final Pocket','0 0 4 - 5 - 0 6 0 - 3 4 - 5 2 0',[1,3,5,8,10,13,15],[2,6,9,14],[0,6,11,14],[0,3,6,8,11,14],7)
];
export const FUNK_MENU=menuScore(make('Echogenesis',43,108,MX,[[0,4,7,10,14],[5,9,12,16],[10,14,17,21],[0,4,7,10]],'Living Groove','0 - 4 - 0 - 5 - 0 6 - 4 - 2 - 0',[1,5,9,13],[2,6,10,14],[0,12],[0,6,8,11],1),"funk");
export const FUNK_LAB=[
 make('The Labyrinth',40,140,DO,[[0,3,7,10],[5,9,12,15],[3,7,10,14],[7,10,14,17]],'Deep Pocket','0 - 4 0 - 5 - 6 0 - 2 4 - 5 - 0',[1,5,7,10,14],[2,6,11,15],[0,8],[0,3,8,11],5),
 make('The Labyrinth',40,140,MX,[[0,4,7,10,14],[10,14,17,21],[5,9,12,16],[0,4,7,10]],'Elastic Maze','0 0 - 4 - 5 0 - 0 - 6 4 - 3 2 -',[2,5,8,11,15],[3,6,10,14],[0,7,12],[0,6,8,14],6),
 make('The Labyrinth',40,140,PH,[[0,3,7,10],[1,5,8,12],[8,12,15,19],[7,10,13,17]],'Last Backbeat','0 1 - 4 0 - 5 - 0 6 - 4 2 - 0 -',[1,3,6,9,12,15],[2,7,11,14],[0,6,13],[0,3,6,8,11,14],7)
];
const hz=m=>440*2**((m-69)/12);
const env=(p,t,v,d,a=.004,h=.18)=>{p.setValueAtTime(.0001,t);p.linearRampToValueAtTime(Math.max(.0002,v),t+Math.min(a,d*.2));p.exponentialRampToValueAtTime(Math.max(.00015,v*h),t+d*.56);p.exponentialRampToValueAtTime(.0001,t+d);};
const profiles={bass:[['triangle',1,.67],['sawtooth',1,.22],['sine',2,.11]],pop:[['triangle',1,.46],['sawtooth',1,.36],['sine',3,.18]],clav:[['triangle',1,.45],['square',2,.23],['sine',3,.32]],guitar:[['triangle',1,.52],['sawtooth',1,.31],['sine',3,.17]],organ:[['sine',1,.46],['sine',2,.25],['sine',3,.17],['sine',4,.12]],horn:[['sawtooth',1,.52],['triangle',1,.36],['sine',2,.12]]};
export function funkVoice(m,t,midi,duration,peak,kind='clav',out=m.musicBus){
 const c=m.ctx;if(!out||!c?.createOscillator||!Number.isFinite(midi)||!(peak>0))return;
 const d=Math.max(.045,Math.min(1.1,duration)),f=hz(midi),amp=c.createGain(),tone=c.createBiquadFilter(),voices=[];
 const [cut,end,q,attack,hold]={bass:[1900,240,1.1,.004,.48],pop:[5200,680,1.4,.002,.17],clav:[3900,570,1.8,.003,.13],guitar:[3200,470,2.1,.002,.08],organ:[2200,1600,.8,.012,.65],horn:[2400,1100,1.2,.023,.55]}[kind]||[2800,600,1,.005,.2];
 tone.type='lowpass';tone.Q.value=q;tone.frequency.setValueAtTime(Math.min(c.sampleRate*.44,cut),t);tone.frequency.exponentialRampToValueAtTime(end,t+d*.9);tone.connect(amp);amp.connect(out);env(amp.gain,t,peak,d,attack,hold);
 const parts=profiles[kind]||profiles.clav,packed=playComposite(m,"funk:"+kind,parts,t,f,d+.012,tone);
 if(packed)voices.push(packed);else for(const [type,ratio,level] of profiles[kind]||profiles.clav){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f*ratio;g.gain.value=level;o.connect(g);g.connect(tone);o.start(t);o.stop(t+d+.012);voices.push(o);}
 return ()=>{for(const o of voices)try{o.stop(c.currentTime);}catch{}};
}
export function funkDrum(m,t,kind,level,out=m.drumBus){
 const c=m.ctx;if(!out||!c?.createOscillator||!(level>0))return;const d={kick:.16,snare:.15,ghost:.075,hat:.055,open:.16,crash:.28,chuck:.044}[kind]||.08,voices=[];
 const bank=m.funkNoise||(m.funkNoise=new Map()),key=kind+':'+c.sampleRate;let buf=bank.get(key);
 if(!buf&&c.createBuffer){buf=c.createBuffer(1,Math.max(1,Math.floor(c.sampleRate*d)),c.sampleRate);const a=buf.getChannelData(0);let seed=4811;for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;a[i]=seed/2147483648-1;}bank.set(key,buf);}
 if(buf){const s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=buf;f.type=['hat','open','crash'].includes(kind)?'highpass':'bandpass';f.frequency.value=Math.min(c.sampleRate*.44,{kick:1800,snare:2100,ghost:1800,hat:7500,open:6700,crash:5300,chuck:2600}[kind]);f.Q.value=kind==='chuck'?2.7:.9;env(g.gain,t,level*(kind==='kick'?.08:.72),d,.002,.10);s.connect(f);f.connect(g);g.connect(out);s.start(t);s.stop(t+d);voices.push(s);}
 if(['kick','snare','ghost'].includes(kind)){const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(kind==='kick'?130:190,t);o.frequency.exponentialRampToValueAtTime(kind==='kick'?46:125,t+.045);env(g.gain,t,level*(kind==='kick'?1:.35),d,.003,.12);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.012);voices.push(o);}
 return ()=>{for(const o of voices)try{o.stop(c.currentTime);}catch{}};
}
const fit=(n,lo,hi)=>{while(n<lo)n+=12;while(n>hi)n-=12;return n;};
export function scheduleFunk(m,s,t,z){
 if(z.menuArrangement)return scheduleMenuMusic(m,s,t,z,funkVoice,funkDrum);
 const i=s%16,bar=Math.floor(s/16),beat=60/z.bpm,step=beat/4,ch=z.pad[Math.floor(s/32)%z.pad.length],boss=!!m.bossActive,out=m.themeModBus||m.musicBus,heavy=boss||z.layer>=5;
 if(!m.polyrhythmMode){if(z.kick.includes(i)||boss&&i===15)funkDrum(m,t,'kick',i%4===0?.27:.16);if(i===4||i===12)funkDrum(m,t,'snare',.23);else if([3,9,11,15].includes(i)&&(z.layer>1||i===11))funkDrum(m,t,'ghost',.044);}
 if(i===0&&bar%2===0)funkDrum(m,t,'crash',.063);else if(i===14&&bar%2===1)funkDrum(m,t,'open',.073);else if(i%2===0||heavy||z.layer>1&&i%4===3)funkDrum(m,t,'hat',i%4===2?.060:i%2===0?.040:.024);
 const n=z.bass[i];if(n!==null){const pop=n>=4&&i%2===1&&z.layer>0,midi=fit(z.root-12+(n===0?ch[0]:z.scale[n]),29,45)+(pop?12:0);funkVoice(m,t,midi,step*(pop?.65:i%4===0?1.25:.82),pop?.19:.26,pop?'pop':'bass',m.musicBus);}
 if(z.clav.includes(i)){const n=ch[(bar+Math.floor(i/3))%ch.length];funkVoice(m,t,z.root+12+n,step*.79,.095,'clav',out);if(z.layer>=3&&i%3===0)funkVoice(m,t,z.root+12+ch[(bar+2)%ch.length],step*.70,.047,'clav',out);}
 if(z.guitar.includes(i)){for(const n of ch.slice(1,4))funkVoice(m,t,z.root+12+n,step*.49,.044,'guitar',out);if(z.layer>=2&&i%2===1)funkDrum(m,t,'chuck',.027);}
 if(z.brass.includes(i)&&(boss||bar%2===1||z.layer>=4)){for(const n of ch.slice(0,3))funkVoice(m,t,z.root+12+n,step*(heavy?1.7:1.15),.074,'horn',out);}
 if(i===0&&bar%2===0&&z.layer>=1)for(const n of ch.slice(1,4))funkVoice(m,t,z.root+12+n,beat*1.6,.033,'organ',out);
}
export const FUNK_WEAPONS={scythe:'guitar',needle:'clav',arc:'pop',acid:'organ',lance:'horn',rail:'clav',whip:'guitar',broodshot:'pop',crown:'horn',mortar:'bass',prism:'organ',gravity:'bass',chorusfan:'horn',cryospike:'clav',echobud:'organ'};

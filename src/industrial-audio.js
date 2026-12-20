// Industrial score pack: machine rhythms, FM steel percussion, distorted bass and sequenced synths.
// The underlying quarter-note clock is shared by every theme.
const minor=[0,2,3,5,7,8,10],phrygian=[0,1,3,5,7,8,10],locrian=[0,1,3,5,6,8,10],dorian=[0,2,3,5,7,9,10],whole=[0,2,4,6,8,10];
const make=(name,root,bpm,scale,pad,riff,percussion,style,drive)=>({name,sub:style+" · "+bpm+" BPM",root,bpm,scale,pad,riff,percussion,style,drive,brightness:.84});
const P=null;
export const IND_SCORES=[
 make("Sunlit Shallows",40,92,minor,[[0,3,7],[5,8,12],[3,7,10],[7,10,14]],[0,P,0,3,P,0,7,P,0,P,0,5,3,P,0,P],[3,7,11,15],"Industrial downtempo",.35),
 make("Twilight Drift",45,100,phrygian,[[0,3,7],[1,5,8],[8,12,15],[7,10,14]],[0,0,P,1,0,P,3,P,0,7,P,0,1,0,P,0],[2,5,10,13],"EBM",.48),
 make("Midnight Bloom",38,108,dorian,[[0,3,7],[3,7,10],[5,9,12],[7,10,14]],[0,3,P,0,7,0,P,5,0,P,3,0,10,P,7,0],[3,6,9,14],"Electro-industrial",.55),
 make("The Abyss",40,116,locrian,[[0,3,6],[1,5,8],[6,10,13],[3,6,10]],[0,1,0,P,6,0,P,3,0,0,1,P,6,5,P,0],[1,5,9,13],"Dark industrial",.66),
 make("Core Chorus",43,124,minor,[[0,3,7],[8,12,15],[3,7,10],[10,14,17]],[0,0,7,P,0,3,0,P,0,0,5,7,0,P,3,0],[2,6,11,14],"Industrial techno",.63),
 make("Ember Vents",42,130,phrygian,[[0,1,7],[1,5,8],[7,10,14],[8,12,15]],[0,1,0,0,7,P,0,1,0,0,8,0,5,1,0,P],[3,5,8,11,15],"Power noise",.82),
 make("Crystal Hush",38,136,whole,[[0,4,8],[2,6,10],[4,8,12],[6,10,14]],[0,P,4,0,2,6,0,P,8,0,4,2,0,6,P,0],[1,4,7,10,13],"Machine electro",.59),
 make("The Maw Beyond",40,142,locrian,[[0,1,6],[3,6,10],[6,7,12],[1,5,8]],[0,0,1,0,6,0,3,0,0,1,0,6,5,0,1,0],[1,3,5,7,9,11,13,15],"Rhythmic noise",.9)
];
export const IND_MENU=make("Echogenesis",40,126,minor,[[0,3,7],[8,12,15],[3,7,10],[7,10,14]],[0,P,0,3,0,0,7,P,0,5,0,P,3,7,0,P],[2,6,10,14],"Machine Genesis",.57);
export const IND_LAB=[
 make("The Labyrinth",41,148,locrian,[[0,3,6],[1,5,8],[6,10,13],[3,6,10]],[0,0,6,0,1,0,0,5,0,6,0,0,3,1,0,P],[1,5,9,13],"Foundry Circuit",.75),
 make("The Labyrinth",41,148,phrygian,[[0,1,7],[1,5,8],[8,12,15],[7,10,14]],[0,1,0,0,7,0,3,0,0,8,0,0,1,5,0,P],[3,6,10,15],"Neural Reactor",.82),
 make("The Labyrinth",41,148,whole,[[0,4,8],[2,6,10],[4,8,12],[6,10,14]],[0,2,0,4,0,6,0,8,0,4,0,2,0,6,0,P],[1,3,7,9,11,15],"Core Overload",.88)
];
const freq=m=>440*2**((m-69)/12);
const env=(p,t,peak,d,attack=.005)=>{p.setValueAtTime(.0001,t);p.linearRampToValueAtTime(Math.max(.0002,peak),t+Math.min(attack,d*.3));p.exponentialRampToValueAtTime(.0001,t+d);};
const shapes={bass:["sawtooth",.5,1600,180,2.01],pulse:["square",.25,3200,380,1.005],fm:["sine",.32,5400,1500,2.73],alarm:["triangle",.44,2500,600,1.5],spark:["triangle",.22,6100,1800,3.12]};
export function indVoice(m,t,midi,duration,peak,kind="bass",out=m.musicBus,drive=.65){
 const c=m.ctx;if(!out||!c?.createOscillator)return;
 const [type,weight,cut,end,ratio]=shapes[kind]||shapes.bass,d=Math.max(.075,duration),fr=freq(midi);
 const mix=c.createGain(),amp=c.createGain(),filter=c.createBiquadFilter(),o=c.createOscillator(),o2=c.createOscillator(),g=c.createGain();
 o.type=type;o.frequency.value=fr;o2.type=kind==="bass"?"sine":kind==="pulse"?"square":"sine";o2.frequency.value=fr*ratio;g.gain.value=weight;mix.gain.value=.45;
 filter.type="lowpass";filter.Q.value=kind==="bass"?2.1:.8;filter.frequency.setValueAtTime(cut,t);filter.frequency.exponentialRampToValueAtTime(end,t+d*.92);
 o.connect(mix);o2.connect(g);g.connect(mix);
 if(kind==="fm"||kind==="spark"){const mod=c.createGain();mod.gain.setValueAtTime(fr*(kind==="fm"?1.7:2.2),t);mod.gain.exponentialRampToValueAtTime(fr*.035,t+d*.85);o2.connect(mod);mod.connect(o.frequency);}
 if(c.createWaveShaper){const sh=c.createWaveShaper(),key=Math.round(drive*10);const cache=m.indCurves||(m.indCurves=new Map());if(!cache.has(key))cache.set(key,Float32Array.from({length:1025},(_,i)=>Math.tanh((i/512-1)*(1.7+key*.6))*.75));sh.curve=cache.get(key);mix.connect(sh);sh.connect(filter);}else mix.connect(filter);
 env(amp.gain,t,peak,d);filter.connect(amp);amp.connect(out);o.start(t);o2.start(t);o.stop(t+d+.015);o2.stop(t+d+.015);
}
export function indDrum(m,t,kind,level,out=m.drumBus){
 const c=m.ctx;if(!out||!c?.createBuffer)return;
 const d=kind==="clang"?.22:kind==="snare"?.17:kind==="steam"?.12:kind==="kick"?.17:.065;
 const bank=m.indNoise||(m.indNoise=new Map()),key=kind+":"+c.sampleRate;let buf=bank.get(key);
 if(!buf){const n=Math.max(1,Math.floor(c.sampleRate*d));buf=c.createBuffer(1,n,c.sampleRate);const x=buf.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/n,kind==="steam"?1.2:2.4);bank.set(key,buf);}
 const src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();src.buffer=buf;f.type=kind==="steam"?"highpass":"bandpass";f.frequency.value=kind==="kick"?2900:kind==="snare"?2000:kind==="clang"?1700:kind==="steam"?5000:7200;f.Q.value=kind==="clang"?5:.8;env(g.gain,t,level,d,.003);src.connect(f);f.connect(g);g.connect(out);src.start(t);src.stop(t+d);
 if(["kick","clang","snare"].includes(kind)){const partials=kind==="clang"?[427,681,1027,1731]:kind==="kick"?[125]:[204];for(const [i,hz] of partials.entries()){const o=c.createOscillator(),a=c.createGain();o.type=kind==="clang"?"triangle":"sine";o.frequency.setValueAtTime(hz,t);if(kind!=="clang")o.frequency.exponentialRampToValueAtTime(kind==="kick"?43:122,t+.06);env(a.gain,t,level*(kind==="kick"?2.6:kind==="snare"?.65:.34/(i+1)),kind==="clang"?.20:.14,.003);o.connect(a);a.connect(out);o.start(t);o.stop(t+(kind==="clang"?.22:.16));}}
}
function indSub(m,t,midi,d,peak){const c=m.ctx;if(!c?.createOscillator||!m.musicBus)return;const o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.value=freq(midi);env(g.gain,t,peak,d);o.connect(g);g.connect(m.musicBus);o.start(t);o.stop(t+d+.015);}
export function scheduleInd(m,s,t,z){
 const i=s%16,bar=Math.floor(s/16),period=60/z.bpm,step=period/4,chord=z.pad[Math.floor(s/32)%z.pad.length],note=z.riff[i],heavy=m.bossActive||m.zone>=5||m.labTheme!==null;
 if(!m.polyrhythmMode&&(i%4===0||heavy&&[3,11,15].includes(i)))indDrum(m,t,"kick",i%4===0?.24:.12);
 if(!m.polyrhythmMode&&(i===4||i===12))indDrum(m,t,"snare",.23);
 if(z.percussion.includes(i))indDrum(m,t,"clang",.095+(heavy?.035:0));
 if(i%4===2)indDrum(m,t,"steam",.065);else if(i%2===1)indDrum(m,t,"tick",.035);
 if(note!==null){let midi=z.root-12+chord[0]+note;while(midi<29)midi+=12;while(midi>44)midi-=12;indVoice(m,t,midi,step*.94,.24,"bass",m.themeModBus||m.musicBus,z.drive);if(m.themeModBus)indSub(m,t,midi,step*.94,.10);}
 if([2,6,10,14].includes(i)){const degree=(bar*3+Math.floor(i/4)*2)%z.scale.length;indVoice(m,t,z.root+24+z.scale[degree],step*1.4,.10,bar%2?"pulse":"fm",m.themeModBus||m.musicBus,z.drive);}
 if(i===0&&s%32===0){for(const n of chord.slice(0,3))indVoice(m,t,z.root+12+n,period*1.8,.044,"alarm",m.themeModBus||m.musicBus,z.drive*.55);}
}
export const IND_WEAPONS={scythe:"pulse",needle:"spark",arc:"fm",acid:"bass",lance:"bass",rail:"pulse",whip:"fm",broodshot:"spark",crown:"alarm",mortar:"bass",prism:"spark",gravity:"bass",chorusfan:"pulse",cryospike:"fm",echobud:"alarm"};

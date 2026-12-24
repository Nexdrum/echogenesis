import { menuScore, scheduleMenuMusic } from "./menu-music.js";
import { compositeWave, playComposite } from "./audio-waves.js";
// Flamenco-inspired score: compas accents on the unchanged 16th-note transport.
const PH=[0,1,3,5,7,8,10], PD=[0,1,4,5,7,8,10], MI=[0,2,3,5,7,8,10], DO=[0,2,3,5,7,9,10];
const ph=[[5,8,12],[3,7,10],[1,5,8],[0,3,7]],pd=[[5,8,12],[7,10,13],[1,5,8],[0,4,7]],mi=[[0,3,7],[10,14,17],[8,12,15],[7,10,14]],dor=[[0,3,7],[5,9,12],[3,7,10],[7,10,14]];
const make=(name,root,bpm,scale,pad,style,cycle,melody,layer)=>({name,root,bpm,scale,pad,style,sub:style+' · '+bpm+' BPM',cycle,melody,layer,brightness:.76});
export const FLAMENCO_SCORES=[
 make('Sunlit Shallows',40,88,PH,ph,'Ember Prelude','tangos',[0,1,2,1,0,4,3,1],0),
 make('Twilight Drift',45,98,PD,pd,'Copper Footsteps','solea',[2,1,0,4,3,2,1,0],1),
 make('Midnight Bloom',40,108,MI,mi,'Moonlit Falseta','tangos',[0,2,4,3,5,4,2,1],2),
 make('The Abyss',43,116,PH,ph,'Twelve Shadows','solea',[4,3,1,0,2,1,3,0],3),
 make('Core Chorus',40,124,DO,dor,'Heart of the Palmas','rumba',[0,3,4,6,5,4,2,0],4),
 make('Ember Vents',42,132,PD,pd,'Fire Beneath the Skin','buleria',[0,1,2,4,3,2,1,0],5),
 make('Crystal Hush',45,138,MI,mi,'Ivory and Obsidian','solea',[4,6,5,3,2,4,1,0],6),
 make('The Maw Beyond',40,146,PD,pd,'The Last Rasgueado','buleria',[0,2,1,4,5,4,2,0],7)
];
export const FLAMENCO_MENU=menuScore(make('Echogenesis',40,104,PD,pd,'Living Duende','solea',[0,1,2,4,3,2,1,0],2),"flamenco");
export const FLAMENCO_LAB=[make('The Labyrinth',40,144,PH,ph,'Crimson Passage','solea',[0,1,3,2,4,3,1,0],5),make('The Labyrinth',40,144,PD,pd,'Cinder Labyrinth','buleria',[2,1,0,4,3,2,1,0],6),make('The Labyrinth',40,144,MI,mi,'The Closing Circle','rumba',[4,3,2,0,5,4,2,1],7)];
const hz=m=>440*2**((m-69)/12);
function env(p,t,v,d,a=.004,h=.16){p.setValueAtTime(.0001,t);p.linearRampToValueAtTime(Math.max(.0002,v),t+Math.min(a,d*.2));p.exponentialRampToValueAtTime(Math.max(.00011,v*h),t+d*.55);p.exponentialRampToValueAtTime(.0001,t+d);}
// Independent envelopes per partial mimic the quicker loss of high string harmonics.
const profiles={nylon:[[1,.64,.99],[2,.23,.70],[3,.13,.48],[4,.075,.36],[5,.041,.28]],bass:[[1,.8,1],[2,.19,.76],[3,.08,.45]],picado:[[1,.55,1],[2,.30,.80],[3,.17,.55],[5,.08,.35]],bow:[[1,.58,1],[2,.26,1],[3,.12,.95],[4,.07,.9]],horn:[[1,.56,1],[2,.29,.90],[3,.14,.75],[4,.06,.60]]};
export function flamencoVoice(m,t,midi,duration,peak,kind='nylon',out=m.musicBus){
 const c=m.ctx;if(!out||!c?.createOscillator||!Number.isFinite(midi)||!(peak>0))return;
 const d=Math.max(.055,Math.min(1.6,duration)),f=hz(midi),tone=c.createBiquadFilter(),sum=c.createGain(),sources=[];
 const bowed=kind==='bow'||kind==='horn',cut=kind==='bass'?820:kind==='picado'?4600:bowed?2800:3400;
 tone.type='lowpass';tone.Q.value=.85;tone.frequency.setValueAtTime(Math.min(c.sampleRate*.44,cut),t);tone.frequency.exponentialRampToValueAtTime(kind==='bass'?210:bowed?1500:650,t+d*.85);sum.connect(tone);tone.connect(out);
 const partials=(profiles[kind]||profiles.nylon).filter(([r])=>f*r<=c.sampleRate*.44),groups=[partials.slice(0,1),partials.slice(1)].filter(g=>g.length);
 const part=g=>g.map(([r,w])=>["sine",r,w]),key=(i,g)=>"flamenco:"+kind+":"+i+":"+g.map(p=>p[0]).join(",");
 if(groups.length&&groups.every((g,i)=>compositeWave(m,key(i,g),part(g)))){
  for(const [i,g] of groups.entries()){const tail=g.reduce((n,p)=>n+p[1]*p[2],0)/g.reduce((n,p)=>n+p[1],0),len=Math.max(.045,d*tail);const o=playComposite(m,key(i,g),part(g),t,f,len+.012,sum,p=>env(p,t,peak,len,bowed?.032:.003,bowed?.72:.14));if(o)sources.push(o);}
 }else for(const [ratio,weight,tail] of profiles[kind]||profiles.nylon){if(f*ratio>c.sampleRate*.44)continue;const o=c.createOscillator(),g=c.createGain(),len=Math.max(.045,d*tail);o.type='sine';o.frequency.value=f*ratio;env(g.gain,t,peak*weight,len,bowed?.032:.003,bowed?.72:.14);o.connect(g);g.connect(sum);o.start(t);o.stop(t+len+.012);sources.push(o);}
 return ()=>{for(const o of sources)try{o.stop(c.currentTime);}catch{}};
}
export function flamencoDrum(m,t,kind,level,out=m.drumBus){
 const c=m.ctx;if(!out||!c?.createOscillator||!(level>0))return;
 const d={kick:.17,snare:.105,palma:.08,palmaSoft:.065,castanet:.047,hat:.054,crash:.26,stomp:.15}[kind]||.08,sources=[];
 const bank=m.flamencoNoise||(m.flamencoNoise=new Map()),key=kind+':'+c.sampleRate;let buf=bank.get(key);
 if(!buf&&c.createBuffer){buf=c.createBuffer(1,Math.max(1,Math.floor(c.sampleRate*d)),c.sampleRate);const a=buf.getChannelData(0);let seed=9713;for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const time=i/c.sampleRate;const clap=kind.startsWith('palma')?(.40+.60*Math.max(0,Math.cos(time*2*Math.PI*87))**6):1;a[i]=(seed/2147483648-1)*clap;}bank.set(key,buf);}
 if(buf){const s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=buf;f.type=['hat','crash'].includes(kind)?'highpass':'bandpass';f.frequency.value=Math.min(c.sampleRate*.44,{kick:850,snare:2500,palma:1700,palmaSoft:1000,castanet:4100,hat:7300,crash:5100,stomp:480}[kind]||1800);f.Q.value=kind==='castanet'?5.5:kind==='palmaSoft'?1.7:.95;env(g.gain,t,level*(kind==='kick'?.14:.8),d,.002,.13);s.connect(f);f.connect(g);g.connect(out);s.start(t);s.stop(t+d);sources.push(s);}
 const partials={kick:[[135,48,1]],snare:[[310,165,.32]],castanet:[[2350,1850,.19],[3400,3100,.12]],stomp:[[100,55,.45]]}[kind]||[];
 for(const [a,b,v] of partials){const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+Math.min(.06,d*.8));env(g.gain,t,level*v,d,.002,.13);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.012);sources.push(o);}
 return ()=>{for(const o of sources)try{o.stop(c.currentTime);}catch{}};
}
// Two 12-beat phrases followed by an eight-beat turnaround fit the 128-step transport.
// Accent numbers are the familiar 3,6,8,10,12 count, represented zero-based.
export function flamencoAccent(s,cycle){const beat=Math.floor(s/4)%32;if(cycle==='solea'||cycle==='buleria')return beat<24?[2,5,7,9,11].includes(beat%12):[0,3,5,7].includes(beat-24);return cycle==='rumba'?[0,3,6].includes((s%16)/2):[0,2].includes(beat%4);}
const fit=(n,lo,hi)=>{while(n<lo)n+=12;while(n>hi)n-=12;return n;};
export function scheduleFlamenco(m,s,t,z){
 if(z.menuArrangement)return scheduleMenuMusic(m,s,t,z,flamencoVoice,flamencoDrum);
 const i=s%16,bar=Math.floor(s/16),period=60/z.bpm,step=period/4,ch=z.pad[Math.floor(s/32)%z.pad.length],boss=!!m.bossActive,out=m.themeModBus||m.musicBus,fast=z.layer>=4||boss,accent=(z.cycle==='rumba'?i%2===0:i%4===0)&&flamencoAccent(s,z.cycle),off=i%4===2;
 if(!m.polyrhythmMode){if(i===0||accent&&i!==12)flamencoDrum(m,t,'kick',accent?.23:.16);if(i===4||i===12||accent&&i===8)flamencoDrum(m,t,'snare',accent?.20:.14);if(accent||fast&&i===15)flamencoDrum(m,t,'stomp',.10);}
 // Palmas/castanets are distinct from the backing cajon voices; keep the cymbal reference.
 if(i===0&&bar%2===0)flamencoDrum(m,t,'crash',.050);else if(i%4===0||off)flamencoDrum(m,t,'hat',i%4===0?.050:.027);
 if(accent||off&&fast)flamencoDrum(m,t,accent?'palma':'palmaSoft',accent?.105:.047);
 if((fast&&[3,7,10,15].includes(i))||i===11)flamencoDrum(m,t,'castanet',.057);
 if(i===0||i===8||fast&&i===14)flamencoVoice(m,t,fit(z.root+ch[i===8?2:0],35,48),step*2.8,.19,'bass',m.musicBus);
 if(accent||[2,10,14].includes(i)){const notes=i%4===2?[...ch].reverse():ch;for(const [j,n] of notes.entries())flamencoVoice(m,t+j*Math.min(.012,step*.10),z.root+12+n,step*(accent?2.1:1.35),accent?.083:.052,'nylon',out);}
 if([1,5,9,13].includes(i)||fast&&[3,7,11,15].includes(i)){const deg=z.melody[(Math.floor(s/2)+bar)%z.melody.length];flamencoVoice(m,t,z.root+24+z.scale[deg],step*(fast?.84:1.25),.10,'picado',out);}
 if(z.layer>=2&&i===0&&bar%2===0)flamencoVoice(m,t,z.root+12+ch[1],period*2.4,.048,'bow',out);
 if(boss&&accent)flamencoVoice(m,t,z.root+12+ch[0],step*2.1,.085,'horn',out);
}
export const FLAMENCO_WEAPONS={scythe:'nylon',needle:'picado',arc:'picado',acid:'bow',lance:'horn',rail:'picado',whip:'nylon',broodshot:'picado',crown:'horn',mortar:'bass',prism:'nylon',gravity:'bass',chorusfan:'bow',cryospike:'picado',echobud:'bow'};

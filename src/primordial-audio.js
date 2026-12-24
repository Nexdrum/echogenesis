import { menuScore, scheduleMenuMusic } from "./menu-music.js";
import { compositeWave, playComposite } from "./audio-waves.js";
// Primordial: imagined biological instruments; shared 4/4 transport, no combat clock changes.
const P=[0,2,4,7,9],M=[0,3,5,7,10],D=[0,2,3,5,7,9,10],F=[0,1,3,5,7,8,10],L=[0,1,3,5,6,8,10];
const make=(name,root,bpm,scale,pad,style,accents,phrase,depth)=>({name,root,bpm,scale,pad,style,sub:style+' · '+bpm+' BPM',accents,phrase,depth,brightness:.50+depth*.035});
export const PRIM_SCORES=[
 make('Sunlit Shallows',48,88,P,[[0,7,12],[2,7,9],[4,9,12],[0,4,7]],'First Breath',[0,6,12],[0,2,1,4],0),
 make('Twilight Drift',45,96,M,[[0,5,10],[3,7,12],[5,10,15],[7,10,15]],'Bone Garden',[0,3,8,13],[0,2,4,3,1],1),
 make('Midnight Bloom',43,104,D,[[0,3,7],[5,9,12],[3,7,10],[7,10,14]],'Membrane Dance',[0,3,6,10,13],[0,2,3,5,4,1],2),
 make('The Abyss',40,110,M,[[0,5,10],[3,7,12],[5,7,12],[10,15,19]],'Throat of the Deep',[0,5,10,14],[0,3,2,4,1],3),
 make('Core Chorus',45,118,D,[[0,5,9],[2,7,10],[3,9,12],[5,10,14]],'Interlocking Hearts',[0,3,6,8,11,14],[0,4,2,5,1,6,3],4),
 make('Ember Vents',42,124,F,[[0,3,7],[1,5,8],[5,8,12],[7,10,13]],'Ash and Marrow',[0,3,7,10,12,15],[0,1,3,2,4,6,5],5),
 make('Crystal Hush',50,130,P,[[0,4,9],[2,7,12],[4,9,14],[7,12,16]],'Living Lithophone',[0,5,8,11,14],[0,4,1,3,2,1,4],6),
 make('The Maw Beyond',40,138,L,[[0,3,6],[1,5,8],[3,6,10],[6,10,13]],'The Great Rite',[0,3,6,9,12,14],[0,3,1,4,2,6,5],7)
];
export const PRIM_MENU=menuScore(make('Echogenesis',45,96,M,[[0,5,10],[3,7,12],[5,10,15],[0,3,7]],'Before the First Breath',[0,6,12],[0,2,4,3,1],1),"primordial");
export const PRIM_LAB=[
 make('The Labyrinth',41,142,M,[[0,5,10],[3,7,12],[5,10,15],[7,10,15]],'Marrow Caverns',[0,3,6,10,13],[0,3,2,4,1],5),
 make('The Labyrinth',41,142,F,[[0,3,7],[1,5,8],[5,8,12],[7,10,13]],'Choir of Cavities',[0,5,8,11,14],[0,1,4,3,6,2],6),
 make('The Labyrinth',41,142,L,[[0,3,6],[1,5,8],[6,10,13],[3,6,10]],'Ancestral Labyrinth',[0,3,6,9,12,14],[0,4,1,5,2,6,3],7)
];
const hz=m=>440*2**((m-69)/12);
const env=(p,t,v,d,a)=>{p.setValueAtTime(.0001,t);p.linearRampToValueAtTime(Math.max(.0002,v),t+Math.min(a,d*.3));p.exponentialRampToValueAtTime(.0001,t+d);};
// Compact modal banks. Inharmonic ratios for hard materials; harmonic ratios for air/voice.
const modes={bone:[[1,1],[2.76,.35],[5.4,.12]],stone:[[1,1],[2.01,.35],[3.91,.17]],flute:[[1,1],[2,.14],[3,.07]],throat:[[1,.75],[2,.35],[3,.22],[5,.12]],bow:[[1,.8],[2,.22],[3.01,.15]],bass:[[1,1],[2,.17]],horn:[[1,.7],[2,.33],[3,.24],[4,.09]]};
export function primVoice(m,t,midi,duration,peak,kind='bone',out=m.musicBus){
 const c=m.ctx;if(!out||!c?.createOscillator||!Number.isFinite(midi))return;
 const d=Math.max(.06,Math.min(2.8,duration)),f=hz(midi),struck=kind==='bone'||kind==='stone',a=struck?.003:kind==='bass'?.014:.075;
 const voices=[],amp=c.createGain(),filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=kind==='throat'?1700:kind==='bass'?560:kind==='flute'?2800:4400;filter.Q.value=.7;
 env(amp.gain,t,peak*.68,d,a);filter.connect(amp);amp.connect(out);
 const parts=(modes[kind]||modes.bone).map(([r,w])=>["sine",r,w]),groups=struck||kind==="flute"?[parts.slice(0,1),parts.slice(1)]:[parts];
 if(groups.every((g,i)=>compositeWave(m,"prim:"+kind+":"+i,g))){
  for(const [i,g] of groups.entries()){const contour=struck&&i?p=>env(p,t,1,d*.49,.003):null,glide=kind==="flute"&&i===0?[.994,Math.min(.055,d*.3)]:null;const o=playComposite(m,"prim:"+kind+":"+i,g,t,f,d+.018,filter,contour,glide);if(o)voices.push(o);}
 }else for(const [i,[ratio,weight]] of (modes[kind]||modes.bone).entries()){
  const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f*ratio;
  if(struck&&i){env(g.gain,t,weight,d*(i===1?.62:.32),.003);}else g.gain.value=weight;
  if(kind==='flute'&&i===0){o.frequency.setValueAtTime(f*.994,t);o.frequency.linearRampToValueAtTime(f,t+Math.min(.055,d*.3));}
  o.connect(g);g.connect(filter);o.start(t);o.stop(t+d+.018);voices.push(o);
 }
 return ()=>{for(const o of voices)try{o.stop(c.currentTime);}catch{}};
}
export function primDrum(m,t,kind,level,out=m.drumBus){
 const c=m.ctx;if(!out||!c?.createOscillator)return;
 const voices=[],d=kind==='kick'?.27:kind==='skin'?.15:kind==='bell'?.24:kind==='rattle'?.09:.07;
 const bank=m.primNoise||(m.primNoise=new Map());let b=bank.get(kind);
 if(!b&&c.createBuffer){const n=Math.max(1,Math.floor(c.sampleRate*d));b=c.createBuffer(1,n,c.sampleRate);const a=b.getChannelData(0);for(let i=0;i<n;i++){const u=i/n;a[i]=(Math.random()*2-1)*Math.pow(1-u,2)*(kind==='rattle'?(.38+.62*Math.abs(Math.sin(i*.09))):1);}bank.set(kind,b);}
 if(b){const n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();n.buffer=b;f.type=kind==='rattle'||kind==='cymbal'?'highpass':'bandpass';f.frequency.value={kick:580,skin:1750,bell:3100,rattle:4300,cymbal:5700}[kind]||2500;f.Q.value=kind==='bell'?4:.8;env(g.gain,t,level*(kind==='kick'?.23:.64),d,.003);n.connect(f);f.connect(g);g.connect(out);n.start(t);n.stop(t+d);voices.push(n);}
 const partials=kind==='kick'?[[98,48,1],[162,75,.22]]:kind==='skin'?[[255,142,.65],[391,255,.26]]:kind==='bell'?[[721,721,.25],[1063,1063,.17],[1709,1709,.10]]:[];
 for(const [start,end,w] of partials){const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+Math.min(.09,d*.6));env(g.gain,t,level*w,d,.004);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.01);voices.push(o);}
 return ()=>{for(const o of voices)try{o.stop(c.currentTime);}catch{}};
}
export function schedulePrim(m,s,t,z){
 if(z.menuArrangement)return scheduleMenuMusic(m,s,t,z,primVoice,primDrum);
 const i=s%16,bar=Math.floor(s/16),beat=60/z.bpm,step=beat/4,chord=z.pad[Math.floor(s/32)%z.pad.length],boss=!!m.bossActive,heavy=boss||z.depth>=5,out=m.themeModBus||m.musicBus;
 if(!m.polyrhythmMode){if(i%4===0||heavy&&i===11)primDrum(m,t,'kick',(i%4===0?.22:.09)*(boss?1.25:1));if(i===4||i===12||heavy&&i===15)primDrum(m,t,'skin',i===15?.10:.19);}
 // In percussion mode only cymbal/rattle textures remain; no competing kick or skin drum.
 if(i===0||i%4===2)primDrum(m,t,i===0?'bell':'cymbal',i===0?.10:.075);
 if(z.accents.includes(i)&&i!==0)primDrum(m,t,'rattle',heavy?.095:.065);
 const pos=z.accents.indexOf(i);if(pos>=0){const note=z.scale[z.phrase[(pos+bar*2)%z.phrase.length]%z.scale.length];primVoice(m,t,z.root+12+note,step*(z.depth>4?2.1:1.45),heavy?.14:.115,z.depth===6?'stone':'bone',out);}
 if(i===0||i===8||z.depth>=4&&i===11)primVoice(m,t,z.root-12+chord[0],step*(i===11?1.4:3.6),boss?.21:.17,'bass',out);
 if(s%32===0){for(const n of chord.slice(0,3))primVoice(m,t,z.root+n,beat*2.5,.055,z.depth>=3?'throat':'flute',out);}
 if((bar%2===1&&i===6)||i===14&&z.depth>=2){const n=chord[(bar+1)%chord.length];primVoice(m,t,z.root+12+n,beat*.83,.095,z.depth>=5?'bow':'flute',out);}
 if(boss&&[3,9,15].includes(i))primVoice(m,t,z.root+chord[0]+(i===9?12:0),step*1.5,.17,'stone',out);
}
export const PRIM_WEAPONS={scythe:'bone',needle:'flute',arc:'stone',acid:'throat',lance:'horn',rail:'bone',whip:'bow',broodshot:'bone',crown:'horn',mortar:'bass',prism:'stone',gravity:'bass',chorusfan:'throat',cryospike:'stone',echobud:'flute'};

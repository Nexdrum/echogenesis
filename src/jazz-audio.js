import { compositeWave, playComposite } from "./audio-waves.js";
import {staticHarmonicWave} from "./audio-waves.js";
// Original procedural jazz arrangements, sharing the campaign's quarter-note clock.
const dorian=[0,2,3,5,7,9,10],major=[0,2,4,5,7,9,11],minor=[0,2,3,5,7,8,10],altered=[0,1,3,4,6,8,10],lydian=[0,2,4,6,7,9,11];
const maj=r=>[r,r+4,r+7,r+11,r+14],min=r=>[r,r+3,r+7,r+10,r+14],dom=r=>[r,r+4,r+7,r+10,r+14],half=r=>[r,r+3,r+6,r+10,r+13],sus=r=>[r,r+5,r+7,r+10,r+14];
const make=(name,root,bpm,scale,pad,comp,melody,style,swing=.34)=>({name,sub:style+" · "+bpm+" BPM",root,bpm,scale,pad,comp,melody,style,swing,brightness:.64});
export const JAZZ_SCORES=[
 make("Sunlit Shallows",48,92,major,[maj(0),min(2),dom(7),maj(0)],[0,6,11],[0,2,4,5,4,2,1,3],"Cool jazz"),
 make("Twilight Drift",45,100,dorian,[min(0),min(5),dom(2),dom(7)],[2,7,12,14],[2,4,5,3,0,1,4,2],"Lounge jazz",.28),
 make("Midnight Bloom",50,108,dorian,[min(0),min(0),maj(3),sus(5)],[0,5,10,15],[0,3,5,6,4,2,3,1],"Modal jazz",.34),
 make("The Abyss",40,116,minor,[min(0),half(2),dom(7),min(0)],[2,8,14],[0,2,1,4,3,2,0,5],"Noir jazz",.4),
 make("Core Chorus",48,124,lydian,[maj(0),dom(2),min(4),maj(5)],[0,3,6,10,13],[0,4,2,6,3,5,4,1],"Jazz fusion",0),
 make("Ember Vents",42,130,dorian,[min(0),dom(5),maj(3),dom(7)],[0,3,6,8,11,14],[0,2,5,4,3,1,4,6],"Latin jazz",0),
 make("Crystal Hush",50,136,major,[maj(0),min(4),min(2),dom(7)],[0,7,10,13],[0,3,6,4,2,5,1,4],"Chamber jazz",.16),
 make("The Maw Beyond",40,142,altered,[half(0),dom(1),min(6),dom(7)],[1,4,7,10,14],[0,3,1,5,2,6,4,1],"Experimental jazz",.24)
];
export const JAZZ_MENU=make("Echogenesis",45,126,dorian,[min(0),dom(5),maj(3),dom(7)],[0,6,11,14],[0,2,4,6,5,3,2,1],"Blue Overture",.34);
export const JAZZ_LAB=[
 make("The Labyrinth",41,148,minor,[min(0),half(2),dom(7),min(0)],[0,6,10,15],[0,2,4,1,3,5,4,2],"Velvet Passage",.38),
 make("The Labyrinth",41,148,dorian,[min(0),dom(5),min(3),dom(7)],[0,3,7,10,14],[2,4,6,3,1,5,4,0],"Neural Club",.12),
 make("The Labyrinth",41,148,altered,[half(0),dom(1),min(6),dom(7)],[2,5,8,11,14],[0,1,4,3,6,2,5,1],"Amber Afterhours",.30)
];
const freq=m=>440*2**((m-69)/12);
const envelope=(p,t,peak,d,attack=.008)=>{p.setValueAtTime(.0001,t);p.linearRampToValueAtTime(peak,t+attack);p.exponentialRampToValueAtTime(.0001,t+d);};
const timbres={
 piano:{partials:[[1,"sine",.70],[2,"triangle",.22],[3.01,"sine",.11],[7,"sine",.045]],attack:.006,cut:3200},
 bass:{partials:[[1,"sine",.78],[2,"triangle",.22],[3,"sine",.09]],attack:.007,cut:1100},
 vibe:{partials:[[1,"sine",.8],[4,"sine",.10],[9.1,"sine",.026]],attack:.004,cut:5200},
 horn:{partials:[[1,"triangle",.63],[2,"sawtooth",.19],[3,"sine",.12]],attack:.035,cut:1900},
 organ:{partials:[[1,"sine",.57],[2,"sine",.25],[3,"sine",.12],[4,"sine",.06]],attack:.025,cut:2600}
};
export function jazzVoice(m,t,midi,duration,peak,kind="piano",out=m.musicBus){
 const c=m.ctx;if(!out||!c?.createOscillator)return;
 const v=timbres[kind]||timbres.piano,d=Math.max(.07,duration),amp=c.createGain(),filter=c.createBiquadFilter();
 filter.type="lowpass";filter.Q.value=.65;filter.frequency.setValueAtTime(v.cut,t);filter.frequency.exponentialRampToValueAtTime(Math.max(300,v.cut*(kind==="horn"?.78:.42)),t+d);
 envelope(amp.gain,t,peak,d,Math.min(v.attack,d*.3));filter.connect(amp);
 const wave=kind==="organ"?staticHarmonicWave(m,"organ",v.partials.map(([ratio,type,weight])=>[ratio,weight])):null;
 const parts=v.partials.map(([r,type,w])=>[type,r,w]),groups=[parts.filter(p=>p[1]<=2),parts.filter(p=>p[1]>2)].filter(g=>g.length),key=(i)=>"jazz:"+kind+":"+i;
 if(wave){const o=c.createOscillator();o.setPeriodicWave(wave);o.frequency.value=freq(midi);o.connect(filter);o.start(t);o.stop(t+d+.015);}
 else if(groups.every((g,i)=>compositeWave(m,key(i),g))){
  for(const [i,g] of groups.entries())playComposite(m,key(i),g,t,freq(midi),d+.015,filter,i?p=>{p.setValueAtTime(1,t);p.exponentialRampToValueAtTime(.12,t+d*.65);}:null);
 }else for(const [ratio,type,weight] of v.partials){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=freq(midi)*ratio;g.gain.setValueAtTime(weight,t);if(ratio>2&&kind!=="organ")g.gain.exponentialRampToValueAtTime(Math.max(.0001,weight*.12),t+d*.65);o.connect(g);g.connect(filter);o.start(t);o.stop(t+d+.015);}
 if(kind==="vibe"){const lfo=c.createOscillator(),depth=c.createGain(),trem=c.createGain();lfo.type="sine";lfo.frequency.value=5.2;depth.gain.value=.10;trem.gain.value=.90;lfo.connect(depth);depth.connect(trem.gain);amp.connect(trem);trem.connect(out);lfo.start(t);lfo.stop(t+d+.015);}else amp.connect(out);
}
export function jazzDrum(m,t,kind,level,out=m.drumBus){
 const c=m.ctx;if(!out||!c?.createBuffer)return;
 const d=kind==="ride"?.30:kind==="brush"?.18:kind==="cross"?.055:.13;
 const bank=m.jazzNoise||(m.jazzNoise=new Map()),key=kind+":"+c.sampleRate;let buf=bank.get(key);
 if(!buf){const n=Math.max(1,Math.floor(c.sampleRate*d));buf=c.createBuffer(1,n,c.sampleRate);const x=buf.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/n,kind==="brush"?1.4:2);bank.set(key,buf);}
 const src=c.createBufferSource(),filter=c.createBiquadFilter(),amp=c.createGain();src.buffer=buf;filter.type=kind==="ride"?"highpass":"bandpass";filter.frequency.value=kind==="ride"?6800:kind==="brush"?2100:kind==="cross"?1700:950;filter.Q.value=kind==="cross"?3:.7;
 envelope(amp.gain,t,level,d,kind==="brush"?.025:.003);src.connect(filter);filter.connect(amp);amp.connect(out);src.start(t);src.stop(t+d);
 if(kind==="kick"||kind==="cross"||kind==="ride"){const o=c.createOscillator(),g=c.createGain();o.type=kind==="ride"?"triangle":"sine";o.frequency.setValueAtTime(kind==="kick"?88:kind==="cross"?780:5240,t);if(kind==="kick")o.frequency.exponentialRampToValueAtTime(44,t+.07);envelope(g.gain,t,level*(kind==="kick"?2.2:.20),kind==="ride"?.12:.09,.003);o.connect(g);g.connect(out);o.start(t);o.stop(t+.14);}
}
export function scheduleJazz(m,s,t,z){
 const i=s%16,bar=Math.floor(s/16),period=60/z.bpm,chord=z.pad[Math.floor(s/32)%z.pad.length],nextChord=z.pad[(Math.floor(s/32)+1)%z.pad.length],accent=m.bossActive||m.zone===7;
 const latin=z.style==="Latin jazz",fusion=z.style==="Jazz fusion";
 // The shared transport supplies the swung onset. Do not delay it again.
 if(!m.polyrhythmMode&&i%4===0){jazzDrum(m,t,"kick",accent?.10:.066);if(i===4||i===12)jazzDrum(m,t,latin?"cross":"brush",accent?.18:.115);}
 if(i%4===0||i===6||i===14)jazzDrum(m,t,"ride",i%4===0?.065:.043);
 if(!m.polyrhythmMode&&latin&&[3,8,10,15].includes(i))jazzDrum(m,t,"cross",.077);
 if(!m.polyrhythmMode&&fusion&&[2,9,15].includes(i))jazzDrum(m,t,"brush",.07);
 if(i%4===0||(latin&&i===10)){
  const beat=Math.floor(i/4),walk=[chord[0],chord[2],chord[1],bar%2?nextChord[0]-1:chord[3]],note=walk[beat];let midi=z.root-12+note;while(midi<31)midi+=12;while(midi>48)midi-=12;
  jazzVoice(m,t,midi,period*(latin?.62:.90),.23,"bass",m.musicBus);
 }
 if(z.comp.includes(i)){const voicing=chord.slice(1);for(const n of voicing)jazzVoice(m,t,z.root+12+n,period*(i===0?1.15:.64),.041+(accent?.009:0),"piano",m.themeModBus||m.musicBus);}
 if([2,6,10,14].includes(i)&&(bar%2===0||accent||m.menuMode)){
  const degree=z.melody[(bar*3+Math.floor(i/4))%z.melody.length]%z.scale.length;let midi=z.root+24+z.scale[degree];const kind=latin?"piano":fusion||accent?"horn":bar%4===0?"vibe":"horn";
  jazzVoice(m,t,midi,period*.77,kind==="horn"?.085:.075,kind,m.themeModBus||m.musicBus);
 }
 if(accent&&i===0)for(const n of chord.slice(0,3))jazzVoice(m,t,z.root+n,period*1.75,.034,"organ",m.themeModBus||m.musicBus);
}
export const JAZZ_WEAPONS={
 scythe:"horn",needle:"vibe",arc:"organ",acid:"bass",lance:"horn",rail:"piano",whip:"horn",broodshot:"piano",crown:"vibe",mortar:"bass",prism:"vibe",gravity:"organ",chorusfan:"piano",cryospike:"vibe",echobud:"organ"
};

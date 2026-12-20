// Original procedural metal compositions. The quarter-note gameplay clock is
// intentionally the same tempo as Original; audible double-kicks are subdivisions.
const minor=[0,2,3,5,7,8,10],phrygian=[0,1,3,5,7,8,10],diminished=[0,1,3,5,6,8,10],harmonic=[0,2,3,5,7,8,11];
const score=(name,root,bpm,scale,roots,riff,style)=>({name,sub:style+" · "+bpm+" BPM",root,bpm,scale,pad:roots.map(n=>[n,n+7,n+12]),brightness:.83,riff,style});
const riff=(...notes)=>notes;
const P=null;
export const METAL_SCORES=[
 score("Sunlit Shallows",40,92,minor,[0,8,3,10],riff(0,P,0,0,5,P,3,0,0,P,0,7,5,3,P,0),"Doom metal"),
 score("Twilight Drift",45,100,phrygian,[0,1,8,7],riff(0,0,P,1,0,P,3,0,0,0,5,P,1,0,7,P),"Groove metal"),
 score("Midnight Bloom",38,108,harmonic,[0,8,5,7],riff(0,0,0,P,3,0,5,P,0,0,0,7,8,7,3,P),"Progressive metal"),
 score("The Abyss",40,116,phrygian,[0,1,10,6],riff(0,1,0,0,P,0,6,5,0,1,0,0,8,P,7,1),"Death metal"),
 score("Core Chorus",43,124,minor,[0,3,8,10],riff(0,P,7,0,3,0,P,5,0,7,10,P,8,7,5,3),"Melodic metal"),
 score("Ember Vents",42,130,phrygian,[0,1,7,8],riff(0,0,0,1,0,0,0,7,0,0,0,8,5,1,0,P),"Thrash metal"),
 score("Crystal Hush",38,136,harmonic,[0,8,3,7],riff(0,7,0,3,0,8,7,5,0,7,0,11,8,7,3,P),"Neoclassical metal"),
 score("The Maw Beyond",40,142,diminished,[0,6,1,10],riff(0,0,1,0,6,0,0,3,0,0,6,5,1,0,0,6),"Extreme metal")
];
export const METAL_MENU=score("Echogenesis",40,126,minor,[0,8,3,7],riff(0,P,0,3,0,0,7,P,0,0,5,3,0,7,5,P),"Iron overture");
export const METAL_LAB=[
 score("The Labyrinth",41,148,diminished,[0,6,1,10],riff(0,0,6,0,1,0,0,5,0,6,0,0,3,1,0,P),"Bone crypt"),
 score("The Labyrinth",41,148,phrygian,[0,1,8,7],riff(0,1,0,0,7,0,3,0,0,8,0,0,1,5,0,P),"Blood veins"),
 score("The Labyrinth",41,148,harmonic,[0,8,5,7],riff(0,0,7,0,3,0,8,7,0,0,11,0,7,5,3,P),"Molten heart")
];
const freq=m=>440*2**((m-69)/12);
const drive=()=>Float32Array.from({length:1025},(_,i)=>Math.tanh((i/512-1)*4.2)*.72);
const envelope=(g,t,peak,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+d);};
export function metalGuitar(m,t,midi,duration,volume,muted=true,out=m.musicBus,power=true){
 const c=m.ctx;if(!c?.createWaveShaper||!out)return;
 const sum=c.createGain(),shape=c.createWaveShaper(),cab=c.createBiquadFilter(),low=c.createBiquadFilter(),amp=c.createGain();
 sum.gain.value=muted&&power?.30:.25;shape.curve=m.metalDrive||(m.metalDrive=drive());cab.type="lowpass";cab.Q.value=.7;
 cab.frequency.setValueAtTime(muted?3100:4600,t);cab.frequency.exponentialRampToValueAtTime(muted?680:2100,t+duration*.82);
 low.type="highpass";low.frequency.value=72;envelope(amp,t,volume,duration);
 sum.connect(shape);shape.connect(low);low.connect(cab);cab.connect(amp);amp.connect(out);
 // Keep the doubled root on rapid palm-muted chords; single fifth and octave
 // reduce six oscillators to four without removing the power chord.
 const notes=muted&&power?[[-8,0],[8,0],[0,7],[0,12]]:[-8,8].flatMap(detune=>(power?[0,7,12]:[0]).map(interval=>[detune,interval]));
 for(const [detune,interval] of notes){
  const o=c.createOscillator();o.type=interval===12?"triangle":"sawtooth";o.frequency.value=freq(midi+interval);o.detune.value=detune;o.connect(sum);o.start(t);o.stop(t+duration+.012);
 }
}
export function metalDrum(m,t,type,level,out=m.drumBus){
 const c=m.ctx;if(!out||!c?.createBuffer)return;
 const dur=type==="crash"?.48:type==="snare"?.17:type==="hat"?.07:.16;
 const bank=m.metalNoise||(m.metalNoise=new Map()),key=type+":"+c.sampleRate;
 let buf=bank.get(key);if(!buf){const len=Math.max(1,Math.floor(c.sampleRate*dur));buf=c.createBuffer(1,len,c.sampleRate);const data=buf.getChannelData(0);for(let i=0;i<len;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/len,type==="crash"?1.2:2);bank.set(key,buf);}
 const n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();n.buffer=buf;f.type=type==="snare"?"bandpass":"highpass";f.frequency.value=type==="snare"?1800:type==="kick"?3200:6500;f.Q.value=.65;envelope(g,t,level,dur);n.connect(f);f.connect(g);g.connect(out);n.start(t);n.stop(t+dur);
 if(type==="snare"||type==="kick"){const o=c.createOscillator(),a=c.createGain();o.type="sine";o.frequency.setValueAtTime(type==="kick"?118:230,t);o.frequency.exponentialRampToValueAtTime(type==="kick"?48:140,t+.055);envelope(a,t,level*(type==="kick"?2.5:.7),type==="kick"?.115:.095);o.connect(a);a.connect(out);o.start(t);o.stop(t+.12);}
}
export function scheduleMetal(m,s,t,z){
 const i=s%16,period=60/z.bpm,step=period/4,chord=z.pad[Math.floor(s/32)%z.pad.length][0],note=z.riff[i],heavy=m.bossActive||m.zone>=5||m.labTheme!==null;
 // Stable quarter pulse plus audible subdivisions; not extra gameplay beats.
 if(!m.polyrhythmMode&&(i%4===0||((heavy||m.zone>=2)&&[1,3,7,9,11,15].includes(i))))metalDrum(m,t,"kick",i%4===0?.24:.16);
 if(!m.polyrhythmMode&&(i===4||i===12))metalDrum(m,t,"snare",.23);
 if(i===0&&s%32===0)metalDrum(m,t,"crash",.10);else if(i%2===0)metalDrum(m,t,"hat",.045);
 if(note!==null){
  const root=z.root+chord+note;metalGuitar(m,t,root,step*(note===0?.77:.91),.11+Math.min(.035,m.intensity*.035),note===0,m.themeModBus||m.musicBus);
  m._bass(t,freq(root-12),.17,step*.82,.6);
 }
 if(i===0&&s%32===0)metalGuitar(m,t,z.root+chord,period*1.8,.085,false,m.themeModBus||m.musicBus);
 if((m.menuMode||m.zone===4||m.zone===6||m.bossActive)&&[2,6,10,14].includes(i)){
  const degree=(i/2+Math.floor(s/16))%z.scale.length;metalGuitar(m,t,z.root+24+chord+z.scale[degree],step*1.55,m.themeModBus?.012:.065,false,m.themeModBus||m.backgroundInstrumentBus||m.musicBus,false);
 }
}

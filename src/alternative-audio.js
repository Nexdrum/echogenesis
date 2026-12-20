import {staticHarmonicWave} from "./audio-waves.js";
// Acoustic alternative / progressive folk, no distortion or electric power riffs.
const major=[0,2,4,5,7,9,11],minor=[0,2,3,5,7,8,10],dorian=[0,2,3,5,7,9,10],lydian=[0,2,4,6,7,9,11],phrygian=[0,1,3,5,7,8,10];
const make=(name,root,bpm,scale,pad,pattern,melody,style,voice="steel")=>({name,sub:style+" · "+bpm+" BPM",root,bpm,scale,pad,pattern,melody,style,voice,brightness:.68});
export const ALT_SCORES=[
 make("Sunlit Shallows",48,92,major,[[0,4,7,14],[-3,0,4,7],[5,9,12,16],[7,11,14,17]],[0,2,4,6,8,10,12,14],[0,2,4,6,5,3,2,1],"Acoustic indie folk"),
 make("Twilight Drift",45,100,dorian,[[0,3,7,14],[5,9,12,16],[3,7,10,14],[7,10,14,17]],[0,3,6,8,11,14],[0,3,4,6,5,2,4,1],"Dream folk","nylon"),
 make("Midnight Bloom",50,108,minor,[[0,3,7,14],[-4,0,3,7],[3,7,10,14],[5,8,12,15]],[0,2,5,7,8,10,13,15],[0,1,3,4,6,5,3,2],"Chamber folk"),
 make("The Abyss",40,116,phrygian,[[0,3,7,13],[1,5,8,12],[-2,2,5,10],[-4,0,3,8]],[0,3,6,9,12,14],[0,1,3,5,4,3,1,0],"Dark acoustic","nylon"),
 make("Core Chorus",48,124,lydian,[[0,4,7,18],[2,6,9,14],[4,7,11,16],[5,9,12,16]],[0,2,4,7,9,11,13,15],[0,4,3,6,5,2,1,4],"Progressive folk"),
 make("Ember Vents",42,130,dorian,[[0,3,7,14],[5,9,12,14],[3,7,10,15],[7,10,14,19]],[0,3,5,6,8,11,13,14],[0,2,4,5,3,6,4,2],"Rhythmic acoustic"),
 make("Crystal Hush",50,136,lydian,[[0,4,7,14],[2,6,9,16],[4,7,11,18],[-3,1,4,11]],[0,2,5,8,10,12,15],[0,3,6,4,5,2,4,1],"Acoustic art song","nylon"),
 make("The Maw Beyond",40,142,minor,[[0,3,7,14],[1,5,8,12],[6,9,12,15],[-2,2,5,10]],[0,2,3,6,8,10,11,14],[0,1,4,3,6,5,2,1],"Progressive acoustic")
];
export const ALT_MENU=make("Echogenesis",45,126,dorian,[[0,3,7,14],[5,9,12,16],[3,7,10,14],[7,10,14,17]],[0,2,4,6,8,10,12,14],[0,2,4,5,6,4,2,1],"Woodland Reverie","nylon");
export const ALT_LAB=[
 make("The Labyrinth",41,148,minor,[[0,3,7,14],[-4,0,3,7],[5,8,12,15],[7,10,14,17]],[0,3,6,8,11,14],[0,2,4,3,1,5,4,2],"Rootbound","nylon"),
 make("The Labyrinth",41,148,dorian,[[0,3,7,14],[5,9,12,16],[3,7,10,14],[7,10,14,17]],[0,2,5,7,8,10,13,15],[2,4,6,3,1,5,4,0],"Veiled Canopy"),
 make("The Labyrinth",41,148,phrygian,[[0,3,7,13],[1,5,8,12],[6,9,12,15],[-2,2,5,10]],[0,2,3,6,8,10,11,14],[0,1,4,3,6,2,5,1],"Hollowwood")
];
const freq=m=>440*2**((m-69)/12);
const env=(p,t,peak,d,attack=.006)=>{p.setValueAtTime(.0001,t);p.linearRampToValueAtTime(Math.max(.0002,peak),t+Math.min(attack,d*.25));p.exponentialRampToValueAtTime(.0001,t+d);};
const voices={
 steel:{partials:[[1,1],[2,.42],[3,.25],[4,.16],[5,.095],[7,.045]],attack:.004,cut:5200},
 nylon:{partials:[[1,1],[2,.28],[3,.19],[4,.075],[5,.035]],attack:.009,cut:3100},
 bass:{partials:[[1,1],[2,.27],[3,.10]],attack:.008,cut:1200},
 piano:{partials:[[1,.85],[2.001,.32],[3.005,.15],[4.012,.06]],attack:.003,cut:4400},
 harmonic:{partials:[[1,.82],[2,.11],[3,.055]],attack:.006,cut:4800},
 strings:{partials:[[1,.75],[2,.20],[3,.10],[4,.04]],attack:.095,cut:2300}
};
export function altVoice(m,t,midi,duration,peak,kind="steel",out=m.musicBus){
 const c=m.ctx;if(!out||!c?.createOscillator)return;const v=voices[kind]||voices.steel,d=Math.max(.085,duration),amp=c.createGain(),filter=c.createBiquadFilter();
 filter.type="lowpass";filter.Q.value=.55;filter.frequency.setValueAtTime(v.cut,t);filter.frequency.exponentialRampToValueAtTime(Math.max(260,v.cut*(kind==="strings"?.83:.42)),t+d);
 env(amp.gain,t,peak,d,v.attack);filter.connect(amp);amp.connect(out);
 // Static strings need only one oscillator; plucked instruments retain a
 // separately decaying bright harmonic layer rather than one node per partial.
 // Native PeriodicWave tables are cached and band-limited by the audio engine.
 const harmonic=v.partials.every(([ratio])=>Number.isInteger(ratio));
 if(harmonic&&c.createPeriodicWave){
  const sustain=kind==="strings",body=sustain?v.partials:v.partials.filter(([ratio])=>ratio===1),bright=sustain?[]:v.partials.filter(([ratio])=>ratio>1);
  const play=(name,partials,decay)=>{
   if(!partials.length)return;
   const wave=staticHarmonicWave(m,"alt:"+kind+":"+name,partials),o=c.createOscillator();o.setPeriodicWave(wave);o.frequency.value=freq(midi);
   if(decay){const g=c.createGain();g.gain.setValueAtTime(1,t);g.gain.exponentialRampToValueAtTime(.07,t+d*.42);o.connect(g);g.connect(filter);}else o.connect(filter);
   o.start(t);o.stop(t+d+.015);
  };
  play("body",body,false);play("bright",bright,true);
 }else for(const [ratio,weight] of v.partials){const o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.value=freq(midi)*ratio;g.gain.setValueAtTime(weight,t);if(ratio>1&&kind!=="strings")g.gain.exponentialRampToValueAtTime(Math.max(.0001,weight*.07),t+d*Math.max(.17,.75/Math.sqrt(ratio)));o.connect(g);g.connect(filter);o.start(t);o.stop(t+d+.015);}
}
export function altDrum(m,t,kind,level,out=m.drumBus){
 const c=m.ctx;if(!out||!c?.createBuffer)return;
 const d=kind==="cymbal"?.31:kind==="snare"?.15:kind==="shaker"?.065:.16;
 const bank=m.altNoise||(m.altNoise=new Map()),key=kind+":"+c.sampleRate;let buf=bank.get(key);
 if(!buf){const n=Math.max(1,Math.floor(c.sampleRate*d));buf=c.createBuffer(1,n,c.sampleRate);const x=buf.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);bank.set(key,buf);}
 const src=c.createBufferSource(),filter=c.createBiquadFilter(),amp=c.createGain();src.buffer=buf;filter.type=kind==="cymbal"||kind==="shaker"?"highpass":"bandpass";filter.frequency.value=kind==="cymbal"?6100:kind==="shaker"?4500:kind==="snare"?2100:850;filter.Q.value=.7;
 env(amp.gain,t,level,d,.004);src.connect(filter);filter.connect(amp);amp.connect(out);src.start(t);src.stop(t+d);
 if(kind==="kick"||kind==="snare"){const o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.setValueAtTime(kind==="kick"?89:186,t);o.frequency.exponentialRampToValueAtTime(kind==="kick"?43:116,t+.06);env(g.gain,t,level*(kind==="kick"?2.8:.66),.13,.005);o.connect(g);g.connect(out);o.start(t);o.stop(t+.15);}
}
export function scheduleAlt(m,s,t,z){
 const i=s%16,bar=Math.floor(s/16),period=60/z.bpm,step=period/4,chord=z.pad[Math.floor(s/32)%z.pad.length],heavy=m.bossActive||m.zone>=4||m.labTheme!==null;
 if(!m.polyrhythmMode&&i%4===0)altDrum(m,t,"kick",i===0?.105:.06);
 if(!m.polyrhythmMode&&(i===4||i===12))altDrum(m,t,"snare",heavy?.18:.09);
 if(i%4===2)altDrum(m,t,"shaker",.043);
 if(i===0&&s%32===0)altDrum(m,t,"cymbal",.07);
 if(i===0||i===8||heavy&&i===14){let midi=z.root-12+chord[i===8?2:0];while(midi<31)midi+=12;while(midi>48)midi-=12;altVoice(m,t,midi,period*1.55,.20,"bass");}
 const index=z.pattern.indexOf(i);if(index>=0){
  const order=bar%2?[0,2,1,3,2,0,3,1]:[0,1,2,3,2,1,3,2],n=order[index%order.length]%chord.length;
  altVoice(m,t,z.root+12+chord[n],period*1.3,index===0?.12:.089,z.voice,m.themeModBus||m.musicBus);
  if(heavy&&[0,8].includes(i))for(const v of chord.slice(1))altVoice(m,t+.011*((v%4+4)%4),z.root+12+v,period*.94,.038,"steel",m.themeModBus||m.musicBus);
 }
 if([2,6,10,14].includes(i)){const d=z.melody[(bar*3+Math.floor(i/4))%z.melody.length]%z.scale.length;if(bar%2===0||heavy)altVoice(m,t+step*.08,z.root+24+z.scale[d],period*1.22,.072,bar%4===0?"harmonic":"piano",m.themeModBus||m.musicBus);}
 if((heavy||m.menuMode)&&i===0)for(const v of chord.slice(0,3))altVoice(m,t,z.root+v,period*2.6,.032,"strings",m.themeModBus||m.musicBus);
}
export const ALT_WEAPONS={scythe:"steel",needle:"harmonic",arc:"strings",acid:"nylon",lance:"bass",rail:"piano",whip:"nylon",broodshot:"steel",crown:"harmonic",mortar:"bass",prism:"harmonic",gravity:"strings",chorusfan:"piano",cryospike:"harmonic",echobud:"nylon"};

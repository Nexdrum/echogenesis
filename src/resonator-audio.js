// Eight special percussion voices plus a quiet filler per theme. Profiles describe physical percussion
// rather than pitched melodies; all are driven by the exact scheduler onset.
// [name, body Hz, decay, noise mix, noise filter Hz, overtone ratio, pitch drop, level]
export const RESONATOR_PERCUSSION={
 original:{
  universal:["Electronic closed hi-hat",5600,.045,.96,8000,1.41,1,.15],
  rupture:["Sub kick",48,.72,.08,650,1.48,3.2,.64],arc:["Electric hi-hat",4900,.065,.85,7400,1.41,1,.29],venom:["Synth tom",105,.28,.13,1250,1.62,1.9,.46],vortex:["Resonant tom",78,.42,.12,920,1.76,1.55,.48],parasite:["Electronic clap",185,.17,.88,1750,1.8,1.3,.42],cryostasis:["Glass percussion",1250,.32,.16,4800,2.76,1,.36],hemorrhage:["Distorted snare",205,.24,.67,2500,2.17,1.5,.47],inferno:["Noise percussion",560,.20,.93,4100,1.52,1.1,.39]},
 metal:{
  universal:["Tight closed hi-hat",7100,.042,.96,8500,1.53,1,.15],
  rupture:["Gong",76,1.05,.38,1500,2.61,1.22,.61],arc:["Closed hi-hat",6800,.055,.91,8000,1.53,1,.31],venom:["Floor tom",82,.36,.21,1100,1.65,1.8,.51],vortex:["Low tom",63,.48,.18,850,1.8,1.5,.52],parasite:["Snare",190,.22,.76,2200,1.7,1.4,.48],cryostasis:["Splash cymbal",2400,.31,.67,6100,2.29,1,.39],hemorrhage:["Piccolo snare",285,.18,.73,3300,1.68,1.3,.45],inferno:["Open hi-hat",5500,.32,.92,7600,1.47,1,.35]},
 jazz:{
  universal:["Light ride cymbal",2850,.13,.48,6400,2.39,1,.16],
  rupture:["Bass drum",55,.52,.22,670,1.5,2.1,.58],arc:["Ride cymbal",2700,.24,.58,6800,2.39,1,.33],venom:["Conga",168,.27,.19,1800,1.53,1.45,.43],vortex:["Timpani",91,.52,.09,850,1.51,1.22,.48],parasite:["Rimshot",440,.105,.52,3100,2.27,1.1,.43],cryostasis:["Triangle",1800,.55,.08,7000,2.73,1,.32],hemorrhage:["Slap conga",244,.18,.39,2600,1.65,1.4,.43],inferno:["Sizzle cymbal",2100,.37,.82,5700,2.3,1,.35]},
 alternative:{
  universal:["Acoustic shaker",1400,.065,.96,4600,1.8,1,.14],
  rupture:["Gran cassa",45,.78,.19,610,1.51,2.2,.61],arc:["Shaker",1100,.10,.95,4800,1.8,1,.29],venom:["Bodhran",112,.31,.24,1350,1.57,1.4,.45],vortex:["Frame drum",91,.40,.25,1030,1.73,1.3,.46],parasite:["Cajon",165,.17,.70,2100,1.6,1.35,.42],cryostasis:["Glass chimes",960,.54,.08,4200,2.82,1,.33],hemorrhage:["Slit drum",320,.26,.10,2300,1.37,1.18,.44],inferno:["Tambourine",1850,.21,.78,6200,2.37,1,.35]},
 industrial:{
  universal:["Short metallic tick",2400,.055,.60,5200,2.63,1,.16],
  rupture:["Hydraulic impact",51,.76,.54,540,2.3,2.7,.62],arc:["Electrical snap",3900,.06,.67,6600,1.31,1.7,.34],venom:["Pneumatic thud",96,.29,.52,980,1.88,1.85,.47],vortex:["Resonant pipe",121,.52,.21,1150,2.72,1.2,.51],parasite:["Metallic slam",235,.29,.53,2400,2.56,1.3,.48],cryostasis:["Glass strike",1480,.38,.24,5400,3.13,1,.36],hemorrhage:["Hammered steel",310,.28,.45,1800,2.93,1.25,.49],inferno:["Steam burst",720,.30,.96,3900,1.9,1.1,.40]}
};
export function playResonatorPercussion(m,mode,t){
 const c=m.ctx,profile=(RESONATOR_PERCUSSION[m.theme.audio]||RESONATOR_PERCUSSION.original)[mode];if(!profile||!c)return;
 const [,hz,d,n,cut,ratio,drop,level]=profile,out=m.weaponInstrumentBus||m.weaponOut,sources=[];
 const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(level,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(out);
 const hasNoise=c.createBufferSource&&c.createBuffer&&m._noiseBuffer;
 const count=mode==="universal"?1:2;
 for(let i=0;i<count;i++){
  const o=c.createOscillator(),mix=c.createGain(),freq=hz*(i?ratio:1);o.type=mode==="hemorrhage"&&m.theme.audio==="original"?"triangle":"sine";mix.gain.value=(1-(hasNoise?n:0))*(count===1?1:i?.28:.72);o.frequency.setValueAtTime(freq*drop,t);o.frequency.exponentialRampToValueAtTime(freq,t+Math.min(.08,d*.5));o.connect(mix);mix.connect(g);o.start(t);o.stop(t+d+.025);sources.push(o);
 }
 if(hasNoise&&n>.01){const src=c.createBufferSource(),filter=c.createBiquadFilter(),mix=c.createGain();src.buffer=m._noiseBuffer("resonator-"+m.theme.audio+"-"+mode,d,1.7);filter.type=mode==="rupture"?"lowpass":mode==="arc"||mode==="inferno"||mode==="universal"&&["original","metal","alternative"].includes(m.theme.audio)?"highpass":"bandpass";filter.frequency.value=cut;filter.Q.value=.65;mix.gain.value=n;src.connect(filter);filter.connect(mix);mix.connect(g);src.start(t);src.stop(t+d+.025);sources.push(src);}
 let ended=0;for(const s of sources)s.onended=()=>{if(++ended===sources.length)g.disconnect?.();};
 // A release before a scheduled onset cancels that volley and its sound.
 return ()=>{const now=c.currentTime;for(const s of sources)try{s.stop(now);}catch{}g.disconnect?.();};
}

// Theme-specific unpitched colony instruments. Each is a cached mono sample,
// not a new oscillator bank per attack. The three rhythm layers never change.
// name, length, gain, output HP/LP, noise proportion, noise HP/LP, noise decay,
// inharmonic modal frequencies, modal decay, strike offsets, grit, noise hold Hz.
const voice=(name,length,peak,low,high,mix,noiseLow,noiseHigh,noiseDecay,modes,decay,strikes=[0],grit=0,hold=0)=>Object.freeze({name,length,peak,low,high,mix,noiseLow,noiseHigh,noiseDecay,modes,decay,strikes,grit,hold});
export const POLY_PERCUSSION=Object.freeze({
 original:{
  heavy:voice("Crash",1.05,.32,2800,11500,.82,0,0,3.8,[331,487,731,1093,1669,2519,3761,5477,7817],2.5),
  hybrid:voice("Hi-hat",.115,.24,6500,14500,.75,0,0,24,[593,887,1349,2017,3079,4637,6917,9323],18),
  rapid:voice("Ride",.55,.30,3900,12500,.46,0,0,7,[937,1439,2189,3323,4973,7481],4)},
 metal:{
  heavy:voice("China cymbal",.90,.39,650,12400,.78,950,12500,5,[420,613,891,1321,1983,2849,4261,6949],4,[0],.45),
  hybrid:voice("Closed metal hat",.078,.33,2800,13500,.84,3500,14500,48,[1109,1907,2903,4597,7193],37,[0],.30),
  rapid:voice("Ride bell",.25,.37,850,11000,.23,1700,11000,30,[1087,1831,2713,4217,6491],14,[0],.28)},
 jazz:{
  heavy:voice("Brushed splash",.64,.31,900,10500,.87,900,9500,7,[499,733,1201,1997,3407],6,[0,.016,.032]),
  hybrid:voice("Foot chick",.075,.29,1800,11000,.89,2200,10000,60,[1601,2609,4219],45,[0,.007]),
  rapid:voice("Jazz ride",.34,.32,650,10000,.37,1900,10000,15,[821,1277,1901,2963,4733],9)},
 alternative:{
  heavy:voice("Tambourine",.35,.35,800,10600,.43,1500,10000,15,[1399,2141,3301,5189,7309],12,[0,.016,.034]),
  hybrid:voice("Egg shaker",.085,.32,1300,9300,.96,1800,9000,38,[2399,3793],40,[0,.011,.022]),
  rapid:voice("Woodblock",.12,.34,180,6400,.20,400,5500,55,[731,1217,2039,3109],33)},
 industrial:{
  heavy:voice("Steel plate",.62,.38,180,10500,.47,350,10500,9,[189,337,619,1193,2287,4591],6,[0],.55),
  hybrid:voice("Pneumatic tick",.065,.34,900,11200,.92,1300,11000,65,[1703,2801,5309],55,[0],.55),
  rapid:voice("Machine ratchet",.14,.36,240,9500,.54,700,9500,37,[397,877,1579,2909,5209],30,[0,.018,.036],.64)},
 primordial:{
  heavy:voice("Hollow bone drum",.36,.42,100,5500,.38,180,4200,16,[223,379,581,983,1619],11),
  hybrid:voice("Bone click",.075,.36,230,6600,.32,500,5700,65,[859,1433,2447,3907],47),
  rapid:voice("Seed rattle",.13,.34,400,8100,.88,750,7500,35,[1301,2903,4729],33,[0,.016,.033])},
 neoclassical:{
  heavy:voice("Orchestral gong",.76,.39,90,8500,.27,350,7000,8,[197,347,581,1039,1889,3203,5581],5),
  hybrid:voice("Triangle tap",.13,.33,1300,12600,.10,2500,11000,55,[2311,3683,5413,7919,10301],25),
  rapid:voice("Orchestral woodblock",.11,.36,250,7000,.24,700,6500,55,[937,1567,2731,4111],38)},
 spectral:{
  heavy:voice("Resonant glass bowl",.85,.37,170,9200,.10,600,8500,10,[287,469,787,1327,2269,3877],5),
  hybrid:voice("Crystal click",.095,.33,650,11600,.12,1500,10800,60,[1579,2693,4159,7001],32),
  rapid:voice("Struck glass",.23,.35,350,10500,.17,1100,9800,30,[613,1021,1699,2857,4789],15)},
 chiptune:{
  heavy:voice("8-bit noise crash",.30,.35,350,10600,.98,450,11000,14,[311,859],15,[0],.12,9800),
  hybrid:voice("Noise tick",.052,.30,1800,11500,.99,2200,11500,80,[2351],65,[0],.05,15500),
  rapid:voice("Digital pulse click",.10,.34,250,8500,.62,500,8300,49,[557,1111,1789,3221],35,[0],.85,4300)},
 dub:{
  heavy:voice("Dub splash",.58,.36,350,8000,.73,700,8000,8,[431,709,1223,2011,3323],8,[0,.145,.29]),
  hybrid:voice("Muted shaker",.085,.30,800,8000,.95,1000,7600,47,[1801,2999],40,[0,.012]),
  rapid:voice("Dub rim click",.16,.35,180,6200,.30,350,5500,38,[521,997,1687,3011],28,[0,.075])},
 funk:{
  heavy:voice("Cowbell",.31,.38,170,8400,.18,500,7400,23,[557,839,1487,2707,4153],13,[0],.26),
  hybrid:voice("Tight funk hat",.067,.32,2300,12300,.91,3100,12000,64,[2309,3907,6503],53),
  rapid:voice("Agogo bell",.16,.35,300,8200,.16,800,7500,38,[757,1249,2179,3667],24)},
 flamenco:{
  heavy:voice("Palmas abiertas",.20,.40,160,8500,.87,350,8000,24,[337,601,1013,1901],28,[0,.010,.023]),
  hybrid:voice("Castanet click",.065,.36,450,10200,.32,900,9300,80,[1291,2309,3911,6481],59),
  rapid:voice("Palmas sordas",.105,.36,130,5800,.84,240,4700,44,[257,439,733,1321],46,[0,.012])}
});
export function polyPercussionProfile(theme,style){return (POLY_PERCUSSION[theme]||POLY_PERCUSSION.original)[style];}
export function polyPercussionLabels(theme){return ["heavy","hybrid","rapid"].map(style=>polyPercussionProfile(theme,style).name);}
export function synthPolyPercussion(data,sr,p,theme,style){
 // Keep the original Pulse samples byte-for-byte compatible with prior builds.
 let seed=17329,previous=0;
 if(theme==="original"){
  for(let i=0;i<data.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1,t=i/sr;
   const highNoise=(noise-.72*previous)*.58;previous=noise;
   let metal=0;for(let j=0;j<p.modes.length;j++){const hz=p.modes[j];if(hz>=sr*.45)continue;metal+=Math.sin(2*Math.PI*hz*t+j*.79)*Math.exp(-t*(j*.55+p.decay));}
   const ping=metal/p.modes.length,attack=Math.min(1,t/.0015),wash=highNoise*Math.exp(-t*p.noiseDecay);
   data[i]=Math.max(-1,Math.min(1,attack*(p.mix*wash+(1-p.mix)*ping)*1.7));
  }
  return;
 }
 // Render damped, inharmonic resonances with recursive oscillators. A
 // filtered noise transient and optional closely spaced strikes create
 // rattles, claps, and mechanical sounds. No per-hit synthesis overhead.
 const high=Math.min(sr*.44,p.noiseHigh),low=Math.min(high*.9,p.noiseLow),loA=1-Math.exp(-2*Math.PI*low/sr),hiA=1-Math.exp(-2*Math.PI*high/sr),
   strikes=p.strikes.map((t,i)=>({at:Math.round(t*sr),weight:i===0?1:Math.pow(.64,i)})),
   modes=p.modes.filter(hz=>hz<sr*.45).map((hz,j)=>{const theta=2*Math.PI*hz/sr,damp=Math.exp(-(p.decay+j*1.7)/sr);return {re:0,im:0,cs:Math.cos(theta)*damp,sn:Math.sin(theta)*damp,weight:1/Math.sqrt(j+1),phase:j*.79};}),
   modeWeight=modes.reduce((n,m)=>n+m.weight,0)||1,noiseDamp=Math.exp(-p.noiseDecay/sr),hold=Math.max(1,Math.round(sr/(p.hold||sr)));
 let noise=0,slow=0,fast=0,noiseEnv=0,k=0,peak=0;
 for(let i=0;i<data.length;i++){
  while(k<strikes.length&&strikes[k].at===i){const w=strikes[k++].weight;noiseEnv+=w;for(const m of modes){m.re+=w*Math.cos(m.phase);m.im+=w*Math.sin(m.phase);}}
  if(i%hold===0){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise=seed/2147483648-1;}
  slow+=loA*(noise-slow);fast+=hiA*(noise-fast);
  let modal=0;for(const m of modes){modal+=m.im*m.weight;const re=m.re*m.cs-m.im*m.sn;m.im=m.im*m.cs+m.re*m.sn;m.re=re;}
  let x=(p.mix*(fast-slow)*noiseEnv*1.9+(1-p.mix)*modal/modeWeight);
  noiseEnv*=noiseDamp;
  if(p.grit)x=Math.tanh(x*(1+4*p.grit));
  const attack=Math.min(1,i/(sr*.0012)),end=Math.min(1,(data.length-i)/(sr*.008));x*=attack*end;
  data[i]=x;peak=Math.max(peak,Math.abs(x));
 }
 const gain=.82/Math.max(.12,peak);for(let i=0;i<data.length;i++)data[i]*=gain;
}

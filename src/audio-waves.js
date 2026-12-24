// Cache a single band-limited periodic wave for timbres with static, integer
// sine harmonics. It replaces several oscillator/gain pairs with one oscillator.
export function staticHarmonicWave(m,key,partials){
 const c=m.ctx;if(!c?.createPeriodicWave)return null;
 const cache=m.staticHarmonicWaves||(m.staticHarmonicWaves=new Map());
 if(cache.has(key))return cache.get(key);
 const n=Math.max(...partials.map(p=>p[0]))+1,real=new Float32Array(n),imag=new Float32Array(n);
 for(const [harmonic,weight] of partials)imag[harmonic]=weight;
 const wave=c.createPeriodicWave(real,imag,{disableNormalization:true});cache.set(key,wave);return wave;
}

// Combine fixed partials without removing their frequencies. For inharmonic
// decimal ratios, use a shared sub-fundamental (e.g. 2.01 = 201/100).
// Cache per AudioContext; the bounded tables are constructed only once per timbre.
export function compositeWave(m,key,parts){
 const c=m.ctx;if(!c?.createPeriodicWave||!parts.length)return null;
 const cache=m.compositeWaves||(m.compositeWaves=new Map());
 if(cache.has(key))return cache.get(key);
 const divisor=[1,2,4,5,10,20,25,50,100,200,250,500,1000].find(d=>parts.every(([type,r])=>Math.abs(r*d-Math.round(r*d))<1e-6));
 if(!divisor)return null;
 const max=Math.max(...parts.map(([type,r])=>Math.round(r*divisor)*(type==="sine"?1:Math.max(1,Math.floor(48/r)))));
 if(max>2048)return null;
 const real=new Float32Array(max+1),imag=new Float32Array(max+1);
 for(const [type,r,w] of parts){
  const h=Math.round(r*divisor),limit=type==="sine"?1:Math.max(1,Math.floor(48/r));
  for(let k=1;k<=limit;k++){
   let a=0;
   if(type==="sine")a=k===1?1:0;
   else if(type==="triangle")a=k%2?8/(Math.PI*Math.PI*k*k)*(k%4===1?1:-1):0;
   else if(type==="square")a=k%2?4/(Math.PI*k):0;
   else if(type==="sawtooth")a=2/(Math.PI*k)*(k%2?1:-1);
   imag[h*k]+=w*a;
  }
 }
 try{const result={wave:c.createPeriodicWave(real,imag,{disableNormalization:true}),divisor};cache.set(key,result);return result;}catch{return null;}
}
// A group may have a common amplitude contour or a shared pitch glide.
// Return null on older contexts so each caller can retain its original synthesis.
export function playComposite(m,key,parts,t,f,d,out,contour=null,glide=null){
 const c=m.ctx,packed=compositeWave(m,key,parts);if(!packed)return null;
 const o=c.createOscillator();if(!o.setPeriodicWave)return null;
 o.setPeriodicWave(packed.wave);const hz=f/packed.divisor;o.frequency.value=hz;
 if(glide){o.frequency.setValueAtTime(hz*glide[0],t);o.frequency.linearRampToValueAtTime(hz,t+glide[1]);}
 if(contour){const g=c.createGain();contour(g.gain);o.connect(g);g.connect(out);}else o.connect(out);
 o.start(t);o.stop(t+d);return o;
}

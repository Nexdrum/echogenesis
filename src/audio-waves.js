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

// Dedicated continuous boss instruments. Their attack tell is independent of
// the player's sticks. Pitch follows the current two-bar harmonic clock.
const clamp=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
export const BOSS_PROFILES=Object.freeze({
 metal:{types:["sawtooth","sawtooth","triangle","sine"],weights:[.37,.31,.16,.34],ratios:[1,2.006,1.5,1],level:.13,attack:.23},
 jazz:{types:["triangle","sine","sine","sine"],weights:[.55,.29,.18,.15],ratios:[1,2,3,4],level:.37,attack:.33},
 alternative:{types:["triangle","sawtooth","sine","sine"],weights:[.48,.15,.20,.26],ratios:[1,2.003,3,1],level:.35,attack:.42},
 industrial:{types:["sine","sine","triangle","sine"],weights:[.56,.12,.19,.30],ratios:[1,2.71,2,1],level:.32,attack:.24},
 primordial:{types:["sine","sine","sine","triangle"],weights:[.60,.25,.17,.14],ratios:[1,2,3,5],level:.31,attack:.38},
 neoclassical:{types:["triangle","sine","sine","sine"],weights:[.48,.30,.20,.13],ratios:[1,2,3,4],level:.33,attack:.30},
 spectral:{types:["sine","sine","sine","sine"],weights:[.62,.32,.18,.09],ratios:[1,2,5,7],level:.31,attack:.40},
 chiptune:{types:["square","triangle","square","sine"],weights:[.38,.36,.12,.24],ratios:[1,1,2,1],level:.25,attack:.18},
 dub:{types:["sine","triangle","sine","sine"],weights:[.62,.22,.13,.12],ratios:[1,1,2,3],level:.30,attack:.30},
 funk:{types:["triangle","sawtooth","sine","sine"],weights:[.46,.24,.22,.13],ratios:[1,1,2,3],level:.29,attack:.25},
 flamenco:{types:["triangle","sine","sine","sine"],weights:[.53,.27,.13,.08],ratios:[1,2,3,4],level:.28,attack:.30}
});
export function bossTellValues(id,amount){
 const a=clamp(amount);
 switch(id){
 case "metal":return {drive:1.3+4.2*a,feedback:.018+.12*a,cutoff:1300+1300*a,level:1+.10*a};
 case "jazz":return {vibrato:3+24*a,rate:4.1+2.2*a,brightness:650+1350*a,level:1+.23*a};
 case "alternative":return {bow:.12+.34*a,brightness:530+1550*a,pressure:1+2.1*a,vibrato:2+11*a,level:1+.18*a};
 case "primordial":return {brightness:480+1800*a,resonance:.8+3*a,vibrato:2+14*a,level:1+.20*a};
 case "neoclassical":return {brightness:800+2100*a,vibrato:2+18*a,rate:4.2+1.8*a,level:1+.22*a};
 case "spectral":return {brightness:950+2600*a,upper:.09+.28*a,vibrato:1.5+11*a,rate:2.1+2.2*a,level:1+.15*a};
 case "chiptune":return {cutoff:480+2100*a,depth:4+22*a,rate:5+8*a,level:1+.14*a};
 case "dub":return {cutoff:380+1350*a,depth:1+9*a,rate:2.2+2.8*a,level:1+.14*a};
 case "funk":return {cutoff:510+2100*a,depth:2+17*a,rate:4.2+2*a,level:1+.16*a};
 case "flamenco":return {cutoff:620+1850*a,depth:3+19*a,rate:4.8+1.4*a,level:1+.17*a};
 case "industrial":return {fm:.30+2.5*a,ring:.04+.68*a,rate:33+43*a,level:1+.12*a};
 default:return {};
 }
}
export function createBossVoice(c,id,t,root,out,amount=0){
 const profile=BOSS_PROFILES[id];if(!profile||!out)return null;
 const nodes=[],voices=[],partials=[];
 const add=n=>{nodes.push(n);return n;};
 const gain=v=>{const n=add(c.createGain());n.gain.value=v;return n;};
 const filter=(type,hz,q=.7)=>{const n=add(c.createBiquadFilter());n.type=type;n.frequency.value=hz;n.Q.value=q;return n;};
 const osc=(type,hz)=>{const o=c.createOscillator();o.type=type;o.frequency.value=hz;voices.push(o);return o;};
 const sum=gain(.76),expression=gain(1),envelope=gain(.0001);
 envelope.gain.setValueAtTime(.0001,t);envelope.gain.linearRampToValueAtTime(profile.level,t+profile.attack);
 expression.connect(envelope);envelope.connect(out);
 for(let i=0;i<4;i++){const o=osc(profile.types[i],root*profile.ratios[i]),g=gain(profile.weights[i]);o.connect(g);g.connect(sum);partials.push({o,g});}
 const p={};let currentRoot=root,tell=clamp(amount);
 if(id==="metal"){
  const pre=gain(1),sh=add(c.createWaveShaper()),cab=filter("lowpass",1300,1.0),high=filter("highpass",42);
  sh.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh((i/512-1)*3)*.72);
  sum.connect(pre);pre.connect(sh);sh.connect(high);high.connect(cab);cab.connect(expression);
  // A restrained, rising fifth harmonic behaves like controlled guitar feedback.
  const feedback=osc("sine",root*3.002),feedbackGain=gain(.025);feedback.connect(feedbackGain);feedbackGain.connect(cab);Object.assign(p,{pre,cab,feedback,feedbackGain});
 }else if(id==="jazz"){
  const bell=filter("lowpass",650,1.15),vib=osc("sine",4.1),depth=gain(3);
  vib.connect(depth);for(const {o} of partials)depth.connect(o.detune);
  sum.connect(bell);bell.connect(expression);Object.assign(p,{bell,vib,depth});
 }else if(id==="alternative"){
  const body=filter("peaking",220,1.1),bow=filter("lowpass",530,.82),vib=osc("sine",4.6),depth=gain(2);
  vib.connect(depth);for(const {o} of partials)depth.connect(o.detune);
  sum.connect(body);body.connect(bow);bow.connect(expression);Object.assign(p,{body,bow,vib,depth});
 }else if(id==="primordial"){
  const cavity=filter("lowpass",480,.8),vib=osc("sine",3.1),depth=gain(2);
  vib.connect(depth);for(const {o} of partials)depth.connect(o.detune);sum.connect(cavity);cavity.connect(expression);Object.assign(p,{cavity,depth});
 }else if(id==="neoclassical"){
  const organ=filter("lowpass",800,.8),vib=osc("sine",4.2),depth=gain(2);vib.connect(depth);for(const {o} of partials)depth.connect(o.detune);sum.connect(organ);organ.connect(expression);Object.assign(p,{organ,vib,depth});
 }else if(id==="spectral"){
  const spectrum=filter("lowpass",950,.9),vib=osc("sine",2.1),depth=gain(1.5);vib.connect(depth);depth.connect(partials[2].o.detune);depth.connect(partials[3].o.detune);sum.connect(spectrum);spectrum.connect(expression);Object.assign(p,{spectrum,vib,depth});
 }else if(id==="chiptune"){
  const chipFilter=filter("lowpass",480,1.2),vib=osc("square",5),depth=gain(4);vib.connect(depth);depth.connect(partials[2].o.detune);sum.connect(chipFilter);chipFilter.connect(expression);Object.assign(p,{chipFilter,vib,depth});
 }else if(id==="dub"){
  const dubFilter=filter("lowpass",380,1.0),vib=osc("sine",2.2),depth=gain(1);vib.connect(depth);depth.connect(partials[3].o.detune);sum.connect(dubFilter);dubFilter.connect(expression);Object.assign(p,{dubFilter,vib,depth});
 }else if(id==="funk"){
  const funkFilter=filter("lowpass",510,1.6),vib=osc("sine",4.2),depth=gain(2);vib.connect(depth);depth.connect(partials[1].o.detune);sum.connect(funkFilter);funkFilter.connect(expression);Object.assign(p,{funkFilter,vib,depth});
 }else if(id==="flamenco"){
  const flamencoFilter=filter("lowpass",510,1.6),vib=osc("sine",4.2),depth=gain(2);vib.connect(depth);depth.connect(partials[1].o.detune);sum.connect(flamencoFilter);flamencoFilter.connect(expression);Object.assign(p,{flamencoFilter,vib,depth});
 }else{
  const mod=gain(root*.30),ring=osc("sine",33),ringDepth=gain(.04),ringAmp=gain(.96),grit=add(c.createWaveShaper());
  grit.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh((i/512-1)*3.5)*.74);
  partials[1].o.connect(mod);mod.connect(partials[0].o.frequency);ring.connect(ringDepth);ringDepth.connect(ringAmp.gain);
  sum.connect(grit);grit.connect(ringAmp);ringAmp.connect(expression);Object.assign(p,{mod,ring,ringDepth,ringAmp});
 }
 function apply(a,at,immediate=false){
  tell=clamp(a);const v=bossTellValues(id,tell);
  const set=(param,value)=>{if(immediate)param.value=value;else param.setTargetAtTime(value,at,.06);};
  set(expression.gain,v.level);
  if(id==="metal"){set(p.pre.gain,v.drive);set(p.feedbackGain.gain,v.feedback);set(p.cab.frequency,v.cutoff);}
  else if(id==="jazz"){set(p.depth.gain,v.vibrato);set(p.vib.frequency,v.rate);set(p.bell.frequency,v.brightness);}
  else if(id==="alternative"){set(partials[1].g.gain,v.bow);set(p.body.gain,v.pressure);set(p.bow.frequency,v.brightness);set(p.depth.gain,v.vibrato);}
  else if(id==="primordial"){set(p.cavity.frequency,v.brightness);set(p.cavity.Q,v.resonance);set(p.depth.gain,v.vibrato);}
  else if(id==="neoclassical"){set(p.organ.frequency,v.brightness);set(p.depth.gain,v.vibrato);set(p.vib.frequency,v.rate);}
  else if(id==="spectral"){set(p.spectrum.frequency,v.brightness);set(partials[3].g.gain,v.upper);set(p.depth.gain,v.vibrato);set(p.vib.frequency,v.rate);}
  else if(id==="chiptune"){set(p.chipFilter.frequency,v.cutoff);set(p.depth.gain,v.depth);set(p.vib.frequency,v.rate);}
  else if(id==="dub"){set(p.dubFilter.frequency,v.cutoff);set(p.depth.gain,v.depth);set(p.vib.frequency,v.rate);}
  else if(id==="funk"){set(p.funkFilter.frequency,v.cutoff);set(p.depth.gain,v.depth);set(p.vib.frequency,v.rate);}
  else if(id==="flamenco"){set(p.flamencoFilter.frequency,v.cutoff);set(p.depth.gain,v.depth);set(p.vib.frequency,v.rate);}
  else{set(p.mod.gain,currentRoot*v.fm);set(p.ring.frequency,v.rate);set(p.ringDepth.gain,v.ring);set(p.ringAmp.gain,1-v.ring*.75);}
 }
 apply(tell,t,true);for(const o of voices)o.start(t);
 const cleanup=()=>{for(const n of [...voices,...nodes])try{n.disconnect();}catch{}};
 // All nodes are retired with the final scheduled oscillator, not a JS timer.
 voices[0].onended=cleanup;
 return {id,voices,gain:envelope,parameters:p,partials,expression,
  retune(hz,at){currentRoot=hz;for(let i=0;i<partials.length;i++)partials[i].o.frequency.setTargetAtTime(hz*profile.ratios[i],at,.065);if(p.feedback)p.feedback.frequency.setTargetAtTime(hz*3.002,at,.065);if(p.mod)p.mod.gain.setTargetAtTime(hz*bossTellValues(id,tell).fm,at,.065);},
  tell(a,at){apply(a,at);}
 };
}

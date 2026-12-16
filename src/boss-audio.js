// Dedicated continuous boss instruments. Their attack tell is independent of
// the player's sticks. Pitch follows the current two-bar harmonic clock.
const clamp=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
export const BOSS_PROFILES=Object.freeze({
 metal:{types:["sawtooth","sawtooth","triangle","sine"],weights:[.37,.31,.16,.34],ratios:[1,2.006,1.5,1],level:.31,attack:.23},
 jazz:{types:["triangle","sine","sine","sine"],weights:[.55,.29,.18,.15],ratios:[1,2,3,4],level:.37,attack:.33},
 alternative:{types:["triangle","sawtooth","sine","sine"],weights:[.48,.15,.20,.26],ratios:[1,2.003,3,1],level:.35,attack:.42},
 industrial:{types:["sine","sine","triangle","sine"],weights:[.56,.12,.19,.30],ratios:[1,2.71,2,1],level:.32,attack:.24}
});
export function bossTellValues(id,amount){
 const a=clamp(amount);
 switch(id){
 case "metal":return {drive:1.3+4.2*a,feedback:.025+.23*a,cutoff:1300+1300*a,level:1+.10*a};
 case "jazz":return {vibrato:3+24*a,rate:4.1+2.2*a,brightness:650+1350*a,level:1+.23*a};
 case "alternative":return {bow:.12+.34*a,brightness:530+1550*a,pressure:1+2.1*a,vibrato:2+11*a,level:1+.18*a};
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

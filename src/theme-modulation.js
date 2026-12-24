// Continuous, theme-specific musical expression. All paths terminate at musicOutput.
// Drums, boss warnings, DNA and weapons are not routed through these effects.
const clamp=v=>Math.max(-1,Math.min(1,Number.isFinite(v)?v:0));
const between=(x,min,mid,max)=>x<0?mid+(mid-min)*x:mid+(max-mid)*x;
export const MODULATION_LABELS=Object.freeze({
 original:{move:"Pad filter",aim:"Chord delay"},
 metal:{move:"Saturation",aim:"Guitar wah"},
 jazz:{move:"Tremolo",aim:"Tone"},
 alternative:{move:"Room ambience",aim:"Body resonance"},
 industrial:{move:"Ring modulation",aim:"Resonant filter"},
 primordial:{move:"Membrane resonance",aim:"Overtone emphasis"},
 neoclassical:{move:"Orchestral swell",aim:"Articulation"},
 spectral:{move:"Harmonic bloom",aim:"Sympathetic resonance"},
 chiptune:{move:"Pulse width",aim:"FM index"},
 dub:{move:"Tape echo feedback",aim:"Echo subdivision"},
 funk:{move:"Funk wah",aim:"Phaser depth"},
 flamenco:{move:"String resonance",aim:"Acoustic articulation"}
});
export function modulationValues(id,y=0,x=0){
 y=clamp(y);x=clamp(x);
 switch(id){
 case "metal":return {frequency:850*Math.pow(y<0?2600/850:290/850,Math.abs(y)),wahGain:11*Math.abs(y),wahQ:1.1+1.3*Math.abs(y),drive:between(x,1,2.2,7),blend:between(x,0,.10,.65)};
 case "jazz":return {tone:between(-y,-15,0,9),depth:between(x,0,.10,.52)};
 case "alternative":return {body:between(y,-8,0,9),room:between(x,0,.8,2.5)};
 case "primordial":return {frequency:between(x,180,390,820),q:between(x,.65,1.2,3.2),body:between(x,-3,1,7),air:between(y,-9,0,9)};
 case "neoclassical":return {swell:between(x,.64,1,1.24),cutoff:2400*Math.pow(y<0?900/2400:7600/2400,Math.abs(y)),presence:between(y,-4,0,4)};
 case "spectral":return {bloom:between(x,-9,0,7),resonance:between(y,.01,.10,.38),frequency:1100*Math.pow(y<0?450/1100:2600/1100,Math.abs(y))};
 case "chiptune":return {duty:between(x,.50,.3125,.125),fmIndex:between(y,.35,1.2,2.8)};
 case "dub":return {feedback:between(x,.08,.34,.68),blend:between(y,0,.5,1)};
 case "funk":return {cutoff:850*Math.pow(3,x),blend:between(y,0,.16,.42)};
 case "flamenco":return {body:between(x,-3,0,8),air:between(y,-7,0,6)};
 case "industrial":return {frequency:2200*Math.pow(y<0?7000/2200:340/2200,Math.abs(y)),q:.7+Math.abs(y)*3,depth:between(x,0,.07,.65)};
 default:return {};
 }
}
export function createThemeModulation(c,id,out,verb){
 if(id==="original"||!out)return null;
 const gain=(v=1)=>{const n=c.createGain();n.gain.value=v;return n;};
 const filter=(type,hz,q=.7)=>{const n=c.createBiquadFilter();n.type=type;n.frequency.value=hz;n.Q.value=q;return n;};
 const input=gain(),p={},nodes=[input];let oscillator=null;
 const add=n=>{nodes.push(n);return n;};
 const dry=add(gain(.8));
 dry.connect(out);
 if(id==="metal"){
  const wah=add(filter("peaking",850,1.1)),clean=add(gain()),pre=add(gain()),shape=add(c.createWaveShaper()),wet=add(gain());
  shape.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh((i/512-1)*5)*.42);
  input.connect(wah);wah.connect(clean);clean.connect(dry);wah.connect(pre);pre.connect(shape);shape.connect(wet);wet.connect(dry);
  Object.assign(p,{wah,clean,pre,wet});
 }else if(id==="jazz"){
  const tone=add(filter("highshelf",1400)),amp=add(gain()),lfoGain=add(gain(0));
  oscillator=c.createOscillator();oscillator.type="sine";oscillator.frequency.value=5.2;oscillator.connect(lfoGain);lfoGain.connect(amp.gain);oscillator.start();
  input.connect(tone);tone.connect(amp);amp.connect(dry);Object.assign(p,{tone,amp,lfoGain});
 }else if(id==="alternative"){
  const body=add(filter("peaking",330,.85)),send=add(gain());
  input.connect(body);body.connect(dry);body.connect(send);if(verb)send.connect(verb);Object.assign(p,{body,send});
 }else if(id==="industrial"){
  const sweep=add(filter("lowpass",2200)),amp=add(gain()),mod=add(gain(0));
  oscillator=c.createOscillator();oscillator.type="sine";oscillator.frequency.value=43;oscillator.connect(mod);mod.connect(amp.gain);oscillator.start();
  input.connect(sweep);sweep.connect(amp);amp.connect(dry);Object.assign(p,{sweep,amp,mod});
 }else if(id==="primordial"){
  const body=add(filter("peaking",390,1.2)),air=add(filter("highshelf",1300));
  input.connect(body);body.connect(air);air.connect(dry);Object.assign(p,{body,air});
 }else if(id==="neoclassical"){
  const tone=add(filter("lowpass",2400,.7)),presence=add(filter("highshelf",1800)),swell=add(gain(1));
  input.connect(tone);tone.connect(presence);presence.connect(swell);swell.connect(dry);Object.assign(p,{tone,presence,swell});
 }else if(id==="spectral"){
  const bloom=add(filter("highshelf",1200)),res=add(filter("bandpass",1100,2.1)),wet=add(gain(.10));
  input.connect(bloom);bloom.connect(dry);bloom.connect(res);res.connect(wet);wet.connect(dry);if(verb)wet.connect(verb);Object.assign(p,{bloom,res,wet});
 }else if(id==="chiptune"){input.connect(dry);Object.assign(p,{duty:.3125,fmIndex:1.2});
 }else if(id==="dub"){
  input.connect(dry);const eighth=add(c.createDelay(2)),dotted=add(c.createDelay(2));eighth.delayTime.value=.30;dotted.delayTime.value=.45;const wetA=add(gain(.18)),wetB=add(gain(.18)),fbA=add(gain(.34)),fbB=add(gain(.34)),aTone=add(filter("lowpass",1700)),bTone=add(filter("lowpass",1400)),aHigh=add(filter("highpass",170)),bHigh=add(filter("highpass",170));
  for(const [delay,wet,fb,lp,hp] of [[eighth,wetA,fbA,aTone,aHigh],[dotted,wetB,fbB,bTone,bHigh]]){input.connect(delay);delay.connect(lp);lp.connect(hp);hp.connect(wet);wet.connect(out);hp.connect(fb);fb.connect(delay);}Object.assign(p,{eighth,dotted,wetA,wetB,fbA,fbB,beat:null});
 }else if(id==="funk"){
  const wah=add(filter("bandpass",850,1.6)),clean=add(gain(.78)),wahWet=add(gain(.24)),phaseWet=add(gain(.16)),phaseDry=add(gain(.84)),lfoGain=add(gain(190));oscillator=c.createOscillator();oscillator.type="sine";oscillator.frequency.value=.63;oscillator.connect(lfoGain);oscillator.start();const phases=[420,720,1120,1680].map(h=>add(filter("allpass",h,.75)));input.connect(clean);input.connect(wah);wah.connect(wahWet);clean.connect(phaseDry);wahWet.connect(phaseDry);phaseDry.connect(dry);clean.connect(phases[0]);wahWet.connect(phases[0]);for(let i=0;i<phases.length;i++){lfoGain.connect(phases[i].frequency);if(i)phases[i-1].connect(phases[i]);}phases[3].connect(phaseWet);phaseWet.connect(dry);Object.assign(p,{wah,phaseWet,phaseDry});
 }else if(id==="flamenco"){
  const body=add(filter("peaking",330,2.1)),air=add(filter("highshelf",1900));input.connect(body);body.connect(air);air.connect(dry);Object.assign(p,{body,air});
 }else return null;
 // Physical left Y now controls the stronger effect (up increases it).
 // Physical right X controls the former tone axis (right equals former up).
 const targets=new Map();
 let y=0,x=0;
 function apply(immediate=false){
  const v=modulationValues(id,y,x),t=c.currentTime;
  const set=(param,val)=>{if(targets.get(param)===val)return;targets.set(param,val);if(immediate)param.value=val;else param.setTargetAtTime(val,t,.075);};
  if(id==="metal"){set(p.wah.frequency,v.frequency);set(p.wah.Q,v.wahQ);set(p.wah.gain,v.wahGain);set(p.pre.gain,v.drive);set(p.clean.gain,1-v.blend*.75);set(p.wet.gain,v.blend*.65);}
  if(id==="jazz"){set(p.tone.gain,v.tone);set(p.amp.gain,1-v.depth*.5);set(p.lfoGain.gain,v.depth*.5);}
  if(id==="alternative"){set(p.body.gain,v.body);set(p.send.gain,v.room);}
  if(id==="primordial"){set(p.body.frequency,v.frequency);set(p.body.Q,v.q);set(p.body.gain,v.body);set(p.air.gain,v.air);}
  if(id==="neoclassical"){set(p.tone.frequency,v.cutoff);set(p.presence.gain,v.presence);set(p.swell.gain,v.swell);}
  if(id==="spectral"){set(p.bloom.gain,v.bloom);set(p.res.frequency,v.frequency);set(p.wet.gain,v.resonance);}
  if(id==="chiptune"){p.duty=v.duty;p.fmIndex=v.fmIndex;}
  if(id==="dub"){set(p.fbA.gain,v.feedback);set(p.fbB.gain,v.feedback);set(p.wetA.gain,.36*(1-v.blend));set(p.wetB.gain,.36*v.blend);}
  if(id==="funk"){set(p.wah.frequency,v.cutoff);set(p.phaseWet.gain,v.blend);set(p.phaseDry.gain,1-v.blend);}
  if(id==="flamenco"){set(p.body.gain,v.body);set(p.air.gain,v.air);}
  if(id==="industrial"){set(p.sweep.frequency,v.frequency);set(p.sweep.Q,v.q);set(p.amp.gain,1-v.depth);set(p.mod.gain,v.depth);}
 }
 apply(true);
 return {id,input,parameters:p,move(v,active){const next=active?Math.round(-clamp(v)*100)/100:0;if(next===x)return;x=next;apply();},aim(v,active){const next=active?Math.round(-clamp(v)*100)/100:0;if(next===y)return;y=next;apply();},dispose(){try{oscillator?.stop();oscillator?.disconnect();}catch{}for(const n of nodes)try{n.disconnect();}catch{}}};
}

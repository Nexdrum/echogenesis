// Continuous, theme-specific musical expression. All paths terminate at musicOutput.
// Drums, boss warnings, DNA and weapons are not routed through these effects.
const clamp=v=>Math.max(-1,Math.min(1,Number.isFinite(v)?v:0));
const between=(x,min,mid,max)=>x<0?mid+(mid-min)*x:mid+(max-mid)*x;
export const MODULATION_LABELS=Object.freeze({
 original:{move:"Pad filter",aim:"Chord delay"},
 metal:{move:"Saturation",aim:"Guitar wah"},
 jazz:{move:"Tremolo",aim:"Tone"},
 alternative:{move:"Room ambience",aim:"Body resonance"},
 industrial:{move:"Ring modulation",aim:"Resonant filter"}
});
export function modulationValues(id,y=0,x=0){
 y=clamp(y);x=clamp(x);
 switch(id){
 case "metal":return {frequency:850*Math.pow(y<0?2600/850:290/850,Math.abs(y)),wahGain:11*Math.abs(y),wahQ:1.1+1.3*Math.abs(y),drive:between(x,1,2.2,7),blend:between(x,0,.10,.65)};
 case "jazz":return {tone:between(-y,-15,0,9),depth:between(x,0,.10,.52)};
 case "alternative":return {body:between(y,-8,0,9),room:between(x,0,.8,2.5)};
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
  if(id==="industrial"){set(p.sweep.frequency,v.frequency);set(p.sweep.Q,v.q);set(p.amp.gain,1-v.depth);set(p.mod.gain,v.depth);}
 }
 apply(true);
 return {id,input,parameters:p,move(v,active){const next=active?Math.round(-clamp(v)*100)/100:0;if(next===x)return;x=next;apply();},aim(v,active){const next=active?Math.round(-clamp(v)*100)/100:0;if(next===y)return;y=next;apply();},dispose(){try{oscillator?.stop();oscillator?.disconnect();}catch{}for(const n of nodes)try{n.disconnect();}catch{}}};
}

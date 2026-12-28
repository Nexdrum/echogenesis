// Musical component effects. No combat state is modified. All amounts are
// bounded, with diminishing returns; a fusion never multiplies graph size.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const amount=n=>Number.isFinite(n)&&n>0?clamp(.55+.22*(Math.log2(1+n)-1)):0;
export const MUTATION_AUDIO_ENABLED=true; // one switch restores legacy synthesis
export function mutationFX(c){
 const s=k=>MUTATION_AUDIO_ENABLED?amount(c?.[k]):0;
 const room=s("resonance"),spread=s("refraction");
 return {rupture:s("rupture"),pierce:s("pierce"),arc:s("chain"),venom:s("venom"),impact:s("force"),focus:s("focus"),tether:s("pull"),parasite:s("parasite"),room,inferno:s("inferno"),spread,vortex:s("vortex"),fission:s("fission"),frost:s("frost"),echo:s("echo"),harmonic:s("harmonic"),drain:s("drain"),roomSize:room?clamp(.15+.48*room+.56*spread):0};
}
export function mutationSignature(c){return Object.keys(c||{}).filter(k=>c[k]>0).sort().map(k=>k+":"+c[k]).join("|");}
export function mutationSlot(entry,bpm=120){
 const period=Number.isFinite(entry?.period)&&entry.period>0?entry.period:60/(Number(bpm)||120),swing=clamp(Number(entry?.swing)||0,0,.8);
 return Math.max(.018,period/4*((entry?.step||0)%4<2?1+swing:1-swing));
}
export function mutationVoice(mod,fx){
 return {...mod,drive:clamp(Math.max(mod.drive,fx.inferno*.95,fx.parasite&&fx.harmonic?fx.harmonic*.28:0)),chorus:clamp(Math.max(mod.chorus,fx.parasite*.85,fx.harmonic*.72,fx.frost*.80)),tail:mod.tail*(1+fx.frost*.55),ratio:fx.parasite?.5:fx.harmonic?2:2**(9/1200)};
}
const curves=new Map();
export function mutationDriveCurve(drive,scale=2.5){
 const key=scale+":"+Math.round(clamp(drive)*16),k=1+Number(key.split(":")[1])/16*scale;
 if(!curves.has(key))curves.set(key,Float32Array.from({length:129},(_,i)=>Math.tanh(k*(i/64-1))/Math.tanh(k)));
 return curves.get(key);
}
const set=(p,v,t)=>{if(p?.setValueAtTime)p.setValueAtTime(v,t);else if(p)p.value=v;};
const ramp=(p,v,t)=>{if(p?.linearRampToValueAtTime)p.linearRampToValueAtTime(v,t);else set(p,v,t);};
const target=(p,v,t,tau=.012)=>{if(p?.setTargetAtTime)p.setTargetAtTime(v,t,tau);else if(p)p.value=v;};
const exp=(p,v,t)=>{if(p?.exponentialRampToValueAtTime)p.exponentialRampToValueAtTime(v,t);else ramp(p,v,t);};
const disconnect=n=>{try{n?.disconnect?.();}catch{}};
export function disposeMutationNodes(nodes){for(const n of nodes||[])disconnect(n);}
// Fission uses the same oscillator(s) and two gain envelopes within one
// audible subdivision, including swing. Rupture shortens the transient.
export function mutationEnvelope(p,t,duration,peak,attack,fx,slot,floor=.001){
 if(!fx.fission&&!fx.rupture&&!fx.impact&&!fx.frost){set(p,floor,t);ramp(p,peak,t+attack);exp(p,floor,t+duration);return;}
 const count=fx.fission?2:1,span=fx.fission?slot:duration,part=span/count;
 for(let i=0;i<count;i++){
  const start=t+i*part,end=start+part,atk=Math.min(part*.22,attack*(1-.65*fx.rupture-.30*fx.impact));
  set(p,floor,start);ramp(p,peak*(1+fx.impact*.12),start+Math.max(.001,atk));
  if(fx.frost&&!fx.rupture){ramp(p,peak*.65,start+part*.65);}
  exp(p,floor,Math.max(start+atk+.001,end-.001-part*.35*fx.rupture));
  set(p,floor,end);
 }
}
export function mutationPitch(param,hz,t,span,fx,glide=false,min=10){
 if(!param)return;
 if(fx.tether){param.cancelScheduledValues?.(t);set(param,hz,t);exp(param,Math.max(min,hz*2**(-3*fx.tether/12)),t+span*.68);ramp(param,hz,t+span*.98);}
 else if(glide){param.cancelScheduledValues?.(t);target(param,hz,t,.012);}else set(param,hz,t);
}
// Shared, bounded stereo room returns (two sizes, lazily allocated) and
// a tempo-synchronized feedback delay per combat/preview destination.
const spaces=new WeakMap(),roomBuffers=new WeakMap();
function space(c,out){let map=spaces.get(c);if(!map){map=new Map();spaces.set(c,map);}let s=map.get(out);if(!s){s={nodes:[],out};map.set(out,s);}return s;}
function room(c,s,key,duration){
 if(s[key])return s[key];if(!c.createConvolver||!c.createBuffer)return null;
 const conv=c.createConvolver(),g=c.createGain(),rate=c.sampleRate||44100;
 // ConvolverNode requires an impulse at its own context sample rate.
 // Reuse each immutable impulse in both combat and editor previews.
 let bank=roomBuffers.get(c);if(!bank){bank=new Map();roomBuffers.set(c,bank);}
 let buf=bank.get(key);
 if(!buf){const len=Math.max(1,Math.round(rate*duration));buf=c.createBuffer(2,len,rate);let seed=key==="small"?12345:67890;
  for(let ch=0;ch<2;ch++){const data=buf.getChannelData(ch);for(let i=0;i<len;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const decay=1-i/len;data[i]=(seed/4294967296*2-1)*decay*decay*decay*Math.min(1,i/(rate*.009));}}
  bank.set(key,buf);
 }
 conv.buffer=buf;g.gain.value=.75;conv.connect(g);g.connect(s.out);s.nodes.push(conv,g);return s[key]=conv;
}
function echo(c,s,period,t){
 if(!c.createDelay)return null;let d=s.echo;
 if(!d){const delay=c.createDelay(1),feedback=c.createGain(),lp=c.createBiquadFilter(),g=c.createGain();delay.delayTime.value=clamp(period*.5,.045,.8);feedback.gain.value=.26;lp.type="lowpass";lp.frequency.value=3100;g.gain.value=.7;delay.connect(lp);lp.connect(feedback);feedback.connect(delay);lp.connect(g);g.connect(s.out);s.nodes.push(delay,feedback,lp,g);d=s.echo={delay,period};}
 if(Math.abs(period-d.period)>.004){target(d.delay.delayTime,clamp(period*.5,.045,.8),t,.035);d.period=period;}return d.delay;
}
function reflection(c,s){if(s.reflection)return s.reflection;if(!c.createDelay)return null;
 const input=c.createGain();s.nodes.push(input);
 for(const [delay,pan] of [[.013,-.7],[.023,.7]]){const d=c.createDelay(.1),g=c.createGain();d.delayTime.value=delay;g.gain.value=.36;input.connect(d);d.connect(g);s.nodes.push(d,g);if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(s.out);s.nodes.push(p);}else g.connect(s.out);}return s.reflection=input;
}
export function disposeMutationSpace(c,out){const map=spaces.get(c),s=map?.get(out);if(!s)return;try{s.ringOsc?.stop(c.currentTime);}catch{}disposeMutationNodes(s.nodes);map.delete(out);}
const needsRack=(fx,persistent)=>fx.pierce||fx.impact||fx.focus||fx.vortex||fx.venom||fx.arc||fx.room||fx.spread||fx.echo||fx.drain||persistent&&(fx.fission||fx.rupture||fx.frost);
function shelf(c,type,hz){const f=c.createBiquadFilter();f.type=type;f.frequency.value=hz;if(f.gain)f.gain.value=0;return f;}
// A persistent voice reuses one rack. A transient voice only creates the
// nodes that its component needs. No extra modulation oscillator per note:
// Arc uses a single bounded ring oscillator; Venom uses two allpass stages.
export function mutationRack(m,source,out,fx,holder=null){
 const c=m.ctx;
 if(!c?.createGain||!source?.disconnect||(!holder?.mutationRack&&!needsRack(fx,!!holder)))return null;
 let rack=holder?.mutationRack;
 if(!rack){
  const gate=c.createGain();gate.gain.value=1;
  source.disconnect(out);source.connect(gate);gate.connect(out);
  rack={nodes:[gate],osc:[],sends:{},gate,output:gate,tail:source,out,source,persistent:!!holder};
  if(holder)holder.mutationRack=rack;
 }
 const add=n=>(rack.nodes.push(n),n);
 const insert=(input,output=input)=>{rack.tail.disconnect(rack.gate);rack.tail.connect(input);output.connect(rack.gate);rack.tail=output;};
 if(fx.impact&&!rack.bass){rack.bass=add(shelf(c,"lowshelf",210));insert(rack.bass);}
 if(fx.pierce&&!rack.treble){rack.treble=add(shelf(c,"highshelf",2100));insert(rack.treble);}
 if((fx.focus||fx.vortex)&&!rack.bp){const input=add(c.createGain()),bp=add(c.createBiquadFilter()),dry=add(c.createGain()),wet=add(c.createGain()),sum=add(c.createGain());bp.type="bandpass";bp.frequency.value=1100;bp.Q.value=1.2;dry.gain.value=1;wet.gain.value=0;input.connect(dry);dry.connect(sum);input.connect(bp);bp.connect(wet);wet.connect(sum);insert(input,sum);Object.assign(rack,{bp,bpDry:dry,bpWet:wet});}
 if(fx.venom&&!rack.phase){const input=add(c.createGain()),f1=add(c.createBiquadFilter()),f2=add(c.createBiquadFilter()),dry=add(c.createGain()),wet=add(c.createGain()),sum=add(c.createGain());for(const f of [f1,f2]){f.type="allpass";f.frequency.value=500;f.Q.value=.8;}dry.gain.value=1;wet.gain.value=0;input.connect(dry);dry.connect(sum);input.connect(f1);f1.connect(f2);f2.connect(wet);wet.connect(sum);insert(input,sum);Object.assign(rack,{phase:[f1,f2],phaseDry:dry,phaseWet:wet});}
 if(fx.arc&&!rack.ring){rack.ring=add(c.createGain());rack.ring.gain.value=1;insert(rack.ring);}
 return rack;
}
function ring(c,r,fx,t){if(!r.ring)return;
 if(fx.arc&&!r.ringDepth&&c.createOscillator){const s=space(c,r.out);
  if(!s.ringOsc){const o=c.createOscillator();o.type="sine";o.frequency.value=83;o.start(c.currentTime);s.nodes.push(o);s.ringOsc=o;}
  const d=c.createGain();d.gain.value=0;s.ringOsc.connect(d);d.connect(r.ring.gain);r.nodes.push(d);r.ringOsc=s.ringOsc;r.ringDepth=d;
 }
 if(r.ringDepth){target(r.ringDepth.gain,fx.arc*.7,t,.008);target(r.ring.gain,1-fx.arc*.55,t,.008);}
}
function send(c,r,key,dest,value,t){if(!dest)return;let g=r.sends[key];if(!g&&!value)return;if(!g){g=c.createGain();g.gain.value=0;r.output.connect(g);g.connect(dest);r.nodes.push(g);r.sends[key]=g;}target(g.gain,value,t,.009);}
export function scheduleMutationRack(m,r,fx,t,span,period,transient=false){
 if(!r)return;const c=m.ctx,now=Math.max(t,c.currentTime||0),end=now+span;
 if(r.bass?.gain)target(r.bass.gain,fx.impact*9,now);if(r.treble?.gain)target(r.treble.gain,fx.pierce*8,now);
 if(r.bp){const wet=clamp(fx.focus*.8+fx.vortex*.45,0,.88);target(r.bpWet.gain,wet,now);target(r.bpDry.gain,1-wet*.65,now);target(r.bp.Q,1.2+fx.focus*6+fx.vortex*3,now);
 if(fx.vortex){set(r.bp.frequency,420,now);exp(r.bp.frequency,2100,end-span*.36);exp(r.bp.frequency,500,end);}else target(r.bp.frequency,1250,now);}
 if(r.phase){target(r.phaseDry.gain,1-fx.venom*.30,now);target(r.phaseWet.gain,fx.venom*.55,now);for(let i=0;i<2;i++){const f=r.phase[i],lo=330+i*350,phase=x=>lo*(1+fx.venom*3*(.5+.5*Math.sin(x*2.8+i*1.1)));target(f.frequency,phase(now),now,.018);if(fx.venom)exp(f.frequency,phase(end),end);}}
 ring(c,r,fx,now);
 const p=r.gate.gain;p.cancelScheduledValues?.(now);target(p,1,now,.003);
 const points=[];
 if(!transient&&fx.fission)points.push([.36,1],[.49,.035],[.56,1],[.94,.12],[1,1]);
 else if(!transient&&fx.rupture)points.push([.12,1],[.85,.42],[1,1]);
 if(!transient&&fx.impact)points.push([.04,1.12],[.14,1]);
 if(!transient&&fx.frost&&!fx.fission)points.push([.15,.94],[.80,.94],[1,1]);
 if(fx.drain){const depth=.35*fx.drain;points.push([.12,1-depth],[.20,1],[.34,1-depth],[.43,1]);}
 for(const [x,v] of points.sort((a,b)=>a[0]-b[0]))ramp(p,v,now+span*x);
 if(fx.room||fx.spread||fx.echo||Object.keys(r.sends).length){
  const s=space(c,r.out);
  const e=fx.echo?echo(c,s,period,now):s.echo?.delay;
  send(c,r,"echo",e,fx.echo*.46,now);
  const small=fx.room?room(c,s,"small",.42):s.small,large=fx.room&&fx.roomSize>.22?room(c,s,"large",1.22):s.large;
  send(c,r,"small",small,fx.room*(1-fx.roomSize)*.6,now);send(c,r,"large",large,fx.room*fx.roomSize*.6,now);
  send(c,r,"spread",fx.spread?reflection(c,s):s.reflection,fx.spread*.45,now);
 }
}
export function finishMutationRack(r,t){if(!r)return;try{if(r.ringDepth)r.ringOsc.disconnect(r.ringDepth);}catch{}disposeMutationNodes(r.nodes);}
export function stopMutationRack(r,t){if(!r)return;const p=r.gate.gain;p.cancelScheduledValues?.(t);target(p,0,t,.006);for(const g of Object.values(r.sends))target(g.gain,0,t,.008);}
// Sustain note changes are scheduled only once per musical entry/trait,
// not at the rendering frame rate.
export function sustainMutation(m,v,source,out,fx,component,entry,t){
 const key=String(entry?.id??entry?.t??t)+":"+mutationSignature(component);if(v.mutationKey===key)return false;v.mutationKey=key;
 const rack=mutationRack(m,source,out,fx,v);
 const span=mutationSlot(entry,m.currentBpm),period=Number(entry?.period)||60/(m.currentBpm||120);
 scheduleMutationRack(m,rack,fx,t,span,period,false);return true;
}

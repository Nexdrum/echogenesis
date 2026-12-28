import test from "node:test";import assert from "node:assert/strict";
import {mutationFX,mutationVoice,mutationSlot,mutationEnvelope,mutationPitch,mutationRack,scheduleMutationRack,sustainMutation,finishMutationRack,disposeMutationSpace,mutationDriveCurve} from "../src/mutation-audio.js";
import {COMPONENTS,componentTimbre} from "../src/sequence.js";
function fixture(){
 const nodes=[],events=[];
 const param=()=>({value:0,setValueAtTime(v,t){this.value=v;events.push([this,"set",v,t]);},linearRampToValueAtTime(v,t){this.value=v;events.push([this,"linear",v,t]);},exponentialRampToValueAtTime(v,t){this.value=v;events.push([this,"exp",v,t]);},setTargetAtTime(v,t){this.value=v;events.push([this,"target",v,t]);},cancelScheduledValues(){}});
 const node=()=>{const n={gain:param(),frequency:param(),Q:param(),delayTime:param(),pan:param(),connections:new Set(),connect(x){this.connections.add(x);},disconnect(x){if(x)this.connections.delete(x);else this.connections.clear();},start(t){this.started=t;},stop(t){this.stopped=t;}};nodes.push(n);return n;};
 const c={currentTime:0,sampleRate:1000,createGain:node,createBiquadFilter:node,createOscillator:node,createDelay:node,createStereoPanner:node,createConvolver:node,createBuffer:(channels,len)=>{const data=Array.from({length:channels},()=>new Float32Array(len));return {getChannelData:i=>data[i]};}};
 const m={ctx:c,currentBpm:120},out=node();return {m,c,out,node,events,nodes,param};
}
test("all seventeen musical traits have distinct bounded effects, and room fusion expands room size",()=>{
 for(const c of COMPONENTS){const fx=mutationFX({[c.key]:1}),max=mutationFX({[c.key]:1e9});assert.ok(Object.values(fx).some(v=>v>0),c.name);assert.ok(Object.values(max).every(v=>v>=0&&v<=1));}
 assert.equal(Object.values(mutationFX(null)).reduce((a,b)=>a+b,0),0);
 assert.ok(mutationFX({resonance:1,refraction:1}).roomSize>mutationFX({resonance:1}).roomSize);
 assert.equal(mutationVoice(componentTimbre({parasite:1}),mutationFX({parasite:1})).ratio,.5);
 assert.equal(mutationVoice(componentTimbre({harmonic:1}),mutationFX({harmonic:1})).ratio,2);
 assert.equal(mutationDriveCurve(.55),mutationDriveCurve(.55));
});
test("Fission rearticulates two 32nd notes within a swung sixteenth without new voices",()=>{
 const {param,events}=fixture(),p=param(),entry={period:.6,swing:.3333333333,step:0},slot=mutationSlot(entry),fx=mutationFX({fission:1});
 mutationEnvelope(p,2,slot,1,.012,fx,slot);
 assert.equal(events.filter(e=>e[0]===p&&e[1]==="linear"&&e[2]===1).length,2);
 assert.ok(events.some(e=>e[0]===p&&e[1]==="set"&&Math.abs(e[3]-(2+slot/2))<1e-9));
 assert.ok(events.every(e=>e[3]<=2+slot+1e-9));
 assert.ok(mutationSlot({...entry,step:2})<slot);
});
test("shared effect returns are reused, feedback is bounded, preview space is independent",()=>{
 const {m,c,out,node,nodes}=fixture(),fx=mutationFX({echo:1,resonance:1,refraction:1}),src=node();src.connect(out);
 const a=mutationRack(m,src,out,fx);scheduleMutationRack(m,a,fx,1,.125,.5,true);
 const before=nodes.length,src2=node();src2.connect(out);const b=mutationRack(m,src2,out,fx);scheduleMutationRack(m,b,fx,1.125,.125,.5,true);
 assert.equal(a.sends.echo.connections.values().next().value,b.sends.echo.connections.values().next().value);
 assert.equal(a.sends.large.connections.values().next().value,b.sends.large.connections.values().next().value);
 assert.ok(nodes.length-before<=6);
 const wet=a.sends.echo.connections.values().next().value;assert.equal(wet.delayTime.value,.25);
 const preview=node(),ps=node();ps.connect(preview);const pr=mutationRack(m,ps,preview,fx);scheduleMutationRack(m,pr,fx,1,.125,.5,true);assert.notEqual(pr.sends.echo.connections.values().next().value,wet);
 disposeMutationSpace(c,preview);assert.ok(wet.connections.size>0);finishMutationRack(a,2);finishMutationRack(b,2);
});
test("sustained rack grows only for new traits, schedules once per slot and reuses Arc oscillator",()=>{
 const {m,out,node,nodes,events}=fixture(),v={},src=node();src.connect(out);const e={id:1,period:.5,step:0},f=mutationFX({fission:1});
 sustainMutation(m,v,src,out,f,{fission:1},e,1);assert.equal(v.mutationRack.nodes.length,1);
 const before=events.length;assert.equal(sustainMutation(m,v,src,out,f,{fission:1},e,1.01),false);assert.equal(events.length,before);
 const mix={chain:1,force:1,venom:1,focus:1};sustainMutation(m,v,src,out,mutationFX(mix),mix,{...e,id:2},1.125);const count=nodes.length;
 sustainMutation(m,v,src,out,mutationFX(mix),mix,{...e,id:3},1.25);assert.equal(nodes.length,count);assert.ok(v.mutationRack.ringOsc);assert.equal(v.mutationRack.osc.length,0);
 sustainMutation(m,v,src,out,mutationFX(null),null,{...e,id:4},1.375);assert.equal(v.mutationRack.bass.gain.value,0);assert.equal(v.mutationRack.ringDepth.gain.value,0);
 finishMutationRack(v.mutationRack,2);assert.ok(v.mutationRack.nodes.every(n=>n.connections.size===0));
});

test("room impulses match the context sample rate and are shared by combat and preview",()=>{
 const {m,c,out,node}=fixture();c.sampleRate=48000;let made=0;
 c.createBuffer=(channels,len,rate)=>{assert.equal(rate,c.sampleRate);made++;const data=Array.from({length:channels},()=>new Float32Array(len));return {sampleRate:rate,getChannelData:i=>data[i]};};
 const fx=mutationFX({resonance:1,refraction:1}),src=node();src.connect(out);
 const a=mutationRack(m,src,out,fx);scheduleMutationRack(m,a,fx,1,.125,.5,true);
 assert.equal(made,2);const preview=node(),ps=node();ps.connect(preview);const b=mutationRack(m,ps,preview,fx);scheduleMutationRack(m,b,fx,1,.125,.5,true);
 assert.equal(made,2);assert.equal(a.sends.small.connections.values().next().value.buffer,b.sends.small.connections.values().next().value.buffer);
 disposeMutationSpace(c,preview);disposeMutationSpace(c,out);
});
test("Tether can bend unpitched sample playback without clamping its rate to an oscillator frequency",()=>{
 const {events,param}=fixture(),p=param();mutationPitch(p,1,1,.1,mutationFX({pull:1}),false,.1);
 assert.ok(events.some(e=>e[0]===p&&e[1]==="exp"&&e[2]>0&&e[2]<1));assert.equal(p.value,1);
});

import test from "node:test";
import assert from "node:assert/strict";
import {THEMES} from "../src/themes.js";
import {INSTRUMENT_TIMBRES,instrumentPartials,applyInstrumentWave,ARCO_MIX_GAIN} from "../src/instrument-timbres.js";
import {FluxMusic} from "../src/audio.js";
import {updateArcoAudio,playArcoPizzicato} from "../src/arco.js";
import {playVoxVoice,voxShape,retargetVoxVoice} from "../src/vox.js";
function fixture(id){
 const waves=[],oscillators=[],param=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;this.peak=v;},exponentialRampToValueAtTime(v){this.value=v;},setTargetAtTime(v,t,tau){this.value=v;this.target={value:v,time:t,tau};},cancelScheduledValues(){}}),
 node=()=>({frequency:param(),gain:param(),Q:param(),detune:param(),connect(){},disconnect(){},start(t){this.started=t;},stop(t){this.stopped=t;},setPeriodicWave(w){this.wave=w;}});
 const m=new FluxMusic();m.setTheme(id);m.ctx={currentTime:1,createGain:node,createBiquadFilter:node,createWaveShaper:node,createOscillator(){const o=node();oscillators.push(o);return o;},createPeriodicWave(real,imag){const w={real,imag};waves.push(w);return w;}};m.weaponInstrumentBus=node();return {m,waves,oscillators,node};
}
test("all themes have distinct finite, RMS-matched spectra for all three living instruments",()=>{
 for(const role of ["cornu","arco","vox"]){const signatures=new Set();for(const t of THEMES){const p=INSTRUMENT_TIMBRES[t.id][role],partials=instrumentPartials(p);assert.ok(partials.every(([n,w])=>n>0&&Number.isFinite(w)&&w>0));assert.ok(Math.abs(partials.reduce((s,[n,w])=>s+w*w,0)/2-1/3)<1e-10);signatures.add(JSON.stringify(partials));}assert.equal(signatures.size,12);}
});
test("waveforms cache per character/theme; Pulse and unsupported periodic wave preserve native fallback",()=>{
 const {m,node,waves}=fixture("jazz"),a=node(),b=node();applyInstrumentWave(m,a,"cornu");applyInstrumentWave(m,b,"cornu");assert.equal(a.wave,b.wave);assert.equal(waves.length,1);applyInstrumentWave(m,b,"arco");assert.notEqual(a.wave,b.wave);m.theme=THEMES[0];applyInstrumentWave(m,node(),"vox");assert.equal(waves.length,2);const fallback={};applyInstrumentWave(m,fallback,"cornu");assert.equal(fallback.type,"sawtooth");
});
test("all 12 actual note, bow, pluck and formant paths use bounded carrier counts and maintain pitch/onset",()=>{
 for(const t of THEMES){const {m,oscillators}=fixture(t.id),entry={t:1.2,period:.5,root:48,chord:[0,4,7],scale:[0,2,4,5,7,9,11]};
 const cancel=m.sequenceVoice(entry,0,null,"cornu",1,1.2);assert.equal(typeof cancel,"function");assert.equal(oscillators.length,1);assert.equal(oscillators[0].started,1.2);assert.ok(Math.abs(oscillators[0].frequency.value-261.625565)<.001);if(t.id!=="original")assert.ok(oscillators[0].wave);else assert.equal(oscillators[0].type,"sawtooth");
 m.sequenceVoice(entry,0,null,"previewLow",1,1.2);if(t.id!=="original")assert.ok(oscillators[1].wave);
 updateArcoAudio(m,[true,false,false],.7);const bow=m.arcoVoices[0];assert.ok(bow);assert.ok(Math.abs(bow.gain.gain.value-(.08+.30*.7)*INSTRUMENT_TIMBRES[t.id].arco.level*ARCO_MIX_GAIN*1.35)<1e-9);updateArcoAudio(m,[true,false,false],.8);assert.equal(m.arcoVoices[0],bow);if(t.id!=="original")assert.equal(bow.o.wave,oscillators[1].wave);
 playArcoPizzicato(m,0);assert.ok(m.arcoPluckVoices[0]);assert.equal(m.arcoPluckVoices[0].gain.gain.peak,1.6*Math.min(1,.85*INSTRUMENT_TIMBRES[t.id].arco.level*1.15));if(t.id!=="original")assert.ok(m.arcoPluckVoices[0].o.wave);
 const shape=voxShape(0,1);playVoxVoice(m,entry,48,null,shape,1.2);const v=m.voxSustains.get("combat");assert.ok(v);assert.equal(v.oscillators.length,3);assert.equal(v.o.started,1.2);assert.equal(v.g.gain.target.value,.82*INSTRUMENT_TIMBRES[t.id].vox.level);assert.equal(v.g.gain.target.time,1.2);assert.equal(v.g.gain.target.tau,.015);retargetVoxVoice(m,shape);assert.ok(Math.abs(v.filters[0].frequency.value-shape.formants[0]*INSTRUMENT_TIMBRES[t.id].vox.formants[0])<1e-9);playVoxVoice(m,entry,50,null,shape,1.3);assert.equal(m.voxSustains.get("combat"),v);assert.equal(oscillators.length,7);
 }
});

test("Arco sustained gain is 75 percent of its original mix",()=>assert.equal(ARCO_MIX_GAIN,.75));

test("Sway Vox voice is softened without altering the other themes",()=>{assert.equal(INSTRUMENT_TIMBRES.jazz.vox.level,.65);assert.equal(INSTRUMENT_TIMBRES.jazz.cornu.level,1.03);assert.equal(INSTRUMENT_TIMBRES.jazz.arco.level,1.02);assert.equal(INSTRUMENT_TIMBRES.original.vox.level,1);});

test("Arco preview creates one audible sustained low-string voice and leaves rests silent",async()=>{
 const {newSequence}=await import("../src/sequence.js"),{arcoMelodyPitch}=await import("../src/audio.js");
 const {m,oscillators,node}=fixture("original"),profile={unlocked:["sequence-16","sequence-32"]},player={weaponId:"arco",sequence:newSequence(profile,"original","arco",2)},gains=[];
 m.ctx.createGain=()=>{const g=node();gains.push(g);return g;};
 player.sequence[0].pitch=2;player.sequence[1].enabled=false;
 assert.ok(m.startSequencePreview(player,profile));
 const entry={id:1,step:0,bar:0,t:1.2,period:.5,root:48,chord:[0,4,7],scale:[0,2,4,7,9]};
 m._scheduleSequencePreview(entry);assert.equal(oscillators.length,1);assert.equal(oscillators[0].started,entry.t);
 assert.ok(Math.abs(oscillators[0].frequency.value-440*2**((arcoMelodyPitch(entry,m.score(),2,0)-69)/12))<1e-9);
 assert.ok(gains.some(g=>Math.abs((g.gain.peak||0)-(.08+.30*.8)*1.35*ARCO_MIX_GAIN)<1e-9));
 assert.ok(gains.some(g=>g.gain.peak>0&&g.gain.value===0));
 m._scheduleSequencePreview({...entry,id:2,step:1,t:1.325});assert.equal(oscillators.length,1);
 m.stopSequencePreview();assert.equal(m.sequencePreview,null);
});

test("scheduled bow and pluck voices start at the supplied grid time, using the actual flat fifth",()=>{
 const {m,oscillators}=fixture("original"),entry={id:1,step:0,t:1.2,period:.5,root:48,chord:[0,3,6],scale:[0,1,3,5,6,8,10]};
 for(const bowed of [true,false]){
  const cancel=m.sequenceVoice(entry,0,null,"arcoScheduled",1,entry.t,null,{string:2,bowed,level:.8,count:1});
  assert.equal(typeof cancel,"function");const o=oscillators.at(-1);assert.equal(o.started,entry.t);assert.ok(Math.abs(o.frequency.value-440*2**((54-69)/12))<1e-9);assert.equal(o.type,bowed?"sawtooth":"triangle");cancel();
 }
});

test("scheduled pizzicato gains 60 percent over the previous peak in every string combination",()=>{
 const {m,node}=fixture("original"),gains=[];m.ctx.createGain=()=>{const g=node();gains.push(g);return g;};
 const e={id:1,step:0,t:1.2,period:.5,root:48,chord:[0,4,7],scale:[0,2,4,7,9]};
 for(const count of [1,2,3]){
  gains.length=0;m.sequenceVoice(e,0,null,"arcoScheduled",1,e.t,null,{string:0,bowed:false,level:0,count});
  const expected=1.6*Math.min(1,.85*INSTRUMENT_TIMBRES.original.arco.level*1.15/Math.sqrt(count));
  assert.ok(gains.some(g=>Math.abs((g.gain.peak||0)-expected)<1e-9));
 }
});

test("Arco fast attacks and Fission articulations fit even the shortest swung subdivision",async()=>{
 const {arcoNoteEnvelope}=await import("../src/arco.js"),{mutationFX,mutationSlot}=await import("../src/mutation-audio.js");
 for(const period of [.60,.25,.12])for(const swing of [0,.65])for(const step of [0,2])for(const bowed of [true,false]){
  const slot=mutationSlot({period,swing,step}),t=2,events=[],param={setValueAtTime(v,t){events.push({kind:"set",v,t});},linearRampToValueAtTime(v,t){events.push({kind:"linear",v,t});},exponentialRampToValueAtTime(v,t){events.push({kind:"exp",v,t});}};
  arcoNoteEnvelope(param,t,slot,.6,mutationFX({fission:1}),slot,bowed);
  const peaks=events.filter(e=>e.kind==="linear"&&e.v===.6),atk=Math.min(.001,slot*.05);assert.equal(peaks.length,2);
  assert.ok(Math.abs(peaks[0].t-t-atk)<1e-8);assert.ok(Math.abs(peaks[1].t-t-slot/2-atk)<1e-8);
  assert.ok(events.some(e=>e.v===0&&Math.abs(e.t-t-slot/2)<1e-8));assert.equal(events.at(-1).v,0);assert.ok(Math.abs(events.at(-1).t-t-slot)<1e-8);
  if(bowed)assert.ok(events.some(e=>e.kind==="set"&&e.v===.6&&e.t>t+slot*.32&&e.t<t+slot/2));
  else assert.ok(events.some(e=>e.kind==="exp"&&Math.abs(e.v-.6*.46)<1e-8&&e.t>t+slot*.20));
  assert.ok(events.every((e,i)=>i===0||e.t>=events[i-1].t-1e-9));
 }
});
test("all twelve themes share crisp Arco attacks in bow, pluck and preview, including both Fission onsets",()=>{
 for(const theme of THEMES){
  const {m,node}=fixture(theme.id),gains=[],filters=[];
  const track=()=>{const n=node();for(const p of [n.gain,n.frequency]){p.events=[];for(const method of ["setValueAtTime","linearRampToValueAtTime","exponentialRampToValueAtTime"]){const old=p[method];p[method]=function(v,t){this.events.push({method,v,t});old.call(this,v,t);};}}return n;};
  m.ctx.createGain=()=>{const g=track();gains.push(g);return g;};m.ctx.createBiquadFilter=()=>{const f=track();filters.push(f);return f;};
  const e={id:1,step:0,t:1.2,period:.25,root:48,chord:[0,4,7],scale:[0,2,4,7,9]},mid=e.t+e.period/8;
  for(const mode of ["bow","pluck","preview"])for(const split of [false,true]){
   gains.length=0;filters.length=0;
   const cancel=m.sequenceVoice(e,0,split?{fission:1}:null,mode==="preview"?"previewLow":"arcoScheduled",1,e.t,null,mode==="preview"?null:{string:0,bowed:mode==="bow",level:.8,count:1});assert.equal(typeof cancel,"function");
   const envelope=gains.find(g=>g.gain.events.filter(x=>x.method==="linearRampToValueAtTime"&&x.v>.1).length===(split?2:1));assert.ok(envelope,theme.id+" "+mode);
   const attacks=envelope.gain.events.filter(x=>x.method==="linearRampToValueAtTime");assert.ok(Math.abs(attacks[0].t-e.t-.001)<1e-8);
   if(split)assert.ok(Math.abs(attacks[1].t-mid-.001)<1e-8);
   if(mode==="pluck"){const onsets=filters[0].frequency.events.filter(x=>x.method==="setValueAtTime");assert.equal(onsets.length,split?2:1);assert.ok(onsets[0].v>2000);if(split)assert.ok(Math.abs(onsets[1].t-mid)<1e-8);}
   cancel();
  }
 }
});

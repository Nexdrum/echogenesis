import test from "node:test";import assert from "node:assert/strict";
import {studioScore,studioParticle,STUDIO_INTRO_MS,playStudioCue,stopStudioCue} from "../src/studio.js";
test("studio intro is short and ending is a finite four-instrument ensemble",()=>{
 assert.equal(STUDIO_INTRO_MS,2800);
 for(const kind of ["intro","credits"]){const s=studioScore(kind);assert.deepEqual([...new Set(s.map(n=>n.role))].sort(),["arco","cornu","pulsus","vox"]);assert.ok(s.every(n=>Number.isFinite(n.pitch)&&n.t>=0&&n.duration>0&&n.level>0));assert.ok(Math.max(...s.map(n=>n.t+n.duration))<(kind==="intro"?2.8:20));}
});
test("studio particles are bounded and finite throughout the reveal",()=>{for(let i=0;i<112;i++)for(let j=0;j<=20;j++){const p=studioParticle(i,j/20);assert.ok(Object.values(p).every(Number.isFinite));assert.ok(Math.abs(p.x)<=1.4&&Math.abs(p.y)<=1.4&&p.alpha>=0&&p.alpha<=1);}});
test("studio cue routes through master, preserves volume, and restores transport when skipped",()=>{
 const nodes=[],param=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;},cancelScheduledValues(){}}),node=()=>{const n={gain:param(),frequency:param(),Q:param(),connect(out){this.out=out;},disconnect(){this.disconnected=true;},start(t){this.started=t;},stop(t){this.stopped=t;}};nodes.push(n);return n;};
 const master=node(),ctx={currentTime:1,createGain:node,createOscillator:node,createBiquadFilter:node},music={ctx,master,musicVolume:.4,ensure:()=>ctx,_applyThemeMix(){this.mixSuppressed=!!this.presentationActive;}};
 assert.ok(playStudioCue(music,"intro"));const session=music.studioCue;assert.equal(session.bus.out,master);assert.equal(session.bus.gain.value,.4);assert.equal(music.mixSuppressed,true);assert.ok(session.sources.length>0);stopStudioCue(music);assert.equal(music.presentationActive,false);assert.equal(music.mixSuppressed,false);assert.equal(music.studioCue,null);assert.ok(session.sources.every(o=>o.stopped===1.06));assert.equal(music.nextTime,1.08);
});

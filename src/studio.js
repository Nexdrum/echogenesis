// One-shot Solostinato presentations; no persistent visual or audio loop.
import {applyInstrumentWave} from "./instrument-timbres.js";
export const STUDIO_INTRO_MS=2800;
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>1-(1-clamp(x))**3;
const midi=n=>440*2**((n-69)/12);
const chords=[[48,55,60,64],[45,52,57,60],[41,48,53,57],[43,50,55,62],[48,55,60,64],[45,52,57,64],[41,48,53,60],[48,55,60,64]];
// A three-note ostinato grows into an ensemble. The ending is a finite
// eight-measure composition (Cornu, Arco, Pulsus, Vox), not a game loop.
export function studioScore(kind){
 const notes=[],add=(role,t,pitch,duration,level)=>notes.push({role,t,pitch,duration,level});
 if(kind==="intro"){
  [60,67,64,60,67,64].forEach((n,i)=>add("cornu",i*.28,n,.26,.075));
  add("arco",.56,48,1.8,.065);add("arco",1.12,55,1.24,.045);add("vox",1.4,64,.94,.055);
  add("pulsus",1.68,43,.32,.065);add("cornu",1.68,72,.64,.065);
 }else{
  const beat=.54,bar=4*beat;
  chords.forEach((ch,i)=>{
   const t=i*bar;
   add("arco",t,ch[0],bar-.045,.085);add("arco",t,ch[1],bar-.06,.052);
   [ch[2],ch[3],ch[1]+12,ch[2]].forEach((n,j)=>add("cornu",t+j*beat,n,beat*.82,.063));
   if(i>=1){add("vox",t+.04,ch[3]+(i%2?0:12),beat*1.85,.065);add("vox",t+2*beat,ch[2],beat*1.88,.063);}
   if(i<7){add("pulsus",t,ch[0]-12,.28,.11);add("pulsus",t+2*beat,ch[0]-12,.22,.08);add("pulsus",t+3.5*beat,82,.10,.035);}
  });
  const t=8*bar;add("arco",t,48,1.6,.075);add("vox",t,64,1.5,.055);add("cornu",t,60,1.28,.065);add("pulsus",t,36,.45,.065);
 }
 return notes;
}
function disconnect(n){try{n.disconnect?.();}catch{}}
export function stopStudioCue(music){
 const session=music.studioCue;music.studioCue=null;
 if(session){
  const t=music.ctx.currentTime;session.bus.gain.cancelScheduledValues?.(t);session.bus.gain.setTargetAtTime(0,t,.012);
  for(const o of session.sources)try{o.stop(t+.06);}catch{}
  setTimeout(()=>disconnect(session.bus),100);
 }
 if(music.presentationActive){music.presentationActive=false;if(music.ctx){music.nextTime=music.ctx.currentTime+.08;music.step=0;music._applyThemeMix?.();}}
}
export function playStudioCue(music,kind){
 stopStudioCue(music);music.presentationActive=true;
 try{
  const c=music.ensure();if(!c)return false;
  music._applyThemeMix?.();
  if(music.muted||music.musicVolume===0)return false;
  const bus=c.createGain();bus.gain.value=music.musicVolume??1;bus.connect(music.master);
  const session={bus,sources:[]};music.studioCue=session;
  const start=c.currentTime+.035,voiceContext={ctx:c,theme:{audio:"neoclassical"}};
  for(const note of studioScore(kind)){
   const {role,pitch,duration,level}=note,t=start+note.t,end=t+duration;
   const o=c.createOscillator(),g=c.createGain(),filter=c.createBiquadFilter();session.sources.push(o);
   o.frequency.value=midi(pitch);
   if(role==="pulsus"){o.type=pitch>75?"triangle":"sine";o.frequency.setValueAtTime(midi(pitch)*1.7,t);o.frequency.exponentialRampToValueAtTime(midi(pitch),t+.055);}
   else applyInstrumentWave(voiceContext,o,role,role==="arco"?"triangle":"sawtooth");
   filter.type=role==="vox"?"bandpass":"lowpass";filter.frequency.value=role==="vox"?1100:role==="cornu"?1800:role==="arco"?1300:2000;filter.Q.value=role==="vox"?2.3:.65;
   const attack=Math.min(duration*.35,role==="vox"?.12:role==="arco"?.10:role==="cornu"?.024:.008);
   const release=Math.min(duration*.4,role==="pulsus"?.10:.16);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+attack);g.gain.linearRampToValueAtTime(level*.83,Math.max(t+attack+.001,end-release));g.gain.linearRampToValueAtTime(0,end);
   o.connect(filter);filter.connect(g);g.connect(bus);o.onended=()=>{disconnect(o);disconnect(filter);disconnect(g);const i=session.sources.indexOf(o);if(i>=0)session.sources.splice(i,1);if(!session.sources.length)disconnect(bus);};o.start(t);o.stop(end+.015);
  }
  return true;
 }catch(error){console.warn("Studio audio unavailable",error);return false;}
}
export function studioParticle(i,t){
 const a=i*2.399963229728653,seed=((i*73)%101)/101,travel=ease(t/.67),orbit=a+(1-travel)*4.4;
 const endR=.17+.48*Math.abs(Math.cos(a*4)),r=(1-travel)*(.78+seed*.58)+travel*endR;
 return {x:Math.cos(orbit)*r,y:Math.sin(orbit)*r,radius:.7+seed*1.45,alpha:(.22+seed*.65)*Math.min(1,t*7)*clamp((1-t)*8)};
}
export function startStudioIntro(doc,music,onReady=null){
 const overlay=doc.getElementById("studioIntro"),canvas=doc.getElementById("studioParticles"),skip=doc.getElementById("studioSkip");
 doc.documentElement.classList.add("studio-ready"); // opaque cover remains above ready menu
 if(!overlay){music.setMenu();try{music.ensure();}catch{}onReady?.();return;}
 const reduced=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,duration=reduced?750:STUDIO_INTRO_MS;
 let done=false,raf=0,timer=0;const ctx=canvas?.getContext("2d"),start=performance.now();
 const finish=()=>{if(done)return;done=true;cancelAnimationFrame(raf);clearTimeout(timer);overlay.classList.add("studio-leaving");stopStudioCue(music);music.setMenu();onReady?.();setTimeout(()=>{overlay.hidden=true;},reduced?0:390);};
 skip.onclick=finish;
 playStudioCue(music,"intro");
 function draw(now){
  if(done)return;const t=clamp((now-start)/duration);
  if(t>.32||reduced)overlay.classList.add("studio-reveal");
  if(ctx&&!reduced){
   const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(1.5,globalThis.devicePixelRatio||1),pw=Math.round(w*dpr),ph=Math.round(h*dpr);
   if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
   const cx=w/2,cy=h/2-Math.min(w,h)*.065,size=Math.min(w,h)*.46;
   const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,size);glow.addColorStop(0,"rgba(120,46,115,.18)");glow.addColorStop(1,"rgba(2,6,15,0)");ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
   const build=ease(t/.7),fade=clamp((1-t)*7);
   ctx.lineWidth=.8;for(let k=0;k<8;k++){const a=k*TAU/8;ctx.strokeStyle="rgba(207,129,204,"+(.12*build*fade)+")";ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*size*.16,cy+Math.sin(a)*size*.16);ctx.bezierCurveTo(cx+Math.cos(a+.8)*size*.58,cy+Math.sin(a+.8)*size*.58,cx+Math.cos(a-.6)*size*.97,cy+Math.sin(a-.6)*size*.97,cx+Math.cos(a)*size*build,cy+Math.sin(a)*size*build);ctx.stroke();}
   for(let i=0;i<112;i++){const p=studioParticle(i,t),x=cx+p.x*size,y=cy+p.y*size;ctx.fillStyle=i%4===0?"rgba(155,218,226,"+p.alpha+")":"rgba(240,159,225,"+p.alpha+")";ctx.beginPath();ctx.arc(x,y,p.radius,0,TAU);ctx.fill();}
  }
  if(t>=1)finish();else raf=requestAnimationFrame(draw);
 }
 raf=requestAnimationFrame(draw);timer=setTimeout(finish,duration+100);
}

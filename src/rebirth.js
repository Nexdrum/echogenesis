// Frame-driven death and hatching. No wall-clock timers or combat state in the egg.
export const REBIRTH_KEY="echogenesis.rebirth.v1";
export const DEATH_SECONDS=1.15,HATCH_SECONDS=3.2;
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v);},TAU=Math.PI*2;
const instruments=["cornu","arco","polyrhythm","vox"];
export function newDeath(id){return {id,age:0};}
export function newHatch(id){return {id,age:0};}
export function advanceDeath(q,dt){q.age=Math.min(DEATH_SECONDS,q.age+Math.max(0,dt));return q.age>=DEATH_SECONDS;}
export function advanceHatch(q,dt){q.age=Math.min(HATCH_SECONDS,q.age+Math.max(0,dt));return q.age>=HATCH_SECONDS;}
export function deathFade(q){return smooth((q.age-.22)/(DEATH_SECONDS-.22));}
export function hatchVisual(q){
 const t=q.age,u=clamp(t/HATCH_SECONDS),crack=smooth((t-1.42)/.66),emerge=smooth((t-1.92)/.96);
 return {fade:1-smooth(t/.56),growth:.36+.64*smooth(t/1.82),crack,emerge,shell:1-smooth((t-2.1)/1.02),pulse:Math.sin(t*7)*.035*(1-emerge),done:u>=1};
}
export function readPendingHatch(storage){try{const v=JSON.parse(storage?.getItem(REBIRTH_KEY)||"null");return v?.version===1&&instruments.includes(v.id)?v.id:null;}catch{return null;}}
export function pendingHatchResetsSequence(storage){try{const v=JSON.parse(storage?.getItem(REBIRTH_KEY)||"null");return v?.version===1&&instruments.includes(v.id)&&v.resetSequence===true;}catch{return false;}}
export function writePendingHatch(storage,id,resetSequence=false){try{if(!storage||!instruments.includes(id))return false;storage.setItem(REBIRTH_KEY,JSON.stringify({version:1,id,...(resetSequence?{resetSequence:true}:{})}));return true;}catch{return false;}}
export function clearPendingHatch(storage){try{if(!storage)return false;storage.removeItem(REBIRTH_KEY);return true;}catch{return false;}}
const oval=(c,x,y,rx,ry,a=0)=>{c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);};
export function drawHatch(c,p,q,hue,drawOrganism){
 if(!p||!q)return;
 const v=hatchVisual(q),rx=Math.max(30,p.r*1.72),ry=rx*1.27,ink=(l,a)=>"hsla("+hue+" 55% "+l+"% / "+a+")";
 c.save();c.globalCompositeOperation="source-over";c.translate(p.x,p.y);
 // A living nest contracts around the translucent embryo and releases it.
 const gr=c.createRadialGradient(0,0,0,0,0,ry*1.65);gr.addColorStop(0,ink(55,.22*v.shell));gr.addColorStop(1,ink(20,0));oval(c,0,0,ry*1.65,ry*1.65);c.fillStyle=gr;c.fill();
 for(let i=0;i<9;i++){const a=i*TAU/9,rad=rx*(1.15+.25*v.emerge),x=Math.cos(a)*rad,y=Math.sin(a)*rad*1.16;c.lineWidth=1.6;c.strokeStyle=ink(70,.32*v.shell);c.beginPath();c.moveTo(x*1.36,y*1.36);c.quadraticCurveTo(x*1.05-5*Math.sin(a),y*1.05+5*Math.cos(a),x,y);c.stroke();oval(c,x,y,7,4,a);c.fillStyle=ink(75,.20*v.shell);c.fill();}
 if(v.shell>0){
  oval(c,0,0,rx*(1+v.pulse),ry*(1-v.pulse*.55));c.fillStyle=ink(23,.68*v.shell);c.fill();
  c.save();oval(c,0,0,rx*.90,ry*.90);if(v.emerge<.3)c.clip();
  c.scale(v.growth,v.growth);c.translate(-p.x,-p.y);drawOrganism(c);c.restore();
  c.save();c.globalAlpha=v.shell;const split=v.crack*v.emerge;
  // Two curved shell membranes separate organically instead of an opaque sprite.
  for(const side of [-1,1]){
   c.save();c.translate(side*rx*split*.85,ry*split*.33);c.rotate(side*split*.53);c.beginPath();c.moveTo(0,-ry);c.bezierCurveTo(side*rx*1.45,-ry*.85,side*rx*1.34,ry*.80,0,ry);
   c.lineTo(side*rx*.13,ry*.61);c.lineTo(-side*rx*.11,ry*.34);c.lineTo(side*rx*.15,0);c.lineTo(-side*rx*.13,-ry*.31);c.lineTo(side*rx*.08,-ry*.62);c.closePath();
   c.fillStyle=ink(68,.10);c.fill();c.lineWidth=2.4;c.strokeStyle=ink(83,.75);c.stroke();c.restore();
  }
  if(v.crack>0){c.strokeStyle=ink(94,.9*v.crack*(1-v.emerge));c.lineWidth=1.8;c.beginPath();c.moveTo(0,-ry);c.lineTo(-rx*.13,-ry*.31);c.lineTo(rx*.15,0);c.lineTo(-rx*.11,ry*.34);c.lineTo(rx*.13,ry*.61);c.lineTo(0,ry);c.stroke();}
  c.restore();
 }else{c.save();c.translate(-p.x,-p.y);drawOrganism(c);c.restore();}
 c.restore();
}
export function drawRebirthFade(c,w,h,alpha){if(alpha<=0)return;c.save();c.globalCompositeOperation="source-over";c.globalAlpha=clamp(alpha);c.fillStyle="#060e13";c.fillRect(0,0,w,h);c.restore();}

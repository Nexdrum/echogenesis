// Safe surface habitat and touchable in-world stations.
import {THEMES} from "./themes.js";
import {INSTRUMENTS,sequenceCapacity,sequencePositions,sequencePitchSlot} from "./sequence.js";
export const NURSERY_WORLD=1320;
const C=NURSERY_WORLD/2,TAU=Math.PI*2;
export const NURSERY_START={x:C,y:765};
export const NURSERY_SANCTUARY={x:C,y:465,w:460,h:340};
export const NURSERY_VORTEX={x:C,y:1065,r:90,whirlpool:true,born:-2};
export const NURSERY_RESIDENTS=INSTRUMENTS.map((w,i)=>({...w,x:i%2===0?390:930,y:i<2?690:875}));
export const NURSERY_THEMES=THEMES.map((t,i)=>({...t,x:C-162+i%4*108,y:340+Math.floor(i/4)*53,w:100,h:43}));
export const NURSERY_SEQUENCE={x:C,y:550,w:416,h:64};
export const NURSERY_STORAGE="echogenesis.nursery-sequences.v1";
const near=(p,x,y,d)=>Math.hypot(p.x-x,p.y-y)<=d;
export function nurseryAction(p,x,y,unlocked,capacity=8){
 for(const r of NURSERY_RESIDENTS)if(unlocked(r.id)&&r.id!==p.weaponId&&near(p,r.x,r.y,155)&&Math.hypot(x-r.x,y-r.y)<74)return {kind:"instrument",id:r.id};
 for(const t of NURSERY_THEMES)if(near(p,t.x,t.y,210)&&Math.abs(x-t.x)<t.w/2&&Math.abs(y-t.y)<t.h/2)return {kind:"theme",id:t.id};
 const q=NURSERY_SEQUENCE;if(near(p,q.x,q.y,185)&&Math.abs(x-q.x)<q.w/2&&Math.abs(y-q.y)<q.h/2){const columns=16,bar=capacity===32&&y>q.y?1:0,i=Math.max(0,Math.min(15,Math.floor((x-q.x+q.w/2)/(q.w/columns))));return {kind:"sequence",index:bar*16+i};}
 return null;
}
export function nurseryDraftKey(p){return (p.sequenceTheme||"original")+":"+p.weaponId;}
export function captureNurseryDraft(p){
 if(!p?.sequence||!p.sequencePatterns)return null;
 const index=(p.sequencePattern||1)-1,measure=[...(p.sequenceMeasureStates||[true,true])];measure[index]=p.secondMeasureEnabled!==false;
 return {limit:p.sequenceLimit||8,pattern:p.sequencePattern||1,measure,patterns:p.sequencePatterns.map(seq=>seq.map(n=>({enabled:!!n.enabled,pitch:sequencePitchSlot(n.pitch)})))};
}
export function restoreNurseryDraft(p,profile,d){
 if(!d||!Array.isArray(d.patterns)||!p.sequencePatterns)return false;
 const limit=sequenceCapacity(profile),positions=sequencePositions(profile),oldLimit=[8,16,32].includes(d.limit)?d.limit:8;
 for(let j=0;j<2;j++){
  const seq=p.sequencePatterns[j],saved=d.patterns[j];if(!Array.isArray(saved)||saved.length!==32)continue;
  if(j===1&&oldLimit<16&&limit>=16)continue;
  let used=0;
  for(const i of positions){
   if(i>=16&&oldLimit<32){if(seq[i].enabled&&used<limit)used++;else seq[i].enabled=false;continue;}
   const q=saved[i];if(!q||typeof q.enabled!=="boolean"||!Number.isFinite(q.pitch)){seq[i].enabled=!!seq[i].enabled&&used<limit;if(seq[i].enabled)used++;continue;}
   seq[i].pitch=sequencePitchSlot(q.pitch);seq[i].enabled=q.enabled&&used<limit;seq[i].component=null;if(seq[i].enabled)used++;
  }
 }
 p.sequenceMeasureStates=[d.measure?.[0]!==false,d.measure?.[1]!==false];
 const id=limit>=16?(oldLimit<16?2:d.pattern===1?1:2):1;p.sequencePattern=id;p.sequence=p.sequencePatterns[id-1];p.secondMeasureEnabled=p.sequenceMeasureStates[id-1];return true;
}
export function drawNurseryStations(c,p,time,hue,unlocked,drawResident,themeId,capacity){
 const q=NURSERY_SANCTUARY,ink=(l,a)=>"hsla("+hue+" 48% "+l+"% / "+a+")",label=(text,x,y,size=15)=>{c.fillStyle=ink(84,.94);c.textAlign="center";c.font="600 "+size+"px system-ui";c.fillText(text,x,y);};
 c.save();c.globalCompositeOperation="source-over";
 // Transparent, enclosed tissue sanctuary with an open lower entrance.
 c.fillStyle=ink(15,.65);c.strokeStyle=ink(65,.58);c.lineWidth=3;c.beginPath();c.roundRect(q.x-q.w/2,q.y-q.h/2,q.w,q.h,44);c.fill();c.stroke();
 c.strokeStyle=ink(73,.28);c.lineWidth=11;c.beginPath();c.moveTo(q.x-76,q.y+q.h/2);c.lineTo(q.x-184,q.y+q.h/2);c.quadraticCurveTo(q.x-q.w/2,q.y+q.h/2,q.x-q.w/2,q.y+120);c.lineTo(q.x-q.w/2,q.y-120);c.quadraticCurveTo(q.x-q.w/2,q.y-q.h/2,q.x-180,q.y-q.h/2);c.lineTo(q.x+180,q.y-q.h/2);c.quadraticCurveTo(q.x+q.w/2,q.y-q.h/2,q.x+q.w/2,q.y-120);c.lineTo(q.x+q.w/2,q.y+120);c.quadraticCurveTo(q.x+q.w/2,q.y+q.h/2,q.x+184,q.y+q.h/2);c.lineTo(q.x+76,q.y+q.h/2);c.stroke();
 label("MUSICAL SANCTUARY",C,309,16);
 for(const t of NURSERY_THEMES){const selected=t.id===themeId;c.fillStyle=ink(selected?38:22,selected?.95:.72);c.strokeStyle=ink(selected?88:62,selected?.95:.48);c.lineWidth=selected?2.5:1;c.beginPath();c.roundRect(t.x-t.w/2,t.y-t.h/2,t.w,t.h,12);c.fill();c.stroke();label(t.name,t.x,t.y+5,15);}
 const s=NURSERY_SEQUENCE,seq=p.sequence||[],bars=capacity===32?2:1,cell=s.w/16;
 label("LIVING SEQUENCE · TAP TO EDIT",C,510,13);
 for(let bar=0;bar<bars;bar++)for(let j=0;j<16;j++){const n=seq[bar*16+j],x=s.x-s.w/2+j*cell+2,y=s.y-s.h/2+bar*s.h/bars+2,h=s.h/bars-5;c.fillStyle=ink(n?.enabled?55:22,n?.enabled?.85:.6);c.strokeStyle=ink(72,.55);c.lineWidth=1;c.beginPath();c.roundRect(x,y,cell-4,h,4);c.fill();c.stroke();if(n?.enabled&&["cornu","vox"].includes(p.weaponId))label(String((n.pitch||0)+1),x+(cell-4)/2,y+h/2+4,11);}
 label("Swim close to the sanctuary to edit",C,603,12);
 for(const r of NURSERY_RESIDENTS){if(!unlocked(r.id))continue;const active=r.id===p.weaponId;c.strokeStyle=ink(active?83:60,active?.63:.40);c.fillStyle=ink(38,.12);c.lineWidth=2;c.beginPath();c.ellipse(r.x,r.y,60,45,0,0,TAU);c.fill();c.stroke();if(!active)drawResident(c,r,time);label(r.name+(active?" · YOU":""),r.x,r.y+65,17);if(!active&&near(p,r.x,r.y,155))label("Tap to inhabit",r.x,r.y+82,12);}
 label("SURFACE NURSERY",C,1000,14);c.restore();
}

export function constrainNurserySanctuary(p,prevX,prevY){
 const q=NURSERY_SANCTUARY,l=q.x-q.w/2,r=q.x+q.w/2,t=q.y-q.h/2,b=q.y+q.h/2,m=Math.min(32,p.r+4);
 const block=(axis,value)=>{p[axis]=value;p[axis==="x"?"vx":"vy"]=0;};
 if(p.y>t-m&&p.y<b+m){if(prevX<=l&&p.x>l-m)block("x",l-m);else if(prevX>=l&&prevX<r&&p.x<l+m)block("x",l+m);if(prevX>=r&&p.x<r+m)block("x",r+m);else if(prevX<=r&&prevX>l&&p.x>r-m)block("x",r-m);}
 if(p.x>l-m&&p.x<r+m){if(prevY<=t&&p.y>t-m)block("y",t-m);else if(prevY>t&&prevY<b&&p.y<t+m)block("y",t+m);
 if(Math.abs(p.x-q.x)>76-m){if(prevY>=b&&p.y<b+m)block("y",b+m);else if(prevY<b&&prevY>t&&p.y>b-m)block("y",b-m);}}
}

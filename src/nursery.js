import {SURFACE_WORLD,SANCTUARY_START,MUSIC_ROOM,ORGANISM_ROOM,activeSanctuaryRoom,chamberControlAt,constrainChamberWalls,drawSanctuaryChambers,drawSanctuaryGarden} from "./sanctuary.js";
// Safe surface habitat and touchable in-world stations.
import {THEMES} from "./themes.js";
import {apexUnlocked,apexEquipped} from "./meta.js";
import {INSTRUMENTS,sequenceCapacity,sequencePositions,sequencePitchSlot} from "./sequence.js";
export const NURSERY_WORLD=SURFACE_WORLD;
const C=NURSERY_WORLD/2,TAU=Math.PI*2;
export const NURSERY_START=SANCTUARY_START;
export const NURSERY_SANCTUARY=MUSIC_ROOM;
export const NURSERY_VORTEX={x:C,y:2220,r:90,whirlpool:true,born:-2};
export const NURSERY_RESIDENTS=INSTRUMENTS.map((w,i)=>({...w,x:ORGANISM_ROOM.x+(i%2===0?-108:108),y:ORGANISM_ROOM.y+(i<2?-74:74)}));
// Sample position and velocity together to keep world-space tail rigs attached.
export function residentIdlePose(r,t){
 const phase=t*1.1+r.hue,other=t*1.35+r.hue*.7,face=r.x<C?0:Math.PI;
 return {x:r.x+7*Math.sin(phase),y:r.y+5*Math.cos(other),vx:7*1.1*Math.cos(phase),vy:-5*1.35*Math.sin(other),face:face+.19*Math.sin(phase+.6)};
}
export const NURSERY_THEMES=THEMES.map((t,i)=>({...t,x:MUSIC_ROOM.x-162+i%4*108,y:MUSIC_ROOM.y-120+Math.floor(i/4)*53,w:100,h:43}));
export const NURSERY_SEQUENCE={x:MUSIC_ROOM.x,y:MUSIC_ROOM.y+55,w:416,h:64};
export const NURSERY_STORAGE="echogenesis.nursery-sequences.v1";
const near=(p,x,y,d)=>Math.hypot(p.x-x,p.y-y)<=d;
export function nurseryAction(p,x,y,unlocked,capacity=8,roomId=null,hasApex=()=>false){
 const room=activeSanctuaryRoom(p,roomId);if(!room)return null;
 if(room.id==="organisms"){for(const r of NURSERY_RESIDENTS)if(unlocked(r.id)&&hasApex(r.id)&&Math.abs(x-r.x)<44&&Math.abs(y-r.y-70)<11)return {kind:"apex",id:r.id};for(const r of NURSERY_RESIDENTS)if(unlocked(r.id)&&r.id!==p.weaponId&&Math.hypot(x-r.x,y-r.y)<65)return {kind:"instrument",id:r.id};}
 if(room.id==="music"){
  for(const t of NURSERY_THEMES)if(Math.abs(x-t.x)<t.w/2&&Math.abs(y-t.y)<t.h/2)return {kind:"theme",id:t.id};
  const q=NURSERY_SEQUENCE;if(Math.abs(x-q.x)<q.w/2&&Math.abs(y-q.y)<q.h/2){const bar=capacity===32&&y>q.y?1:0,i=Math.max(0,Math.min(15,Math.floor((x-q.x+q.w/2)/(q.w/16))));return {kind:"sequence",index:bar*16+i};}
 }
 const control=chamberControlAt(room,x,y);return control?{kind:"control",id:control.id}:null;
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
export function drawNurseryStations(c,p,time,hue,unlocked,drawResident,themeId,capacity,active=null,lights={},cam=null,w=0,h=0,embedded=false,profile=null){
 const ink=(l,a)=>"hsla("+hue+" 48% "+l+"% / "+a+")",label=(text,x,y,size=15)=>{c.fillStyle=ink(84,.94);c.textAlign="center";c.font="600 "+size+"px system-ui";c.fillText(text,x,y);};
 drawSanctuaryGarden(c,time,hue,cam,w,h);
 drawSanctuaryChambers(c,active,lights,time,hue,cam,w,h,embedded);
 c.save();c.globalCompositeOperation="source-over";c.globalAlpha=.2+.8*(lights.music||0);
 if(!embedded)for(const t of NURSERY_THEMES){const selected=t.id===themeId;c.fillStyle=ink(selected?38:22,selected?.95:.72);c.strokeStyle=ink(selected?88:62,selected?.95:.48);c.lineWidth=selected?2.5:1;c.beginPath();c.roundRect(t.x-t.w/2,t.y-t.h/2,t.w,t.h,12);c.fill();c.stroke();label(t.name,t.x,t.y+5,15);}
 const s=NURSERY_SEQUENCE,seq=p.sequence||[],bars=capacity===32?2:1,cell=s.w/16;
 if(!embedded){label("LIVING SEQUENCE",MUSIC_ROOM.x,MUSIC_ROOM.y+12,15);
 for(let bar=0;bar<bars;bar++)for(let j=0;j<16;j++){const n=seq[bar*16+j],x=s.x-s.w/2+j*cell+2,y=s.y-s.h/2+bar*s.h/bars+2,h=s.h/bars-5;c.fillStyle=ink(n?.enabled?55:22,n?.enabled?.85:.6);c.strokeStyle=ink(72,.55);c.lineWidth=1;c.beginPath();c.roundRect(x,y,cell-4,h,4);c.fill();c.stroke();if(n?.enabled&&["cornu","vox"].includes(p.weaponId))label(String((n.pitch||0)+1),x+(cell-4)/2,y+h/2+4,11);}
 }c.restore();c.save();c.globalAlpha=.3+.7*(lights.organisms||0);
 for(const r of NURSERY_RESIDENTS){if(!unlocked(r.id)||cam&&w>0&&h>0&&(Math.abs(r.x-cam.x)>w/2+115||Math.abs(r.y-cam.y)>h/2+115))continue;const active=r.id===p.weaponId;c.strokeStyle=ink(active?83:60,active?.63:.40);c.fillStyle=ink(38,.12);c.lineWidth=2;c.beginPath();c.ellipse(r.x,r.y,60,45,0,0,TAU);c.fill();c.stroke();if(!active)drawResident(c,r,time);label(r.name+(active?" · YOU":""),r.x,r.y+52,15);if(lights.organisms>.65){if(apexUnlocked(r.id,profile)){c.fillStyle=ink(48,.45);c.beginPath();c.roundRect(r.x-44,r.y+59,88,22,8);c.fill();label(apexEquipped(r.id,profile)?"Apex · ON":"Apex · OFF",r.x,r.y+74,12);}else if(!active)label("Tap to inhabit",r.x,r.y+66,11);}}
 c.restore();
}

export function constrainNurserySanctuary(p,prevX,prevY){constrainChamberWalls(p,prevX,prevY);}

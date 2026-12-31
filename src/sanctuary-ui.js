// Diegetic interface cells: one geometry source for drawing and touch.
import {THEMES} from "./themes.js";
import {chamberSafeHalfWidth} from "./sanctuary.js";
import {META_CATALOG,SLOT_ACHIEVEMENTS,DISPLAY_ACHIEVEMENTS,achievementComplete} from "./meta.js";
import {sequenceCapacity,sequenceDegree,sequencePositions,describeComponent,canEnableSequenceNote,newComponent,fuseComponents} from "./sequence.js";
export function newChamberState(){return {note:0,move:null,bar:0,archivePage:0,archiveTab:"unlocks",archiveItem:null,optionPage:"audio",orientation:"portrait",pad:null,status:"",backupPending:null,evolutionTab:"passive",evolutionPage:0,evolutionItem:null,musicTab:"themes",attackPage:0,attackItem:null,finishConfirm:false,rebirthConfirm:false};}
const cell=(id,label,x,y,w,h,extra={})=>({id,label,x,y,w,h,...extra});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function chamberInterface(room,p,profile,state,settings={}){
 const x=room.x,y=room.y,o=state,items=[],labels=[],add=(id,label,dx,dy,w=110,h=40,extra={})=>items.push(cell(id,label,x+dx,y+dy,w,h,extra)),text=(label,dx,dy,size=20,w=null,h=size*1.2)=>labels.push({label,x:x+dx,y:y+dy,size,w,h});
 if(room.id==="music"){
  const limit=sequenceCapacity(profile),bar=limit===32?clamp(o.bar,0,1):0,seq=p.sequence||[],pitch=["cornu","vox","arco"].includes(p.weaponId),i=bar*16+clamp(o.note%16,0,15),n=seq[i];
  const attack=o.musicTab==="attack",positions=sequencePositions(profile),stock=settings.attackStock||[],page=clamp(o.attackPage,0,Math.max(0,Math.ceil(stock.length/4)-1)),chosen=stock.find(q=>q.id===o.attackItem),valid=canEnableSequenceNote(seq,i,positions,limit),detail=describeComponent(n?.component);
  add("music-tab",attack?"Themes":"Attack mutations",-103,-177,148,34,{selected:attack});
  if(settings.rehearsalLabel||attack)text((settings.rehearsalLabel||"")+(attack?" · "+(settings.mutationCredits||0)+" DNA":""),75,-177,17,174,32);
  if(!attack){
   THEMES.forEach((t,j)=>add("theme:"+t.id,t.name,(j%4-1.5)*106,-132+Math.floor(j/4)*39,98,35,{selected:t.id===settings.theme}));
   text("Sequence · "+positions.filter(j=>seq[j]?.enabled).length+"/"+limit+" notes",0,-20,20);
  }else{
   stock.slice(page*4,page*4+4).forEach((q,j)=>add("attack-item:"+q.id,q.name,(j%2-.5)*205,-132+Math.floor(j/2)*40,196,36,{selected:q.id===o.attackItem,sub:q.price===0?"Free reward":"1 DNA",glyph:q.glyph}));
   const result=chosen&&valid?describeComponent(fuseComponents(n?.component,newComponent(chosen.id))):detail;
   text("Note "+(i+1)+" · "+(chosen&&valid?result.name:detail.name),0,-64,16,null,20);
   text(chosen?chosen.desc:"Select a note and attack mutation",0,-42,14,null,20);
   add("attack-prev","‹",-184,-13,48,26,{disabled:page===0});
   text((page+1)+"/"+Math.max(1,Math.ceil(stock.length/4)),-133,-13,15,48,24);
   add("attack-next","›",-82,-13,48,26,{disabled:(page+1)*4>=stock.length});

   add("attack-buy",!chosen?"Choose mutation":!valid?"No note capacity":chosen.disabled?"Not enough DNA":(n?.component?"Fuse":"Apply")+" · "+(chosen.price===0?"Free":"1 DNA"),85,-13,244,26,{disabled:!chosen||!valid||chosen.disabled,sub:"",selected:!!chosen&&valid&&!chosen.disabled});
   
  }
  for(let j=0;j<16;j++){const k=bar*16+j,q=seq[k],d=describeComponent(q?.component),timing=j%4===0?String(j/4+1):["","e","&","a"][j%4];add("note:"+k,timing+"  "+(pitch?sequenceDegree(q?.pitch||0,settings.scale).label:q?.enabled?d.glyph:"·"),(j%8-3.5)*53,22+Math.floor(j/8)*43,49,38,{selected:k===i,enabled:!!q?.enabled,sub:q?.component?d.glyph:"",playing:settings.playhead===k,moving:o.move===k});}
  add("rest",n?.enabled?"Rest":"Enable",-142,110,90,38);
  add("move",o.move!==null?"Cancel move":"Move", -45,110,98,38,{selected:o.move!==null});
  if(pitch){add("pitch:-1","−",48,110,56,38);add("pitch:1","+",113,110,56,38);}
  add("preview",settings.preview?"Stop":"Play",182,110,74,38,{selected:settings.preview});
  if(limit>=16)add("pattern","Pattern "+(p.sequencePattern||1),-154,150,132,34);
  if(limit===32){add("bar","Measure "+(bar+1),0,150,130,34);add("measure",p.secondMeasureEnabled===false?"M2 off":"M2 on",148,150,128,34);}
 }else if(room.id==="archive"){
  text((profile.superDNA||0)+" Super DNA · "+DISPLAY_ACHIEVEMENTS.filter(q=>achievementComplete(q.id,profile)).length+"/"+DISPLAY_ACHIEVEMENTS.length+" achievements",0,-132,18,null,24);
  add("archive:unlocks","Unlocks",-103,-97,170,36,{selected:o.archiveTab==="unlocks"});add("archive:achievements","Achievements",103,-97,170,36,{selected:o.archiveTab==="achievements"});
  const list=o.archiveTab==="unlocks"?META_CATALOG.filter(q=>!q.hardReward&&!q.retired):DISPLAY_ACHIEVEMENTS,page=clamp(o.archivePage,0,Math.max(0,Math.ceil(list.length/6)-1)),chosen=list.find(q=>q.id===o.archiveItem);
  list.slice(page*6,page*6+6).forEach((q,j)=>{const owned=o.archiveTab==="unlocks"?profile.unlocked?.includes(q.id):achievementComplete(q.id,profile);const locked=q.secret||q.requires&&!profile.unlocked?.includes(q.requires);add("archive-item:"+q.id,q.name.replace("Flawless · ",""),(j%2-.5)*192,-49+Math.floor(j/2)*48,182,44,{selected:o.archiveItem===q.id,enabled:owned,sub:owned?"Complete":o.archiveTab==="achievements"?"Unfulfilled":locked?"Locked":q.cost+" DNA"});});
  add("archive-prev","‹",-165,96,62,34);text((page+1)+"/"+Math.ceil(list.length/6),-104,96,17,48,26);add("archive-next","›",-44,96,62,34);
  if(chosen&&o.archiveTab==="unlocks"){const owned=profile.unlocked?.includes(chosen.id),locked=chosen.secret||chosen.requires&&!profile.unlocked?.includes(chosen.requires);add("purchase:"+chosen.id,owned?"Unlocked":locked?"Locked":"Buy · "+chosen.cost,110,96,170,34,{disabled:owned||locked||profile.superDNA<chosen.cost});}
  if(chosen)text(chosen.desc,0,135,15,null,35);
 }else if(room.id==="options"){
  const tabs=[["audio","Audio"],["pads","Pulsus"],["arco","Arco"],["save","Save"]];
  tabs.forEach(([id,name],j)=>add("options:"+id,name,(j-1.5)*97,-118,91,35,{selected:o.optionPage===id}));
  if(o.optionPage==="audio"){
   for(const [j,key,name] of [[0,"musicVolume","Music"],[1,"sfxVolume","Effects"]]){const yy=-63+j*53;text(name+" "+Math.round((settings[key]??1)*100)+"%",0,yy-15,18);add("volume:"+key,"",0,yy+12,328,25,{slider:settings[key]??1});}
   add("mute",settings.muted?"Unmute":"Mute",-110,49,150,40);
   text("DNA evolves in the Sanctuary",65,49,15,175,40);

  }else if(o.optionPage==="save"){
   text(settings.expedition?(settings.expedition.maze?"Labyrinth · passage saved":settings.expedition.final?"Maw defeated · expedition saved":(settings.ngPlus?"New Game + · ":"Next depth · ")+(settings.expedition.nextZone+1)):"Sanctuary checkpoint",0,-63,18);
   add("checkpoint-save","Save",-99,-29,184,44);add("checkpoint-quit","Save & quit",99,-29,184,44);
   add("backup-export","Export backup",-99,24,184,42);add("backup-import","Restore backup",99,24,184,42,{disabled:!!settings.expedition});
   if(o.backupPending){add("backup-confirm","Replace progress",-99,82,184,42);add("backup-cancel","Cancel",99,82,184,42);}else if(settings.expedition?.final&&!settings.expedition.maze){if(o.finishConfirm){add("expedition-confirm","End expedition",-99,82,184,42);add("expedition-cancel","Keep exploring",99,82,184,42);}else add("expedition-finish","Complete expedition",0,82,210,42);}
   if(o.status)text(o.status,0,123,15,null,28);
  }else{
   const kind=o.optionPage,layout=settings.layouts?.[kind]?.[o.orientation],ids=kind==="pads"?["kick","snare"]:["low","mid","high"],box={x:x-105,y:y-34,w:190,h:124};
   add("orientation",o.orientation,115,-79,135,34);
   items.push(cell("pad-area","",box.x,box.y,box.w,box.h,{padArea:true,layout,ids,pad:o.pad}));
   ids.forEach((id,j)=>add("pad:"+id,id.toUpperCase(),115,-42+j*34,116,31,{selected:o.pad===id}));
   if(layout){add("size:-","− size",-145,64,85,35);text(String(layout.size),-89,64,15,24,28);add("size:+","+ size",-33,64,85,35);add("opacity:-","− alpha",65,64,92,35);add("opacity:+","+ "+Math.round(layout.opacity*100)+"%",161,64,92,35);}
   text("Select a pad, then tap its position",0,93,15,null,18);add("layout-reset","Reset layout",0,120,160,29);
  }
 }else if(room.id==="hatchery"){
  if(!settings.hatching){
   text(o.rebirthConfirm?"Abandon this expedition?":"Begin a new life",0,-99,21,null,26);
   text(o.rebirthConfirm?"DNA, mutations and sequence edits will reset.":"Permanent unlocks and Super DNA are retained.",0,-66,16,null,30);
   if(o.rebirthConfirm){add("rebirth-confirm","Rebirth",-76,101,142,42);add("rebirth-cancel","Cancel",76,101,142,42);}
   else add("rebirth-start","Rebirth · New run",0,101,220,42);
   if(o.status)text(o.status,0,137,14,null,19);
  }
 }else if(room.id==="evolution"){
  const stock=settings.evolutionStock||[],tab=o.evolutionTab==="form"?"form":"passive",page=clamp(o.evolutionPage,0,Math.max(0,Math.ceil(stock.length/6)-1)),chosen=stock.find(q=>q.id===o.evolutionItem);
  text((settings.mutationCredits||0)+" DNA credits · "+(settings.formCredits||0)+" metamorphoses",0,-157,18,null,25);
  [["passive","Passive"],["form","Forms"]].forEach(([id,name],i)=>add("evolution-tab:"+id,name,(i-.5)*172,-123,164,40,{selected:tab===id}));
  stock.slice(page*6,page*6+6).forEach((q,j)=>add("evolution-item:"+q.id,q.name,(j%2-.5)*205,-70+Math.floor(j/2)*50,196,44,{selected:o.evolutionItem===q.id,sub:q.super?"SUPER":q.level?"Level "+q.level:"1 credit"}));
  add("evolution-prev","‹",-182,91,56,36);text((page+1)+"/"+Math.max(1,Math.ceil(stock.length/6)),-120,91,17,48,26);add("evolution-next","›",-60,91,56,36);
  if(chosen)add("evolution-buy",chosen.disabled?(tab==="form"?"No form credit":"Not enough DNA"):"Evolve · 1",105,91,184,36,{disabled:chosen.disabled});
  if(chosen)text(chosen.desc,0,136,16,null,40);else text("Select tissue · Attack mutations in Music chamber",0,136,15,null,40);
 }
 // Fit horizontal bands as units, retaining their shared touch geometry.
 const rows=new Map();for(const q of items){const row=rows.get(q.y)||[];row.push(q);rows.set(q.y,row);}
 for(const [yy,row] of rows){const halfHeight=Math.max(...row.map(q=>q.h/2))+2,extent=Math.max(...row.map(q=>Math.abs(q.x-x)+q.w/2)),available=chamberSafeHalfWidth(room,yy,halfHeight)-2,k=Math.min(1,Math.max(.1,available/extent));
  for(const q of row){q.x=x+(q.x-x)*k;q.w*=k;}if(k<1)for(const l of labels)if(l.y===yy){l.x=x+(l.x-x)*k;if(l.w!=null)l.w*=k;}
 }
 for(const l of labels){const available=chamberSafeHalfWidth(room,l.y,l.h/2+2)-Math.abs(l.x-x)-2;l.w=Math.max(1,Math.min(l.w??Infinity,available*2));}
 return {items,labels};
}
export function chamberHit(model,x,y){return model.items.find(q=>!q.disabled&&Math.abs(x-q.x)<=q.w/2&&Math.abs(y-q.y)<=q.h/2)||null;}
// Fit text in two dimensions; subtitle and main label have separate boxes.
export function fittedChamberText(c,label,w,h,size,maxLines=3){
 const words=String(label??"").trim().split(/\s+/);let lines=[],font=size;
 const wrap=()=>{const out=[];let line="";for(const word of words){const next=line?line+" "+word:word;if(line&&c.measureText(next).width>w){out.push(line);line=word;}else line=next;}if(line)out.push(line);return out;};
 for(font=size;font>=5;font-=.5){c.font="600 "+font+"px system-ui";lines=wrap();if(lines.length<=maxLines&&lines.length*font*1.15<=h&&lines.every(l=>c.measureText(l).width<=w))break;}
 font=Math.max(5,font);c.font="600 "+font+"px system-ui";if(lines.length>maxLines||lines.length*font*1.15>h){const count=Math.max(1,Math.min(maxLines,Math.floor(h/(font*1.15))));lines=lines.slice(0,count-1).concat(lines.slice(count-1).join(" "));}
 return {lines,font,lineHeight:font*1.15};
}
function wrapped(c,label,x,y,w,size,h=size*1.2,maxLines=3){
 w=Math.max(1,w);h=Math.max(1,h);const fit=fittedChamberText(c,label,w,h,size,maxLines);
 c.save();c.beginPath();c.rect(x-w/2,y-h/2,w,h);c.clip();c.font="600 "+fit.font+"px system-ui";
 fit.lines.forEach((s,i)=>c.fillText(s,x,y+(i-(fit.lines.length-1)/2)*fit.lineHeight,w));c.restore();
}
export function drawChamberInterface(c,room,model,hue,light){
 if(!model)return;c.save();c.globalAlpha=.18+.82*light;c.textAlign="center";c.textBaseline="middle";const ink=(l,a=1)=>"hsla("+hue+" 52% "+l+"% / "+a+")";
 for(const q of model.items){
  const selected=q.selected||q.playing||q.moving;c.lineWidth=selected?2.8:1.3;c.strokeStyle=ink(selected?83:58,q.disabled?.3:.8);c.fillStyle=ink(q.enabled===false?12:selected?38:23,q.disabled?.3:.88);
  if(q.padArea){
   c.beginPath();c.roundRect(q.x-q.w/2,q.y-q.h/2,q.w,q.h,18);c.fill();c.stroke();
   for(const id of q.ids){const a=q.layout?.[id];if(!a)continue;c.beginPath();c.ellipse(q.x+(a.x-.5)*(q.w-28),q.y+(a.y-.5)*(q.h-22),14,11,0,0,Math.PI*2);c.fillStyle=ink(q.pad===id?78:50,.8);c.fill();c.fillStyle=ink(93);wrapped(c,id,q.x+(a.x-.5)*(q.w-28),q.y+(a.y-.5)*(q.h-22),32,11);}continue;
  }
  // Rounded living cells with a luminous inner membrane, not screen panels.
  c.beginPath();c.roundRect(q.x-q.w/2,q.y-q.h/2,q.w,q.h,Math.min(18,q.h*.38));c.fill();c.stroke();
  if(q.slider!==undefined){const left=q.x-q.w/2+9;c.fillStyle=ink(65,.65);c.beginPath();c.roundRect(left,q.y-5,Math.max(1,(q.w-18)*q.slider),10,5);c.fill();c.fillStyle=ink(90);c.beginPath();c.arc(left+(q.w-18)*q.slider,q.y,9,0,Math.PI*2);c.fill();continue;}
  c.fillStyle=ink(q.disabled?65:94,q.disabled?.55:1);
  const size=q.id.startsWith("note:")?18:q.w<80?16:19,subH=q.sub?12:0,mainH=q.h-8-subH;wrapped(c,q.label,q.x,q.y-subH/2,q.w-10,size,mainH,2);
  if(q.sub){c.fillStyle=ink(74,.95);wrapped(c,q.sub,q.x,q.y+q.h/2-4-subH/2,q.w-10,10,subH,1);}
 }
 for(const l of model.labels){c.fillStyle=ink(88,.95);wrapped(c,l.label,l.x,l.y,l.w,l.size,l.h);}
 c.restore();
}

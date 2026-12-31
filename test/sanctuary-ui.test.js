import test from "node:test";
import assert from "node:assert/strict";
import {SANCTUARY_ROOMS,sanctuaryCamera,chamberSafeContains} from "../src/sanctuary.js";
import {newChamberState,chamberInterface,chamberHit,drawChamberInterface,fittedChamberText} from "../src/sanctuary-ui.js";
import {initializeSequence,toggleSequenceNote,sequenceCapacity,sequencePositions,selectSequencePattern,swapNotes,COMPONENTS,describeComponent} from "../src/sequence.js";
import {META_CATALOG,SLOT_ACHIEVEMENTS} from "../src/meta.js";
const room=id=>SANCTUARY_ROOMS.find(r=>r.id===id);
const profile={superDNA:100,unlocked:["sequence-16","sequence-32"],achievements:[]};
const settings={theme:"original",scale:[0,2,4,5,7,9,11],musicVolume:.7,sfxVolume:.4,layouts:{pads:{portrait:{kick:{x:.2,y:.7},snare:{x:.8,y:.7},size:70,opacity:.8}},arco:{portrait:{low:{x:.2,y:.7},mid:{x:.5,y:.7},high:{x:.8,y:.7},size:60,opacity:.8}}}};
function model(p,s,id){return chamberInterface(room(id),p,profile,s,settings);}
test("music chamber exposes all themes, notes, pattern and second measure",()=>{
 for(const weaponId of ["cornu","arco","polyrhythm","vox"]){const p={weaponId};initializeSequence(p,profile);const s=newChamberState(),m=model(p,s,"music");assert.equal(m.items.filter(x=>x.id.startsWith("theme:")).length,12);assert.equal(m.items.filter(x=>x.id.startsWith("note:")).length,16);assert.ok(m.items.some(x=>x.id==="pattern"));assert.equal(m.items.some(x=>x.id==="pitch:1"),["cornu","vox","arco"].includes(weaponId));s.bar=1;s.note=16;assert.ok(model(p,s,"music").items.some(x=>x.id==="note:31"));}
});
test("starter and upgraded sequences keep limits and independent edits",()=>{
 const p={weaponId:"cornu"},low={unlocked:[]};initializeSequence(p,low);const s=newChamberState(),m=chamberInterface(room("music"),p,low,s,settings);assert.ok(!m.items.some(x=>x.id==="pattern"||x.id==="bar"));const off=p.sequence.findIndex((q,i)=>i<16&&!q.enabled);assert.equal(toggleSequenceNote(p.sequence,off,sequencePositions(low),sequenceCapacity(low)),false);
 initializeSequence(p,profile);selectSequencePattern(p,profile,1);p.sequence[0].pitch=4;swapNotes(p.sequence,0,1,sequencePositions(profile));selectSequencePattern(p,profile,2);p.sequence[1].pitch=2;selectSequencePattern(p,profile,1);assert.equal(p.sequence[1].pitch,4);
});
test("archive covers every unlock and achievement and respects prerequisites",()=>{
 const p={weaponId:"cornu"},s=newChamberState();initializeSequence(p,profile);let seen=[];
 for(let i=0;i<Math.ceil(META_CATALOG.filter(x=>!x.retired&&!x.hardReward).length/6);i++){s.archivePage=i;seen.push(...model(p,s,"archive").items.filter(x=>x.id.startsWith("archive-item:")).map(x=>x.id.slice(13)));}assert.deepEqual(seen,META_CATALOG.filter(x=>!x.retired&&!x.hardReward).map(x=>x.id));
 s.archiveTab="achievements";seen=[];for(let i=0;i<2;i++){s.archivePage=i;seen.push(...model(p,s,"archive").items.filter(x=>x.id.startsWith("archive-item:")).map(x=>x.id.slice(13)));}assert.deepEqual(seen,SLOT_ACHIEVEMENTS.map(x=>x.id));
 s.archiveTab="unlocks";s.archiveItem="sequence-32";const blocked=chamberInterface(room("archive"),p,{superDNA:100,unlocked:[],achievements:[]},s,settings).items.find(x=>x.id==="purchase:sequence-32");assert.equal(blocked.disabled,true);assert.equal(chamberHit({items:[blocked]},blocked.x,blocked.y),null);
});
test("embedded pages have unambiguous touch targets and fit both orientations",()=>{
 const p={weaponId:"vox"};initializeSequence(p,profile);const s=newChamberState();
 for(const [id,pages] of [["music",[0,1]],["archive",["unlocks","achievements"]],["options",["audio","pads","arco","save"]]])for(const page of pages){if(id==="music")s.bar=page;if(id==="archive")s.archiveTab=page;if(id==="options")s.optionPage=page;if(page==="save")s.backupPending="test";const r=room(id),m=model(p,s,id);for(const q of m.items){assert.ok(Math.abs(q.x-r.x)+q.w/2<r.rx+1&&Math.abs(q.y-r.y)+q.h/2<r.ry+1);if(!q.disabled)assert.equal(chamberHit(m,q.x,q.y).id,q.id);}
 for(const [w,h] of [[360,640],[640,360]]){const cam=sanctuaryCamera(r,w,h);for(const q of m.items){assert.ok((Math.abs(q.x-cam.x)+q.w/2)*cam.zoom<=w/2);assert.ok((Math.abs(q.y-cam.y)+q.h/2)*cam.zoom<=h/2);}}}
});
test("world controls render finite geometry without changing canvas state",()=>{
 let depth=0,ops=0;const c=new Proxy({save(){depth++;},restore(){depth--;},measureText(s){return {width:String(s).length*7};}},{get(o,k){return k in o?o[k]:(...args)=>{ops++;assert.ok(args.filter(x=>typeof x==="number").every(Number.isFinite));};}});const p={weaponId:"cornu"};initializeSequence(p,profile);const s=newChamberState();for(const id of ["music","archive","options","evolution"]){for(const page of ["audio","pads","arco","save"]){s.optionPage=page;drawChamberInterface(c,room(id),model(p,s,id),160,.8);}}assert.equal(depth,0);assert.ok(ops>0);
});
test("attack purchase mode retains exactly the same sequencer and every available component on paginated cells",()=>{
 for(const weaponId of ["cornu","arco","polyrhythm","vox"]){
 const p={weaponId};initializeSequence(p,profile);const s=newChamberState(),stock=COMPONENTS.map(q=>({...q,price:1,disabled:false})),r=room("music"),settings2={...settings,attackStock:stock,mutationCredits:4,rehearsalLabel:"Depth 8 · 160 BPM"};
 const regular=chamberInterface(r,p,profile,s,settings2).items.filter(q=>q.id.startsWith("note:"));s.musicTab="attack";let seen=[];
 for(let page=0;page<Math.ceil(stock.length/4);page++){s.attackPage=page;s.attackItem=stock[page*4].id;const m=chamberInterface(r,p,profile,s,settings2);seen.push(...m.items.filter(q=>q.id.startsWith("attack-item:")).map(q=>q.id.slice(12)));assert.deepEqual(m.items.filter(q=>q.id.startsWith("note:")),regular);assert.ok(m.items.some(q=>q.id==="preview"));assert.ok(!m.items.find(q=>q.id==="attack-buy").disabled);for(const q of m.items){if(!q.disabled)assert.equal(chamberHit(m,q.x,q.y).id,q.id);for(const [w,h] of [[360,640],[640,360]]){const cam=sanctuaryCamera(r,w,h);assert.ok((Math.abs(q.x-cam.x)+q.w/2)*cam.zoom<=w/2);assert.ok((Math.abs(q.y-cam.y)+q.h/2)*cam.zoom<=h/2);}}}
 assert.deepEqual(seen,stock.map(q=>q.id));s.bar=1;s.note=16;assert.ok(chamberInterface(r,p,profile,s,settings2).items.some(q=>q.id==="note:31"));
 }
});
test("attack shop respects note capacity, costs and free rewards and shows fused result",()=>{
 const low={unlocked:[]},p={weaponId:"cornu"},s=newChamberState();initializeSequence(p,low);s.musicTab="attack";s.attackItem="scythe";
 const c={...COMPONENTS[0],price:1,disabled:false},r=room("music");const model=()=>chamberInterface(r,p,low,s,{...settings,attackStock:[c],mutationCredits:1});
 s.note=p.sequence.findIndex((q,i)=>i<16&&!q.enabled);assert.equal(model().items.find(q=>q.id==="attack-buy").disabled,true);
 s.note=p.sequence.findIndex(q=>q.enabled);p.sequence[s.note].component={rupture:1};assert.ok(model().labels.some(l=>l.label.includes("Rupture 2")));assert.equal(model().items.find(q=>q.id==="attack-buy").label,"Fuse · 1 DNA");
 c.disabled=true;assert.equal(model().items.find(q=>q.id==="attack-buy").disabled,true);c.disabled=false;c.price=0;assert.equal(model().items.find(q=>q.id==="attack-buy").label,"Fuse · Free");
});

test("curved chamber interior contains every control, label and sensory organ without intersections",()=>{
 const p={weaponId:"cornu"};initializeSequence(p,profile);
 const stock=COMPONENTS.map(q=>({...q,price:1,disabled:false})),s=newChamberState(),opts={...settings,rehearsalLabel:"Labyrinth · 160 BPM",attackStock:stock,mutationCredits:100,formCredits:7,evolutionStock:stock,expedition:{final:true}};
 let checked=0;
 for(const r of SANCTUARY_ROOMS){
  assert.ok(chamberSafeContains(r,r.plate.x,r.plate.y,r.plate.r*2,r.plate.r*1.76));
  const pages=r.id==="music"?["themes","attack"]:r.id==="archive"?["unlocks","achievements"]:r.id==="options"?["audio","pads","arco","save"]:r.id==="evolution"?["passive","form"]:[];
  for(const page of pages){
   Object.assign(s,{musicTab:page,archiveTab:page,optionPage:page,evolutionTab:page,attackItem:stock[0].id,archiveItem:page==="unlocks"?META_CATALOG[0].id:SLOT_ACHIEVEMENTS[0].id,evolutionItem:stock[0].id,finishConfirm:true,status:"Replace permanent progression?"});
   const m=chamberInterface(r,p,profile,s,opts),boxes=[...m.items,...m.labels];
   for(const q of boxes){assert.ok(chamberSafeContains(r,q.x,q.y,q.w+2,q.h+2),r.id+" "+(q.id||q.label)+" over membrane");assert.ok(Math.hypot(q.x-r.plate.x,q.y-r.plate.y)>=r.plate.r+Math.min(q.w,q.h)/2);checked++;}
   for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j],xx=(a.w+b.w)/2-Math.abs(a.x-b.x),yy=(a.h+b.h)/2-Math.abs(a.y-b.y);assert.ok(xx<=1||yy<=1,(a.id||a.label)+" overlaps "+(b.id||b.label));}
  }
 }
 assert.ok(checked>170);
});
test("long labels fit vertically and horizontally with no subtitle collision",()=>{
 const c={font:"",measureText(s){return {width:String(s).length*Number(this.font.match(/([0-9.]+)px/)?.[1]||12)*.58};}};
 for(const [label,w,h,size] of [["Sequencer Expansion",172,24,19],["Attack mutations",138,26,19],["Unlock all 16 active notes in the first measure and a second editable pattern.",350,35,15],["Flawless · The Maw Incarnate",172,24,19]]){
  const q=fittedChamberText(c,label,w,h,size);assert.ok(q.lines.length*q.lineHeight<=h);assert.ok(q.lines.every(s=>c.measureText(s).width<=w));assert.equal(q.lines.join(" "),label);
 }
});

test("Hatchery rebirth requires confirmation and fits inside the organic chamber",()=>{
 const p={weaponId:"cornu"};initializeSequence(p,profile);const r=room("hatchery"),s=newChamberState(),opts={...settings,expedition:{nextZone:3}};
 let m=chamberInterface(r,p,profile,s,opts);assert.ok(m.items.some(q=>q.id==="rebirth-start"));assert.ok(!m.items.some(q=>q.id==="rebirth-confirm"));
 s.rebirthConfirm=true;m=chamberInterface(r,p,profile,s,opts);assert.ok(m.items.some(q=>q.id==="rebirth-confirm"));assert.ok(m.items.some(q=>q.id==="rebirth-cancel"));
 for(const q of [...m.items,...m.labels]){assert.ok(chamberSafeContains(r,q.x,q.y,q.w+2,q.h+2));assert.ok(Math.hypot(q.x-r.plate.x,q.y-r.plate.y)>=r.plate.r+Math.min(q.w,q.h)/2);}
 assert.equal(chamberInterface(r,p,profile,s,{...opts,hatching:true}).items.length,0);
});
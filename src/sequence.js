import {markEnemyHit} from "./enemy-effects.js";
// Instrument-era run-local sequence and recursive biological components.
// Legacy weapon IDs are retained as permanent unlock IDs for save compatibility.
export const INSTRUMENTS=[{id:"cornu",name:"Cornu",glyph:"◉",hue:166,desc:"Wind · aim directional horn blasts and compose a repeating melody."},{id:"polyrhythm",name:"Pulsus",glyph:"♫",hue:276,desc:"Percussion · play kick and snare patterns to grow colonies."},{id:"arco",name:"Arco",glyph:"♪",hue:177,desc:"Strings · hold to play the melody, swim to bow, release movement to recover."},{id:"vox",name:"Vox",glyph:"◖",hue:322,secret:true,desc:"Voice · shape vowels, project frontal waves and swallow prey."}];
export const CORNU_WEAPON={id:"cornu",name:"Cornu",glyph:"◉",hue:166,damage:155,range:650,interval:.25,speed:700};
export const COMPONENTS=[
 {id:"scythe",key:"rupture",name:"Rupture",glyph:"✹",hue:33,desc:"Impact erupts in a damaging area."},
 {id:"needle",key:"pierce",name:"Piercing",glyph:"➵",hue:48,desc:"Penetrates prey and bypasses armor."},
 {id:"arc",key:"chain",name:"Arc",glyph:"ϟ",hue:195,desc:"Energy chains to nearby prey."},
 {id:"acid",key:"venom",name:"Venom",glyph:"☣",hue:105,desc:"Inflicts stacking poison."},
 {id:"lance",key:"force",name:"Impact",glyph:"⟫",hue:42,desc:"Greater direct damage and knockback."},
 {id:"rail",key:"focus",name:"Focus",glyph:"↟",hue:275,desc:"Stronger, narrower penetrating blasts."},
 {id:"whip",key:"pull",name:"Tether",glyph:"∿",hue:312,desc:"Pulls struck prey toward the instrument."},
 {id:"broodshot",key:"parasite",name:"Parasite",glyph:"◈",hue:222,desc:"Leaves a persistent damaging infection."},
 {id:"crown",key:"resonance",name:"Resonance",glyph:"◎",hue:352,desc:"Struck prey radiate additional shockwaves."},
 {id:"mortar",key:"inferno",name:"Inferno",glyph:"♨",hue:12,desc:"Ignites prey with burning damage over time."},
 {id:"prism",key:"refraction",name:"Refraction",glyph:"✧",hue:188,desc:"Refracts energy toward another nearby target."},
 {id:"gravity",key:"vortex",name:"Vortex",glyph:"◉",hue:268,desc:"Pulls nearby enemies toward impact."},
 {id:"chorusfan",key:"fission",name:"Fission",glyph:"≋",hue:156,desc:"Splits a blast or creates secondary radial pulses."},
 {id:"cryospike",key:"frost",name:"Cryostasis",glyph:"❄",hue:207,desc:"Freezes and slows affected enemies."},
 {id:"echobud",key:"echo",name:"Echo",glyph:"◌",hue:326,desc:"Repeats an impact after a delay."},
 {id:"resonator",key:"harmonic",name:"Harmonic",glyph:"✺",hue:46,desc:"Powerful harmonic enhancement."},
 {id:"hemorrhage",key:"drain",name:"Hemorrhage",glyph:"♥",hue:345,desc:"Restores health through damaging attacks."}
];
const byKey=Object.fromEntries(COMPONENTS.map(c=>[c.key,c]));
const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
export function newComponent(id){const c=COMPONENTS.find(c=>c.id===id);return c?{[c.key]:1}:null;}
export function fuseComponents(a,b){const result={};for(const k of Object.keys(byKey)){const n=(a?.[k]||0)+(b?.[k]||0);if(n>0)result[k]=n;}return result;}
const names={"inferno+venom":"Toxic Flame","inferno+vortex":"Firestorm","frost+rupture":"Glacial Shatter","chain+fission":"Chain Storm","echo+rupture":"Aftershock","parasite+venom":"Infection","rupture+vortex":"Implosion","fission+refraction":"Prismatic Cascade"};
export function describeComponent(c){const keys=Object.keys(c||{}).filter(k=>byKey[k]&&c[k]>0).sort();if(!keys.length)return {name:"Pure Tone",glyph:"●",hue:166,detail:"Unmodified sound"};const label=keys.map(k=>byKey[k].name+(c[k]>1?" "+c[k]:"")).join(" + "),named=names[keys.join("+")];return {name:named||(keys.length===1?label:keys.length===2?label:"Hybrid · "+keys.length+" traits"),glyph:keys.length===1?byKey[keys[0]].glyph:"✣",hue:Math.round(keys.reduce((n,k)=>n+byKey[k].hue,0)/keys.length),detail:label};}
// Purchased capacity is independent of achievements. All 16 positions
// in the first measure are editable even before expansion.
export function sequenceCapacity(profile){const ids=profile?.unlocked||[];return ids.includes("sequence-16")?(ids.includes("sequence-32")?32:16):8;}
export function sequencePositions(profile){return Array.from({length:sequenceCapacity(profile)===32?32:16},(_,i)=>i);}
export function activeSequencePositions(player,profile){const positions=sequencePositions(profile);return player?.secondMeasureEnabled===false?positions.filter(i=>i<16):positions;}
// The artist's starter masks, one per theme. 1=note, 0=rest.
// Vox inherits Cornu; Arco inherits Pulsus.
export const CORNU_REST_PATTERNS=Object.freeze({
 original:"1010 1010 1010 1010",metal:"1010 1100 1100 1001",jazz:"1010 1100 1010 1100",
 alternative:"1001 1010 1010 1100",industrial:"1001 0011 1010 1100",primordial:"1001 0011 1010 1010",
 neoclassical:"1001 1001 1101 0010",spectral:"1011 0100 1100 1010",chiptune:"1010 1010 1101 0010",
 dub:"1010 1010 0101 1010",funk:"1001 1001 0110 1010",flamenco:"1100 1001 0110 1100"
});
export const PULSUS_REST_PATTERNS=Object.freeze({
 original:"1010 0110 1001 0110",metal:"1010 1010 1001 1100",jazz:"1010 0110 0110 0110",
 alternative:"1010 0110 1010 0110",industrial:"1010 1010 1100 1001",primordial:"0110 1010 0010 1011",
 neoclassical:"1001 0011 0101 0011",spectral:"1001 0101 0110 1010",chiptune:"1010 0110 1010 0011",
 dub:"1010 0110 1010 0110",funk:"1010 0110 0011 0110",flamenco:"1100 0110 0110 1100"
});
export function sequenceRestMask(theme="original",instrument="cornu"){
 const masks=["arco","polyrhythm"].includes(instrument)?PULSUS_REST_PATTERNS:CORNU_REST_PATTERNS;
 return (masks[theme]||masks.original).replace(/ /g,"");
}
// Each theme has a two-measure motif. Beat one has every subdivision;
// overflow pitch slots adapt to the current scale's octave.
export const THEME_SEQUENCE_PATTERNS=Object.freeze({
 original:"1111 3333 5555 3333 | 1112 3333 5554 3337",
 metal:"1161 1611 4111 1112 | 1161 1611 5111 1112",
 jazz:"1355 3531 1377 3731 | 1355 1351 1355 1351",
 alternative:"1351 3523 5432 3212 | 1351 3546 7654 3212",
 industrial:"1115 1173 1141 1311 | 1117 5552 5545 5355",
 primordial:"1112 2233 3444 5567 | 1112 2267 1234 5432",
 neoclassical:"1353 2464 3575 4616 | 1356 5424 2467 6545",
 spectral:"5115 1151 1611 6131 | 6116 1161 1311 3151",
 chiptune:"1535 1545 1525 1535 | 1535 1535 4656 4321",
 dub:"1111 1122 2222 3333 | 2222 2211 1111 2222",
 funk:"5654 1151 1151 1151 | 7151 4151 1151 1454",
 flamenco:"1212 3212 1432 3212 | 1212 3212 1432 1212"
});
export function sequenceDegreeCount(scale){return Array.isArray(scale)&&scale.length>0?scale.length:7;}
// Keep seven ascending sequence positions independent of scale cardinality.
// Overflow degrees continue into the next octave instead of flattening.
export const SEQUENCE_PITCH_CHOICES=7;
export function sequencePitchSlot(pitch){return cap(pitch|0,0,SEQUENCE_PITCH_CHOICES-1);}
export function sequenceDegree(pitch,scale){
 const slot=sequencePitchSlot(pitch),count=sequenceDegreeCount(scale),index=slot%count,octaves=Math.floor(slot/count);
 return {index,octaves,label:(octaves?"+".repeat(octaves):"")+String(index+1)};
}
export function newSequence(profile,theme="original",instrument="cornu",patternId=1){
 const positions=sequencePositions(profile),full=patternId===2&&sequenceCapacity(profile)>=16,mask=sequenceRestMask(theme,instrument),pattern=(THEME_SEQUENCE_PATTERNS[theme]||THEME_SEQUENCE_PATTERNS.original).replace(/[^0-9]/g,"");
 return Array.from({length:32},(_,i)=>({enabled:positions.includes(i)&&(full||mask[i%16]==="1"),pitch:sequencePitchSlot(Number(pattern[i])-1),component:null}));
}
// Each run owns two separate arrangements, including components and
// measure-2 switches. Mutations never leak between arrangements.
export function initializeSequence(p,profile,theme="original"){
 p.sequenceTheme=theme;p.sequencePattern=sequenceCapacity(profile)>=16?2:1;p.sequencePatterns=[newSequence(profile,theme,p.weaponId,1),newSequence(profile,theme,p.weaponId,2)];
 p.sequence=p.sequencePatterns[p.sequencePattern-1];p.sequenceMeasureStates=[true,true];p.secondMeasureEnabled=true;
 p.sequenceUnlocked=sequencePositions(profile);p.sequenceLimit=sequenceCapacity(profile);return p.sequence;
}
export function selectSequencePattern(p,profile,id){
 if(!p?.sequence||sequenceCapacity(profile)<16||![1,2].includes(id))return false;
 if(!p.sequencePatterns){const first=p.sequence;p.sequencePatterns=[first,newSequence(profile,p.sequenceTheme,p.weaponId,2)];p.sequencePattern=1;p.sequenceMeasureStates=[p.secondMeasureEnabled!==false,true];}
 const old=(p.sequencePattern||1)-1;p.sequencePatterns[old]=p.sequence;p.sequenceMeasureStates[old]=p.secondMeasureEnabled!==false;
 p.sequencePattern=id;p.sequence=p.sequencePatterns[id-1];p.secondMeasureEnabled=p.sequenceMeasureStates[id-1];return true;
}
// Purchase expansions can initialize a newly accessible measure without
// rewriting any existing intentional rest, pitch or component.
export function syncSequenceUnlocks(p,profile){
 if(!p?.sequence)return;const next=sequencePositions(profile),limit=sequenceCapacity(profile),old=p.sequenceUnlocked||next,oldLimit=p.sequenceLimit??limit;
 if(limit===oldLimit&&next.length===old.length)return;
 const patterns=p.sequencePatterns||[p.sequence];for(let k=0;k<patterns.length;k++){
  const fresh=newSequence(profile,p.sequenceTheme,p.weaponId,k+1),seq=patterns[k];
  for(const i of next)if(!old.includes(i)||(k===1&&oldLimit<16&&limit>=16))seq[i]={...fresh[i]};
 }
 p.sequenceUnlocked=next;p.sequenceLimit=limit;
}
export function canEnableSequenceNote(sequence,index,positions,limit=positions.length){
 return positions.includes(index)&&!!sequence[index]&&(sequence[index].enabled||positions.filter(i=>sequence[i]?.enabled).length<limit);
}
export function toggleSequenceNote(sequence,index,positions,limit=positions.length){
 if(!canEnableSequenceNote(sequence,index,positions,limit))return false;
 sequence[index].enabled=!sequence[index].enabled;return true;
}
export function placeComponent(sequence,index,id,positions,limit=positions.length){if(!canEnableSequenceNote(sequence,index,positions,limit))return false;const part=newComponent(id);if(!part)return false;const note=sequence[index];note.component=fuseComponents(note.component,part);note.enabled=true;return true;}
export function swapNotes(sequence,a,b,positions){if(a===b||!positions.includes(a)||!positions.includes(b))return false;[sequence[a],sequence[b]]=[sequence[b],sequence[a]];return true;}
export function sequenceIndex(entry,positions){return (entry?.step??0)+(positions.some(i=>i>=16)?16*((entry?.bar??0)%2):0);}
// Disjoint rhythmic layers: quarters, offbeat eighths, and odd sixteenths.
export function rhythmLayer(step){return step%4===0?0:step%2===0?1:2;}
export function instrumentBeatStats(st,entry){return st.offbeatPower>0&&entry?.step%4===2?{...st,damage:st.damage*(1+st.offbeatPower)}:st;}
export function noteAt(sequence,entry,positions){const i=sequenceIndex(entry,positions);return positions.includes(i)?sequence[i]:null;}
const strength=n=>Math.log2(1+Math.max(0,n||0));
export function componentStats(st,c){if(!c)return st;const v=k=>strength(c[k]);return {...st,component:{...c},damage:st.damage*(1+.26*v("force")+.25*v("focus")+.42*v("harmonic")),poison:(st.poison||0)+.12*v("venom"),slow:Math.min(.85,(st.slow||0)+.24*v("frost")),drain:(st.drain||0)+.045*v("drain"),force:(st.force||100)*(1+.6*v("force")),bypass:Math.min(1,(st.bypass||0)+.20*v("pierce")+.12*v("focus")),pierce:(st.pierce||0)+Math.ceil(v("pierce")+v("focus")),resonance:(st.resonance||0)+.18*v("resonance")};}
export function playableNote(g,entry){const p=g.player;return p?.sequence&&entry?noteAt(p.sequence,entry,activeSequencePositions(p,g.meta?.profile)):null;}
export function componentForEntry(g,st,entry){const p=g.player;if(!p?.sequence||!entry)return st;const note=noteAt(p.sequence,entry,activeSequencePositions(p,g.meta?.profile));return note?.enabled?componentStats(st,note.component):st;}
// Effects are applied once per primary hit. Secondary impacts use a snapshot
// with the component removed, preventing recursive proc storms.
export function componentImpact(g,e,hit,st,angle){const c=st.component;if(!c)return;markEnemyHit(e,c,g.time||0,angle);const v=k=>strength(c[k]),x=e.x,y=e.y,clean={...st,component:null},dist=q=>Math.hypot(q.x-x,q.y-y);
 const near=(r)=>g.critters.filter(q=>q!==e&&q.mass>0&&!q.arrival&&q.kind!=="grazer"&&dist(q)<=r+q.r*.5&&g._lineClear(x,y,q.x,q.y)).sort((a,b)=>dist(a)-dist(b));
 const area=(radius,damage,color,visual)=>{for(const q of near(radius)){const a=Math.atan2(q.y-y,q.x-x);g._weaponHit(q,damage,clean,a);markEnemyHit(q,visual,g.time||0,a);}if(g.rings.length<100)g.rings.push({x,y,r:5,grow:radius*4,life:.25,max:.25,color});};
 if(c.inferno&&e.mass>0){e.burnDps=Math.max(e.burnDps||0,hit*.16*v("inferno"));e.burnT=2.2;if(c.venom)area(70+v("venom")*12,hit*.10*v("inferno"),"#b9d65b",{inferno:1,venom:1});}
 if(c.parasite&&e.mass>0){e.parasiteDps=Math.max(e.parasiteDps||0,hit*.13*v("parasite"));e.parasiteT=3.5;}
 if(c.rupture)area(75+18*v("rupture"),hit*.24*v("rupture"),c.frost?"#8fe2ff":"#ffc275",{rupture:1});
 if(c.chain||c.refraction){const power=v("chain")+v("refraction");for(const q of near(160+power*25).slice(0,Math.min(5,Math.ceil(power)))){const a=Math.atan2(q.y-y,q.x-x);g._weaponHit(q,hit*.34*power,clean,a);markEnemyHit(q,{chain:c.chain,refraction:c.refraction},g.time||0,a);g.rings.push({x:q.x,y:q.y,r:4,grow:110,life:.18,max:.18,color:"#a4ebff"});}}
 if(c.vortex){for(const q of near(150+v("vortex")*25)){if(q.boss)continue;const d=Math.max(1,dist(q));q.vx+=(x-q.x)/d*150*v("vortex");q.vy+=(y-q.y)/d*150*v("vortex");markEnemyHit(q,{vortex:1},g.time||0,Math.atan2(q.y-y,q.x-x));}}
 if(c.pull&&e.mass>0&&!e.boss){const d=Math.max(1,Math.hypot(g.player.x-x,g.player.y-y));e.vx+=(g.player.x-x)/d*180*v("pull");e.vy+=(g.player.y-y)/d*180*v("pull");}
 if(c.echo&&g.hazards.length<40)g.hazards.push({kind:"echo",x,y,r:70,dmg:hit*.27*v("echo"),stats:clean,visualTrait:{echo:1},angle,life:1.3,tick:.34,repeats:Math.min(3,Math.ceil(v("echo")))});
 if(c.fission&&g.player.weaponId!=="cornu")area(55+v("fission")*12,hit*.18*v("fission"),"#c0f2ce",{fission:1});
}
// All instruments gain the same total damage from Multistrike. Projectile
// volleys distribute that budget across their existing emitters.
export function multistrikeGain(count=1){return Math.sqrt(Math.max(1,count||1));}
export function fireCornu(g,entry,base,roots){const p=g.player,positions=activeSequencePositions(p,g.meta?.profile),note=noteAt(p.sequence,entry,positions);if(!note?.enabled)return false;const st=componentStats(instrumentBeatStats(base,entry),note.component),appearance=describeComponent(note.component),aim=Math.atan2(g.aim.y,g.aim.x),active=positions.filter(i=>p.sequence[i]?.enabled).length,barCount=positions.some(i=>i>=16)?2:1,energy=Math.pow(4*barCount/Math.max(1,active),.55),split=Math.min(7,1+2*Math.ceil(strength(note.component?.fission))),speed=700*(base.propagation||1);
 for(const root of roots.slice(0,st.count)){if(!g._lineClear(p.x,p.y,root.x,root.y))continue;for(let j=0;j<split;j++){const angle=aim+(j-(split-1)/2)*.14,range=st.reach;g.shots.push({x:root.x,y:root.y,launchX:p.x,launchY:p.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,angle,r:10,hue:appearance.hue,organ:"cornu",dmg:st.damage*energy/(Math.sqrt(split)*multistrikeGain(st.count)),stats:st,pierceLeft:st.pierce,hit:new Set(),remaining:range,life:range/speed});}}
 p.cornuFlash={time:g.time,hue:appearance.hue,ids:roots.slice(0,st.count).map(q=>q.id)};if(!entry.audioScheduled)g.music.cornuNote?.(entry,note.pitch,note.component);return true;
}

// Small deterministic timbre offsets retain the instrument's identity. Fused
// traits blend their audio signatures rather than adding unbounded voices.
const TIMBRES={rupture:[.32,0,.14,.05],pierce:[.24,.04,.05,.04],chain:[.15,.52,.10,.04],venom:[-.32,.26,.10,.17],force:[.16,0,.34,.04],focus:[.38,0,.16,-.08],pull:[-.19,.30,.06,.10],parasite:[-.24,.38,.16,.18],resonance:[.04,.62,.04,.12],inferno:[.28,.12,.65,.06],refraction:[.32,.65,.03,.02],vortex:[-.38,.48,.18,.14],fission:[.10,.68,.10,.02],frost:[.38,.40,0,-.05],echo:[-.05,.46,.04,.28],harmonic:[.20,.34,.23,.12],drain:[-.22,.18,.18,.16]};
export function componentTimbre(component){let sum=[0,0,0,0],weight=0;for(const [key,n] of Object.entries(component||{})){const v=TIMBRES[key];if(!v||!Number.isFinite(n)||n<=0)continue;const w=Math.log2(1+n);weight+=w;sum=sum.map((x,i)=>x+v[i]*w);}if(!weight)return {brightness:1,chorus:0,drive:0,tail:1};return {brightness:1+sum[0]/weight,chorus:sum[1]/weight,drive:sum[2]/weight,tail:1+sum[3]/weight};}

const VISUALS={inferno:["#ff8036","flame"],venom:["#99ed63","bubble"],frost:["#a8edff","crystal"],chain:["#f6e66e","bolt"],rupture:["#ffbd80","spike"],echo:["#d3a2ff","echo"],fission:["#adf3d6","echo"],vortex:["#a98eff","swirl"],pull:["#e99ccc","swirl"],parasite:["#d4a3f2","bubble"],refraction:["#9cecff","crystal"],drain:["#ff83a8","bubble"],pierce:["#ffebad","spike"],focus:["#fff3bf","spike"],force:["#ffd081","bolt"],resonance:["#e3afff","echo"],harmonic:["#fff0a4","echo"]};
export function drawComponentEffect(c,component,x,y,r,time=0,projectile=false){
 if(!component||![x,y,r,time].every(Number.isFinite)||r<0)return;
 const traits=Object.keys(component).filter(k=>VISUALS[k]&&component[k]>0);if(!traits.length)return;
 const tau=Math.PI*2;
 c.save();c.translate(x,y);
 for(let j=0;j<traits.length;j++){
  const [color,shape]=VISUALS[traits[j]],rr=Math.max(2,r)*(1+j*.035),size=projectile?Math.max(2,r*.44):Math.max(3,Math.min(15,rr*.10)),n=projectile?6:Math.max(8,Math.min(32,Math.ceil(rr/11)));
  c.strokeStyle=color;c.fillStyle=color;c.lineWidth=projectile?1.4:2;c.beginPath();
  if(shape==="echo"){c.arc(0,0,rr+size*.7,0,tau);c.stroke();c.beginPath();c.arc(0,0,Math.max(1,rr-size*.55),0,tau);c.stroke();continue;}
  if(shape==="swirl"){for(let i=0;i<3;i++){c.beginPath();const a=time*2+i*tau/3;c.arc(0,0,rr+size*.5,a,a+tau*.22);c.stroke();}continue;}
  for(let i=0;i<n;i++){const a=i*tau/n+j*.21,x=Math.cos(a)*rr,y=Math.sin(a)*rr,dx=Math.cos(a),dy=Math.sin(a),tx=-dy,ty=dx,w=size*(.75+.25*Math.sin(time*13+i*2.1));
   c.beginPath();
   if(shape==="bubble"){c.arc(x+dx*w*.35,y+dy*w*.35,w*.35,0,tau);c.stroke();}
   else if(shape==="flame"){c.moveTo(x-tx*w*.5,y-ty*w*.5);c.quadraticCurveTo(x+dx*w*.45-tx*w*.65,y+dy*w*.45-ty*w*.65,x+dx*w*1.45+tx*w*.16,y+dy*w*1.45+ty*w*.16);c.quadraticCurveTo(x+dx*w*.35+tx*w*.8,y+dy*w*.35+ty*w*.8,x+tx*w*.5,y+ty*w*.5);c.closePath();c.fill();}
   else if(shape==="bolt"){c.moveTo(x-tx*w*.7,y-ty*w*.7);c.lineTo(x+dx*w*.7,y+dy*w*.7);c.lineTo(x-dx*w*.2+tx*w*.25,y-dy*w*.2+ty*w*.25);c.lineTo(x+tx*w*.7+dx*w*.55,y+ty*w*.7+dy*w*.55);c.stroke();}
   else{c.moveTo(x-tx*w*.4,y-ty*w*.4);c.lineTo(x+dx*w,y+dy*w);c.lineTo(x+tx*w*.4,y+ty*w*.4);if(shape==="crystal"){c.lineTo(x-dx*w*.38,y-dy*w*.38);c.closePath();}c.stroke();}
  }
 }
 c.restore();
}


// Directional pressure front: every moving instrument shot has the same
// open wave silhouette. Elemental effects trace its edge or trail behind it,
// never surround it with a closed ring. Radial Arco/Pad waves are unaffected.
export function drawDirectionalWave(c,shot,hue,time=0){
 const {x,y,r}=shot;if(![x,y,r,hue,time,shot.angle??0].every(Number.isFinite)||r<=0)return;
 const style=shot.polyStyle,depth=shot.waveDepth??Math.max(2.5,r*(style==="heavy"?.62:.5)),width=style==="heavy"?3.0:style==="rapid"?1.45:2.3,
 charge=Math.max(0,Math.min(1,Number(shot.waveCharge)||0)),component=shot.stats?.component,traits=Object.keys(component||{}).filter(k=>VISUALS[k]&&component[k]>0),
 color=traits.length===1?VISUALS[traits[0]][0]:"hsl("+hue+",82%,70%)";
 const point=(a,offset=0,scale=1)=>[Math.cos(a)*depth+offset,Math.sin(a)*r*scale];
 const trace=(offset,scale,stroke,w,alpha)=>{c.globalAlpha=alpha*(shot.waveFade??1);c.strokeStyle=stroke;c.lineWidth=w;c.beginPath();c.ellipse(offset,0,depth,r*scale,0,-Math.PI/2,Math.PI/2);c.stroke();};
 c.save();c.translate(x,y);c.rotate(shot.angle??0);c.lineCap="round";c.lineJoin="round";
 trace(-depth*1.25,.82,color,width*.75,.18);trace(-depth*.63,.92,color,width*.85,.32);
 trace(0,1,color,width*2.5*(1+1.6*charge),.12+.13*charge);trace(0,1,color,width*(1+1.25*charge),.77+.18*charge);
 trace(.5,.97,"#fff5e0",Math.max(.55,width*.36)*(1+charge),.34+.36*charge);
 if(charge>0){trace(-depth*.36,.96,color,width*(.7+charge),.45*charge);trace(-depth*1.65,.79,color,width*(.5+.65*charge),.28*charge);}
 for(let j=0;j<traits.length;j++){
  const [tint,shape]=VISUALS[traits[j]],shift=-j*Math.min(1.5,depth*.15),n=Math.max(3,Math.min(9,Math.ceil(r/2))),size=Math.max(1.5,r*.27);
  c.strokeStyle=tint;c.fillStyle=tint;c.globalAlpha=.82*(shot.waveFade??1);c.lineWidth=Math.max(.8,width*.5);
  if(shape==="echo"){trace(-depth*(1.4+j*.24),.87,tint,width*.7,.55);continue;}
  if(shape==="swirl"){c.beginPath();for(let k=0;k<=12;k++){const a=-Math.PI/2+k*Math.PI/12,[px,py]=point(a,shift-depth*.55);const dx=Math.sin(a*5-time*12+j)*size*.5;if(k===0)c.moveTo(px+dx,py);else c.lineTo(px+dx,py);}c.stroke();continue;}
  for(let i=0;i<n;i++){
   const a=-Math.PI*.46+Math.PI*.92*(i+.5)/n,[px,py]=point(a,shift),w=size*(.8+.2*Math.sin(time*19+i*2.7+j)),side=Math.sin(a);
   c.beginPath();
   if(shape==="flame"){
    c.moveTo(px,py-w*.45);c.quadraticCurveTo(px-w*.65,py-w*.7,px-w*2.1,py+side*w*.42);c.quadraticCurveTo(px-w*.35,py+w*.8,px,py+w*.45);c.closePath();c.fill();
   }else if(shape==="bubble"){
    // Fine trailing droplets, not a circular projectile outline.
    c.moveTo(px-w*.2,py);c.quadraticCurveTo(px-w*.8,py-w*.5,px-w*1.8,py+side*w*.45);c.stroke();
   }else if(shape==="bolt"){
    c.moveTo(px,py-w*.35);c.lineTo(px-w*.7,py+w*.4);c.lineTo(px-w*.95,py-w*.25);c.lineTo(px-w*1.7,py+w*.2);c.stroke();
   }else{
    c.moveTo(px,py-w*.45);c.lineTo(px-w*1.3,py+side*w*.25);c.lineTo(px,py+w*.45);c.stroke();
   }
  }
 }
 c.restore();
}

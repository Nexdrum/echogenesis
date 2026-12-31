import {validateMazeCheckpoint} from "./labyrinth-channels.js";
// Versioned, data-only Sanctuary checkpoints. No live entities, audio objects,
// functions, timers, or DOM references are serialized.
import {COMPONENTS,sequencePitchSlot,sequenceCapacity,sequencePositions} from "./sequence.js";
import {THEMES} from "./themes.js";
export const EXPEDITION_KEY="echogenesis.expedition.v1";
const NUMBERS=["mass","hp","maxHp","nodes","dnaXP","stage","speedMul","mawMul","dashCdMul","spines","lure","stealth","coolMul","damageTaken","regen","killNutrition","extraDrops","gills","choir","adhesion","hitGuard","dnaYield","killHeal","kickGuardMul","offbeatMul","downCritMul","melodyMul","backbeatMul","harmonicMul","waveSpeed","weaponDamage","weaponReach","poisonMul","resonanceMul","lureRange"];
const IDS=["cornu","arco","polyrhythm","vox"],FORMS=["serpentine","carapace","medusoid","raptorial","colonial"],keys=new Set(COMPONENTS.map(q=>q.key)),componentIds=new Set(COMPONENTS.map(q=>q.id));
const finite=(v,d=0)=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=1e15?v:d;
const integer=(v,d=0)=>Number.isSafeInteger(v)&&v>=0&&v<=1000000?v:d;
const record=o=>o&&typeof o==="object"&&!Array.isArray(o);
function cleanNotes(list){
 if(!Array.isArray(list)||list.length!==32)return null;
 const out=[];
 for(const n of list){if(!record(n)||typeof n.enabled!=="boolean"||!Number.isFinite(n.pitch))return null;
  const c={};if(n.component!=null){if(!record(n.component))return null;for(const [k,v] of Object.entries(n.component)){if(!keys.has(k)||!Number.isSafeInteger(v)||v<1||v>1000000)return null;c[k]=v;}}
  out.push({enabled:n.enabled,pitch:sequencePitchSlot(n.pitch),component:Object.keys(c).length?c:null});
 }return out;
}
export function captureExpedition(g){
 const p=g.player;if(!g.nursery||g.channelTravel||g.hatch||g.over||g.debug||g.tutorial||!p?.sequencePatterns||g.labyrinth)return null;
 const resume=g.expeditionReturn||{nextZone:0},stats={};
 for(const k of NUMBERS)if(typeof p[k]==="number"&&Number.isFinite(p[k]))stats[k]=p[k];
 const measure=[...(p.sequenceMeasureStates||[true,true])],pattern=p.sequencePattern||1;measure[pattern-1]=p.secondMeasureEnabled!==false;
 return {version:1,balanceRevision:1,weaponId:p.weaponId,theme:p.sequenceTheme||"original",nextZone:resume.nextZone,final:!!resume.final,ngPlus:g.ngPlus||0,...(resume.maze?{maze:resume.maze}:{}),labyrinthEligible:!!g.labyrinthEligible,stats,livingBastion:!!p.livingBastion,mutations:p.muts.map(q=>({id:q.id,super:!!q.super})),forms:[...p.forms],synergies:[...p.synergies],componentHistory:[...(p.componentHistory||[])],patterns:p.sequencePatterns.map(seq=>seq.map(n=>({enabled:!!n.enabled,pitch:n.pitch,component:n.component?{...n.component}:null}))),pattern,measure,limit:p.sequenceLimit,credits:g.bankedMutationCount||0,formCredits:g.formCredits||0,secretCredits:{...g.secretCredits},runSuperDNA:g.runSuperDNA||0,runRecord:{...g.runRecord},eatenMass:g.eatenMass||0,maxCombo:g.maxCombo||0,time:g.time||0};
}
export function parseExpedition(raw){
 let v;try{v=typeof raw==="string"?JSON.parse(raw):raw;}catch{return null;}
 if(!record(v)||v.version!==1||!IDS.includes(v.weaponId)||!THEMES.some(t=>t.id===v.theme)||!Number.isInteger(v.nextZone)||v.nextZone<0||v.nextZone>7||typeof v.final!=="boolean"||v.final&&v.nextZone!==7||!record(v.stats)||!Array.isArray(v.mutations)||v.mutations.length>500||!Array.isArray(v.forms)||v.forms.length>512||!v.forms.every(id=>FORMS.includes(id))||!Array.isArray(v.patterns)||v.patterns.length!==2||![1,2].includes(v.pattern)||![8,16,32].includes(v.limit))return null;
 const maze=v.maze==null?null:validateMazeCheckpoint(v.maze,Math.min(6,integer(v.ngPlus)));if(v.maze!=null&&(!maze||!v.final||v.nextZone!==7))return null;
 const patterns=v.patterns.map(cleanNotes);if(patterns.some(q=>!q))return null;
 const stats={};for(const k of NUMBERS){if(v.stats[k]!==undefined){if(finite(v.stats[k],-1)<0)return null;stats[k]=v.stats[k];}}
 if(!(stats.maxHp>0)||!(stats.mass>0)||!Number.isSafeInteger(stats.nodes)||stats.nodes<0||!(stats.stage>=1))return null;
 if(!v.mutations.every(q=>record(q)&&typeof q.id==="string"&&typeof q.super==="boolean"))return null;
 const synergies=Array.isArray(v.synergies)?v.synergies.filter(q=>typeof q==="string"&&q.length<100).slice(0,50):[];
 const history=Array.isArray(v.componentHistory)?[...new Set(v.componentHistory.filter(q=>componentIds.has(q)))]:[];
 const secretCredits={};for(const id of componentIds){const n=integer(v.secretCredits?.[id]);if(n)secretCredits[id]=n;}
 return {...v,ngPlus:Math.min(6,integer(v.ngPlus)),maze,stats,patterns,synergies,componentHistory:history,secretCredits,measure:[v.measure?.[0]!==false,v.measure?.[1]!==false],credits:integer(v.credits),formCredits:integer(v.formCredits),runSuperDNA:integer(v.runSuperDNA),eatenMass:finite(v.eatenMass),maxCombo:integer(v.maxCombo),time:finite(v.time),runRecord:{peakPressure:Math.min(6,finite(v.runRecord?.peakPressure)),maxPressureSeconds:finite(v.runRecord?.maxPressureSeconds),startedAtZero:v.runRecord?.startedAtZero===true}};
}
export function restoreExpeditionPlayer(p,v,profile,passives){
 const byId=new Map(passives.map(q=>[q.id,q])),levels={},mastered=new Set(),mutations=[];
 for(const m of v.mutations){const q=byId.get(m.id);if(!q||mastered.has(m.id)||(!m.super&&(levels[m.id]||0)>=10)||m.super&&levels[m.id]!==10)return false;
  if(m.super){mastered.add(m.id);mutations.push({...q,name:q.superName,desc:q.superDesc,apply:q.superApply,super:true,level:10});}
  else{levels[m.id]=(levels[m.id]||0)+1;mutations.push({...q,level:levels[m.id]});}
 }
 const limit=sequenceCapacity(profile),positions=sequencePositions(profile);
 if(limit<v.limit||p.weaponId!==v.weaponId)return false;
 // Preserve new unlock defaults, but never erase an existing attack component.
 const oldPositions=v.limit===32?32:16,patterns=p.sequencePatterns.map((seq,j)=>seq.map((n,i)=>i<oldPositions&&!(j===1&&v.limit<16&&limit>=16)?{...v.patterns[j][i],component:v.patterns[j][i].component?{...v.patterns[j][i].component}:null}:n));
 for(const seq of patterns){let used=0;for(let i=0;i<seq.length;i++){if(!positions.includes(i)){seq[i].enabled=false;continue;}if(seq[i].enabled&&++used>limit)seq[i].enabled=false;}}
 Object.assign(p,v.stats,{livingBastion:!!v.livingBastion,muts:mutations,forms:[...v.forms],synergies:[...v.synergies],componentHistory:[...v.componentHistory],sequenceTheme:v.theme,sequencePatterns:patterns,sequenceMeasureStates:[...v.measure],sequenceLimit:limit,sequenceUnlocked:positions,sequencePattern:limit>=16?(v.limit<16?2:v.pattern):1});
 p.hp=Math.min(p.maxHp,p.hp);p.sequence=p.sequencePatterns[p.sequencePattern-1];p.secondMeasureEnabled=p.sequenceMeasureStates[p.sequencePattern-1];return true;
}
export function writeExpedition(storage,g){try{const v=captureExpedition(g);if(!v||!storage||!parseExpedition(v))return false;storage.setItem(EXPEDITION_KEY,JSON.stringify(v));return true;}catch{return false;}}
export function readExpedition(storage){try{return parseExpedition(storage?.getItem(EXPEDITION_KEY));}catch{return null;}}
export function clearExpedition(storage){try{if(!storage)return false;storage.removeItem(EXPEDITION_KEY);return true;}catch{return false;}}

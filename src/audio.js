import {rehearsalScore,setRehearsal} from "./sanctuary-rehearsal.js";
import {mutationFX,mutationVoice,mutationSlot,mutationDriveCurve,mutationEnvelope,mutationPitch,mutationRack,scheduleMutationRack,stopMutationRack,finishMutationRack,disposeMutationNodes,disposeMutationSpace} from "./mutation-audio.js";
import {instrumentTimbre,applyInstrumentWave,ARCO_MIX_GAIN} from "./instrument-timbres.js";
import {polyPercussionProfile,polyPercussionLabels,synthPolyPercussion} from "./poly-percussion.js";
import {playVoxVoice,playVoxRest,retargetVoxVoice,stopVoxVoice,voxShape} from "./vox.js";
import {componentTimbre,activeSequencePositions,sequenceIndex,rhythmLayer,playableNote,sequenceDegree} from "./sequence.js";
import {polyProximityVolume} from "./polyrhythm.js";
import {updateArcoAudio,stopArcoAudio,playArcoPizzicato,stopArcoPizzicato,ARCO_TRANSPOSE,ARCO_PENTATONIC_TRANSPOSE,arcoPluckGain} from "./arco.js";
import {resonatorVolleyMode} from "./resonator.js";
import {playResonatorPercussion} from "./resonator-audio.js";
/* FLUX music engine — Everyday-Shooter-style: gameplay PLAYS the lead guitar.
   Bed (bass/drums/pads) runs generatively per depth zone.
   Every eat() is a guitar pluck quantized to the 16th-note grid, pitch from food hue + combo scale climb.
*/

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
const midiName = (m) => NOTE_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

// One scale + feel per depth. Like Everyday Shooter, each level = a new guitar.
import { resolveTheme, volumeLevel } from "./themes.js";
import { createThemeModulation } from "./theme-modulation.js";
import { createBossVoice } from "./boss-audio.js";
import { METAL_SCORES, METAL_MENU, METAL_LAB, metalGuitar, metalDrum, scheduleMetal } from "./metal-audio.js";
import { JAZZ_SCORES, JAZZ_MENU, JAZZ_LAB, jazzVoice, jazzDrum, scheduleJazz, JAZZ_WEAPONS } from "./jazz-audio.js";
import { ALT_SCORES, ALT_MENU, ALT_LAB, altVoice, altDrum, scheduleAlt, ALT_WEAPONS } from "./alternative-audio.js";
import { IND_SCORES, IND_MENU, IND_LAB, indVoice, indDrum, scheduleInd, IND_WEAPONS } from "./industrial-audio.js";
import { PRIM_SCORES, PRIM_MENU, PRIM_LAB, primVoice, primDrum, schedulePrim, PRIM_WEAPONS } from "./primordial-audio.js";
import { NEO_SCORES, NEO_MENU, NEO_LAB, neoVoice, neoDrum, scheduleNeo, NEO_WEAPONS } from "./neoclassical-audio.js";
import { SPEC_SCORES, SPEC_MENU, SPEC_LAB, specVoice, specDrum, scheduleSpec, SPEC_WEAPONS } from "./spectral-audio.js";
import { CHIP_SCORES, CHIP_MENU, CHIP_LAB, chipVoice, chipDrum, chipPulse, scheduleChip, CHIP_WEAPONS } from "./chiptune-audio.js";
import { DUB_SCORES, DUB_MENU, DUB_LAB, dubVoice, dubDrum, scheduleDub, DUB_WEAPONS } from "./dub-audio.js";
import { FUNK_SCORES, FUNK_MENU, FUNK_LAB, funkVoice, funkDrum, scheduleFunk, FUNK_WEAPONS } from "./funk-audio.js";
import { FLAMENCO_SCORES, FLAMENCO_MENU, FLAMENCO_LAB, flamencoVoice, flamencoDrum, scheduleFlamenco, FLAMENCO_WEAPONS } from "./flamenco-audio.js";
export const ZONE_SCORES = [
  { name: "Sunlit Shallows", sub: "Depth 1 · C major pentatonic · 92 BPM", root: 48, bpm: 92,  scale: [0, 2, 4, 7, 9],    pad: [[0, 4, 7], [-4, 0, 3], [5, 9, 12], [7, 11, 14]], bassPat: [0, -1, 0, 0, 7, -1, 0, 5],  brightness: 0.55 },
  { name: "Twilight Drift",  sub: "Depth 2 · A minor pentatonic · 100 BPM", root: 45, bpm: 100, scale: [0, 3, 5, 7, 10],   pad: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 2]], bassPat: [0, 0, -1, 0, 3, -1, 5, 3],  brightness: 0.6 },
  { name: "Midnight Bloom",  sub: "Depth 3 · D dorian · 108 BPM", root: 50, bpm: 108, scale: [0, 2, 3, 7, 9, 10],         pad: [[0, 3, 7], [10, 14, 17], [5, 9, 12], [7, 10, 14]], bassPat: [0, -1, 3, -1, 0, 7, 5, 3], brightness: 0.68 },
  { name: "The Abyss",       sub: "Depth 4 · E phrygian · 116 BPM", root: 40, bpm: 116, scale: [0, 1, 5, 7, 8],           pad: [[0, 1, 7], [0, 1, 7], [-2, 3, 7], [-4, 1, 5]], bassPat: [0, 0, 1, -1, 0, 0, 8, 7],  brightness: 0.75 },
  { name: "Core Chorus",     sub: "Depth 5 · C lydian · 124 BPM", root: 48, bpm: 124, scale: [0, 2, 4, 6, 7, 9, 11],     pad: [[0, 4, 11], [2, 6, 9], [4, 7, 11], [5, 9, 12]], bassPat: [0, 7, -1, 4, 6, -1, 7, 9], brightness: 0.85 },
  { name: "Ember Vents",       sub: "Depth 6 · F# phrygian dominant · 130 BPM", root: 42, bpm: 130, scale: [0, 1, 4, 5, 7, 8, 10], pad: [[0, 4, 7], [1, 5, 8], [0, 4, 10], [-2, 4, 7]], bassPat: [0, 0, 1, -1, 0, 4, 1, 0], brightness: 0.8 },
  { name: "Crystal Hush",      sub: "Depth 7 · D whole-tone · 136 BPM", root: 50, bpm: 136, scale: [0, 2, 4, 6, 8, 10],       pad: [[0, 4, 8], [2, 6, 10], [4, 8, 12], [6, 10, 14]], bassPat: [0, -1, 4, -1, 2, 6, -1, 8], brightness: 0.7 },
  { name: "The Maw Beyond",    sub: "Depth 8 · E locrian · 142 BPM", root: 40, bpm: 142, scale: [0, 1, 3, 5, 6, 8, 10],       pad: [[0, 1, 6], [0, 3, 6], [-2, 1, 5], [0, 1, 10]], bassPat: [0, 0, 1, -1, 0, 0, 6, 5], brightness: 0.9 },
];

// Each ecosystem keeps its harmonic identity, but has its own EDM groove.
// Bass entries are [sixteenth, chord-tone index]; stabs play above the bass.
const EDM_GROOVES=[
 {bass:[[2,0],[6,0],[10,2],[14,0]],stabs:[2,10],color:.45},
 {bass:[[2,0],[6,0],[9,0],[10,2],[14,0]],stabs:[2,6,14],color:.53},
 {bass:[[0,0],[3,0],[6,2],[10,0],[14,1]],stabs:[3,7,11,15],color:.61},
 {bass:[[2,0],[5,0],[6,0],[10,2],[13,0],[14,0]],stabs:[2,10,15],color:.68},
 {bass:[[2,0],[6,2],[10,0],[14,1]],stabs:[2,6,10,14],color:.8},
 {bass:[[0,0],[2,0],[6,0],[8,0],[11,2],[14,1]],stabs:[3,6,11,14],color:.78},
 {bass:[[2,0],[6,1],[10,2],[14,0]],stabs:[2,7,10,15],color:.72},
 {bass:[[0,0],[2,0],[5,0],[6,2],[10,0],[13,1],[14,0]],stabs:[2,6,9,14],color:.85}
];
export const MENU_SCORE={name:"Echogenesis",sub:"Overture · 126 BPM",root:45,bpm:126,scale:[0,2,3,5,7,9,10],pad:[[0,3,7,10],[5,9,12,16],[3,7,10,14],[7,10,14,17]],brightness:.78};
const MENU_GROOVE={bass:[[2,0],[6,0],[9,2],[10,0],[14,1]],stabs:[3,6,11,14],color:.64};
export const LAB_SCORES=[
 {name:"The Labyrinth",sub:"Violet passage · 148 BPM",root:41,bpm:148,scale:[0,1,3,5,6,8,10],pad:[[0,3,6],[1,5,8],[0,6,10],[-2,1,5]],brightness:.76},
 {name:"The Labyrinth",sub:"Neural passage · 148 BPM",root:41,bpm:148,scale:[0,1,3,5,6,8,10],pad:[[0,3,6],[5,8,12],[1,5,8],[0,6,10]],brightness:.9},
 {name:"The Labyrinth",sub:"Amber passage · 148 BPM",root:41,bpm:148,scale:[0,1,3,5,6,8,10],pad:[[0,6,10],[3,6,10],[1,5,8],[0,3,6]],brightness:.84}
];
const LAB_GROOVES=[
 {bass:[[0,0],[2,0],[5,0],[7,1],[10,0],[13,2],[15,0]],stabs:[3,7,11,14],color:.82},
 {bass:[[1,0],[2,0],[3,0],[6,0],[9,2],[10,0],[14,0],[15,1]],stabs:[2,5,10,15],color:.9},
 {bass:[[0,0],[3,1],[6,0],[8,0],[11,2],[14,0]],stabs:[3,6,9,12,15],color:.74}
];
// A half-cosine pulse is strongest exactly on the kick and smoothly returns to zero.
// Its average over a beat is duration / (2 * beat period).
export function rhythmState(age,period,tempoRatio=1){
 const duration=Math.min(.20,period*.9),strength=.68;
 const pulse=age>=0&&age<duration?.5*(1+Math.cos(Math.PI*age/duration)):0;
 const compensation=1/(1-strength*duration/(2*period));
 return {pulse,motion:tempoRatio*compensation*(1-strength*pulse),between:tempoRatio*compensation};
}
// Six deliberately different instruments, voiced inside the current depth's scale.
export const WEAPON_VOICES={
 scythe:{degree:2,octave:24,types:["triangle","sawtooth","triangle"],weights:[.50,.23,.27],attack:.009,decay:.23,cutoff:3400,end:1100,q:.9,peak:.35},
 needle:{degree:1,octave:36,types:["sine","triangle"],weights:[.65,.35],attack:.004,decay:.095,cutoff:5800,end:1700,q:.6,peak:.30},
 arc:{degree:3,octave:24,types:["triangle","square"],weights:[.62,.38],attack:.014,decay:.20,cutoff:3200,end:1900,q:1.2,peak:.44},
 acid:{degree:0,octave:24,types:["sawtooth","triangle"],weights:[.65,.35],attack:.016,decay:.24,cutoff:2250,end:380,q:3,peak:.39},
 lance:{degree:0,octave:12,types:["triangle","sine"],weights:[.64,.36],attack:.005,decay:.21,cutoff:1700,end:500,q:.8,peak:.46},
 rail:{degree:4,octave:24,types:["sawtooth","square"],weights:[.72,.28],attack:.006,decay:.30,cutoff:4500,end:900,q:1.4,peak:.33},
 whip:{degree:2,octave:24,types:["triangle","sine"],weights:[.7,.3],attack:.015,decay:.25,cutoff:2800,end:1200,q:1.4,peak:.38},
 broodshot:{degree:1,octave:24,types:["sine","triangle","sine"],weights:[.45,.32,.23],attack:.008,decay:.18,cutoff:3600,end:1800,q:.7,peak:.39},
 crown:{degree:3,octave:24,types:["sine","triangle"],weights:[.67,.33],attack:.025,decay:.32,cutoff:2500,end:1300,q:2.8,peak:.40},
 mortar:{degree:0,octave:12,types:["sine","square"],weights:[.8,.2],attack:.004,decay:.21,cutoff:1400,end:220,q:.6,peak:.45},
 prism:{degree:4,octave:24,types:["sine","triangle","sine"],weights:[.5,.3,.2],attack:.008,decay:.14,cutoff:3900,end:2700,q:.7,peak:.38},
 gravity:{degree:0,octave:12,types:["sawtooth","triangle"],weights:[.63,.37],attack:.025,decay:.40,cutoff:1100,end:320,q:3,peak:.44},
 chorusfan:{degree:0,octave:24,types:["triangle","triangle","sine"],weights:[.45,.30,.25],attack:.012,decay:.24,cutoff:2900,end:1450,q:1.1,peak:.36},
 cryospike:{degree:2,octave:36,types:["sine","square"],weights:[.78,.22],attack:.003,decay:.13,cutoff:6100,end:2500,q:.8,peak:.32},
 echobud:{degree:3,octave:12,types:["triangle","sine","triangle"],weights:[.55,.30,.15],attack:.018,decay:.38,cutoff:1800,end:660,q:1.6,peak:.39}
};
export function outputCeilingCurve(){const curve=new Float32Array(2049);for(let i=0;i<curve.length;i++){const x=i/(curve.length-1)*2-1,m=Math.abs(x);curve[i]=Math.sign(x)*(m<=.65?m:.65+.24*Math.tanh((m-.65)/.24));}return curve;}
const SCORE_PACKS={original:{menu:MENU_SCORE,zones:ZONE_SCORES,labyrinth:LAB_SCORES},metal:{menu:METAL_MENU,zones:METAL_SCORES,labyrinth:METAL_LAB},jazz:{menu:JAZZ_MENU,zones:JAZZ_SCORES,labyrinth:JAZZ_LAB},alternative:{menu:ALT_MENU,zones:ALT_SCORES,labyrinth:ALT_LAB},industrial:{menu:IND_MENU,zones:IND_SCORES,labyrinth:IND_LAB},primordial:{menu:PRIM_MENU,zones:PRIM_SCORES,labyrinth:PRIM_LAB},neoclassical:{menu:NEO_MENU,zones:NEO_SCORES,labyrinth:NEO_LAB},spectral:{menu:SPEC_MENU,zones:SPEC_SCORES,labyrinth:SPEC_LAB},chiptune:{menu:CHIP_MENU,zones:CHIP_SCORES,labyrinth:CHIP_LAB},dub:{menu:DUB_MENU,zones:DUB_SCORES,labyrinth:DUB_LAB},funk:{menu:FUNK_MENU,zones:FUNK_SCORES,labyrinth:FUNK_LAB},flamenco:{menu:FLAMENCO_MENU,zones:FLAMENCO_SCORES,labyrinth:FLAMENCO_LAB}};
// Sequence degrees are relative to the sounding chord, not a transposed
// copy of the tonic mode. Rotate the parent collection around the chord root,
// then respect explicit thirds, fifths and sevenths (including borrowed chords).
export function sequencePitch(entry,score,pitch,octave=12,transpose=0){
 const pc=n=>((n%12)+12)%12,scale=entry?.scale||score.scale,chord=entry?.chord||score.pad?.[0]||[0],root=chord[0]||0;
 const relative=[...new Set(scale.map(n=>pc(n-root)))].sort((a,b)=>a-b);
 const tones=[...new Set(chord.map(n=>pc(n-root)))];
 // For a borrowed root, use the existing mode as a starting shape. Explicit
 // chord tones below still determine its quality.
 const degrees=relative.includes(0)&&relative.length===scale.length?[...relative]:[...scale];
 const choose=(choices,current)=>choices.includes(current)&&tones.includes(current)?current:choices.find(n=>tones.includes(n));
 if(degrees.length===7){
  for(const [index,choices] of [[2,[3,4]],[4,[7,6,8]],[6,[10,11]]]){
   const tone=choose(choices,degrees[index]);if(tone!==undefined)degrees[index]=tone;
  }
 }else{
  // Preserve the short collections used by Original/Metal instead of
  // silently interpreting pentatonic indices as seven-note scale degrees.
  for(const choices of [[3,4],[7,6,8],[10,11]]){
   const indices=degrees.map((n,i)=>choices.includes(n)?i:-1).filter(i=>i>=0);
   if(indices.length!==1)continue;const i=indices[0],tone=choose(choices,degrees[i]);if(tone!==undefined)degrees[i]=tone;
  }
 }
 const base=sequenceDegree(pitch,degrees),slot=base.index+base.octaves*degrees.length+transpose,index=((slot%degrees.length)+degrees.length)%degrees.length,octaves=Math.floor(slot/degrees.length);
 return (entry?.root??score.root)+root+octave+degrees[index]+12*octaves;
}
// Use scale cardinality, not theme name: a theme can change collections with depth.
export function arcoMelodyPitch(entry,score,pitch,string){
 const offsets=(entry?.scale||score.scale)?.length===5?ARCO_PENTATONIC_TRANSPOSE:ARCO_TRANSPOSE;
 return sequencePitch(entry,score,pitch,0,offsets[string]??0);
}
// Relative mix calibration for the seven newer score packs. Keep user
// sliders independent; pad attacks compensate for the ordinary SFX trim.
export const THEME_MIX=Object.freeze({
 primordial:[1.38,.76],neoclassical:[1.32,.78],spectral:[1.42,.74],
 chiptune:[1.20,.82],dub:[1.34,.76],funk:[1.24,.80],flamenco:[1.35,.76]
});
export const POLY_COLONY_MIX_GAIN=.65;
export function themeMix(id){const [music,effects]=THEME_MIX[id]||[1,1];return {music,effects,pad:id==="original" ? 1.02 : .38/effects};}
export class FluxMusic {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.theme=resolveTheme("original");this.scorePack=SCORE_PACKS[this.theme.audio];this.musicVolume=1;this.sfxVolume=1;
    this.zone = 0;this.menuMode=false;this.labTheme=null;this.labIntensity=0; this.bossActive=false; this.pressure=0; this.grid=[]; this.resonatorGrid=[];this.resonatorQueue=[];this.resonatorTaps=[];this.resonatorMode=null;this.resonatorFirstPending=false;this.resonatorSerial=0;this.currentBpm=92;this.polyrhythmMode=false;this.polyDrumQueue=[];this.polyPendingPads=new Set();this.polyPlayedPads=new Map();
    this.intensity = 0.4; // 0..1 driven by combo + depth
    this.combo = 0;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.onBeat = null; // (step, bar) => UI dots
    this.onPluck = null; // (label) => note trail UI
    this._lastChord = 0;this.kickClock=[];this.bossDrone=null;this.bossTell=0;this.touchMod={x:.5,y:.5,active:false};this.moveMod={x:0,y:0,active:false};this.aimMod={x:0,y:0,active:false};this.feedbackSlots=new Map();
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    // Interactive output is essential for a rhythm-controlled shooter. Avoid the
    // larger playback buffer, which delays audible beats and combat feedback.
    this.ctx = new AC({latencyHint:"interactive"});
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = this.muted?0:0.9;
    this.comp = c.createDynamicsCompressor();
    this.comp.threshold.value = -18; this.comp.ratio.value = 6;
    this.master.connect(this.comp);this.outputCeiling=c.createWaveShaper();this.outputCeiling.curve=outputCeilingCurve();this.comp.connect(this.outputCeiling);this.outputCeiling.connect(c.destination);

    // Separate final music and gameplay-effects controls, after their existing internal mixes.
    this.musicOutput=c.createGain();this.musicOutput.gain.value=this.musicVolume*themeMix(this.theme.audio).music;this.musicOutput.connect(this.master);
    this.sfxOutput=c.createGain();this.sfxOutput.gain.value=this.sfxVolume*themeMix(this.theme.audio).effects;this.sfxOutput.connect(this.master);
    this.sfxDrumBus=c.createGain();this.sfxDrumBus.gain.value=.82;this.sfxDrumBus.connect(this.sfxOutput);
    this.musicBus = c.createGain(); this.musicBus.gain.value = 0.8; this.musicBus.connect(this.musicOutput);
    this.drumBus=c.createGain();this.drumBus.gain.value=.82;this.drumBus.connect(this.musicOutput);
    this.pumpBus=c.createGain();this.pumpBus.gain.value=1;this.pumpBus.connect(this.musicBus);
    this.leadBus = c.createGain(); this.leadBus.gain.value = 0.9; this.leadBus.connect(this.musicOutput);
    this.feedbackBus=c.createGain();this.feedbackBus.gain.value=.9;
    this.feedbackOut=c.createGain();this.feedbackOut.gain.value=.12;
    this.bossBus=c.createGain();this.bossBus.gain.value=0;this.bossBus.connect(this.musicBus);
    this.bossFilter=c.createBiquadFilter();this.bossFilter.type='lowpass';this.bossFilter.frequency.value=420;this.bossFilter.Q.value=1;this.bossFilter.connect(this.bossBus);
    this.touchFilter=c.createBiquadFilter();this.touchFilter.type='lowpass';this.touchFilter.frequency.value=900;this.touchFilter.Q.value=.4;this.touchFilter.connect(this.pumpBus);
    // Stabs have their own dry/wet path; pad filter never affects the echoes.
    this.stabBus=c.createBiquadFilter();this.stabBus.type='lowpass';this.stabBus.frequency.value=2400;this.stabBus.Q.value=.5;
    this.stabDry=c.createGain();this.stabDry.gain.value=.8;this.stabBus.connect(this.stabDry);this.stabDry.connect(this.pumpBus);
    this.stabDelay=c.createDelay(1);this.stabDelay.delayTime.value=60/ZONE_SCORES[this.zone].bpm*.75;
    this.stabFeedback=c.createGain();this.stabFeedback.gain.value=.30;this.stabWet=c.createGain();this.stabWet.gain.value=.18;
    this.stabBus.connect(this.stabDelay);this.stabDelay.connect(this.stabFeedback);this.stabFeedback.connect(this.stabDelay);this.stabDelay.connect(this.stabWet);this.stabWet.connect(this.pumpBus);
    // Separate weapon-only output. Attenuate AFTER distortion and limit overlapping attacks.
    this.weaponBus=c.createGain();this.weaponBus.gain.value=.9;
    this.weaponOut=c.createGain();this.weaponOut.gain.value=.025;
    this.weaponLimiter=c.createDynamicsCompressor();this.weaponLimiter.threshold.value=-18;this.weaponLimiter.knee.value=6;this.weaponLimiter.ratio.value=16;this.weaponLimiter.attack.value=.003;this.weaponLimiter.release.value=.10;
    this.weaponOut.connect(this.weaponLimiter);this.weaponLimiter.connect(this.sfxOutput);
    // Clean musical weapon voices bypass the very quiet legacy SFX attenuation.
    this.weaponInstrumentBus=c.createGain();this.weaponInstrumentBus.gain.value=.12;this.weaponInstrumentBus.connect(this.weaponLimiter);
    this.polyPadBus=c.createGain();this.polyPadBus.gain.value=themeMix(this.theme.audio).pad;// Player-timed transients should not be compressed by the shared weapon limiter.
    // They still pass through SFX volume and the final master compressor/ceiling.
    this.polyPadBus.connect(this.sfxOutput);
    this.feedbackBus.gain.value=1;this.feedbackBus.connect(this.feedbackOut);this.feedbackOut.connect(this.weaponLimiter);
    // Scheduled melody notes use the same nominal gain/limiter as before but belong to music.
    this.backgroundLimiter=c.createDynamicsCompressor();
    for(const key of ["threshold","knee","ratio","attack","release"])this.backgroundLimiter[key].value=this.weaponLimiter[key].value;
    this.backgroundLimiter.connect(this.musicOutput);
    this.backgroundInstrumentBus=c.createGain();this.backgroundInstrumentBus.gain.value=.12;this.backgroundInstrumentBus.connect(this.backgroundLimiter);

    // dubby dotted-eighth delay for the guitar — the Everyday Shooter glue
    this.delay = c.createDelay(1.0);
    this.delay.delayTime.value = 60 / ZONE_SCORES[0].bpm * 0.75;
    this.fb = c.createGain(); this.fb.gain.value = 0.34;
    this.delayWet = c.createGain(); this.delayWet.gain.value = 0.3;
    this.leadBus.connect(this.delay); this.delay.connect(this.fb); this.fb.connect(this.delay);
    this.delay.connect(this.delayWet); this.delayWet.connect(this.musicOutput);

    // cheap generated-impulse reverb
    this.verb = c.createConvolver();
    this.verb.buffer = this._impulse(2.2, 2.5);
    this.verbGain = c.createGain(); this.verbGain.gain.value = 0.22;
    this.leadBus.connect(this.verb); this.verb.connect(this.verbGain); this.verbGain.connect(this.musicOutput);
    this.musicBus.connect(this.verb);

    // gentle drive for guitar edge
    this.shaper = c.createWaveShaper();
    this.shaper.curve = this._driveCurve(28);
    this.leadBus.disconnect();
    this.leadBus.connect(this.shaper); this.shaper.connect(this.musicOutput);
    this.leadBus.connect(this.delay); this.leadBus.connect(this.verb);
    // DNA guitar uses the same clean limited instrument path, without wet bypass.
    const weaponDrive=c.createWaveShaper();weaponDrive.curve=this._driveCurve(28);this.weaponBus.connect(weaponDrive);weaponDrive.connect(this.weaponOut);
    // Weapons have no long delay/reverb tails; preserve the DNA melody and music mix.
    this._refreshThemeModulation();this._tellZone=-1;this.setBossTell(0);this.setMoveMod(0,0,false);this.setAimMod(0,0,false);
    if(this.polyrhythmMode)this._warmPolyPercussion();
    this.startScheduler();
    return this.ctx;
  }

  _driveCurve(k) {
    const n = 256, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; curve[i] = Math.tanh(k * x) / Math.tanh(k * 0.4) * 0.5; }
    return curve;
  }
  _impulse(dur, decay) {
    const c = this.ctx, rate = c.sampleRate, len = rate * dur;
    const buf = c.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  setTheme(id){const next=resolveTheme(id);if(next.id===this.theme.id)return this.theme;this.stopSequencePreview();this.stopCornuHold();this.stopArcoVoice(true);disposeMutationSpace(this.ctx,this.weaponInstrumentBus||this.weaponOut);this._stopBossDrone();this.theme=next;this.scorePack=SCORE_PACKS[this.theme.audio]||SCORE_PACKS.original;this.step=0;this.grid=[];this._resetResonatorGrid();this.kickClock=[];this.feedbackSlots.clear();this.currentBpm=this.score().bpm;this._delayTarget=undefined;if(this.ctx){this.nextTime=this.ctx.currentTime+.06;this.pumpBus?.gain.cancelScheduledValues?.(this.ctx.currentTime);this.pumpBus?.gain.setTargetAtTime(1,this.ctx.currentTime,.035);this._applyThemeMix();this._refreshThemeModulation();this._tellZone=-1;this.setBossTell(this.bossTell);if(this.polyrhythmMode)this._warmPolyPercussion();}return this.theme;}
  setVolumes(music,sfx){
    this.musicVolume=volumeLevel(music);this.sfxVolume=volumeLevel(sfx);
    this._applyThemeMix();
  }
  _applyThemeMix(){if(!this.ctx)return;const mix=themeMix(this.theme.audio),t=this.ctx.currentTime;this.musicOutput?.gain.setTargetAtTime(this.presentationActive?0:this.musicVolume*mix.music,t,.025);this.sfxOutput?.gain.setTargetAtTime(this.sfxVolume*mix.effects,t,.025);this.polyPadBus?.gain.setTargetAtTime(mix.pad,t,.025);}
  score(){return this.menuMode?this.scorePack.menu:this.labTheme===null?this.scorePack.zones[this.zone]:this.scorePack.labyrinth[this.labTheme];}
  sanctuaryScore(destination){return rehearsalScore(this.scorePack,destination);}
  setSanctuaryRehearsal(destination){return setRehearsal(this,destination);}
  setPolyrhythmMode(active){this.clearPolyDrums();this.polyrhythmMode=!!active;if(active)this._warmPolyPercussion();if(this.drumBus&&this.ctx)this.drumBus.gain.setTargetAtTime(.82,this.ctx.currentTime,.006);if(active&&this.pumpBus&&this.ctx){this.pumpBus.gain.cancelScheduledValues?.(this.ctx.currentTime);this.pumpBus.gain.setTargetAtTime(1,this.ctx.currentTime,.015);}}
  updateArcoVoice(active,level,components,entry,pitch){const pitches=entry&&Number.isFinite(pitch)?[0,1,2].map(i=>arcoMelodyPitch(entry,this.score(),pitch,i)):null;updateArcoAudio(this,active,level,components,pitches,entry);}
  stopArcoPluck(){stopArcoPizzicato(this);}
  arcoPizzicato(i,component,entry,pitch,count){const midi=entry&&Number.isFinite(pitch)?arcoMelodyPitch(entry,this.score(),pitch,i):null;playArcoPizzicato(this,i,component,midi,entry,count);}
  stopArcoVoice(dispose=false){this.stopArcoHold();stopArcoAudio(this,dispose);stopArcoPizzicato(this,dispose);}
  setMenu(){this.stopSequencePreview();this.stopArcoVoice(true);this.stopCornuHold();disposeMutationSpace(this.ctx,this.weaponInstrumentBus||this.weaponOut);this.setPolyrhythmMode(false);this.menuMode=true;this.labTheme=null;this.labIntensity=0;this.pressure=0;this.intensity=.55;this.setBoss(false);this.step=0;this.currentBpm=this.scorePack.menu.bpm;this._resetResonatorGrid();this.kickClock=[];}
  setLabyrinth(theme,level=0){this.menuMode=false;const next=Math.max(0,Math.min(2,theme));if(next!==this.labTheme||level!==this.labIntensity)this._stopBossDrone();this.labTheme=next;this.labIntensity=level;this.pressure=0;}
  setZone(i) {
    this.menuMode=false;this.labTheme=null;this.labIntensity=0;this.zone = Math.max(0, Math.min(this.scorePack.zones.length - 1, i));
    const z = this.score();
    this.pressure=0;this.currentBpm=z.bpm;this._delayTarget=undefined;
    if (this.ctx && this.delay) this.delay.delayTime.setTargetAtTime(60 / z.bpm * 0.75, this.ctx.currentTime,.08);
    this._lastChord = 0;this._stopBossDrone();this.setBossTell(0);this.lastWeaponSlot=null;this.feedbackSlots.clear();this.growthChimeUntil=0;
    if(this.ctx&&this.stabDelay)this.stabDelay.delayTime.setTargetAtTime(60/z.bpm*.75,this.ctx.currentTime,.08);
    // Start the new depth on the first chord, so the shared harmonic clock is unambiguous.
    this.step=0;this._resetResonatorGrid();this.kickClock=[];
  }
  _refreshThemeModulation(){
    this.themeModulation?.dispose();this.themeModulation=null;this.themeModBus=null;
    if(!this.ctx||!this.musicOutput)return;
    this.themeModulation=createThemeModulation(this.ctx,this.theme.audio,this.musicOutput,this.verb);
    this.themeModBus=this.themeModulation?.input||null;
    this.themeModulation?.move(this.moveMod?.y||0,!!this.moveMod?.active);
    this.themeModulation?.aim(this.aimMod?.x||0,!!this.aimMod?.active);
  }
  _analogTarget(param,value,time,constant){
    // Pointer events can arrive far faster than the audio control rate. Do not
    // append identical automation events or retarget a settled axis needlessly.
    const cache=this._analogTargets||(this._analogTargets=new WeakMap());
    if(cache.get(param)===value)return;cache.set(param,value);param.setTargetAtTime(value,time,constant);
  }
  setTouch(x,y,active=true){
    x=Math.max(0,Math.min(1,x));y=Math.max(0,Math.min(1,y));
    this.touchMod={x,y,active};
    this.themeModulation?.move(y*2-1,active);
    if(!this.ctx||!this.touchFilter)return;
    const t=this.ctx.currentTime,cutoff=active?450*Math.pow(5000/450,1-y):900,resonance=active?.45+3.15*x:.4;
    this._analogTarget(this.touchFilter.frequency,cutoff,t,.085);
    this._analogTarget(this.touchFilter.Q,resonance,t,.1);
  }
  setMoveMod(x,y,active=true){
    x=Math.max(-1,Math.min(1,x));y=Math.max(-1,Math.min(1,y));this.moveMod={x,y,active};
    this.themeModulation?.move(y,active);
    y=Math.round(y*64)/64;
    if(!this.ctx||!this.touchFilter)return;
    const cutoff=!active?900:y<0?900*Math.pow(6000/900,-y):900*Math.pow(320/900,y);
    this._analogTarget(this.touchFilter.frequency,cutoff,this.ctx.currentTime,.085);
    this._analogTarget(this.touchFilter.Q,.4,this.ctx.currentTime,.1);
  }
  setAimMod(x,y,active=true){
    x=Math.max(-1,Math.min(1,x));y=Math.max(-1,Math.min(1,y));this.aimMod={x,y,active};
    this.themeModulation?.aim(x,active);
    x=Math.round(x*64)/64;
    if(!this.ctx||!this.stabWet)return;
    const t=this.ctx.currentTime,amount=active?x:0;
    const wet=amount<0?.18*(1+amount):.18+.42*amount;
    this._analogTarget(this.stabWet.gain,wet,t,.10);
    this._analogTarget(this.stabDry.gain,.8-.20*Math.max(0,amount),t,.10);
  }
  setBoss(active){
    this.bossActive=!!active;
    if(this.ctx&&this.bossBus){const now=this.ctx.currentTime;this.bossBus.gain.setTargetAtTime(active?1:0,now,active?.18:.38);}
    if(!active){this._stopBossDrone();this.setBossTell(0);}
    else this.setBossTell(0);
  }
  setBossTell(amount){
    amount=Math.round(Math.max(0,Math.min(1,amount))*20)/20;
    if(amount===this.bossTell&&this._tellZone===this.zone&&this._tellTheme===this.theme.audio)return;
    this.bossTell=amount;this._tellZone=this.zone;this._tellTheme=this.theme.audio;
    if(this.theme.audio!=="original"){this.bossDrone?.tell?.(amount,this.ctx?.currentTime||0);return;}
    if(!this.ctx||!this.bossFilter)return;
    const t=this.ctx.currentTime,base=[350,380,390,310,440,450,420,280][this.zone],top=[2100,2450,2200,1750,2800,3000,2600,2400][this.zone];
    this.bossFilter.frequency.setTargetAtTime(base*Math.pow(top/base,amount),t,.045);
    this.bossFilter.Q.setTargetAtTime(1+amount*2.1,t,.055);
  }
  _stopBossDrone(){
    if(!this.bossDrone||!this.ctx)return;
    const d=this.bossDrone,t=this.ctx.currentTime;this.bossDrone=null;
    d.gain.gain.cancelScheduledValues?.(t);d.gain.gain.setTargetAtTime(.0001,t,.14);
    for(const o of d.voices)try{o.stop(t+1.1);}catch{}
  }
  setPressure(level) { this.pressure=Math.max(0,Math.min(6,level)); }
  targetBpm(){return this.score().bpm*(this.hardMode&&!this.menuMode?1.12:1)*(this.labTheme===null?1+this.pressure*.04:1+Math.max(0,this.labIntensity-2)*.025);}
  setIntensity(v) { this.intensity = Math.max(0, Math.min(1, v)); }
  setCombo(n) { this.combo = n; this.setIntensity(Math.min(1, 0.35 + n * 0.05 + this.zone * 0.1)); }
  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, this.ctx.currentTime, 0.03);
    return this.muted;
  }

  pulseState(now=this.ctx?.currentTime){
    if(!Number.isFinite(now))return {pulse:0,motion:1,between:1};
    let beat=null;
    for(let i=this.kickClock.length-1;i>=0;i--)if(this.kickClock[i].t<=now){beat=this.kickClock[i];break;}
    if(!beat||now-beat.t>beat.period*1.6)return {pulse:0,motion:1,between:1};
    const age=now-beat.t;return {...rhythmState(age,beat.period,beat.ratio),valid:age<beat.period*1.15,phase:Math.min(1,age/beat.period),beat:beat.beat??0,onset:beat.t,period:beat.period};
  }
  _sidechain(t,period){
    if(!this.pumpBus)return;
    const p=this.pumpBus.gain;
    p.setValueAtTime(1,t);p.linearRampToValueAtTime(.28,t+.008);
    p.exponentialRampToValueAtTime(1,t+period*.64);
  }
  // ---- scheduler: bass + drums + pads, generative per zone ----
  startScheduler() {
    if (this.timer) return;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this._pump(), 42);
  }
  // Each eighth is divided in two: long-long-short-short. Quarter beats
  // retain their normal tempo, and all consumers share the actual swung onsets.
  _gridSwing(z){return this.theme.audio==="jazz"?Math.max(0,Math.min(.75,Number(z.swing)||0)):0;}
  _gridTapWindow(entry,at){const previous=at<entry.t,step=(entry.step+(previous?3:0))%4,swing=entry.swing||0;return (entry.period||.5)/8*(step<2?1+swing:1-swing);}
  _pump() {
    if(!this.ctx||this.presentationActive)return;
    const z = this.score();
    const now=this.ctx.currentTime;
    // Never burst-schedule several overdue attacks into the same audio sample.
    // Keep the next musical subdivision in order, with safe lead time after a stall.
    if(this.nextTime<now+.012){if(!this.muted&&!this.menuMode){this.audioLateRecoveries=(this.audioLateRecoveries||0)+1;this.audioWorstLateMs=Math.max(this.audioWorstLateMs||0,Math.max(0,Math.round((now-this.nextTime)*1000)));}this.nextTime=now+.025;}
    this.grid=this.grid.filter(t=>t>=now-.05);this.kickClock=this.kickClock.filter(k=>k.t>=now-2);
    while(this.nextTime<now+.18){
      this.currentBpm+=(this.targetBpm()-this.currentBpm)*.12;
      const spb=60/this.currentBpm/4;this.grid.push(this.nextTime);
      // Only retarget delays when the tempo has audibly changed.
      if(this._delayTarget===undefined||Math.abs(this._delayTarget-spb*3)>.0015){this._delayTarget=spb*3;this.delay.delayTime.setTargetAtTime(spb*3,this.nextTime,.08);if(this.stabDelay)this.stabDelay.delayTime.setTargetAtTime(spb*3,this.nextTime,.08);}
      // Advance the transport before rendering any audio. A failed voice must
      // never repeatedly schedule the same beat on every timer callback.
      const step=this.step,t=this.nextTime;
      const swing=this._gridSwing(z);
      this.nextTime+=spb*(step%4<2?1+swing:1-swing);this.step=(step+1)%128;
      try{this._scheduleStep(step,t,{...z,bpm:this.currentBpm});}catch(error){this.audioScheduleErrors=(this.audioScheduleErrors||0)+1;const message=String(error?.message||error);if(this.audioLastScheduleError!==message){this.audioLastScheduleError=message;console.warn("Music subdivision failed",step,message);}}
    }
  }

  _scheduleStep(s, t, z) {
    const bar16 = s % 16;
    const entry={t,step:bar16,bar:Math.floor(s/16),id:++this.resonatorSerial,period:60/z.bpm,swing:this._gridSwing(z),chord:z.pad[Math.floor(s/32)%z.pad.length],root:z.root,scale:z.scale};this.resonatorGrid.push(entry);this.resonatorGrid=this.resonatorGrid.filter(e=>e.t>=t-3);this._queueResonator(entry);this._queuePendingPolyDrums(entry);this._scheduleSequencePreview(entry);this._scheduleCornu(entry);this._scheduleArco(entry);this._schedulePolyTurrets(entry);
    const bar = Math.floor(s / 16) % 4;
    if (this.onBeat) {
      const delayMs = Math.max(0, (t - this.ctx.currentTime) * 1000);
      const ss = s, bb = bar16 === 0;
      setTimeout(() => this.onBeat && this.onBeat(ss, bb), delayMs);
    }
    const period=60/z.bpm,groove=this.menuMode?MENU_GROOVE:this.labTheme===null?EDM_GROOVES[this.zone]:LAB_GROOVES[this.labTheme];
    const chord=z.pad[Math.floor(s/32)%z.pad.length];
    // Record the scheduled audio onset, not a JS timer callback. Keep the heartbeat
    // running when muted and let the simulation read the audio clock directly.
    if(bar16%4===0){
      this.kickClock.push({t,period,ratio:z.bpm/this.score().bpm,beat:Math.floor(bar16/4)});
      if(this.theme.audio==="original"&&!this.polyrhythmMode)this._sidechain(t,period);
    }
    if(this.bossActive)this._bossLayer(s,t,z);
    if(this.muted)return;
    if(this.theme.audio==="metal"){scheduleMetal(this,s,t,z);return;}
    if(this.theme.audio==="jazz"){scheduleJazz(this,s,t,z);return;}
    if(this.theme.audio==="alternative"){scheduleAlt(this,s,t,z);return;}
    if(this.theme.audio==="industrial"){scheduleInd(this,s,t,z);return;}
    if(this.theme.audio==="primordial"){schedulePrim(this,s,t,z);return;}
    if(this.theme.audio==="neoclassical"){scheduleNeo(this,s,t,z);return;}
    if(this.theme.audio==="spectral"){scheduleSpec(this,s,t,z);return;}
    if(this.theme.audio==="chiptune"){scheduleChip(this,s,t,z);return;}
    if(this.theme.audio==="dub"){scheduleDub(this,s,t,z);return;}
    if(this.theme.audio==="funk"){scheduleFunk(this,s,t,z);return;}
    if(this.theme.audio==="flamenco"){scheduleFlamenco(this,s,t,z);return;}
    // Strong dry four-on-the-floor foundation; no unsynchronized fill kicks.
    if(!this.polyrhythmMode&&bar16%4===0)this._kick(t,bar16===0?.88:.78);
    // One clear closed-hat downbeat marks the measure in drum-pad mode.
    if(this.polyrhythmMode&&bar16===0)this._hat(t,.30,false);
    if(bar16%4===2)this._hat(t,.26,true);
    else if(bar16%2===1)this._hat(t,this.intensity>.65?.13:.075);
    if(!this.polyrhythmMode&&(bar16===4||bar16===12))this._clap(t,.34);
    const bn=groove.bass.find(n=>n[0]===bar16);
    if(bn){let midi=z.root-12+chord[bn[1]%chord.length];while(midi<28)midi+=12;while(midi>43)midi-=12;
      this._bass(t,midiToFreq(midi),(.30+.10*this.intensity)*(this.bossActive?.38:1),period*.40,groove.color);}
    if(s%32===0){
      this._pad(t,chord.map(iv=>midiToFreq(z.root+12+iv)),period*8);
      this._lastChord=s;
    }
    if(groove.stabs.includes(bar16))this._synthStab(t,chord.map(iv=>midiToFreq(z.root+24+iv)),period*(this.zone>=5?.34:.45),groove.color);
    if(this.menuMode&&[1,5,7,9,13,15].includes(bar16)){const melody=[0,2,4,5,4,2,1,3],deg=melody[(Math.floor(s/2)+bar)%melody.length];this._labPulse(t,midiToFreq(z.root+36+z.scale[deg]),period,1);}
    if(this.labTheme!==null&&this.labIntensity>=1&&bar16%4===3){const idx=(bar16+Math.floor(s/16))%z.scale.length;this._labPulse(t,midiToFreq(z.root+36+z.scale[idx]),period,this.labIntensity);}
    // Musical sparkle is still fed by the player, but no longer substitutes for the groove.
    if(this.intensity>.62&&bar16%2===0&&Math.random()<this.intensity-.55){
      const deg=Math.floor(Math.random()*z.scale.length),oct=Math.random()<.3?24:12;
      this._feedbackNote(z.root+24+oct+z.scale[deg],t,.36,z.brightness,true);
    }
  }

  _labPulse(t,freq,period,level){const c=this.ctx;if(!c?.createOscillator||!this.weaponInstrumentBus)return;const o=c.createOscillator(),mod=c.createOscillator(),depth=c.createGain(),g=c.createGain();o.type="sine";mod.type="sine";o.frequency.value=freq;mod.frequency.value=freq*2;depth.gain.setValueAtTime(freq*(.35+level*.11),t);depth.gain.exponentialRampToValueAtTime(freq*.04,t+period*.25);mod.connect(depth);depth.connect(o.frequency);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.17+Math.min(.08,level*.015),t+.009);g.gain.exponentialRampToValueAtTime(.001,t+period*.35);o.connect(g);g.connect(this.backgroundInstrumentBus||this.weaponInstrumentBus);o.start(t);mod.start(t);o.stop(t+period*.38);mod.stop(t+period*.38);}
  _bossLayer(s,t,z){
    // Persistent voices: no repeated pluck envelope or rhythmic retrigger.
    // Follow the same two-bar chord clock as the background pads, even if
    // the boss arrives in the middle of a chord or pressure changes the tempo.
    const chordIndex=Math.floor(s/32)%z.pad.length,chord=z.pad[chordIndex];
    let midi=z.root-12+chord[0];while(midi<28)midi+=12;while(midi>43)midi-=12;
    const root=midiToFreq(midi),upper=midiToFreq(midi+12),color=midiToFreq(midi+12+(chord[2]??chord[0])-chord[0]);
    const freqs=[root,upper*1.003,color*.998,root];
    let d=this.bossDrone;
    if(this.theme.audio!=="original"&&this.bossBus){
      if(!d){d=createBossVoice(this.ctx,this.theme.audio,t,root,this.bossBus,this.bossTell);if(d){d.chord=chordIndex;d.zone=this.zone;this.bossDrone=d;}return;}
      if(d.chord!==chordIndex||d.zone!==this.zone){d.retune(root,t);d.chord=chordIndex;d.zone=this.zone;}return;
    }
    if(!d){
      const c=this.ctx,g=c.createGain(),voices=[];
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.38,t+.24);g.connect(this.bossFilter||this.bossBus);
      for(let i=0;i<freqs.length;i++){
        const o=c.createOscillator(),mix=c.createGain();o.type=i===3?'sine':'sawtooth';o.frequency.value=freqs[i];mix.gain.value=[.72,.27,.12,.36][i];o.connect(mix);mix.connect(g);o.start(t);voices.push(o);
      }
      this.bossDrone={voices,gain:g,chord:chordIndex,zone:this.zone};return;
    }
    if(d.chord!==chordIndex||d.zone!==this.zone){
      for(let i=0;i<d.voices.length;i++)d.voices[i].frequency.setTargetAtTime(freqs[i],t,.065);
      d.chord=chordIndex;d.zone=this.zone;
    }
  }

  // ---- instruments ----
  _kick(t,v,out=this.drumBus||this.musicBus){
    const c=this.ctx,o=c.createOscillator(),g=c.createGain(),click=c.createOscillator(),cg=c.createGain();
    o.type="sine";o.frequency.setValueAtTime(180,t);o.frequency.exponentialRampToValueAtTime(58,t+.035);o.frequency.exponentialRampToValueAtTime(43,t+.15);
    g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.19,t+.085);g.gain.exponentialRampToValueAtTime(.001,t+.24);
    click.type="triangle";click.frequency.setValueAtTime(1700,t);click.frequency.exponentialRampToValueAtTime(100,t+.022);
    cg.gain.setValueAtTime(.0001,t);cg.gain.linearRampToValueAtTime(.09,t+.0015);cg.gain.exponentialRampToValueAtTime(.0001,t+.025);
    o.connect(g);g.connect(out);click.connect(cg);cg.connect(out);
    o.start(t);o.stop(t+.26);click.start(t);click.stop(t+.03);
    return ()=>{for(const voice of [o,click])try{voice.stop(c.currentTime);}catch{}};
  }
  _noiseBuffer(key,dur,power){const c=this.ctx,bank=this.noiseBank||(this.noiseBank=new Map()),id=key+":"+c.sampleRate;let b=bank.get(id);if(!b){const len=Math.max(1,Math.floor(c.sampleRate*dur));b=c.createBuffer(1,len,c.sampleRate);const d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,power);bank.set(id,b);}return b;}
  _hat(t,v,open=false,out=this.drumBus||this.musicBus){
    const c=this.ctx,dur=open?.13:.038,b=this._noiseBuffer(open?"openHat":"hat",dur,open?1.4:2);
    const src=c.createBufferSource();src.buffer=b;
    const f=c.createBiquadFilter();f.type="highpass";f.frequency.value=open?6200:7900;
    const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    src.connect(f);f.connect(g);g.connect(out);src.start(t);
  }
  _clap(t, v) {
    const c=this.ctx,b=this._noiseBuffer("clap",.12,2);
    const src = c.createBufferSource(); src.buffer = b;
    const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 1.2;
    const g = c.createGain(); g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+.12);
    src.connect(f); f.connect(g); g.connect(this.drumBus||this.musicBus); src.start(t);
  }
  _bass(t,freq,v,dur=.23,color=.6){
    const c=this.ctx,o=c.createOscillator(),o2=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter(),mix=c.createGain();
    o.type="sine";o.frequency.value=freq;
    o2.type="sawtooth";o2.frequency.value=freq*2.002;mix.gain.value=.38;
    f.type="lowpass";f.Q.value=1.15;f.frequency.setValueAtTime(700+color*1750,t);f.frequency.exponentialRampToValueAtTime(210+color*200,t+dur);
    g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(v,t+.01);const sustain=t+Math.max(.012,dur*.56);g.gain.setValueAtTime(v,Math.max(t+.01,sustain-.008));g.gain.linearRampToValueAtTime(v*.78,sustain);g.gain.exponentialRampToValueAtTime(.001,t+dur+.035);
    o.connect(f);o2.connect(mix);mix.connect(f);f.connect(g);g.connect(this.pumpBus||this.musicBus);
    o.start(t);o.stop(t+dur+.05);o2.start(t);o2.stop(t+dur+.05);
  }
  _synthStab(t,freqs,dur,color){
    const c=this.ctx,g=c.createGain(),f=c.createBiquadFilter();
    f.type="lowpass";f.Q.value=1.15;f.frequency.setValueAtTime(1300+color*2700,t);f.frequency.exponentialRampToValueAtTime(450+color*600,t+dur);
    const peak=.038+this.intensity*.018;
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.045);
    f.connect(g);g.connect(this.stabBus||this.pumpBus||this.musicBus);
    for(const fr of freqs){for(const detune of [-.004,.004]){const o=c.createOscillator();o.type="sawtooth";o.frequency.value=fr*(1+detune);o.connect(f);o.start(t);o.stop(t+dur+.06);}}
  }
  _pad(t, freqs, dur) {
    const c = this.ctx;
    const g = c.createGain(), f = c.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 6500; f.Q.value = 0.4;
    const peak=.065+this.intensity*.035;
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+.18);
    g.gain.setValueAtTime(peak,t+Math.max(.2,dur-.18));g.gain.linearRampToValueAtTime(.0001,t+dur);
    f.connect(g); g.connect(this.touchFilter||this.musicBus);
    freqs.forEach((fr) => {
      const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = fr; o.detune.value = (Math.random() * 10 - 5);
      o.connect(f); o.start(t); o.stop(t + dur + 0.05);
    });
  }
  _pluck(freq, t, vel = 0.5, bright = 0.6, level = 1, feedback = false, background = false) {
    if(this.theme.audio==="metal"){const out=background?this.backgroundInstrumentBus:feedback==="weapon"?this.weaponInstrumentBus:feedback?this.feedbackBus:this.leadBus;metalGuitar(this,t,69+12*Math.log2(freq/440),feedback?.19:.32,Math.min(.7,vel*level*1.5),!!feedback,out,false);return;}
    if(this.theme.audio==="jazz"){const out=background?this.backgroundInstrumentBus:feedback==="weapon"?this.weaponInstrumentBus:feedback?this.feedbackBus:this.leadBus;jazzVoice(this,t,69+12*Math.log2(freq/440)-(feedback===true?12:0),feedback?.30:.52,Math.min(.55,vel*level*1.25),feedback===true?"vibe":feedback==="weapon"?"horn":"piano",out);return;}
    if(this.theme.audio==="alternative"){const out=background?this.backgroundInstrumentBus:feedback==="weapon"?this.weaponInstrumentBus:feedback?this.feedbackBus:this.leadBus;altVoice(this,t,69+12*Math.log2(freq/440)-(feedback===true?12:0),feedback?.38:.65,Math.min(.52,vel*level*1.25),feedback===true?"harmonic":feedback==="weapon"?"steel":"nylon",out);return;}
    if(this.theme.audio==="primordial"){const out=background?this.backgroundInstrumentBus:feedback==="weapon"?this.weaponInstrumentBus:feedback?this.feedbackBus:this.leadBus;primVoice(this,t,69+12*Math.log2(freq/440)-(feedback===true?12:0),feedback?.22:.46,Math.min(.5,vel*level*1.15),feedback===true?"stone":feedback==="weapon"?"horn":"bone",out);return;}
    if(this.theme.audio==="neoclassical"){const out=background?this.backgroundInstrumentBus:feedback==="weapon"?this.weaponInstrumentBus:feedback?this.feedbackBus:this.leadBus;neoVoice(this,t,69+12*Math.log2(freq/440)-(feedback===true?12:0),feedback?.24:.44,Math.min(.5,vel*level*1.15),feedback===true?"harp":feedback==="weapon"?"horn":"harpsichord",out);return;}
    if(this.theme.audio==="spectral"){const out=background?this.backgroundInstrumentBus:feedback==="weapon"?this.weaponInstrumentBus:feedback?this.feedbackBus:this.leadBus;specVoice(this,t,69+12*Math.log2(freq/440)-(feedback===true?12:0),feedback?.30:.60,Math.min(.5,vel*level*1.15),feedback===true?"chime":feedback==="weapon"?"horn":"bowl",out);return;}
    if(this.theme.audio==="chiptune"){const out=background?this.backgroundInstrumentBus:feedback==="weapon"?this.weaponInstrumentBus:feedback?this.feedbackBus:this.leadBus;chipVoice(this,t,69+12*Math.log2(freq/440)-(feedback===true?12:0),feedback?.30:.60,Math.min(.5,vel*level*1.15),feedback===true?"blip":feedback==="weapon"?"pulse":"pulse",out);return;}
    if(this.theme.audio==="dub"){const out=background?this.backgroundInstrumentBus:feedback==="weapon"?this.weaponInstrumentBus:feedback?this.feedbackBus:this.leadBus;dubVoice(this,t,69+12*Math.log2(freq/440)-(feedback===true?12:0),feedback?.30:.60,Math.min(.5,vel*level*1.15),feedback===true?"pluck":feedback==="weapon"?"horn":"horn",out);return;}
    if(this.theme.audio==="funk"){const out=background?this.backgroundInstrumentBus:feedback==="weapon"?this.weaponInstrumentBus:feedback?this.feedbackBus:this.leadBus;funkVoice(this,t,69+12*Math.log2(freq/440)-(feedback===true?12:0),feedback?.30:.60,Math.min(.5,vel*level*1.15),feedback===true?"clav":feedback==="weapon"?"horn":"horn",out);return;}
    if(this.theme.audio==="flamenco"){const out=background?this.backgroundInstrumentBus:feedback==="weapon"?this.weaponInstrumentBus:feedback?this.feedbackBus:this.leadBus;flamencoVoice(this,t,69+12*Math.log2(freq/440)-(feedback===true?12:0),feedback?.30:.60,Math.min(.5,vel*level*1.15),feedback===true?"nylon":feedback==="weapon"?"horn":"bow",out);return;}
    if(this.theme.audio==="industrial"){const out=background?this.backgroundInstrumentBus:feedback==="weapon"?this.weaponInstrumentBus:feedback?this.feedbackBus:this.leadBus;indVoice(this,t,69+12*Math.log2(freq/440)-(feedback===true?12:0),feedback?.18:.40,Math.min(.5,vel*level*1.1),feedback===true?"spark":feedback==="weapon"?"pulse":"fm",out,.55);return;}
    // guitar-ish: dual detuned saws -> aggressive lowpass that opens with velocity -> fast decay
    const c = this.ctx;
    const g = c.createGain(), f = c.createBiquadFilter();
    f.type = "lowpass"; f.Q.value = 2.5;
    f.frequency.setValueAtTime(600 + bright * 5200 + vel * 2200, t);
    f.frequency.exponentialRampToValueAtTime(700 + bright * 900, t + 0.28);
    g.gain.setValueAtTime(0, t);
    const dna=feedback===true,tail=dna?.26:.9;
    const out=background&&this.backgroundInstrumentBus?this.backgroundInstrumentBus:feedback==="weapon"?this.weaponBus:feedback?this.feedbackBus:this.leadBus;
    g.gain.linearRampToValueAtTime(dna?Math.min(.44,vel*level):vel*level,t+.006);
    g.gain.exponentialRampToValueAtTime(.001,t+tail);
    const o1 = c.createOscillator(); o1.type = "sawtooth"; o1.frequency.value = freq;
    const o2 = c.createOscillator(); o2.type = "square"; o2.frequency.value = freq * 1.003;
    const g2 = c.createGain(); g2.gain.value = 0.35;
    o1.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(out);
    o1.start(t);o1.stop(t+tail+.04);o2.start(t);o2.stop(t+tail+.04);
    // pick attack tick
    const b=this._noiseBuffer("pick",.015,1);
    const n = c.createBufferSource(); n.buffer = b;
    const ng = c.createGain(); ng.gain.setValueAtTime(.0001,t);ng.gain.linearRampToValueAtTime(Math.max(.0002,vel*(dna?.17:.5)*level),t+.0015);ng.gain.exponentialRampToValueAtTime(.0001,t+.015);
    n.connect(ng); ng.connect(out); n.start(t);
  }

  _feedbackNote(midi,t,velocity,brightness,background=false){
    const now=this.ctx.currentTime;for(const k of this.feedbackSlots.keys())if(k<(now-.5)*100)this.feedbackSlots.delete(k);
    const slot=Math.round(t*100),count=this.feedbackSlots.get(slot)||0;if(count>=2)return false;
    this.feedbackSlots.set(slot,count+1);this._pluck(midiToFreq(midi),t,velocity*(count?.7:1),brightness,.65,true,background);return true;
  }
  // ---- gameplay voices (the Everyday Shooter part) ----
  /** An eat becomes a guitar note. hue01 picks scale flavor, combo climbs the neck. */
  eat({ hue01 = 0.5, size01 = 0.4, combo = 0 } = {}) {
    if (!this.ctx||this.muted) return;
    const c = this.ctx, t = this._nextGridTime();
    const z = this.score();
    const flavor = Math.floor(hue01 * (z.scale.length - 1));
    const degree = (flavor + combo) % z.scale.length;
    const octave = 12 * (1 + Math.floor(combo / z.scale.length) % 2); // climbs as combo grows
    const midi = z.root + 24 + octave + z.scale[degree];
    const vel = Math.min(0.75, 0.34 + size01 * 0.3 + Math.min(0.25, combo * 0.012));
    if(!this._feedbackNote(midi,t,vel,z.brightness))return;
    const label = midiName(midi);
    const delayMs = Math.max(0, (t - c.currentTime) * 1000);
    if(this.onPluck)setTimeout(() => this.onPluck && this.onPluck(label), delayMs);
  }
  _nextGridTime(){const now=this.ctx.currentTime+.012;return this.grid.find(t=>t>=now)??Math.max(this.nextTime,now);}

  dash() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime;
    if(this.theme.audio==="primordial"){primVoice(this,t,this.score().root+24,.24,.19,"stone",this.sfxOutput);primDrum(this,t,"rattle",.08,this.sfxOutput);return;}
    if(this.theme.audio==="neoclassical"){neoVoice(this,t,this.score().root+24,.24,.19,"harp",this.sfxOutput);neoVoice(this,t+.045,this.score().root+31,.20,.10,"harpsichord",this.sfxOutput);return;}
    if(this.theme.audio==="spectral"){specVoice(this,t,this.score().root+24,.36,.19,"chime",this.sfxOutput);specVoice(this,t+.045,this.score().root+31,.30,.10,"glass",this.sfxOutput);return;}
    if(this.theme.audio==="chiptune"){chipVoice(this,t,this.score().root+24,.36,.19,"blip",this.sfxOutput);chipVoice(this,t+.045,this.score().root+31,.30,.10,"fm",this.sfxOutput);return;}
    if(this.theme.audio==="dub"){dubVoice(this,t,this.score().root+24,.36,.19,"pluck",this.sfxOutput);dubVoice(this,t+.045,this.score().root+31,.30,.10,"melodica",this.sfxOutput);return;}
    if(this.theme.audio==="funk"){funkVoice(this,t,this.score().root+24,.36,.19,"clav",this.sfxOutput);funkVoice(this,t+.045,this.score().root+31,.30,.10,"clav",this.sfxOutput);return;}
    if(this.theme.audio==="flamenco"){flamencoVoice(this,t,this.score().root+24,.36,.19,"picado",this.sfxOutput);flamencoVoice(this,t+.045,this.score().root+31,.30,.10,"picado",this.sfxOutput);return;}
    if(this.theme.audio==="industrial"){indVoice(this,t,this.score().root+24,.17,.18,"fm",this.sfxOutput,.55);indDrum(this,t,"steam",.12,this.sfxOutput);return;}
    if(this.theme.audio==="alternative"){altVoice(this,t,this.score().root+36,.29,.15,"harmonic",this.sfxOutput);altDrum(this,t,"shaker",.085,this.sfxOutput);return;}
    if(this.theme.audio==="jazz"){jazzVoice(this,t,this.score().root+36,.20,.14,"vibe",this.sfxOutput);jazzDrum(this,t,"brush",.10,this.sfxOutput);return;}
    const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = "sine"; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(880, t + 0.16);
    f.type = "highpass"; f.frequency.value = 400;
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(0.16,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+0.22);
    o.connect(f); f.connect(g); g.connect(this.sfxOutput||this.master); o.start(t); o.stop(t + 0.25);
    this._hat(t, 0.3,false,this.sfxDrumBus||this.sfxOutput||this.master);
  }
  hurt() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime;
    if(this.theme.audio==="primordial"){primDrum(this,t,"skin",.19,this.sfxOutput);primVoice(this,t,this.score().root,.27,.19,"bone",this.sfxOutput);return;}
    if(this.theme.audio==="neoclassical"){neoDrum(this,t,"timpani",.19,this.sfxOutput);neoVoice(this,t,this.score().root,.27,.19,"cello",this.sfxOutput);return;}
    if(this.theme.audio==="spectral"){specDrum(this,t,"crack",.19,this.sfxOutput);specVoice(this,t,this.score().root,.28,.19,"bowmetal",this.sfxOutput);return;}
    if(this.theme.audio==="chiptune"){chipDrum(this,t,"snare",.19,this.sfxOutput);chipVoice(this,t,this.score().root,.28,.19,"bass",this.sfxOutput);return;}
    if(this.theme.audio==="dub"){dubDrum(this,t,"snare",.19,this.sfxOutput);dubVoice(this,t,this.score().root,.28,.19,"bass",this.sfxOutput);return;}
    if(this.theme.audio==="funk"){funkDrum(this,t,"snare",.19,this.sfxOutput);funkVoice(this,t,this.score().root,.28,.19,"bass",this.sfxOutput);return;}
    if(this.theme.audio==="flamenco"){flamencoDrum(this,t,"snare",.19,this.sfxOutput);flamencoVoice(this,t,this.score().root,.28,.19,"bass",this.sfxOutput);return;}
    if(this.theme.audio==="industrial"){indDrum(this,t,"clang",.22,this.sfxOutput);indVoice(this,t,this.score().root,.20,.19,"bass",this.sfxOutput,.78);return;}
    if(this.theme.audio==="alternative"){altDrum(this,t,"snare",.17,this.sfxOutput);altVoice(this,t,this.score().root,.28,.19,"bass",this.sfxOutput);return;}
    if(this.theme.audio==="jazz"){jazzDrum(this,t,"cross",.18,this.sfxOutput);jazzVoice(this,t,this.score().root,.26,.17,"horn",this.sfxOutput);return;}
    if(this.theme.audio==="metal"){metalDrum(this,t,"snare",.26,this.sfxOutput);metalGuitar(this,t,this.score().root-12,.22,.18,true,this.sfxOutput,false);return;}
    const o = c.createOscillator(), g = c.createGain();
    o.type = "sawtooth"; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.3);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(0.4,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+0.35);
    o.connect(g); g.connect(this.sfxOutput||this.master); o.start(t); o.stop(t + 0.4);
  }
  architectRupture(){
    if(!this.ctx||this.muted)return;const c=this.ctx,t=c.currentTime+.01,out=this.sfxOutput||this.master;
    for(const [freq,vol,len,type] of [[87,.21,1.05,"sine"],[164,.095,.65,"triangle"]]){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*.38,t+len*.85);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol,t+.028);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(out);o.onended=()=>{o.disconnect();g.disconnect();};o.start(t);o.stop(t+len+.02);}
  }
  chime(kind = "evolve") {
    if(!this.ctx||this.muted)return;
    const z=this.score(),t=this._nextGridTime(),step=60/(this.currentBpm||z.bpm)/4;
    const notes=[0,1,2,3,0].map((d,i)=>z.root+36+z.scale[d%z.scale.length]+(i===4?12:0));
    const sequence=kind==="dive"?notes.slice(0,4).reverse():notes;
    // Do not layer multiple growth fanfares over one another.
    if(kind==="evolve"&&t<(this.growthChimeUntil??0))return;
    if(kind==="evolve")this.growthChimeUntil=t+(sequence.length-1)*step+.26;
    sequence.forEach((m,i)=>this._feedbackNote(m,t+i*step,.42,z.brightness));
  }
  gameover() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime + 0.01;
    [12, 7, 3, 0, -5].forEach((s, i) => {
      const m = this.score().root + 36 + s;
      this._feedbackNote(m,t+i*.16,.42,.5);
    });
  }
  /** pressure level-up sting: the deep stirs */
  alarm() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime + 0.01;
    const r = this.score().root + 24;
    if(this.theme.audio==="primordial"){[0,5,3,0].forEach((n,i)=>primVoice(this,t+i*.09,r-12+n,.32,.30,"horn",this.weaponInstrumentBus));return;}
    if(this.theme.audio==="neoclassical"){[0,3,7,0].forEach((n,i)=>neoVoice(this,t+i*.09,r-12+n,.30,.28,"horn",this.weaponInstrumentBus));return;}
    if(this.theme.audio==="spectral"){[0,4,7,10].forEach((n,i)=>specVoice(this,t+i*.09,r-12+n,.35,.24,"overtone",this.weaponInstrumentBus));return;}
    if(this.theme.audio==="chiptune"){[0,4,7,10].forEach((n,i)=>chipVoice(this,t+i*.09,r-12+n,.35,.24,"arp",this.weaponInstrumentBus));return;}
    if(this.theme.audio==="dub"){[0,4,7,10].forEach((n,i)=>dubVoice(this,t+i*.09,r-12+n,.35,.24,"organ",this.weaponInstrumentBus));return;}
    if(this.theme.audio==="funk"){[0,4,7,10].forEach((n,i)=>funkVoice(this,t+i*.09,r-12+n,.35,.24,"organ",this.weaponInstrumentBus));return;}
    if(this.theme.audio==="flamenco"){[0,1,7,0].forEach((n,i)=>flamencoVoice(this,t+i*.09,r-12+n,.35,.24,"bow",this.weaponInstrumentBus));return;}
    if(this.theme.audio==="industrial"){[0,1,6,1].forEach((n,i)=>indVoice(this,t+i*.09,r-12+n,.20,.30,"alarm",this.weaponInstrumentBus,.65));return;}
    if(this.theme.audio==="alternative"){[0,1,6,3].forEach((n,i)=>altVoice(this,t+i*.09,r-12+n,.32,.32,"piano",this.weaponInstrumentBus));return;}
    if(this.theme.audio==="jazz"){[0,1,6,10].forEach((n,i)=>jazzVoice(this,t+i*.085,r-12+n,.24,.35,"horn",this.weaponInstrumentBus));return;}
    if(this.theme.audio==="metal"){[0,1,6,0].forEach((n,i)=>metalGuitar(this,t+i*.12,r-12+n,.18,.35,true,this.weaponInstrumentBus,true));return;}
    [0, 1, 0, -2].forEach((s, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = "sawtooth"; o.frequency.value = midiToFreq(r + s);
      const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 500;
      g.gain.setValueAtTime(0, t + i * 0.14);
      g.gain.linearRampToValueAtTime(.38,t+i*.14+.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.14 + 0.3);
      o.connect(f);f.connect(g);g.connect(this.weaponInstrumentBus);
      o.start(t + i * 0.14); o.stop(t + i * 0.14 + 0.35);
    });
  }
  /** active weapon: radial pulse blast */
  blast() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.4);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(0.7,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+0.45);
    o.connect(g); g.connect(this.weaponOut); o.start(t); o.stop(t + 0.5);
    const b=this._noiseBuffer("blast",.25,1.6);
    const n = c.createBufferSource(); n.buffer = b;
    const f = c.createBiquadFilter(); f.type = "lowpass";
    f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(200, t + 0.25);
    const ng = c.createGain(); ng.gain.setValueAtTime(.0001,t);ng.gain.linearRampToValueAtTime(.4,t+.004);ng.gain.exponentialRampToValueAtTime(.0001,t+.25);
    n.connect(f); f.connect(ng); ng.connect(this.weaponOut); n.start(t);
  }
  /** active weapon: rail spike */
  zapFire() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime;
    const z = this.score();
    this._pluck(midiToFreq(z.root + 48 + z.scale[z.scale.length - 1]), t, 0.3, 0.9,1,"weapon");
    const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(1500, t + 0.12);
    f.type = "highpass"; f.frequency.value = 1200;
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(0.12,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+0.16);
    o.connect(f); f.connect(g); g.connect(this.weaponOut); o.start(t); o.stop(t + 0.18);
  }
  /** passive needler tick */
  needle() {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime;
    const z = this.score();
    // Many new weapons share this cue; coalesce near-simultaneous ticks.
    if(t-(this.lastNeedleTime??-100)<.085)return;this.lastNeedleTime=t;
    const deg = z.scale[Math.floor(Math.random() * z.scale.length)];
    this._pluck(midiToFreq(z.root + 48 + deg), t, 0.14, 0.85,1,"weapon");
  }
  // The same scheduled event drives percussion and the next simulation frame's
  // projectile launch. Never extrapolate timing from an average BPM.
  // AudioContext.currentTime is the rendering head, not the sound currently heard.
  // Use the hardware presentation timestamp when available; fall back to reported latency.
  resonatorAudibleTime(at){
    const wall=globalThis.performance?.now?.(),eventTime=Number.isFinite(at)?at:wall;
    const c=this.ctx,now=c?.currentTime;if(!Number.isFinite(now))return undefined;
    let t;try{const stamp=c.getOutputTimestamp?.();if(stamp&&stamp.performanceTime>0&&Number.isFinite(stamp.contextTime)&&Number.isFinite(eventTime)&&Math.abs(eventTime-stamp.performanceTime)<2000)t=stamp.contextTime+(eventTime-stamp.performanceTime)/1000;}catch{}
    if(!Number.isFinite(t)){const elapsed=Number.isFinite(wall)&&Number.isFinite(at)&&Math.abs(wall-at)<2000?Math.max(0,Math.min(.25,(wall-at)/1000)):0;t=now-Math.max(0,c.baseLatency||0)-Math.max(0,c.outputLatency||0)-elapsed;}
    // The common master compressor adds a fixed 6 ms lookahead.
    return Math.max(0,Math.min(now,t)-(this.comp?.006:0));
  }
  resonatorGridState(now=this.resonatorAudibleTime()){
    if(!Number.isFinite(now))return null;
    for(let i=this.resonatorGrid.length-1;i>=0;i--)if(this.resonatorGrid[i].t<=now)return this.resonatorGrid[i];
    return null;
  }
  // Selection is centered on the eight musical onsets, not delayed until
  // their trailing windows. Use actual scheduled times, including tempo ramps.
  resonatorSelectionState(at){
    const now=this.resonatorAudibleTime(at);if(!Number.isFinite(now))return null;
    let best=null,distance=Infinity;
    for(const e of this.resonatorGrid){if(e.step%2!==0)continue;const d=Math.abs(e.t-now);if(d<distance-1e-9||Math.abs(d-distance)<=1e-9&&(!best||e.t>best.t)){best=e;distance=d;}}
    // Normally the lookahead includes both adjacent eighth notes. If the next
    // even subdivision has not been scheduled yet, retain the current choice;
    // do not invent a future grid timestamp or extrapolate through tempo ramps.
    return best;
  }
  polyHitState(at){const now=this.resonatorAudibleTime(at);if(!Number.isFinite(now))return null;let best=null,d=Infinity;for(const e of this.resonatorGrid){const delta=Math.abs(e.t-now);if(delta<d){best=e;d=delta;}}return best?{...best,accuracy:Math.max(0,1-d/this._gridTapWindow(best,now))}:null;}
  polyDrum(pad,t=this.ctx?.currentTime+.006){if(!this.ctx||this.muted)return;const c=this.ctx,original=this.theme.audio==="original",out=this.polyPadBus||(original?this.sfxDrumBus:null)||this.weaponInstrumentBus||this.weaponOut;if(this.theme.audio==="primordial")return primDrum(this,t,pad==="kick"?"kick":"skin",pad==="kick"?.70:.58,out);if(this.theme.audio==="neoclassical")return neoDrum(this,t,pad==="kick"?"timpani":"side",pad==="kick"?.70:.58,out);if(this.theme.audio==="spectral")return specDrum(this,t,pad==="kick"?"pulse":"crack",pad==="kick"?.72:.58,out);if(this.theme.audio==="chiptune")return chipDrum(this,t,pad==="kick"?"kick":"snare",pad==="kick"?.72:.58,out);if(this.theme.audio==="dub")return dubDrum(this,t,pad==="kick"?"kick":"snare",pad==="kick"?.72:.58,out);if(this.theme.audio==="flamenco")return flamencoDrum(this,t,pad==="kick"?"kick":"snare",pad==="kick"?.72:.58,out);if(this.theme.audio==="funk")return funkDrum(this,t,pad==="kick"?"kick":"snare",pad==="kick"?.72:.58,out);if(pad==="kick"){if(original)return this._kick(t,.88,out);const o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(43,t+.12);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.70,t+.005);g.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(g);g.connect(out);o.start(t);o.stop(t+.2);return ()=>{try{o.stop(c.currentTime);}catch{}};}else{const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this._noiseBuffer("polySnare",.14,1.6);f.type="bandpass";f.frequency.value=2100;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(original?.58:.45,t+.003);g.gain.exponentialRampToValueAtTime(.001,t+.14);s.connect(f);f.connect(g);g.connect(out);s.start(t);return ()=>{try{s.stop(c.currentTime);}catch{}};}}
  polyVoice(style,entry,pitch=0,component=null,volume=1){
    if(!this.ctx||this.muted||!Number.isFinite(volume)||volume<.002)return;
    const slot=entry.id+":"+style;this.polySlots=this.polySlots||new Set();if(this.polySlotId!==entry.id){this.polySlots.clear();this.polySlotId=entry.id;}if(this.polySlots.has(slot))return;this.polySlots.add(slot);
    this.polyCymbal(style,component,Math.min(1,volume),null,null,entry);
  }
  // Persistent colonies use the same lookahead grid as sequence preview.
  // A game-frame onset may forgive the first note only. Later audio is never
  // triggered by projectiles or by the audible-time simulation polling.
  _polyTurretsActive(game){
    return !!(this.ctx&&this.polyrhythmMode&&game?.player?.weaponId==="polyrhythm"&&game.running!==false&&!game.paused&&!game.pendingEvolve&&!game.over&&!game.won);
  }
  syncPolyTurrets(game,entry=null){
    if(!this.ctx)return false;
    if(!this._polyTurretsActive(game)){this.stopPolyTurrets();return true;}
    const colonies=game.poly?.turrets||[];
    if(!colonies.length){this.stopPolyTurrets();return true;}
    if(this.polyTurretHold?.game!==game||this.polyTurretHold?.state!==game.poly){this.stopPolyTurrets();this.polyTurretHold={game,state:game.poly,colonies:new Map()};}
    const hold=this.polyTurretHold,next=new Map(colonies.map(q=>[q.style,q]));
    const changed=new Set([...hold.colonies.keys(),...next.keys()].filter(style=>hold.colonies.get(style)!==next.get(style)));
    if(!changed.size)return true;
    const now=this.ctx.currentTime,heard=this.resonatorAudibleTime()??now;
    const played=this.polyTurretPlayed||(this.polyTurretPlayed=new Map());
    // Replacing a colony retargets its unheard scheduled attacks. Already
    // rendered attacks stay reserved, so relocation cannot double a downbeat.
    for(const [key,e] of played)if(changed.has(e.style)&&e.playTime>now){e.cancel?.();played.delete(key);}
    hold.colonies=next;
    for(const style of changed){
      if(!next.has(style))continue;
      if(entry&&entry.t<now+.006&&Math.abs(heard-entry.t)<=Math.min(.045,this._gridTapWindow(entry,heard)))this._schedulePolyTurret(entry,style,true);
      for(const e of this.resonatorGrid)if(e.t>=now+.006)this._schedulePolyTurret(e,style);
    }
    return true;
  }
  stopPolyTurrets(){
    this.polyTurretHold=null;
    const now=this.ctx?.currentTime??Infinity;
    for(const [key,e] of this.polyTurretPlayed||[])if(e.playTime>now){e.cancel?.();this.polyTurretPlayed.delete(key);}
  }
  _schedulePolyTurrets(entry){
    const hold=this.polyTurretHold;if(!hold)return;
    if(!this._polyTurretsActive(hold.game)||hold.game.poly!==hold.state){this.stopPolyTurrets();return;}
    for(const style of hold.colonies.keys())this._schedulePolyTurret(entry,style);
  }
  _schedulePolyTurret(entry,style,initialLate=false){
    const hold=this.polyTurretHold,q=hold?.colonies.get(style);
    if(!q||!this.ctx||this.muted||!Number.isFinite(entry.t))return;
    if(rhythmLayer(entry.step)!==({heavy:0,hybrid:1,rapid:2})[style])return;
    const now=this.ctx.currentTime;if(!initialLate&&entry.t<now+.006)return;
    const played=this.polyTurretPlayed||(this.polyTurretPlayed=new Map());
    for(const [key,e] of played)if(e.playTime<now-3)played.delete(key);
    const key=entry.id+":"+style;if(played.has(key))return;
    const note=playableNote(hold.game,entry);
    if(hold.game.player.sequence&&!note?.enabled)return;
    const volume=polyProximityVolume(hold.game.player,q);
    if(volume<.002)return;
    const playTime=initialLate?Math.max(entry.t,now+.004):entry.t;
    const cancel=this.polyCymbal(style,note?.component,Math.min(1,volume),playTime,null,entry);
    played.set(key,{style,playTime,cancel});
  }
  // Pre-render only the active theme's three mono samples, before combat.
  polyPercussionLabels(){return polyPercussionLabels(this.theme.audio);}
  _warmPolyPercussion(){if(!this.ctx)return;for(const style of ["heavy","hybrid","rapid"])this._polyCymbalBuffer(style);}
  _polyCymbalBuffer(style){
    const c=this.ctx,theme=this.theme.audio,bank=this.noiseBank||(this.noiseBank=new Map()),key="polyCymbal:"+theme+":"+style+":"+c.sampleRate;
    if(bank.has(key))return bank.get(key);
    const spec=polyPercussionProfile(theme,style);if(!spec)return null;
    const b=c.createBuffer(1,Math.max(1,Math.floor(c.sampleRate*spec.length)),c.sampleRate);
    synthPolyPercussion(b.getChannelData(0),c.sampleRate,spec,theme,style);bank.set(key,b);return b;
  }
  polyCymbal(style,component=null,volume=1,at=null,output=null,entry=null){
    if(!this.ctx||this.muted||!Number.isFinite(volume)||volume<.002)return;
    try{
      const c=this.ctx,t=at??c.currentTime+.004,buffer=this._polyCymbalBuffer(style);if(!buffer)return;
      const fx=mutationFX(component),mod=mutationVoice(componentTimbre(component),fx),slot=mutationSlot(entry,this.currentBpm),period=entry?.period||60/(this.currentBpm||120),out=output||this.weaponInstrumentBus||this.weaponOut,
        {peak,length,low,high}=polyPercussionProfile(this.theme.audio,style),duration=fx.fission?slot:length*mod.tail,nyquist=c.sampleRate*.45,
        hp=c.createBiquadFilter(),lp=c.createBiquadFilter(),gain=c.createGain();
      hp.type="highpass";hp.frequency.value=Math.min(nyquist,low*Math.sqrt(mod.brightness));
      lp.type="lowpass";lp.frequency.value=Math.min(nyquist,high*mod.brightness);lp.Q.value=.55+mod.drive*.5;
      hp.connect(lp);const nodes=[hp,lp,gain];
      if(mod.drive>0&&c.createWaveShaper){const sh=c.createWaveShaper();sh.curve=mutationDriveCurve(mod.drive,3);lp.connect(sh);sh.connect(gain);nodes.push(sh);}else lp.connect(gain);
      mutationEnvelope(gain.gain,t,duration,Math.max(.0002,peak*volume*POLY_COLONY_MIX_GAIN),.002,fx,slot,.0001);gain.connect(out);
      const rack=mutationRack(this,gain,out,fx);scheduleMutationRack(this,rack,fx,t,slot,period,true);
      const sources=[];let live=0;const source=(rate,mix,delay)=>{const src=c.createBufferSource(),level=c.createGain();src.buffer=buffer;src.playbackRate.value=rate;if(fx.tether)mutationPitch(src.playbackRate,rate,t+delay,Math.min(duration,slot),fx,false,.1);level.gain.value=mix;src.connect(level);level.connect(hp);nodes.push(src,level);live++;src.onended=()=>{if(--live===0){finishMutationRack(rack,c.currentTime);disposeMutationNodes(nodes);}};src.start(t+delay);src.stop(t+duration+.025);sources.push(src);};
      const chorus=mod.chorus*.28;source(1/mod.tail,1-chorus,0);if(chorus>.005)source((fx.parasite||fx.harmonic?mod.ratio:1.008)/mod.tail,chorus,.009);
      return ()=>{for(const src of sources)try{src.stop(c.currentTime);}catch{}};
    }catch(error){if(!this.polyCymbalError){this.polyCymbalError=String(error);console.warn("Polyrhythm cymbal",error);}}
  }
  // Judge against the audible clock, including onsets already rendered.
  // Keep the musical cell even when a live sound must start ASAP rather than
  // in the past. This avoids an entire sixteenth of extra input latency.
  queuePolyDrum(pad,at){
    if(!this.polyrhythmMode||!["kick","snare"].includes(pad)||!this.ctx)return false;
    const heard=this.resonatorAudibleTime(at)??this.ctx.currentTime;
    let best=null,d=Infinity;
    for(const e of this.resonatorGrid){const delta=Math.abs(e.t-heard);if(delta<d-1e-9||Math.abs(delta-d)<=1e-9&&(!best||e.t>best.t)){best=e;d=delta;}}
    // During a clock reset/stall, wait for a real new grid event, not a stale note.
    if(best&&d<=this._gridTapWindow(best,heard)+.012)this._schedulePolyDrum(pad,best);
    else this.polyPendingPads.add(pad);
    return true;
  }
  _schedulePolyDrum(pad,e){
    const key=e.id+":"+pad,now=this.ctx.currentTime;
    for(const [k,t] of this.polyPlayedPads)if(t<now-3)this.polyPlayedPads.delete(k);
    if(this.polyPlayedPads.has(key))return;
    this.polyPlayedPads.set(key,e.t);
    const playTime=Math.max(e.t,now+.003),cancel=this.polyDrum(pad,playTime);
    // The intended onset is the game/recording time; playTime is only the
    // earliest possible physical sound. Never reassign a late tap to another cell.
    this.polyDrumQueue.push({...e,pad,playTime,cancel});this.polyDrumQueue.sort((a,b)=>a.t-b.t);
  }
  _queuePendingPolyDrums(e){if(!this.polyrhythmMode||!this.polyPendingPads.size||e.t<this.ctx.currentTime+.003)return;for(const pad of this.polyPendingPads)this._schedulePolyDrum(pad,e);this.polyPendingPads.clear();}
  takePolyDrums(now=this.resonatorAudibleTime()){if(!Number.isFinite(now))return [];const due=[];while(this.polyDrumQueue.length&&this.polyDrumQueue[0].t<=now){const e=this.polyDrumQueue.shift();if(now-e.t<.25)due.push(e);}return due;}
  clearPolyDrums(){this.stopPolyTurrets();const now=this.ctx?.currentTime;for(const e of this.polyDrumQueue||[])if(e.playTime>now)e.cancel?.();this.polyDrumQueue=[];this.polyPendingPads?.clear();this.polyPlayedPads?.clear();}
  _resetResonatorGrid(){this.stopCornuHold();this.stopArcoHold();this.arcoPlayed=new Map();this.cornuPlayed=new Map();this.clearPolyDrums();this.polyTurretPlayed=new Map();this.setResonatorMode(null);this.resonatorGrid=[];}
  setResonatorMode(mode,initial=true){
    if(mode&&mode===this.resonatorMode)return;
    const now=this.ctx?.currentTime;
    // Hard stop (pause, weapon swap, reset) discards even committed taps.
    for(const e of this.resonatorQueue)if((!mode||!e.committed)&&e.t>now)e.cancel?.();
    this.resonatorQueue=mode?this.resonatorQueue.filter(e=>e.committed):[];
    if(!mode)this.resonatorTaps=[];
    this.resonatorMode=mode;this.resonatorFirstPending=!!mode&&initial;
    if(mode&&Number.isFinite(now))for(const e of this.resonatorGrid)if(e.t>=now+.006)this._queueResonator(e);
  }
  endResonatorHold(angle){
    if(!this.resonatorMode)return;
    const now=this.ctx?.currentTime,mode=this.resonatorMode;
    // A normal pointer-up is a completed tap. Preserve exactly its initial
    // special, including one already rendered but not yet heard/displayed.
    for(const e of this.resonatorQueue){
      if(e.committed)continue;
      if(e.first){e.committed=true;e.angle=angle;}
      else if(e.t>now)e.cancel?.();
    }
    this.resonatorQueue=this.resonatorQueue.filter(e=>e.committed);
    if(this.resonatorFirstPending)this.resonatorTaps.push({mode,angle});
    this.resonatorMode=null;this.resonatorFirstPending=false;
    if(Number.isFinite(now))for(const e of this.resonatorGrid)if(e.t>=now+.006)this._queueResonator(e);
  }
  _queueResonator(e){
    if((!this.resonatorMode&&!this.resonatorTaps.length)||!this.ctx||e.t<this.ctx.currentTime+.006||this.resonatorQueue.some(q=>q.id===e.id))return;
    const tap=this.resonatorTaps.shift(),first=!!tap||this.resonatorFirstPending,mode=tap?.mode||this.resonatorMode,shotMode=resonatorVolleyMode(mode,e.step,first);
    if(!tap)this.resonatorFirstPending=false;
    const cancel=this.resonatorNote(shotMode,e.t);
    this.resonatorQueue.push({...e,mode,shotMode,cancel,first,committed:!!tap,angle:tap?.angle});
    this.resonatorQueue.sort((a,b)=>a.t-b.t);
    if(this.resonatorQueue.length>24){const i=this.resonatorQueue.findIndex(q=>!q.first&&!q.committed);if(i>=0){const [d]=this.resonatorQueue.splice(i,1);if(d.t>this.ctx.currentTime)d.cancel?.();}}
  }
  takeResonatorShot(now=this.resonatorAudibleTime()){
    if(!Number.isFinite(now))return null;
    while(this.resonatorQueue.length&&this.resonatorQueue[0].t<=now){const e=this.resonatorQueue.shift();if((e.committed||e.mode===this.resonatorMode)&&now-e.t<((e.committed||e.first)? .5:.13))return e;}return null;
  }
  resonatorNote(mode,t=this.ctx?.currentTime+.012){
    if(!this.ctx||this.muted)return;
    return playResonatorPercussion(this,mode,t);
  }
  // Preview shares the backing transport, never calls combat or creates attacks.
  // Its private output can be silenced immediately, including scheduled tails.
  startSequencePreview(player,profile){
    this.stopSequencePreview();if(!this.ctx||!player?.sequence)return false;
    const out=this.weaponInstrumentBus||this.weaponOut;if(!out)return false;
    const bus=this.ctx.createGain();bus.gain.value=1;bus.connect(out);
    this.sequencePreview={player,profile,bus,startId:null,history:[]};
    // If the upcoming downbeat is already inside lookahead, include it.
    for(const entry of this.resonatorGrid)if(entry.t>=this.ctx.currentTime+.006)this._scheduleSequencePreview(entry);
    return true;
  }
  stopSequencePreview(){
    const p=this.sequencePreview;this.sequencePreview=null;if(!p)return;
    stopVoxVoice(this,p.bus);const t=this.ctx?.currentTime||0;p.bus.gain.cancelScheduledValues?.(t);
    p.bus.gain.setTargetAtTime?.(0,t,.006);
    setTimeout(()=>{disposeMutationSpace(this.ctx,p.bus);p.bus.disconnect?.();},35);
  }
  _scheduleSequencePreview(entry){
    const p=this.sequencePreview;if(!p)return;
    if(p.startId===null){if(entry.step!==0)return;p.startId=entry.id;}
    if(p.history.at(-1)?.id===entry.id)return;
    const positions=activeSequencePositions(p.player,p.profile),
      local={...entry,bar:Math.floor((entry.id-p.startId)/16)},
      index=sequenceIndex(local,positions),note=p.player.sequence[index],layer=rhythmLayer(entry.step);
    p.history.push({id:entry.id,t:entry.t,index});if(p.history.length>64)p.history.shift();
    if(this.muted)return;
    if(!positions.includes(index)||!note?.enabled){if(p.player.weaponId==="vox")this.voxRest(entry,voxShape(0,0),entry.t,p.bus);return;}
    if(p.player.weaponId==="polyrhythm")this.polyCymbal(["heavy","hybrid","rapid"][layer],note.component,1,entry.t,p.bus,entry);
    else if(p.player.weaponId==="vox")this.voxNote(entry,note.pitch,note.component,voxShape(0,0),entry.t,p.bus);
    else if(p.player.weaponId==="arco")this.sequenceVoice(entry,note.pitch,note.component,"previewLow",1,entry.t,p.bus);
    else this.sequenceVoice(entry,note.pitch,note.component,"cornu",1,entry.t,p.bus);
  }
  sequencePreviewIndex(now=this.resonatorAudibleTime()){
    const history=this.sequencePreview?.history;if(!history||!Number.isFinite(now))return null;
    for(let i=history.length-1;i>=0;i--)if(history[i].t<=now)return history[i].index;
    return null;
  }
  // Combat and preview share the lookahead transport. Only the first attack
  // can be late; all following notes use the backing track's exact onset.
  // Schedule the bow/pluck voices ahead of the audible grid, just as Cornu
  // and Vox do. Input changes may replace only notes that have not started.
  syncArcoHold(player,profile,state){
    if(!this.ctx||!player?.sequence)return false;
    const strings=[0,1,2].filter(i=>state?.held?.[i]);
    if(!strings.length){this.stopArcoHold();return false;}
    const now=this.ctx.currentTime,heard=this.resonatorAudibleTime()??now,
      bowed=state.level>0&&state.bow>-1+1e-8,level=Math.max(0,Math.min(1,state.level||0)),
      key=strings.join(",")+":"+bowed;
    let hold=this.arcoHold,first=!hold||hold.player!==player;
    this.arcoPlayed=this.arcoPlayed||new Map();
    if(first){this.stopArcoHold();hold=this.arcoHold={player,profile,strings,bowed,level,key,events:[]};}
    else{
      hold.events=hold.events.filter(e=>!e.delivered||e.end>now);
      if(hold.key!==key){
        hold.events=hold.events.filter(e=>{if(!e.delivered&&e.playTime>now+.006){e.cancel?.();this.arcoPlayed.delete(e.id);return false;}return true;});
      }
      Object.assign(hold,{profile,strings,bowed,level,key});
    }
    if(first){
      const latest=this.resonatorGrid.filter(e=>e.t<now+.006).at(-1);
      if(latest&&latest.t>=heard-.045&&heard-latest.t<=Math.min(.045,this._gridTapWindow(latest,heard)))this._scheduleArco(latest,true);
    }
    for(const e of this.resonatorGrid)if(e.t>=now+.006)this._scheduleArco(e);
    return true;
  }
  stopArcoHold(){
    const hold=this.arcoHold;this.arcoHold=null;if(!hold)return;
    const now=this.ctx?.currentTime??Infinity;
    for(const e of hold.events){if(e.end>now)e.cancel?.();if(e.playTime>now)this.arcoPlayed?.delete(e.id);}
  }
  _scheduleArco(entry,initialLate=false){
    const hold=this.arcoHold;if(!hold||!this.ctx)return;
    const now=this.ctx.currentTime;if(!initialLate&&entry.t<now+.006)return;
    const played=this.arcoPlayed||(this.arcoPlayed=new Map());
    for(const [id,t] of played)if(t<now-3)played.delete(id);
    if(played.has(entry.id))return;
    const positions=activeSequencePositions(hold.player,hold.profile),index=sequenceIndex(entry,positions),note=hold.player.sequence[index];
    if(!positions.includes(index)||!note?.enabled)return;
    const playTime=initialLate?Math.max(entry.t,now+.004):entry.t,strings=[...hold.strings],bowed=hold.bowed,level=hold.level;
    const cancels=strings.map(string=>this.sequenceVoice(entry,note.pitch,note.component,"arcoScheduled",1,playTime,null,{string,bowed,level,count:strings.length}));
    played.set(entry.id,playTime);
    hold.events.push({...entry,playTime,end:playTime+mutationSlot(entry,this.currentBpm)+.025,note:{...note},strings,bowed,audioScheduled:true,delivered:false,cancel:()=>{for(const cancel of cancels)cancel?.();}});
    hold.events.sort((a,b)=>a.playTime-b.playTime);
  }
  takeArcoNotes(now=this.resonatorAudibleTime()){
    const hold=this.arcoHold;if(!hold||!Number.isFinite(now))return [];
    const due=[];for(const e of hold.events)if(!e.delivered&&e.playTime<=now){e.delivered=true;if(now-e.playTime<.25)due.push(e);}
    return due;
  }
  startCornuHold(player,profile){
    if(!this.ctx||!player?.sequence)return false;
    if(this.cornuHold?.player===player)return true;
    this.stopCornuHold();const now=this.ctx.currentTime,heard=this.resonatorAudibleTime()??now;
    this.cornuPlayed=this.cornuPlayed||new Map();
    this.cornuHold={player,profile,queue:[],rests:[]};
    const latest=this.resonatorGrid.filter(e=>e.t<now+.006).at(-1);
    if(latest&&heard-latest.t<=Math.min(.045,this._gridTapWindow(latest,heard))&&latest.t>=heard-.045)this._scheduleCornu(latest,true);
    for(const e of this.resonatorGrid)if(e.t>=now+.006)this._scheduleCornu(e);
    return true;
  }
  stopCornuHold(){
    const hold=this.cornuHold;this.cornuHold=null;stopVoxVoice(this);if(!hold)return;
    const now=this.ctx?.currentTime??Infinity;
    for(const e of hold.queue)if(e.playTime>now){e.cancel?.();this.cornuPlayed?.delete(e.id);}
    for(const e of hold.rests||[])if(e.playTime>now)this.cornuPlayed?.delete(e.id);
  }
  _scheduleCornu(entry,initialLate=false){
    const hold=this.cornuHold;if(!hold||!this.ctx)return;
    const now=this.ctx.currentTime;
    if(!initialLate&&entry.t<now+.006)return;
    const played=this.cornuPlayed||(this.cornuPlayed=new Map());
    for(const [id,t] of played)if(t<now-3)played.delete(id);
    if(played.has(entry.id))return;
    const positions=activeSequencePositions(hold.player,hold.profile),index=sequenceIndex(entry,positions),note=hold.player.sequence[index];
    const playTime=initialLate?Math.max(entry.t,now+.004):entry.t;
    if(!positions.includes(index)||!note?.enabled){if(hold.player.weaponId==="vox"){this.voxRest(entry,hold.player.vox,playTime);played.set(entry.id,playTime);hold.rests=(hold.rests||[]).filter(e=>e.playTime>=now);hold.rests.push({id:entry.id,playTime});}return;}
    const cancel=hold.player.weaponId==="vox"?this.voxNote(entry,note.pitch,note.component,hold.player.vox,playTime):this.sequenceVoice(entry,note.pitch,note.component,"cornu",1,playTime);
    played.set(entry.id,playTime);
    hold.queue.push({...entry,playTime,audioScheduled:true,cancel});hold.queue.sort((a,b)=>a.t-b.t);
  }
  takeCornuShots(now=this.resonatorAudibleTime()){
    const q=this.cornuHold?.queue;if(!q||!Number.isFinite(now))return [];
    const due=[];while(q.length&&q[0].t<=now){const e=q.shift();if(now-e.t<.25)due.push(e);}return due;
  }
  voxNote(entry,pitch,component,shape,at=null,output=null){try{return playVoxVoice(this,entry,sequencePitch(entry,this.score(),pitch,0),component,shape,at,output);}catch(error){console.warn("Vox voice",error);}}
  voxRest(entry,shape,at=null,output=null){try{return playVoxRest(this,entry,shape,at,output);}catch(error){console.warn("Vox inhale",error);}}
  retargetVox(shape){retargetVoxVoice(this,shape);}
  cornuNote(entry,pitch,component=null){this.sequenceVoice(entry,pitch,component,"cornu");}
  arcoAccent(entry,pitch,component,string){this.sequenceVoice(entry,pitch,component,["arcoLow","arcoMid","arcoHigh"][string]);}
  sequenceVoice(entry,pitch,component,kind,volume=1,at=null,output=null,arco=null){
    if(!this.ctx||this.muted)return;
    try{
      const c=this.ctx,t=at??c.currentTime+.004,z=this.score(),fx=mutationFX(component),mod=mutationVoice(componentTimbre(component),fx),slot=mutationSlot(entry,this.currentBpm),period=entry.period||60/(this.currentBpm||120),
      settings={cornu:["sawtooth",12,.50,.52,2200],heavy:["sine",-12,.16,.50,1100],hybrid:["triangle",12,.18,.38,1850],rapid:["triangle",24,.15,.24,2650],arcoLow:["triangle",0,.095,.32,1100],arcoMid:["triangle",12,.095,.28,1600],arcoHigh:["triangle",12,.095,.24,2400],previewLow:["sawtooth",0,(.08+.30*.8)*1.35,1,650+.8*1400],previewMid:["sawtooth",12,.16,.36,1600],previewHigh:["sawtooth",12,.16,.25,2400]},
      [type,oct,peak,portion,baseCutoff]=arco?[arco.bowed?"sawtooth":"triangle",0,arco.bowed?(.08+.30*arco.level)*1.35/Math.sqrt(arco.count):.85*1.15/Math.sqrt(arco.count),1,arco.bowed?[650,1150,1850][arco.string]+arco.level*1400:2000+arco.string*600]:settings[kind]||settings.cornu,role=kind==="cornu"?"cornu":kind.startsWith("arco")||kind.startsWith("preview")?"arco":null,timbre=role?instrumentTimbre(this,role):null,cutoff=baseCutoff*(timbre?.brightness||1),midi=arco?Math.max(24,Math.min(96,arcoMelodyPitch(entry,z,pitch,arco.string))):kind.startsWith("preview")?arcoMelodyPitch(entry,z,pitch,["previewLow","previewMid","previewHigh"].indexOf(kind)):sequencePitch(entry,z,pitch,oct),freq=midiToFreq(midi),duration=arco?(arco.bowed?slot:Math.min(slot,fx.fission?slot:.19*mod.tail)):kind==="previewLow"?slot:kind.startsWith("preview")?Math.min(slot,Math.max(.03,(entry.period||.5)*portion*mod.tail)):fx.fission?slot:Math.max(.07,Math.min(.38,(entry.period||.5)*portion*mod.tail)),f=c.createBiquadFilter(),g=c.createGain(),out=output||this.weaponInstrumentBus||this.weaponOut;
      f.type="lowpass";f.Q.value=((kind==="previewLow"||arco?.bowed)?.8:1.1+mod.drive*.8)*(timbre?.q||1);
      const bowPreview=kind==="previewLow"||arco?.bowed,gain=arco&&!arco.bowed?arcoPluckGain(timbre?.level||1,arco.count):peak*volume*(timbre?.level||1)*(role==="arco"?ARCO_MIX_GAIN:1);
      if(bowPreview){
       f.frequency.setValueAtTime(Math.max(180,cutoff*mod.brightness),t);
       if(fx.fission||fx.rupture||fx.impact||fx.frost)mutationEnvelope(g.gain,t,duration,gain,.006,fx,slot);
       else {const edge=Math.min(arco?.bowed?.003:.008,duration*.22);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(gain,t+edge);g.gain.setValueAtTime(gain,t+duration-edge);g.gain.exponentialRampToValueAtTime(.001,t+duration);}
       g.gain.setValueAtTime(0,t+duration);
      }else if(arco){
       f.frequency.setValueAtTime(Math.max(180,cutoff*mod.brightness),t);
       f.frequency.exponentialRampToValueAtTime((350+arco.string*240)*mod.brightness*(timbre?.brightness||1),t+Math.min(.13,duration));
       mutationEnvelope(g.gain,t,duration,gain,Math.min(.005,duration*.22),fx,slot);g.gain.setValueAtTime(0,t+duration);
      }else{
       f.frequency.setValueAtTime(Math.max(180,cutoff*.36*mod.brightness),t);f.frequency.exponentialRampToValueAtTime(Math.max(300,cutoff*mod.brightness),t+Math.min(.025,duration*.4));f.frequency.exponentialRampToValueAtTime(Math.max(150,cutoff*.29*mod.brightness),t+duration);
       mutationEnvelope(g.gain,t,duration,gain,.012,fx,slot);
      }
      const nodes=[f,g];
      if(mod.drive>0&&c.createWaveShaper){const sh=c.createWaveShaper();sh.curve=mutationDriveCurve(mod.drive);f.connect(sh);sh.connect(g);nodes.push(sh);}else f.connect(g);g.connect(out);
      const rack=mutationRack(this,g,out,fx);scheduleMutationRack(this,rack,fx,t,slot,period,true);
      const voices=[];let live=0;const make=(wave,hz,mix)=>{const o=c.createOscillator(),level=c.createGain();if(role)applyInstrumentWave(this,o,role,wave,!!arco&&!arco.bowed);else o.type=wave;o.frequency.value=hz;if(fx.tether)mutationPitch(o.frequency,hz,t,Math.min(duration,slot),fx);level.gain.value=mix;o.connect(level);level.connect(f);nodes.push(o,level);live++;o.onended=()=>{if(--live===0){finishMutationRack(rack,c.currentTime);disposeMutationNodes(nodes);}};o.start(t);o.stop(t+duration+.02);voices.push(o);};
      const waveform=this.theme.audio==="metal"&&kind==="hybrid"?"sawtooth":type,chorus=mod.chorus*.25;
      make(waveform,freq,1-chorus);if(chorus>.005)make(waveform,freq*mod.ratio,chorus);
      return ()=>{const now=c.currentTime;if(arco){g.gain.cancelScheduledValues?.(now);g.gain.setTargetAtTime?.(0,now,.003);stopMutationRack(rack,now);}for(const o of voices)try{o.stop(arco&&now>=t?now+.009:now);}catch{}};
    }catch(error){console.warn("Sequence voice",error);}
  }
  weaponNote(id){
    if(!this.ctx||this.muted)return;
    if(id==="resonator"){this.resonatorNote("rupture");return;}
    const baseVoice=WEAPON_VOICES[id];if(!baseVoice)return;
    const v=this.theme.audio==="metal"?{...baseVoice,types:baseVoice.types.map((type,i)=>i===0?"sawtooth":type),octave:baseVoice.octave-12,cutoff:baseVoice.cutoff*.72,end:Math.max(110,baseVoice.end*.75),attack:Math.max(.003,baseVoice.attack*.65),decay:baseVoice.decay*.85}:baseVoice;
    const c=this.ctx,t=this._nextGridTime();
    // One musical accent per weapon per subdivision, even at maximum attack speed.
    if(this.lastWeaponSlot?.id===id&&Math.abs(this.lastWeaponSlot.t-t)<.001)return;
    this.lastWeaponSlot={id,t};
    const z=this.score(),base=z.root+v.octave,degree=v.degree%z.scale.length;
    if(this.theme.audio==="primordial"){const kind=PRIM_WEAPONS[id]||"bone",midi=base+z.scale[degree]-(kind==="bass"?12:0),out=this.weaponInstrumentBus||this.weaponOut;primVoice(this,t,midi,Math.max(.10,v.decay),v.peak*.92,kind,out);if(["scythe","chorusfan","echobud"].includes(id))primVoice(this,t+.025,midi+7,Math.max(.10,v.decay*.8),v.peak*.32,kind,out);return;}
    if(this.theme.audio==="neoclassical"){const kind=NEO_WEAPONS[id]||"harpsichord",midi=base+z.scale[degree]-(kind==="bass"?12:0),out=this.weaponInstrumentBus||this.weaponOut;neoVoice(this,t,midi,Math.max(.10,v.decay),v.peak*.92,kind,out);if(["scythe","chorusfan","echobud"].includes(id))neoVoice(this,t+.025,midi+7,Math.max(.10,v.decay*.8),v.peak*.32,kind,out);return;}
    if(this.theme.audio==="spectral"){const kind=SPEC_WEAPONS[id]||"bowl",midi=base+z.scale[degree]-(kind==="bass"?12:0),out=this.weaponInstrumentBus||this.weaponOut;specVoice(this,t,midi,Math.max(.10,v.decay),v.peak*.92,kind,out);if(["scythe","chorusfan","echobud"].includes(id))specVoice(this,t+.025,midi+12,Math.max(.10,v.decay*.8),v.peak*.28,kind,out);return;}
    if(this.theme.audio==="chiptune"){const kind=CHIP_WEAPONS[id]||"pulse",midi=base+z.scale[degree]-(kind==="bass"?12:0),out=this.weaponInstrumentBus||this.weaponOut;chipVoice(this,t,midi,Math.max(.10,v.decay),v.peak*.92,kind,out);if(["scythe","chorusfan","echobud"].includes(id))chipVoice(this,t+.025,midi+12,Math.max(.10,v.decay*.8),v.peak*.28,kind,out);return;}
    if(this.theme.audio==="dub"){const kind=DUB_WEAPONS[id]||"horn",midi=base+z.scale[degree]-(kind==="bass"?12:0),out=this.weaponInstrumentBus||this.weaponOut;dubVoice(this,t,midi,Math.max(.10,v.decay),v.peak*.92,kind,out);if(["scythe","chorusfan","echobud"].includes(id))dubVoice(this,t+.025,midi+12,Math.max(.10,v.decay*.8),v.peak*.28,kind,out);return;}
    if(this.theme.audio==="funk"){const kind=FUNK_WEAPONS[id]||"horn",midi=base+z.scale[degree]-(kind==="bass"?12:0),out=this.weaponInstrumentBus||this.weaponOut;funkVoice(this,t,midi,Math.max(.10,v.decay),v.peak*.92,kind,out);if(["scythe","chorusfan","echobud"].includes(id))funkVoice(this,t+.025,midi+12,Math.max(.10,v.decay*.8),v.peak*.28,kind,out);return;}
    if(this.theme.audio==="flamenco"){const kind=FLAMENCO_WEAPONS[id]||"horn",midi=base+z.scale[degree]-(kind==="bass"?12:0),out=this.weaponInstrumentBus||this.weaponOut;flamencoVoice(this,t,midi,Math.max(.10,v.decay),v.peak*.92,kind,out);if(["scythe","chorusfan","echobud"].includes(id))flamencoVoice(this,t+.025,midi+12,Math.max(.10,v.decay*.8),v.peak*.28,kind,out);return;}
    if(this.theme.audio==="industrial"){const kind=IND_WEAPONS[id]||"fm",midi=base+z.scale[degree]-(kind==="bass"?12:0),out=this.weaponInstrumentBus||this.weaponOut;indVoice(this,t,midi,Math.max(.10,v.decay),v.peak*.92,kind,out,.68);if(["scythe","chorusfan","echobud"].includes(id))indVoice(this,t+(id==="echobud"?.08:.015),midi+(id==="echobud"?12:7),Math.max(.10,v.decay*.8),v.peak*.35,kind,out,.56);return;}
    if(this.theme.audio==="alternative"){const kind=ALT_WEAPONS[id]||"steel",midi=base+z.scale[degree]-(kind==="bass"?12:0),out=this.weaponInstrumentBus||this.weaponOut;altVoice(this,t,midi,Math.max(.15,v.decay*1.5),v.peak*.93,kind,out);if(["scythe","chorusfan","echobud"].includes(id))altVoice(this,t+(id==="echobud"?.11:.025),midi+(id==="echobud"?12:7),Math.max(.15,v.decay),v.peak*.42,kind,out);return;}
    if(this.theme.audio==="jazz"){const kind=JAZZ_WEAPONS[id]||"piano",midi=base+z.scale[degree]-(kind==="bass"?12:0),out=this.weaponInstrumentBus||this.weaponOut;jazzVoice(this,t,midi,Math.max(.12,v.decay*1.15),v.peak*.95,kind,out);if(id==="scythe"||id==="chorusfan"||id==="echobud")jazzVoice(this,t+(id==="echobud"?.09:0),midi+(id==="echobud"?12:7),Math.max(.12,v.decay),v.peak*.36,kind,out);return;}
    const f=c.createBiquadFilter(),g=c.createGain();f.type="lowpass";f.Q.value=v.q;
    f.frequency.setValueAtTime(v.cutoff,t);f.frequency.exponentialRampToValueAtTime(v.end,t+v.decay);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v.peak,t+v.attack);g.gain.exponentialRampToValueAtTime(.0001,t+v.decay);
    f.connect(g);g.connect(this.weaponInstrumentBus||this.weaponOut);
    for(let j=0;j<v.types.length;j++){
      const o=c.createOscillator(),mix=c.createGain();o.type=v.types[j];mix.gain.value=v.weights[j];
      let midi=base+z.scale[degree],detune=1;
      if(id==="scythe"){const index=(degree+j*2)%z.scale.length;midi=base+z.scale[index]+(degree+j*2>=z.scale.length?12:0);}
      if(id==="chorusfan"){const i=degree+j*2;midi=base+z.scale[i%z.scale.length]+12*Math.floor(i/z.scale.length);}
      if(id==="cryospike"&&j===1)midi+=12;
      if(id==="echobud"&&j>0)midi+=12*j;
      if(id==="needle"&&j===1)midi+=12;
      if(id==="arc"&&j===1)detune=1.005;
      if(id==="acid"&&j===1)midi+=12;
      if(id==="lance"&&j===1)midi+=12;
      if(id==="rail"&&j===1)midi+=12;
      const freq=midiToFreq(midi)*detune;
      if(id==="whip"){o.frequency.setValueAtTime(freq*.92,t);o.frequency.exponentialRampToValueAtTime(freq,t+.075);}
      else if(id==="mortar"){o.frequency.setValueAtTime(freq*2,t);o.frequency.exponentialRampToValueAtTime(freq,t+.045);}
      else if(id==="broodshot"){o.frequency.value=midiToFreq(base+z.scale[(degree+j)%z.scale.length]);}
      else if(id==="gravity"){o.frequency.setValueAtTime(freq*1.25,t);o.frequency.exponentialRampToValueAtTime(freq,t+.13);}
      else if(id==="prism"){o.frequency.value=freq*(j+1);}
      else if(id==="crown"){o.frequency.value=freq*(j?2:1);}
      else if(id==="acid"){o.frequency.setValueAtTime(freq*2,t);o.frequency.exponentialRampToValueAtTime(freq,t+.075);}
      else{o.frequency.value=freq;}
      o.connect(mix);mix.connect(f);o.start(t);o.stop(t+v.decay+.025);
    }
  }
  keyLabel() {
    const z = this.score();
    return `${NOTE_NAMES[z.root % 12]} · ${Math.round(this.currentBpm)} BPM`;
  }
}
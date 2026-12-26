import {staticHarmonicWave} from "./audio-waves.js";
export const ARCO_MIX_GAIN=.75;
// Four weighted harmonic regions plus the even/odd balance give each living
// instrument its own material/resonance without changing its pitch or rhythm.
// Pulse deliberately retains the original synthesis. Other profiles use a
// cached, RMS-matched spectrum: one carrier oscillator, no extra audio graph.
const profile=(name,weights,brightness,q=1,level=1)=>({name,weights,brightness,q,level});
const voice=(name,weights,brightness,q,level,formants,vibrato)=>({...profile(name,weights,brightness,q,level),formants,vibrato});
const neutral=[1,1,1,1,1];
export const INSTRUMENT_TIMBRES={
 original:{cornu:profile("Living horn",neutral,1),arco:profile("Living strings",neutral,1),vox:voice("Living voice",neutral,1,1,1,[1,1,1],[4.8,9])},
 metal:{cornu:profile("Overdriven brass",[1,1.15,1.34,1.45,1.12],1.12,1.15,.96),arco:profile("Electric bowed strings",[1,1.18,1.35,1.48,1.04],1.16,1.16,.94),vox:voice("Grainy growl",[1,1.28,1.4,1.42,1.1],1.10,1.06,.96,[.94,.96,1.04],[5.1,12])},
 jazz:{cornu:profile("Mellow sax horn",[1,.89,1.17,.66,.70],.88,1.12,1.03),arco:profile("Jazz violin",[1,.92,1.24,.68,.94],.92,.94,1.02),vox:voice("Warm scat voice",[1,.86,.95,.67,.87],.92,.94,.65,[1.04,.99,.98],[5.3,13])},
 alternative:{cornu:profile("Soft reed horn",[1,.75,.96,.55,.79],.85,.92,1.03),arco:profile("Acoustic viola",[1,.89,.81,.61,1.04],.87,.93,1.04),vox:voice("Intimate alto",[1,.78,.82,.55,.97],.86,.91,1,[1.04,.95,.96],[4.5,10])},
 industrial:{cornu:profile("Mechanical brass",[1,1.28,1.02,1.38,1.22],1.09,1.20,.95),arco:profile("Metallic bowed wire",[1,1.04,1.46,1.31,1.21],1.14,1.24,.94),vox:voice("Machine choir",[1,1.08,1.28,1.55,1.23],1.07,1.18,.94,[.96,1.05,1.06],[4.0,5])},
 primordial:{cornu:profile("Hollow bone horn",[1,.61,1.13,.52,.64],.82,1.14,1.05),arco:profile("Raw gut strings",[1,.78,.94,.53,.83],.83,1.08,1.04),vox:voice("Ritual throat voice",[1,1.31,.99,.68,.70],.87,1.17,1,[.90,.94,1.04],[3.9,11])},
 neoclassical:{cornu:profile("Chamber French horn",[1,1.05,.86,.57,1.05],.91,1.05,1.03),arco:profile("Orchestral cello and violin",[1,1.03,1.14,.77,1.07],.97,1.08,1.02),vox:voice("Chamber choir",[1,.89,1.08,.66,1.04],.96,1.04,1,[1.02,1.04,1.02],[5.6,14])},
 spectral:{cornu:profile("Glass-resonant horn",[1,.92,1.41,.43,.90],.96,1.26,1.02),arco:profile("Glass-harmonic strings",[1,.66,1.35,.72,.73],1.02,1.18,1.02),vox:voice("Airy spectral voice",[1,.74,1.38,.81,.78],1.05,1.19,.98,[1.08,1.07,1.07],[5.0,7])},
 chiptune:{cornu:profile("Pulse-wave horn",[1,.50,1.26,1.05,.38],1.05,1.05,.98),arco:profile("Digital bowed strings",[1,.56,1.18,.89,.56],1.04,1.01,.98),vox:voice("Digital singing voice",[1,.60,1.28,1.08,.48],1.02,1.08,.96,[1,1.06,.97],[5.8,6])},
 dub:{cornu:profile("Rounded dub horn",[1,.78,.69,.45,.90],.78,.90,1.06),arco:profile("Dark bowed bass and strings",[1,.98,.64,.49,1.07],.79,.88,1.05),vox:voice("Low warm chant",[1,1.05,.69,.49,.92],.80,.94,1.03,[.92,.94,.94],[4.2,10])},
 funk:{cornu:profile("Bright funk brass",[1,1.25,1.11,.94,1.13],1.16,1.12,.98),arco:profile("Bright electric fiddle",[1,1.06,1.29,.95,1.02],1.10,1.07,.98),vox:voice("Soulful lead voice",[1,1.13,1.04,.93,1.09],1.06,1.03,1,[1.07,1.01,1.02],[5.4,15])},
 flamenco:{cornu:profile("Expressive reed horn",[1,.95,1.31,.81,.83],1.02,1.17,1),arco:profile("Rosiny bowed strings",[1,1.12,1.19,1.04,.90],1.06,1.15,1),vox:voice("Flamenco-inspired voice",[1,1.19,1.35,.96,.85],1.03,1.10,1,[1.06,1.01,1.05],[5.7,17])}
};
export function instrumentTheme(m){return m.theme?.audio||m.theme?.id||"original";}
export function instrumentTimbre(m,role){return (INSTRUMENT_TIMBRES[instrumentTheme(m)]||INSTRUMENT_TIMBRES.original)[role];}
export function instrumentPartials(p,pluck=false){
 const [fund,low,mid,high,even]=p.weights,partials=[];
 for(let n=1;n<=20;n++){const region=n===1?fund:n<=3?low:n<=7?mid:high;const w=region*(n%2===0?even:1)/n*(pluck?1/Math.sqrt(n):1);partials.push([n,w]);}
 const rms=Math.sqrt(partials.reduce((s,p)=>s+p[1]*p[1],0)/2),target=pluck?Math.sqrt(1/3):Math.sqrt(1/3);
 return partials.map(([n,w])=>[n,w*target/rms]);
}
export function applyInstrumentWave(m,o,role,fallback="sawtooth",pluck=false){
 const id=instrumentTheme(m),p=instrumentTimbre(m,role);
 if(id!=="original"&&INSTRUMENT_TIMBRES[id]&&o.setPeriodicWave){try{const w=staticHarmonicWave(m,"living:"+id+":"+role+(pluck?":pluck":""),instrumentPartials(p,pluck));if(w){o.setPeriodicWave(w);return;}}catch{}}
 o.type=fallback;
}

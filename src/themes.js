// Theme identity is independent of progression and game mechanics.
// Only enabled profiles can be applied; add audiovisual packs here as they ship.
export const THEMES=Object.freeze([
 Object.freeze({id:"original",name:"Pulse",enabled:true,visual:"original",audio:"original"}),
 Object.freeze({id:"metal",name:"Feral",enabled:true,visual:"metal",audio:"metal"}),
 Object.freeze({id:"jazz",name:"Sway",enabled:true,visual:"jazz",audio:"jazz"}),
 Object.freeze({id:"alternative",name:"Bloom",enabled:true,visual:"alternative",audio:"alternative"}),
 Object.freeze({id:"industrial",name:"Forge",enabled:true,visual:"industrial",audio:"industrial"}),
 Object.freeze({id:"primordial",name:"Anima",enabled:true,visual:"primordial",audio:"primordial"}),
 Object.freeze({id:"neoclassical",name:"Opus",enabled:true,visual:"neoclassical",audio:"neoclassical"}),
 Object.freeze({id:"spectral",name:"Prism",enabled:true,visual:"spectral",audio:"spectral"}),
 Object.freeze({id:"chiptune",name:"Pixel",enabled:true,visual:"chiptune",audio:"chiptune"}),
 Object.freeze({id:"dub",name:"Abyss",enabled:true,visual:"dub",audio:"dub"}),
 Object.freeze({id:"funk",name:"Groove",enabled:true,visual:"funk",audio:"funk"}),
 Object.freeze({id:"flamenco",name:"Ascua",enabled:true,visual:"flamenco",audio:"flamenco"})
]);
export const ORIGINAL_THEME=THEMES[0];
export function resolveTheme(id){return THEMES.find(t=>t.id===id&&t.enabled)||ORIGINAL_THEME;}
export const OPTIONS_KEY="echogenesis.options.v1";
export function volumeLevel(value){return typeof value==="number"&&Number.isFinite(value)?Math.max(0,Math.min(1,value)):1;}
export function normalizeOptions(raw){return {theme:resolveTheme(raw?.theme).id,musicVolume:volumeLevel(raw?.musicVolume),sfxVolume:volumeLevel(raw?.sfxVolume),upgradeMode:raw?.upgradeMode==="passive"?"passive":"automatic"};}
export class GameOptions{
 constructor(storage=null){this.storage=storage;try{this.values=normalizeOptions(JSON.parse(storage?.getItem(OPTIONS_KEY)||"null"));}catch{this.values=normalizeOptions(null);}}
 update(patch){this.values=normalizeOptions({...this.values,...patch});try{if(!this.storage)return false;this.storage.setItem(OPTIONS_KEY,JSON.stringify(this.values));return true;}catch{return false;}}
}

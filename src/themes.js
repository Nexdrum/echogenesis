// Theme identity is independent of progression and game mechanics.
// Only enabled profiles can be applied; add audiovisual packs here as they ship.
export const THEMES=Object.freeze([
 Object.freeze({id:"original",name:"Original",enabled:true,visual:"original",audio:"original"}),
 Object.freeze({id:"metal",name:"Metal",enabled:true,visual:"metal",audio:"metal"}),
 Object.freeze({id:"jazz",name:"Jazz",enabled:true,visual:"jazz",audio:"jazz"}),
 Object.freeze({id:"alternative",name:"Alternative",enabled:true,visual:"alternative",audio:"alternative"}),
 Object.freeze({id:"industrial",name:"Industrial",enabled:true,visual:"industrial",audio:"industrial"})
]);
export const ORIGINAL_THEME=THEMES[0];
export function resolveTheme(id){return THEMES.find(t=>t.id===id&&t.enabled)||ORIGINAL_THEME;}
export const OPTIONS_KEY="echogenesis.options.v1";
export function volumeLevel(value){return typeof value==="number"&&Number.isFinite(value)?Math.max(0,Math.min(1,value)):1;}
export function normalizeOptions(raw){return {theme:resolveTheme(raw?.theme).id,musicVolume:volumeLevel(raw?.musicVolume),sfxVolume:volumeLevel(raw?.sfxVolume)};}
export class GameOptions{
 constructor(storage=null){this.storage=storage;try{this.values=normalizeOptions(JSON.parse(storage?.getItem(OPTIONS_KEY)||"null"));}catch{this.values=normalizeOptions(null);}}
 update(patch){this.values=normalizeOptions({...this.values,...patch});try{if(!this.storage)return false;this.storage.setItem(OPTIONS_KEY,JSON.stringify(this.values));return true;}catch{return false;}}
}

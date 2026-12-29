// Debug branch only. Practice uses an isolated temporary profile.
import {META_CATALOG,SLOT_ACHIEVEMENTS,normalizeProfile} from "./meta.js";
export const DEBUG_BANK=999;
export const DEBUG_ENEMIES=["grazer","hunter","lancer","urchin","mite","leviathan","pressuretank","sporebastion","pulsemaw","broodmass","skitter","burster","leech","bulwark","harrier","brood","mimic"];
export const DEBUG_CHARACTERS=["cornu","polyrhythm","arco","vox"];
export function debugSettings(){return {infiniteHealth:true,autoSpawn:false,soundtrack:0};}
export function debugProfile(){return normalizeProfile({unlocked:META_CATALOG.map(m=>m.id),achievements:SLOT_ACHIEVEMENTS.map(m=>m.id),wins:1,labyrinthWins:1});}
export function isolatedDebugStorage(storage){if(!storage)return null;const prefix="solostinato.debug.";return {getItem:key=>storage.getItem(prefix+key),setItem:(key,value)=>storage.setItem(prefix+key,value),removeItem:key=>storage.removeItem(prefix+key)};}
export function enterDebugProfile(meta){const previous={profile:meta.profile,storage:meta.storage,saved:meta.saved};meta.profile=debugProfile();meta.storage=null;meta.saved=false;return ()=>Object.assign(meta,previous);}

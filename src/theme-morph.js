// Visual identity is independent of audio; never draw more than two themes.
export const THEME_MORPH_SECONDS=3;
const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v);};
export function newThemeMorph(id="original"){return {from:id,to:id,age:THEME_MORPH_SECONDS,queued:null};}
export function requestThemeMorph(s,id){
 if(!id)return false;
 if(s.from===s.to){if(s.to===id)return false;s.from=s.to;s.to=id;s.age=0;s.queued=null;return true;}
 if(id===s.to){s.queued=null;return false;}
 if(id===s.from){[s.from,s.to]=[s.to,s.from];s.age=THEME_MORPH_SECONDS-s.age;s.queued=null;return true;}
 s.queued=id;return true;
}
export function advanceThemeMorph(s,dt){
 if(s.from===s.to)return;
 s.age=Math.min(THEME_MORPH_SECONDS,s.age+Math.max(0,dt));
 if(s.age>=THEME_MORPH_SECONDS){s.from=s.to;const next=s.queued;s.queued=null;if(next&&next!==s.to)requestThemeMorph(s,next);}
}
export function themeLayers(s,fallback="original"){
 if(!s||s.from===s.to)return {from:s?.to||fallback,to:s?.to||fallback,mix:1,active:false};
 const mix=ease(s.age/THEME_MORPH_SECONDS);return {from:s.from,to:s.to,mix,active:mix>0&&mix<1};
}
export function mixHex(a,b,u){
 if(u<=0)return a;if(u>=1)return b;
 const parse=s=>typeof s==="string"&&/^#[0-9a-f]{6}$/i.test(s)?[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)):null,x=parse(a),y=parse(b);
 if(!x||!y)return u<.5?a:b;
 return "#"+x.map((v,i)=>Math.round(v+(y[i]-v)*u).toString(16).padStart(2,"0")).join("");
}
export function mixThemeArt(a,b,u){if(u>=1)return b;if(u<=0)return a;return {...b,sky:b.sky.map((v,i)=>mixHex(a.sky[i],v,u)),mote:mixHex(a.mote,b.mote,u),gate:mixHex(a.gate,b.gate,u)};}
export function mixHue(a,b,u){return ((a+((b-a+540)%360-180)*u)%360+360)%360;}
// Renderers may set absolute globalAlpha. Keep their own opacity modulation
// while weighting their theme layer, and bind methods to the real context.
export function withThemeOpacity(c,weight,draw){
 if(weight<=0)return;if(weight>=1){draw(c);return;}
 const alpha=c.globalAlpha*weight,methods=new Map();
 c.save();c.globalAlpha=alpha;
 const proxy=new Proxy(c,{get(target,k){if(k==="globalAlpha")return alpha>0?target.globalAlpha/alpha:0;const v=Reflect.get(target,k,target);if(typeof v!=="function")return v;if(!methods.has(k))methods.set(k,v.bind(target));return methods.get(k);},set(target,k,v){return Reflect.set(target,k,k==="globalAlpha"?clamp(v)*alpha:v,target);}});
 try{draw(proxy);}finally{c.restore();}
}
export function drawThemeLayers(c,l,draw,opaque=false){
 if(l.from===l.to||l.mix>=1){draw(c,l.to);return;}
 if(l.mix<=0){draw(c,l.from);return;}
 withThemeOpacity(c,opaque?1:1-l.mix,x=>draw(x,l.from));
 withThemeOpacity(c,l.mix,x=>draw(x,l.to));
}

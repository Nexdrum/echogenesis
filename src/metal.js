// Metal visual pack: basalt, bone, ash and red-hot living chitin.
// Rendering only; never changes entity size, hitboxes, weapons or simulation state.
import { jazzHue } from "./jazz.js";
import { altHue } from "./alternative.js";
import { indHue } from "./industrial.js";
const palette=[
 ["#432029","#241418","#090608","#f9a36d","#ffd08e"],
 ["#3a202b","#1c1018","#080609","#ca9fa7","#e2b29a"],
 ["#44261c","#22140f","#090604","#edaa6c","#ffc481"],
 ["#42131a","#21090e","#080305","#ef735d","#ff9d68"],
 ["#403b32","#23211e","#090909","#c8bca1","#e4d1a6"],
 ["#68230f","#2a1008","#0b0403","#ff9c48","#ffcd68"],
 ["#373c44","#1d2027","#08090d","#c0c4d0","#f0d6b9"],
 ["#4c101b","#20080e","#070205","#f17a79","#ffad72"]
];
export const METAL_ART=palette.map(([top,mid,bottom,mote,gate])=>({sky:[top,mid,bottom],mote,gate}));
export const METAL_LAB_ART={sky:["#35252a","#190e12","#080506"],mote:"#df9b75",gate:"#edb174"};
export function metalHue(h){h=((h%360)+360)%360;return h<60?12+h*.48:h<140?28+(h-60)*.15:h<220?205+(h-140)*.18:h<290?335+(h-220)*.22:350+(h-290)*.25;}
import { primHue } from "./primordial.js";
import { neoHue } from "./neoclassical.js";
import { specHue } from "./spectral.js";
import { chipHue } from "./chiptune.js";
import { dubHue } from "./dub.js";
import { funkHue } from "./funk.js";
import { flamencoHue } from "./flamenco.js";
export const themedHue=(h,theme)=>theme==="metal"?metalHue(h):theme==="jazz"?jazzHue(h):theme==="alternative"?altHue(h):theme==="industrial"?indHue(h):theme==="primordial"?primHue(h):theme==="neoclassical"?neoHue(h):theme==="spectral"?specHue(h):theme==="chiptune"?chipHue(h):theme==="dub"?dubHue(h):theme==="funk"?funkHue(h):theme==="flamenco"?flamencoHue(h):h;
const habitats=[
 ["slag","fang","thorn"],["rib","fang","slag"],["thorn","rib","fang"],["fang","slag","rib"],
 ["rib","slag","fang"],["vent","fang","slag"],["fang","slag","rib"],["rib","thorn","fang"]
];
const hues=[15,350,26,352,38,18,215,345];
export function metalHabitat(kind,seed,zone=0){const i=Math.floor(Math.abs(seed)*137)%3;return {kind:kind==="vent"?"vent":habitats[zone%8][i],hue:hues[zone%8]};}
export function drawMetalProp(c,kind,col,wave){
 const poly=(pts,fill,stroke)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.stroke();};
 if(kind==="fang"||kind==="slag"){
  for(let j=0;j<3;j++){const x=(j-1)*.42,h=(kind==="fang"?1.35:.65)*(.65+.34*Math.cos(j*2+wave)),w=.28+(.07*j);poly([[x-w,.26],[x-w*.55,-h*.55],[x+.13,-h],[x+w,-h*.25],[x+w*.75,.25]],col(17,.78),col(54,.54));poly([[x+.13,-h],[x+w,-h*.25],[x+w*.75,.25],[x,.04]],col(31,.75),col(65,.24));}
 }else if(kind==="rib"){
  for(let j=0;j<4;j++){const x=(j-1.5)*.22;poly([[x-.15,.38],[x-.38,-.36],[x-.06,-1.15],[x+.29,-.68],[x+.02,-.32],[x+.12,.36]],col(34,.47),col(68,.36));}
 }else{
  for(let j=-2;j<=2;j++){const x=j*.19;poly([[x-.11,.28],[x-.22,-.38],[x+j*.12,-1.25+.13*Math.abs(j)],[x+.11,-.32],[x+.12,.28]],col(21,.62),col(57,.46));}
 }
 c.beginPath();c.moveTo(-.53,.21);c.lineTo(-.16,-.02);c.lineTo(.03,.16);c.lineTo(.45,-.13);c.strokeStyle=col(72,.26);c.lineWidth=.026;c.stroke();
}
// Local body shell details: keep original anatomical organs visible through gaps.
export function drawMetalCarapace(c,p,t,beat=0){
 const r=Math.max(1,p.r||12),player=p.kind==="player",boss=!!p.boss,n=boss?6:player?4:3;
 const hue=player?metalHue(p.visual?.hue??35):metalHue((p.hue??.4)*360),angle=player?(p.bodyRig?.angle??p.face??0):(p.face??0);
 c.save();c.translate(p.x,p.y);c.rotate(angle);c.scale(r,r);c.lineJoin="miter";c.lineCap="round";
 const hp=p.iframes>0?.65:1;
 for(const side of [-1,1])for(let i=0;i<n;i++){
  const x=.62-i*1.2/Math.max(1,n-1),y=side*(.30+.21*Math.sin((i+1)*Math.PI/(n+1))),s=boss?.23:.17;
  c.beginPath();c.moveTo(x+s,y*.62);c.lineTo(x+s*.45,y+side*s*.72);c.lineTo(x-s*.9,y+side*s*.82);c.lineTo(x-s*.45,y*.65);c.closePath();
  c.fillStyle="hsla("+hue+" 24% 18% / "+.57*hp+")";c.fill();c.strokeStyle="hsla("+hue+" 42% 72% / "+.52*hp+")";c.lineWidth=.022;c.stroke();
  c.beginPath();c.moveTo(x+s*.45,y+side*s*.72);c.lineTo(x-s*.55,y+side*(s*(boss?1.75:1.28)));c.lineTo(x-s*.9,y+side*s*.82);c.closePath();c.fillStyle="hsla("+hue+" 36% 47% / "+.57*hp+")";c.fill();c.stroke();
  c.beginPath();c.moveTo(x+s*.05,y*.80);c.lineTo(x-s*.40,y+side*s*.35);c.strokeStyle="hsla("+hue+" 90% 66% / "+(.30+beat*.45)*hp+")";c.lineWidth=.022;c.stroke();
 }
 c.restore();
}

// Stage 1: visual depth only. No navigation, collision or combat changes.
import {drawHabitat} from "./biology.js";
import {themedHue} from "./metal.js";
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const hues=[156,195,293,330,171,20,202,322],hash=(n)=>{const v=Math.sin(n*127.1+19.7)*43758.5453;return v-Math.floor(v);};
const validModes=["surface","open","seabed","labyrinth"];
export function environmentMode(zone,labyrinth,preview="auto"){return validModes.includes(preview)?preview:labyrinth?"labyrinth":zone>=7?"seabed":"open";}
export function habitatDepth(index,mode){
 if(mode==="seabed"||mode==="labyrinth")return {layer:1,blur:index%3===0?0:3,alpha:index%3===0?.70:.54,scale:1};
 return index%3===0?{layer:1,blur:0,alpha:1,scale:1}:index%3===1?{layer:.72,blur:3,alpha:.64,scale:.84}:{layer:.42,blur:7,alpha:.43,scale:.68};
}
function canvasOf(n){try{if(typeof OffscreenCanvas!=="undefined")return new OffscreenCanvas(n,n);if(typeof document!=="undefined"){const c=document.createElement("canvas");c.width=c.height=n;return c;}}catch{}return null;}
const propCache=new Map(),tileCache=new Map(),glowCache=new Map();
function cached(map,key,max,create){if(map.has(key))return map.get(key);const v=create();if(!v)return null;if(map.size>=max)map.delete(map.keys().next().value);map.set(key,v);return v;}
function propSprite(p,theme,zone,blur){
 const hue=Math.round(p.hue/30)*30,seed=Math.floor((p.seed||0)*.5),key=[theme,zone,p.kind,hue,seed,blur].join(":");
 return cached(propCache,key,120,()=>{
  const a=canvasOf(160),b=canvasOf(160),c=a?.getContext("2d"),d=b?.getContext("2d");if(!c||!d)return null;
  drawHabitat(c,[{...p,x:80,y:80,s:33,angle:0,layer:1,hue,seed:seed*2}],.8,{x:80,y:80},160,160,0,theme,zone);
  d.filter="blur("+blur+"px)";d.drawImage(a,0,0);d.filter="none";return b;
 });
}
export function drawDepthHabitat(c,props,t,cam,w,h,beat,theme,zone,mode){
 // Three layers, deepest first. Cached silhouettes retain theme anatomy.
 for(const level of [2,1,0])for(let i=level;i<props.length;i+=3){
  const p=props[i],d=habitatDepth(i,mode),x=cam.x+(p.x-cam.x)*d.layer,y=cam.y+(p.y-cam.y)*d.layer,s=p.s*d.scale;
  if(Math.abs(x-cam.x)>w*.5+s*3||Math.abs(y-cam.y)>h*.5+s*3)continue;
  c.save();c.globalAlpha=d.alpha;
  const img=d.blur?propSprite(p,theme,zone,d.blur):null;
  if(img){const size=s*160/33*(1+beat*.045);c.translate(x,y);c.rotate(p.angle+.035*Math.sin(t*.8+p.seed));c.drawImage(img,-size*.5,-size*.5,size,size);}
  else drawHabitat(c,[{...p,layer:d.layer,s}],t,cam,w,h,beat,theme,zone);
  c.restore();
 }
}
function groundHue(mode,zone,theme){return themedHue(mode==="surface"?88:mode==="labyrinth"?172: hues[zone]??322,theme);}
function groundTile(mode,zone,theme){
 const hue=groundHue(mode,zone,theme),key=[mode,zone,theme].join(":");
 return cached(tileCache,key,16,()=>{
  const tile=canvasOf(320),c=tile?.getContext("2d");if(!c)return null;
  const size=320,light=mode==="surface"?27:mode==="labyrinth"?10:19,sat=mode==="surface"?25:20;
  c.fillStyle="hsl("+hue+" "+sat+"% "+light+"%)";c.fillRect(0,0,size,size);
  // Wrapped marks keep the sediment tile continuous at every edge.
  for(let i=0;i<170;i++){
   const x=hash(i*7+3)*size,y=hash(i*7+4)*size,r=1+hash(i*7+5)*9,angle=hash(i*7+6)*TAU;
   const l=light+(hash(i*7+9)-.5)*20;
   c.fillStyle="hsla("+hue+" "+sat+"% "+l+"% / .48)";
   for(const ox of [-size,0,size])for(const oy of [-size,0,size]){
    if(x+ox+r*2<0||x+ox-r*2>size||y+oy+r*2<0||y+oy-r*2>size)continue;
    c.beginPath();c.ellipse(x+ox,y+oy,r*1.7,r*.55,angle,0,TAU);c.fill();
   }
  }
  for(let i=0;i<14;i++){
   const x=hash(i+523)*size,y=hash(i+623)*size,r=10+hash(i+723)*19;
   c.strokeStyle="hsla("+hue+" 23% "+(light+10)+"% / .25)";c.lineWidth=1.5;
   for(const ox of [-size,0,size])for(const oy of [-size,0,size]){c.beginPath();c.moveTo(x+ox-r,y+oy);c.lineTo(x+ox-r*.25,y+oy-r*.3);c.lineTo(x+ox+r*.3,y+oy+r*.15);c.lineTo(x+ox+r,y+oy-r*.16);c.stroke();}
  }
  return tile;
 });
}
export function drawGround(c,cam,w,h,mode,zone,theme){
 const x=cam.x-w*.5,y=cam.y-h*.5,hue=groundHue(mode,zone,theme),tile=groundTile(mode,zone,theme);
 c.save();c.globalCompositeOperation="source-over";c.globalAlpha=1;
 const pattern=tile&&c.createPattern?.(tile,"repeat");
 c.fillStyle=pattern||"hsl("+hue+" 24% "+(mode==="surface"?27:mode==="labyrinth"?10:19)+"%)";c.fillRect(x,y,w,h);
 if(mode!=="surface"){
  const wash=c.createRadialGradient(cam.x,cam.y,Math.min(w,h)*.08,cam.x,cam.y,Math.max(w,h)*.72);
  wash.addColorStop(0,"rgba(0,0,0,0)");wash.addColorStop(1,mode==="labyrinth"?"rgba(0,0,0,.55)":"rgba(0,0,0,.22)");c.fillStyle=wash;c.fillRect(x,y,w,h);
 }c.restore();
}
export function wellStrata(world,cam,zone){
 const R=world*.5,C=R;
 // The lower rim is projected inward and away from the camera, revealing
 // the descending inner face rather than adding a second collision wall.
 return Array.from({length:6},(_,i)=>{const d=(i+1)/6,k=.032+d*.19;return {x:C+(cam.x-C)*k*.36,y:C+(cam.y-C)*k*.36,r:R*(1-k),depth:d,alpha:(1-d*.76)*(.48-zone*.023)};});
}
export function drawWellDepth(c,world,cam,w,h,zone,theme,mode){
 if(mode==="seabed"||mode==="labyrinth")return;
 const R=world*.5,C=R,hue=themedHue(hues[zone]??156,theme);
 if(R-Math.hypot(cam.x-C,cam.y-C)>Math.hypot(w,h)*.5+R*.28)return;
 const rings=wellStrata(world,cam,zone);
 c.save();c.globalCompositeOperation="source-over";
 // Deepest strata first, so nearer ridges occlude them naturally.
 for(let i=rings.length-1;i>=0;i--){
  const q=rings[i];c.globalAlpha=q.alpha;c.strokeStyle="hsl("+hue+" 35% "+(13+23*(1-q.depth))+"%)";c.lineWidth=R*(.032+.012*q.depth);
  c.beginPath();c.arc(q.x,q.y,q.r,0,TAU);c.stroke();
  c.strokeStyle="hsla("+hue+" 45% "+(36+16*(1-q.depth))+"% / .47)";c.lineWidth=2.2*(1-q.depth*.65);c.beginPath();c.arc(q.x,q.y,q.r+R*.014,0,TAU);c.stroke();
 }
 // Long organic ribs lead the eye down into the shaft, at bounded cost.
 const n=Math.max(40,Math.ceil(R/30)),near=rings[0],far=rings[rings.length-1];
 for(let i=0;i<n;i++){const a=i*TAU/n,co=Math.cos(a),si=Math.sin(a),x=C+co*R,y=C+si*R;if(Math.abs(x-cam.x)>w*.5+R*.32||Math.abs(y-cam.y)>h*.5+R*.32)continue;
  c.globalAlpha=.16+.12*hash(i+zone*91);c.strokeStyle="hsl("+hue+" 31% 40%)";c.lineWidth=2+hash(i+4)*4;c.beginPath();c.moveTo(near.x+co*near.r,near.y+si*near.r);c.quadraticCurveTo(C+co*R*.89-si*13,C+si*R*.89+co*13,far.x+co*far.r,far.y+si*far.r);c.stroke();
 }c.restore();
}
function lightSprite(hue){
 const k=Math.round(hue/30)*30;
 return cached(glowCache,k,16,()=>{const a=canvasOf(96),c=a?.getContext("2d");if(!c)return null;const g=c.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,"hsla("+k+" 75% 69% / .27)");g.addColorStop(.30,"hsla("+k+" 72% 49% / .14)");g.addColorStop(1,"hsla("+k+" 70% 35% / 0)");c.fillStyle=g;c.fillRect(0,0,96,96);return a;});
}
export function drawBioluminescence(c,props,cam,w,h,t,beat,theme,zone){
 let count=0;
 for(let i=0;i<props.length&&count<18;i+=2){const p=props[i],r=42+p.s*.9;if(Math.abs(p.x-cam.x)>w*.5+r||Math.abs(p.y-cam.y)>h*.5+r)continue;
  const hue=themedHue(p.hue??hues[zone]??170,theme),img=lightSprite(hue),pulse=.72+.16*Math.sin(t*.9+p.seed)+beat*.12;
  c.save();c.globalCompositeOperation="lighter";c.globalAlpha=pulse;
  if(img)c.drawImage(img,p.x-r,p.y-r,r*2,r*2);
  else{c.fillStyle="hsla("+hue+" 70% 55% / .10)";c.beginPath();c.arc(p.x,p.y,r*.65,0,TAU);c.fill();}
  c.fillStyle="hsla("+hue+" 80% 75% / .72)";c.beginPath();c.arc(p.x,p.y,2.1+beat*1.1,0,TAU);c.fill();c.restore();count++;
 }
}

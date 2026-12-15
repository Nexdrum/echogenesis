// Jazz visual identity: liquid art nouveau, brass, pearl and luminous aquatic noir.
const TAU=Math.PI*2;
const palette=[
 ["#214b48","#142c33","#07131c","#d9c995","#f2d7a0"],
 ["#263d61","#17283f","#090f20","#8fc2d2","#d3c49e"],
 ["#493953","#2b233b","#110d22","#e2b4ac","#f0cb92"],
 ["#26333e","#121b2b","#080b13","#b0a9c9","#e4b37b"],
 ["#285b59","#17383d","#09191f","#c2e5d2","#f3dfad"],
 ["#735130","#402d25","#160e14","#f0c17a","#ffe1a1"],
 ["#3c506d","#212c46","#0b1224","#bfd1e9","#e8d4ae"],
 ["#2b223d","#18182b","#080b15","#e1b68c","#f2cf8c"]
];
export const JAZZ_ART=palette.map(([top,mid,bottom,mote,gate])=>({sky:[top,mid,bottom],mote,gate}));
export const JAZZ_LAB_ART={sky:["#37484a","#1c2732","#090e19"],mote:"#d2c4a2",gate:"#efce91"};
export function jazzHue(h){h=((h%360)+360)%360;return h<70?28+h*.32:h<145?45+(h-70)*.46:h<220?158+(h-145)*.72:h<290?220+(h-220)*.70:292+(h-290)*.78;}
const kinds=[["ribbon","fan","lantern"],["reed","shell","ribbon"],["fan","lantern","shell"],["lantern","reed","ribbon"],["shell","fan","ribbon"],["vent","reed","bell"],["bell","shell","lantern"],["ribbon","bell","fan"]];
const hues=[173,211,288,231,166,38,204,44];
export function jazzHabitat(kind,seed,zone=0){const i=Math.floor(Math.abs(seed)*137)%3;return {kind:kind==="vent"?"vent":kinds[zone%8][i],hue:hues[zone%8]};}
export function drawJazzProp(c,kind,col,wave){
 c.lineCap="round";c.lineJoin="round";
 if(kind==="ribbon"||kind==="reed"){
  for(let j=-2;j<=2;j++){const x=j*.19,y=1.04+.22*Math.cos(j*2),s=.18*wave+j*.09;c.beginPath();c.moveTo(x*.34,.22);c.bezierCurveTo(x-.26,-.22,x+s+.20,-y*.63,x+s,-y);c.bezierCurveTo(x+s-.17,-y*.68,x+.12,-.28,x*.34,.22);c.fillStyle=col(47,.42);c.fill();c.strokeStyle=col(78,.46);c.stroke();c.beginPath();c.moveTo(x*.34,.18);c.quadraticCurveTo(x-.12,-y*.43,x+s,-y*.86);c.strokeStyle=col(82,.22);c.lineWidth=.018;c.stroke();}
 }else if(kind==="fan"||kind==="shell"){
  c.beginPath();c.moveTo(0,.23);c.bezierCurveTo(-1.05,-.18,-.86,-1.08,0,-.96);c.bezierCurveTo(.86,-1.08,1.05,-.18,0,.23);c.fillStyle=col(37,.49);c.fill();c.strokeStyle=col(74,.50);c.stroke();
  for(let j=-4;j<=4;j++){const a=-Math.PI/2+j*.26,x=Math.cos(a)*.80,y=Math.sin(a)*.91;c.beginPath();c.moveTo(0,.17);c.quadraticCurveTo(x*.72,.08,x,y);c.strokeStyle=col(81,.26+.08*Math.cos(j));c.lineWidth=.023;c.stroke();}
  c.beginPath();c.ellipse(0,.03,.17,.12,0,0,TAU);c.fillStyle=col(80,.42);c.fill();
 }else{
  for(let j=0;j<3;j++){const x=(j-1)*.43,y=-.28-.18*Math.cos(j*2+wave);c.beginPath();c.moveTo(x*.3,.30);c.bezierCurveTo(x-.15,.04,x+.10,y+.18,x,y);c.strokeStyle=col(70,.40);c.lineWidth=.035;c.stroke();c.beginPath();c.ellipse(x,y-.24,.21,.31,Math.sin(j)*.2,0,TAU);c.fillStyle=col(50,.36);c.fill();c.strokeStyle=col(83,.44);c.stroke();c.beginPath();c.ellipse(x,y-.24,.10,.17,0,0,TAU);c.fillStyle=col(88,.22+.10*wave);c.fill();c.beginPath();c.ellipse(x,y-.24,.29,.09,.24,0,TAU);c.strokeStyle=col(76,.35);c.stroke();}
 }
}
export function drawJazzOrnament(c,p,t,beat=0){
 const r=Math.max(1,p.r||12),player=p.kind==="player",boss=!!p.boss,angle=player?(p.bodyRig?.angle??p.face??0):(p.face??0),h=jazzHue(player?(p.visual?.hue??175):(p.hue??.4)*360),n=boss?4:3,fade=p.iframes>0?.65:1;
 c.save();c.translate(p.x,p.y);c.rotate(angle);c.scale(r,r);c.lineCap="round";c.lineJoin="round";
 for(const side of [-1,1]){
  const y=side*(.48+.05*Math.sin(t*2.4+(p.wob||0)));c.beginPath();c.moveTo(.34,side*.22);c.bezierCurveTo(.12,y*1.65,-.56,y*1.9,-.78,side*.42);c.bezierCurveTo(-.42,y*1.21,-.05,side*.28,.34,side*.22);c.closePath();
  c.fillStyle="hsla("+h+" 49% 49% / "+.20*fade+")";c.fill();c.strokeStyle="hsla("+h+" 53% 85% / "+.53*fade+")";c.lineWidth=.021;c.stroke();
  for(let i=0;i<n;i++){const x=.27-i*.24;c.beginPath();c.moveTo(x,side*.22);c.quadraticCurveTo(x-.09,side*(.53+.05*i),x-.24,y*1.22);c.strokeStyle="hsla(43 62% 81% / "+(.25+.13*beat)*fade+")";c.lineWidth=.017;c.stroke();}
  for(let i=0;i<3;i++){const x=.37-i*.32;c.beginPath();c.ellipse(x,side*.34,.065,.042,side*.28,0,TAU);c.strokeStyle="hsla(45 69% 83% / "+.49*fade+")";c.stroke();}
 }
 c.beginPath();c.ellipse(-.02,0,.29,.21,0,0,TAU);c.strokeStyle="hsla("+h+" 56% 87% / "+(.29+.27*beat)*fade+")";c.lineWidth=.020;c.stroke();
 c.restore();
}

// Alternative: dreamlike moss, dusk violet and organic asymmetry.
const TAU=Math.PI*2;
const colors=[["#464b3c","#283832","#0e171a","#c4cba2","#e1b79f"],["#45435e","#292b43","#111323","#c0a9d4","#d3bacf"],["#5c3e5b","#38263e","#160e21","#dfacd0","#edc2bc"],["#34384f","#202331","#0c101c","#a3adc8","#ccbbda"],["#425b49","#273c37","#101e20","#a5d0af","#d6dcae"],["#725043","#45313a","#1b121d","#e5b18b","#f1d0ad"],["#555674","#343a55","#131929","#b9c3e5","#d2bbd9"],["#412e4c","#271c36","#0d0b19","#d4a6ce","#e1a7ac"]];
export const ALT_ART=colors.map(([top,mid,bottom,mote,gate])=>({sky:[top,mid,bottom],mote,gate}));
export const ALT_LAB_ART={sky:["#3d344b","#252538","#10131e"],mote:"#c6b3d8",gate:"#d8c0b3"};
export function altHue(h){h=((h%360)+360)%360;return h<70?19+h*.45:h<145?76+(h-70)*.60:h<220?151+(h-145)*.83:h<290?233+(h-220)*.65:292+(h-290)*.77;}
const kinds=[["fern","mushroom","root"],["veil","mushroom","fern"],["bloom","veil","root"],["root","veil","mushroom"],["fern","root","bloom"],["vent","mushroom","root"],["veil","bloom","fern"],["root","bloom","veil"]];
const hues=[103,257,315,239,142,29,219,286];
export function altHabitat(kind,seed,zone=0){return {kind:kind==="vent"?"vent":kinds[zone%8][Math.floor(Math.abs(seed)*137)%3],hue:hues[zone%8]};}
export function drawAltProp(c,kind,col,wave){
 c.lineCap="round";c.lineJoin="round";
 if(kind==="fern"||kind==="root"){
  for(let j=-1;j<=1;j++){const x=j*.24,h=.92+.22*Math.cos(j*2),s=wave*.10+j*.22;c.beginPath();c.moveTo(x*.2,.28);c.bezierCurveTo(x-.18,-.12,x+s+.10,-h*.72,x+s,-h);c.strokeStyle=col(58,.46);c.lineWidth=.05;c.stroke();
   for(let k=1;k<=4;k++){const u=k/5,xx=x*u+s*u*u,yy=.25-h*u;for(const side of [-1,1]){const w=(.24-.032*k)*(side===1?1:.73);c.beginPath();c.moveTo(xx,yy);c.quadraticCurveTo(xx+side*w,yy-.24,xx+side*w*1.6,yy-.11);c.quadraticCurveTo(xx+side*w*.75,yy+.06,xx,yy);c.fillStyle=col(42,.36);c.fill();c.strokeStyle=col(73,.27);c.lineWidth=.018;c.stroke();}}
  }
 }else if(kind==="mushroom"||kind==="bloom"){
  for(let j=0;j<3;j++){const x=(j-1)*.42,y=-.55-.18*Math.cos(j*2.2);c.beginPath();c.moveTo(x*.35,.24);c.quadraticCurveTo(x-.12,y*.4,x,y);c.strokeStyle=col(66,.36);c.lineWidth=.07;c.stroke();c.beginPath();c.moveTo(x-.36,y);c.bezierCurveTo(x-.36,y-.50,x+.37,y-.53,x+.38,y+.03);c.quadraticCurveTo(x+.07,y+.13,x-.36,y);c.fillStyle=col(46,.48);c.fill();c.strokeStyle=col(78,.44);c.lineWidth=.026;c.stroke();
   for(let k=-2;k<=2;k++){c.beginPath();c.moveTo(x,y+.04);c.lineTo(x+k*.13,y+.01);c.strokeStyle=col(82,.23);c.stroke();}c.beginPath();c.arc(x-.08,y-.16,.035,0,TAU);c.fillStyle=col(90,.6);c.fill();}
 }else{
  for(let j=0;j<3;j++){const x=(j-1)*.31,h=.9+j*.13,s=.24*Math.sin(wave+j);c.beginPath();c.moveTo(x*.3,.2);c.bezierCurveTo(x-.3,-.15,x+s+.38,-h*.60,x+s,-h);c.bezierCurveTo(x+s-.35,-h*.61,x+.22,-.15,x*.3,.2);c.fillStyle=col(42,.24);c.fill();c.strokeStyle=col(80,.34);c.lineWidth=.023;c.stroke();}
 }
}
export function drawAltOrnament(c,p,t,beat=0){
 const r=Math.max(1,p.r||12),player=p.kind==="player",boss=!!p.boss,angle=player?(p.bodyRig?.angle??p.face??0):(p.face??0),h=altHue(player?(p.visual?.hue??280):(p.hue??.4)*360),seed=p.wob||0,fade=p.iframes>0?.65:1;
 c.save();c.translate(p.x,p.y);c.rotate(angle);c.scale(r,r);c.lineJoin="round";
 for(const side of [-1,1])for(let j=0;j<(boss?4:side===1?3:2);j++){const x=.42-j*.26,span=.48+.15*Math.sin(seed+j*1.7+side)+.045*Math.sin(t*2+seed+j);c.beginPath();c.moveTo(x+.12,side*.16);c.bezierCurveTo(x+.04,side*.52,x-.22,side*(span+.38),x-.37,side*span);c.bezierCurveTo(x-.13,side*(span-.04),x-.13,side*.28,x+.12,side*.16);c.fillStyle="hsla("+h+" 43% 58% / "+.18*fade+")";c.fill();c.strokeStyle="hsla("+h+" 55% 82% / "+.43*fade+")";c.lineWidth=.021;c.stroke();c.beginPath();c.moveTo(x+.04,side*.21);c.quadraticCurveTo(x-.03,side*.49,x-.34,side*span);c.strokeStyle="hsla("+((h+40)%360)+" 53% 79% / "+(.25+.22*beat)*fade+")";c.stroke();}
 for(let j=0;j<5;j++){const x=.33-j*.15,y=.06*Math.sin(j*1.6+seed);c.beginPath();c.ellipse(x,y,.035+.018*Math.sin(j),.055,0,0,TAU);c.fillStyle="hsla("+((h+50)%360)+" 64% 83% / "+(.34+.18*beat)*fade+")";c.fill();}
 c.restore();
}

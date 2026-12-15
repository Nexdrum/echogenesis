// Industrial visual pack: living machinery, oxidized steel, warning lights and conduits.
const TAU=Math.PI*2;
const colors=[["#45483c","#292e28","#0e1212","#c8ba76","#f0c36b"],["#35474e","#202d32","#0b1014","#9fbcc4","#c4d6d8"],["#504034","#2e2724","#100d0d","#c7a17f","#ffc36a"],["#393d3c","#202526","#080d0e","#a8c3ac","#d0dca0"],["#485344","#28392d","#101914","#b9d18a","#d6e0a2"],["#5d4126","#35261b","#130d09","#e3a64c","#ffd078"],["#46515c","#28313c","#0c121c","#bbd1e0","#dbd9ba"],["#4b393b","#282124","#0c090c","#e3a387","#ffc46c"]];
export const IND_ART=colors.map(([top,mid,bottom,mote,gate])=>({sky:[top,mid,bottom],mote,gate}));
export const IND_LAB_ART={sky:["#454640","#292d2c","#0b1011"],mote:"#c4c8a9",gate:"#e8b85b"};
export function indHue(h){h=((h%360)+360)%360;return h<65?22+h*.42:h<145?66+(h-65)*.54:h<220?170+(h-145)*.54:h<290?216+(h-220)*.6:340+(h-290)*.25;}
const kinds=[["conduit","coil","plate"],["pipe","coil","relay"],["plate","pipe","conduit"],["relay","coil","plate"],["conduit","relay","pipe"],["vent","pipe","plate"],["coil","relay","conduit"],["plate","relay","pipe"]];
const hues=[45,196,27,154,91,33,212,12];
export function indHabitat(kind,seed,zone=0){return {kind:kind==="vent"?"vent":kinds[zone%8][Math.floor(Math.abs(seed)*137)%3],hue:hues[zone%8]};}
export function drawIndProp(c,kind,col,wave){
 c.lineJoin="bevel";c.lineCap="square";
 const line=(pts,w,l,a)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineWidth=w;c.strokeStyle=col(l,a);c.stroke();};
 const box=(x,y,w,h,l,a)=>{c.fillStyle=col(l,a);c.fillRect(x,y,w,h);c.strokeStyle=col(77,.34);c.lineWidth=.025;c.strokeRect(x,y,w,h);};
 if(kind==="conduit"||kind==="pipe"){
  for(let j=0;j<3;j++){const x=(j-1)*.38,h=.8+j*.17,pts=[[x*.55,.28],[x,-.05],[x,-h*.55],[x+.25,-h*.82],[x+.25,-h]];line(pts,.19,20,.72);line(pts,.12,52,.48);line(pts,.026,88,.39);for(let k=0;k<3;k++){const y=-k*h*.18;box(x-.13,y,.26,.07,45,.58);}c.beginPath();c.ellipse(x+.25,-h,.11,.06,0,0,TAU);c.fillStyle=col(83,.55);c.fill();}
 }else if(kind==="coil"||kind==="relay"){
  box(-.48,-.79,.96,1.05,22,.64);box(-.34,-.66,.68,.80,35,.40);
  for(let j=0;j<6;j++){const y=-.58+j*.115;line([[-.34,y],[.34,y]],.055,67,.47);box(-.12,y-.026,.24,.052,83,.26+.14*wave);}
  for(const side of [-1,1]){box(side*.51-.08,-.44,.16,.49,46,.55);line([[side*.51,-.40],[side*.68,-.55],[side*.68,-.87]],.07,71,.42);}
 }else{
  for(let j=0;j<3;j++){const x=(j-1)*.34,y=-.39-.20*Math.cos(j*2);c.beginPath();c.moveTo(x-.25,.26);c.lineTo(x-.31,y);c.lineTo(x-.12,y-.28);c.lineTo(x+.23,y-.22);c.lineTo(x+.28,.26);c.closePath();c.fillStyle=col(33,.61);c.fill();c.strokeStyle=col(74,.46);c.lineWidth=.028;c.stroke();for(let k=0;k<3;k++)line([[x-.12,y+k*.12],[x+.14,y+k*.12]],.035,78,.34);box(x-.05,y-.19,.10,.07,86,.46+.18*wave);}
 }
}
// Visual attachments are cosmetic and do not change collision geometry.
export function drawIndOrnament(c,p,t,beat=0){
 const r=Math.max(1,p.r||12),player=p.kind==="player",boss=!!p.boss,angle=player?(p.bodyRig?.angle??p.face??0):(p.face??0),h=indHue(player?(p.visual?.hue??45):(p.hue??.4)*360),fade=p.iframes>0?.65:1;
 c.save();c.translate(p.x,p.y);c.rotate(angle);c.scale(r,r);c.lineJoin="bevel";c.lineCap="square";
 for(const side of [-1,1])for(let j=0;j<(boss?5:3);j++){
  const x=.44-j*(boss?.22:.32),y=side*(.35+.09*Math.sin(j*1.9)),w=boss?.19:.16;
  c.beginPath();c.moveTo(x+w,y-side*.12);c.lineTo(x+w*.82,y+side*.16);c.lineTo(x-w*.65,y+side*.23);c.lineTo(x-w,y-side*.06);c.closePath();c.fillStyle="hsla("+h+" 16% 24% / "+.64*fade+")";c.fill();c.strokeStyle="hsla("+h+" 24% 75% / "+.57*fade+")";c.lineWidth=.023;c.stroke();
  c.beginPath();c.moveTo(x+w*.45,y+side*.10);c.lineTo(x-w*.43,y+side*.12);c.strokeStyle="hsla(40 93% 65% / "+(.35+beat*.37)*fade+")";c.lineWidth=.032;c.stroke();
  c.beginPath();c.ellipse(x,y-side*.075,.034,.034,0,0,TAU);c.fillStyle="hsla("+h+" 22% 76% / "+.64*fade+")";c.fill();
 }
 c.beginPath();c.moveTo(.48,0);c.lineTo(.17,-.13);c.lineTo(-.40,-.13);c.lineTo(-.54,0);c.lineTo(-.40,.13);c.lineTo(.17,.13);c.closePath();c.strokeStyle="hsla("+h+" 24% 75% / "+.42*fade+")";c.lineWidth=.024;c.stroke();
 for(let j=0;j<5;j++){c.fillStyle="hsla(43 88% 65% / "+(.26+.35*beat)*fade+")";c.fillRect(.27-j*.13,-.037,.067,.074);}
 c.restore();
}

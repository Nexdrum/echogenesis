// Cosmetic chamber identity: filigree, radial rosettes and gold-veined tissue.
const TAU=Math.PI*2;
const palettes=[['#4b3b65','#302442','#100d1c','#e9d7ae','#e7c577'],['#42345e','#241d3a','#0d0a19','#c8b6e5','#e4c27b'],['#34445e','#1d2a3d','#0c121d','#c6dbea','#e7d9ac'],['#39254f','#23172f','#0c0814','#b9a6df','#d5b16f'],['#53436e','#32264b','#120e23','#efdcf4','#f0d999'],['#593849','#342239','#150d17','#edb8a5','#f0bd75'],['#465172','#26334e','#0f1526','#d9e8f0','#e7d29c'],['#51304c','#29172f','#100816','#e3b4d7','#efc87e']];
export const NEO_ART=palettes.map(([a,b,c,mote,gate])=>({sky:[a,b,c],mote,gate}));
export const NEO_LAB_ART={sky:['#403254','#241a35','#0e0a19'],mote:'#d9c5e9',gate:'#e9ca80'};
export function neoHue(h){h=((h%360)+360)%360;return h<100?35+h*.25:h<220?238+(h-100)*.33:278+(h-220)*.43;}
export function neoHabitat(kind,seed,zone=0){return {kind:kind==='vent'?'vent':['filigree','rosette','spire'][Math.floor(Math.abs(seed)*137)%3],hue:[266,283,220,291,254,325,232,315][zone%8]};}
export function drawNeoProp(c,kind,col,wave){
 c.lineCap='round';c.lineJoin='round';
 if(kind==='filigree'){for(const side of [-1,1])for(let j=0;j<3;j++){const x=side*(.14+j*.12),y=-.24-j*.19;c.beginPath();c.moveTo(0,.25);c.bezierCurveTo(x*.8,y+.25,x*2,y+.13,x*1.7,y-.22);c.bezierCurveTo(x*1.4,y-.39,x*.5,y-.21,x*.9,y-.09);c.strokeStyle=col(72,.65);c.lineWidth=.045;c.stroke();}}
 else if(kind==='rosette'){for(let j=0;j<8;j++){const a=j*TAU/8;c.save();c.translate(0,-.45);c.rotate(a);c.beginPath();c.ellipse(.25,0,.26,.11+wave*.015,0,0,TAU);c.fillStyle=col(54,.28);c.fill();c.strokeStyle=col(83,.52);c.lineWidth=.028;c.stroke();c.restore();}c.beginPath();c.ellipse(0,-.45,.12,.12,0,0,TAU);c.fillStyle=col(90,.45+wave*.15);c.fill();}
 else{for(let j=0;j<3;j++){const x=(j-1)*.29,h=.75+(1-Math.abs(j-1))*.28;c.beginPath();c.moveTo(x-.12,.24);c.lineTo(x-.11,-h+.19);c.quadraticCurveTo(x,-h-.08,x+.11,-h+.19);c.lineTo(x+.12,.24);c.closePath();c.fillStyle=col(40,.54);c.fill();c.strokeStyle=col(82,.58);c.lineWidth=.025;c.stroke();c.beginPath();c.moveTo(x,-h+.22);c.lineTo(x,.17);c.strokeStyle=col(89,.27+wave*.18);c.stroke();}}
}
export function drawNeoOrnament(c,p,t,beat=0){const r=Math.max(1,p.r||12),player=p.kind==='player',angle=player?(p.bodyRig?.angle??p.face??0):(p.face??0),alpha=p.iframes>0?.65:1;
 c.save();c.translate(p.x,p.y);c.rotate(angle);c.scale(r,r);c.lineCap='round';
 for(const side of [-1,1])for(let j=0;j<(p.boss?5:3);j++){const x=.40-j*.25,y=side*(.28+.07*Math.sin(j*2));c.beginPath();c.moveTo(x+.10,y-side*.08);c.bezierCurveTo(x+.24,y+side*.15,x-.20,y+side*.22,x-.15,y-side*.02);c.strokeStyle=`rgba(231,199,126,${(.40+beat*.17)*alpha})`;c.lineWidth=.027;c.stroke();c.beginPath();c.ellipse(x,y,.042,.042,0,0,TAU);c.fillStyle=`rgba(240,221,182,${(.30+.26*beat)*alpha})`;c.fill();}c.restore();}

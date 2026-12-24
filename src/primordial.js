// Cosmetic-only grown bone and membrane visual identity.
const TAU=Math.PI*2;
const palettes=[['#55583d','#282e22','#0d1410','#dfd3a1','#dfb96b'],['#54523c','#302a1d','#14110b','#d7c59a','#bd9b5c'],['#3f5638','#223b29','#0b1810','#c4d7a0','#d5b870'],['#393b2c','#20271c','#080d09','#c6c1a3','#d7ae77'],['#526044','#2e3e29','#101a0d','#d1dda2','#dfc483'],['#61462c','#34281a','#180d09','#e7be85','#f3a852'],['#536251','#2b3b31','#0b1613','#e3e0bb','#d5ddac'],['#523b31','#30221a','#110a08','#eed2a5','#f3ab67']];
export const PRIM_ART=palettes.map(([a,b,c,mote,gate])=>({sky:[a,b,c],mote,gate}));
export const PRIM_LAB_ART={sky:['#454638','#22281d','#0b100a'],mote:'#dbd4ae',gate:'#e7b875'};
export function primHue(h){h=((h%360)+360)%360;return h<180?32+h*.38:101-(h-180)*.29;}
export function primHabitat(kind,seed,zone=0){return {kind:kind==='vent'?'vent':['rib','sac','lithic'][Math.floor(Math.abs(seed)*137)%3],hue:[82,47,106,65,93,33,79,30][zone%8]};}
export function drawPrimProp(c,kind,col,wave){
 c.lineCap='round';c.lineJoin='round';
 if(kind==='rib'){for(const side of [-1,1])for(let j=0;j<3;j++){const x=side*(.19+j*.15);c.beginPath();c.moveTo(x,.24);c.bezierCurveTo(x*1.8,-.12,x*1.8,-.67,x*.6,-.94+j*.14);c.strokeStyle=col(58,.63);c.lineWidth=.10;c.stroke();c.strokeStyle=col(90,.40);c.lineWidth=.025;c.stroke();}}
 else if(kind==='sac'){for(let j=0;j<3;j++){const x=(j-1)*.35,y=-.44-.15*Math.cos(j*2);c.beginPath();c.ellipse(x,y,.23+wave*.035,.47,j*.23,0,TAU);c.fillStyle=col(44,.38);c.fill();c.strokeStyle=col(80,.56);c.lineWidth=.027;c.stroke();c.beginPath();c.ellipse(x,y,.095,.27,0,0,TAU);c.fillStyle=col(85,.15+wave*.18);c.fill();}}
 else{for(let j=0;j<3;j++){const x=(j-1)*.35,y=-.55+.16*j;c.beginPath();c.ellipse(x,y,.17,.40,-.22+j*.2,0,TAU);c.fillStyle=col(51,.68);c.fill();c.strokeStyle=col(88,.53);c.lineWidth=.026;c.stroke();for(let k=0;k<3;k++){c.beginPath();c.ellipse(x,y,.12-k*.027,.28-k*.057,-.22+j*.2,0,TAU);c.strokeStyle=col(78,.20+wave*.11);c.stroke();}}}
}
export function drawPrimOrnament(c,p,t,beat=0){const r=Math.max(1,p.r||12),player=p.kind==='player',angle=player?(p.bodyRig?.angle??p.face??0):(p.face??0),alpha=p.iframes>0?.65:1;
 c.save();c.translate(p.x,p.y);c.rotate(angle);c.scale(r,r);c.lineCap='round';
 for(const side of [-1,1])for(let j=0;j<(p.boss?5:3);j++){const x=.36-j*.24,y=side*(.28+.065*Math.sin(j*2));c.beginPath();c.moveTo(x+.11,y-side*.08);c.quadraticCurveTo(x+.10,y+side*.15,x-.14,y+side*.16);c.strokeStyle=`rgba(222,211,162,${(.36+beat*.16)*alpha})`;c.lineWidth=.041;c.stroke();c.beginPath();c.ellipse(x-.025,y,.06,.045,side*.35,0,TAU);c.fillStyle=`rgba(202,159,85,${(.24+.25*beat)*alpha})`;c.fill();}c.restore();}

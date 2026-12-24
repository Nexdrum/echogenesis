// Crystalline translucent habitats and wave-interference ornaments; cosmetic only.
const TAU=Math.PI*2;
const palettes=[['#23355a','#17203e','#090d20','#a5e6ee','#e4baf8'],['#302c62','#1b1940','#090b20','#b8b9fa','#8de9f5'],['#255366','#173244','#08131f','#98f5ee','#d6baff'],['#412750','#271737','#10091b','#e4a2ed','#9fe8ff'],['#34446e','#202b51','#0a1025','#b6d9ff','#f6b4ed'],['#61335e','#38213f','#140b20','#f5a8de','#a8eafa'],['#286274','#18374d','#081522','#c5fbff','#eabfff'],['#49276b','#28163f','#0d081c','#f0b2ff','#b2f5ff']];
export const SPEC_ART=palettes.map(([a,b,c,mote,gate])=>({sky:[a,b,c],mote,gate}));
export const SPEC_LAB_ART={sky:['#33365e','#1d2240','#090d20'],mote:'#b7edff',gate:'#e4a6fa'};
export function specHue(h){h=((h%360)+360)%360;return h<120?175+h*.40:h<240?240+(h-120)*.45:290+(h-240)*.45;}
export function specHabitat(kind,seed,zone=0){return {kind:kind==='vent'?'vent':['prism','cymatic','glassfan'][Math.floor(Math.abs(seed)*137)%3],hue:[192,265,184,303,222,315,188,278][zone%8]};}
export function drawSpecProp(c,kind,col,wave){
 c.lineJoin='round';c.lineCap='round';
 if(kind==='prism'){for(let j=0;j<3;j++){const x=(j-1)*.29,h=.68+(1-Math.abs(j-1))*.40;c.beginPath();c.moveTo(x-.16,.22);c.lineTo(x-.15,-h*.66);c.lineTo(x,-h);c.lineTo(x+.16,-h*.64);c.lineTo(x+.16,.22);c.closePath();c.fillStyle=col(56,.25);c.fill();c.strokeStyle=col(84,.57);c.lineWidth=.027;c.stroke();c.beginPath();c.moveTo(x,-h);c.lineTo(x+.025,.17);c.strokeStyle=col(95,.25+wave*.25);c.stroke();}}
 else if(kind==='cymatic'){for(let j=0;j<4;j++){c.beginPath();for(let k=0;k<=64;k++){const a=k*TAU/64,r=(.12+j*.11)*(1+.20*Math.cos(a*(j+3)+wave*.7)),x=Math.cos(a)*r,y=-.39+Math.sin(a)*r;k?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.strokeStyle=col(80+j*3,.36+wave*.15);c.lineWidth=.023;c.stroke();}}
 else{for(let j=0;j<5;j++){const x=(j-2)*.19,y=-.85+Math.abs(j-2)*.17;c.beginPath();c.moveTo(0,.20);c.quadraticCurveTo(x*.7,-.24,x,y);c.quadraticCurveTo(x+.13,y-.06,x+.19,y+.10);c.quadraticCurveTo(x*.9,-.20,0,.20);c.fillStyle=col(62,.17);c.fill();c.strokeStyle=col(87,.44);c.lineWidth=.023;c.stroke();}}
}
export function drawSpecOrnament(c,p,t,beat=0){const r=Math.max(1,p.r||12),angle=p.kind==='player'?(p.bodyRig?.angle??p.face??0):(p.face??0),alpha=p.iframes>0?.65:1;c.save();c.translate(p.x,p.y);c.rotate(angle);c.scale(r,r);
 for(const side of [-1,1])for(let j=0;j<(p.boss?5:3);j++){const x=.38-j*.24,y=side*(.30+.06*Math.sin(j*2));for(let k=0;k<2;k++){c.beginPath();c.ellipse(x+k*.025,y,.15+k*.045,.085+k*.025,side*.55,0,TAU);c.strokeStyle=k?`rgba(230,145,255,${(.23+beat*.20)*alpha})`:`rgba(138,235,255,${(.36+beat*.20)*alpha})`;c.lineWidth=.018;c.stroke();}}c.restore();}

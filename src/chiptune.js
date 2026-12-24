// Pixel-organic ornaments; visual-only, no collision geometry changes.
const palettes=[['#302260','#1a163c','#100c25','#b1a9ff','#62f9ba'],['#28346d','#192443','#0c1127','#77e4fc','#ff72cd'],['#4f2867','#2e194b','#130c29','#ff99dc','#80f6ce'],['#372356','#221630','#100b20','#9b9aff','#ff8abe'],['#315663','#203743','#0b1828','#9afce0','#f8e65b'],['#66304f','#3c1c36','#190d25','#ff9ba3','#f8e65b'],['#354e7d','#21345c','#11152d','#92d9ff','#e59bff'],['#582c75','#311b4b','#140b28','#ff87d9','#76fbc3']];
export const CHIP_ART=palettes.map(([a,b,c,mote,gate])=>({sky:[a,b,c],mote,gate}));
export const CHIP_LAB_ART={sky:['#34346d','#1b2146','#0c1028'],mote:'#98eaff',gate:'#ff7bd1'};
export function chipHue(h){h=((h%360)+360)%360;return h<90?46+h*.45:h<180?125+(h-90)*.55:h<270?190+(h-180)*.75:295+(h-270)*.5;}
export function chipHabitat(kind,seed,zone=0){return {kind:kind==='vent'?'vent':['pixelreef','bitfrond','pulsecell'][Math.floor(Math.abs(seed)*137)%3],hue:[255,197,310,265,153,345,210,298][zone%8]};}
export function drawChipProp(c,kind,col,wave){
 c.lineJoin='miter';c.lineCap='square';
 const cell=(x,y,w,h,l,a)=>{c.fillStyle=col(l,a);c.fillRect(x,y,w,h);c.strokeStyle=col(85,.45);c.lineWidth=.02;c.strokeRect(x,y,w,h);};
 if(kind==='pixelreef'){for(let j=0;j<5;j++){let n=2+(2-Math.abs(j-2));for(let k=0;k<n;k++)cell((j-2)*.19,-.19*k,.16,.16,48+k*8,.37);}}
 else if(kind==='bitfrond'){for(let side of [-1,1])for(let k=0;k<5;k++){const x=side*(k*.095),y=-k*.16;cell(x-.08,y,.16,.14,45+k*7,.34);if(k%2===0)cell(x+side*.17-.05,y,.10,.10,88,.23+wave*.3);}}
 else{for(let j=0;j<3;j++){const x=(j-1)*.30;cell(x-.13,-.55,.26,.64,42,.36);for(let k=0;k<3;k++)cell(x-.065,-.48+k*.16,.13,.10,84,.25+wave*.35);}}
}
export function drawChipOrnament(c,p,t,beat=0){const r=Math.max(1,p.r||12),angle=p.kind==='player'?(p.bodyRig?.angle??p.face??0):(p.face??0),fade=p.iframes>0?.65:1;c.save();c.translate(p.x,p.y);c.rotate(angle);c.scale(r,r);
 for(const side of [-1,1])for(let j=0;j<(p.boss?5:3);j++){const x=.37-j*.24,y=side*(.31+.04*Math.sin(j*2));c.fillStyle=`rgba(120,255,192,${(.20+.24*beat)*fade})`;c.fillRect(x-.065,y-.065,.13,.13);c.strokeStyle=`rgba(255,145,220,${.48*fade})`;c.lineWidth=.018;c.strokeRect(x-.09,y-.09,.18,.18);c.fillStyle=`rgba(190,174,255,${.35*fade})`;c.fillRect(x-.025,y-.025,.05,.05);}c.restore();}

// Functional biological parts, body plans, and combinatorial adaptations.
export const ROW_SIZE=4;
export const dnaCost=p=>32+12*p.nodes+18*Math.floor(p.nodes/ROW_SIZE);
const count=(p,id)=>p.muts.filter(m=>m.id===id&&!m.super).length;
const FORMS=[
{id:"serpentine",name:"Serpentine",glyph:"〰",desc:"Segmented swimmer · +18% speed",tags:["fins","ghost"],apply(p){p.speedMul*=1.18;}},
{id:"carapace",name:"Carapace",glyph:"⬡",desc:"Armored membrane · 20% less bite damage",tags:["spines","heart"],apply(p){p.damageTaken=(p.damageTaken||1)*.8;}},
{id:"medusoid",name:"Medusoid",glyph:"◉",desc:"Radial bell · wider pulse and attraction",tags:["pulse","sonar"],apply(p){p.pulseRange=(p.pulseRange||1)*1.22;p.lureRange=(p.lureRange||1)*1.1;}},
{id:"raptorial",name:"Raptorial",glyph:"⟫",desc:"Predatory head · +18% mouth capacity",tags:["maw","rail"],apply(p){p.mawMul*=1.18;}},
{id:"colonial",name:"Colonial",glyph:"✣",desc:"Symbiotic clusters · 18% faster weapons",tags:["needle","over"],apply(p){p.coolMul*=.82;}}
];
export function formsFor(p){return FORMS.map(f=>({...f,form:true,score:f.tags.reduce((n,id)=>n+count(p,id),0)+Math.random()*.25})).sort((a,b)=>b.score-a.score).slice(0,3);}
const COMBOS=[
["Spine Ram","fins","spines",p=>{p.ram=true;}],
["Resonant Discharge","pulse","over",p=>{p.pulseRange=(p.pulseRange||1)*1.3;p.pulseDamage=(p.pulseDamage||1)*1.15;}],
["Vortex Feeding","maw","sonar",p=>{p.lureRange=(p.lureRange||1)*1.2;p.mawMul*=1.1;}],
["Silent Current","ghost","fins",p=>{p.stealth++;p.speedMul*=1.08;}],
["Living Arsenal","heart","needle",p=>{p.coolMul*=.85;}],
["Resonance Storm","arc","pulse",p=>{p.resonanceStorm=true;p.pulseDamage=(p.pulseDamage||1)*1.15;}],
["Ballistic Spine","lance","rail",p=>{p.ballisticSpine=true;}],
["Caustic Bloom","acid","mine",p=>{p.causticBloom=true;}],
["Living Bastion","membrane","regen",p=>{p.livingBastion=true;}],
["Impact Carapace","tail","membrane",p=>{p.impactArmor=true;}],
["Feast Cycle","gut","scent",p=>{p.killNutrition=(p.killNutrition||1)*1.3;}],
["Leech Current","sonar","parasite",p=>{p.leechCurrent=true;}],
["Thorn Halo","barbs","spines",p=>{p.thornHalo=true;}]
];
export function synergies(p){const added=[];for(const [name,a,b,apply] of COMBOS)if(count(p,a)&&count(p,b)&&!p.synergies.includes(name)){apply(p);p.synergies.push(name);added.push(name);}return added;}
const TAU=Math.PI*2;
export function drawOrganism(c,p,t,beat=0){
 const player=p.kind==="player",r=p.r,hue=player?166:Math.round((p.hue??.4)*360);
 const bossForms=["Raptorial","Serpentine","Colonial","Medusoid","Medusoid","Raptorial","Carapace","Medusoid"];
 const form=player?p.form:p.boss?(bossForms[p.depthIndex??0]||"Medusoid"):({grazer:"Serpentine",hunter:"Raptorial",lancer:"Raptorial",urchin:"Carapace",mite:"Colonial",leviathan:"Medusoid",skitter:"Raptorial",burster:"Medusoid",leech:"Serpentine",bulwark:"Carapace",harrier:"Raptorial",brood:"Colonial",mimic:"Medusoid"}[p.kind]||"Primitive");
 const n=id=>player?(id==="pulse"?Math.max(count(p,id),p.arsenal?.pulse||0):count(p,id)):0, color=(l,a=1,h=hue)=>"hsla("+h+" 80% "+l+"% / "+a+")";
 c.save();c.translate(p.x,p.y);c.rotate(p.face||0);c.scale(r*(1+.065*beat+.025*Math.sin(t*3+(p.wob||0))),r*(1+.095*beat-.025*Math.sin(t*3+(p.wob||0))));c.globalCompositeOperation="source-over";
 c.globalAlpha=player&&p.iframes>0?.72:1;
 const glow=c.createRadialGradient(0,0,.1,0,0,2.5);glow.addColorStop(0,color(60,.18+beat*.10));glow.addColorStop(1,color(60,0));c.fillStyle=glow;c.beginPath();c.arc(0,0,2.5,0,TAU);c.fill();
 const line=(pts,stroke,w=.035)=>{c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=stroke;c.lineWidth=w;c.stroke();};
 const cell=(x,y,rx,ry,angle=0,h=hue,alpha=1)=>{c.save();c.translate(x,y);c.rotate(angle);const g=c.createRadialGradient(-rx*.25,-ry*.3,0,0,0,Math.max(rx,ry));g.addColorStop(0,color(78,.56*alpha,h));g.addColorStop(.25,color(52,.4*alpha,h));g.addColorStop(.72,color(28,.35*alpha,h));g.addColorStop(1,color(55,.22*alpha,h));c.beginPath();c.ellipse(0,0,rx,ry,0,0,TAU);c.fillStyle=g;c.fill();c.lineWidth=.035;c.strokeStyle=color(80,.55*alpha,h);c.stroke();c.beginPath();c.ellipse(-rx*.09,0,rx*.37,ry*.39,0,0,TAU);c.strokeStyle=color(75,.44*alpha,h);c.lineWidth=.022;c.stroke();c.restore();};
 const length=p.boss?3:form==="Serpentine"?5:form==="Colonial"?4:form==="Medusoid"?2:3,grow=player?Math.min(1,(p.stage||1)-1):0;
 for(let i=length+grow;i>=1;i--){const s=Math.max(.12,.55-i*.055),x=-i*.43,y=Math.sin(t*5-i*.68+(p.wob||0))*.075*i;cell(x,y,s*1.2,s);if(form==="Serpentine"||n("fins"))for(const side of [-1,1]){const reach=.24+Math.min(4,n("fins"))*.12;line([[x,y],[x-.13,y+side*(s+reach)],[x-.53,y+side*(s+reach*.6)]],color(80,.65),.026);}}
 const width=p.boss?1.02:form==="Carapace"?1.05:form==="Medusoid"?1.03:form==="Raptorial"?.68:.76;cell(0,0,form==="Raptorial"?1.07:.83,width,0,hue,n("ghost")?.6:1);
 for(let i=0;i<20;i++){const a=i*TAU/20,x=Math.cos(a)*.83,y=Math.sin(a)*width,wig=.10+.06*Math.sin(t*8+i);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a+.5)*wig*2,y+Math.sin(a+.5)*wig*2,x+Math.cos(a)*wig*2,y+Math.sin(a)*wig*2);c.strokeStyle=color(72,.37);c.lineWidth=.018;c.stroke();}
 const pulse=1+.12*Math.sin(t*5)+beat*.15;cell(-.15,0,.20*pulse,.26*pulse,0,n("heart")?340:hue);
 for(const side of [-1,1]){line([[-.6,0],[-.25,side*.30],[.35,side*.32],[.60,side*.19]],color(82,.48),.022);cell(.35,side*.29,.085,.12,0,180);}
 const spokes=p.boss?16:form==="Medusoid"?12:form==="Carapace"?10:6;
 for(let i=0;i<spokes;i++){const a=i*TAU/spokes,x=Math.cos(a)*.68,y=Math.sin(a)*width*.85,tip=1+.12*Math.sin(t*6+i);if(form==="Medusoid"||form==="Carapace"||n("spines")){const l=p.boss?(p.thorned?.66:.45):form==="Medusoid"?.52:p.kind==="urchin"?.56:.22+Math.min(5,n("spines"))*.11;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a+.5)*l,y+Math.sin(a+.5)*l,x+Math.cos(a)*l*tip,y+Math.sin(a)*l*tip);c.strokeStyle=color(80,.8,n("spines")?45:hue);c.lineWidth=.025;c.stroke();}}
 for(const side of [-1,1]){
 if(n("fins")){c.beginPath();c.moveTo(-.1,side*.4);c.quadraticCurveTo(-.6,side*(1.25+.15*Math.sin(t*8)),-1.1,side*.46);c.closePath();c.fillStyle=color(65,.18);c.fill();c.strokeStyle=color(85,.7);c.lineWidth=.025;c.stroke();}
 if(n("sonar")){c.beginPath();c.moveTo(.45,side*.42);c.bezierCurveTo(.9,side*.9,1.2,side*.7,1.4,side*(.65+.1*Math.sin(t*5)));c.strokeStyle=color(80,.85,190);c.stroke();cell(1.4,side*(.65+.1*Math.sin(t*5)),.07,.07,0,190);}
 if(n("needle")||form==="Colonial"){cell(-.45,side*1.04,.23,.20,0,48);line([[-.48,side*.6],[-.45,side*.95]],color(75,.7,48));}
 if(n("rail")||p.kind==="lancer"){line([[.43,side*.18],[1.12,side*.10],[1.36,side*.025]],color(85,.95,45),.06);}
 }
 if(n("pulse")){cell(-.3,0,.38*pulse,.42*pulse,0,275);c.strokeStyle=color(75,.65,275);c.lineWidth=.035;c.beginPath();c.ellipse(-.3,0,.51*pulse,.51*pulse,0,0,TAU);c.stroke();}
 for(const [id,ox,oy,hh] of [["splinter",.12,.55,35],["arc",-.2,.56,195],["acid",-.48,0,105],["mine",-.8,0,32],["parasite",.2,-.54,335],["lance",.76,0,45],["barbs",0,-.56,90],["regen",-.12,0,125],["gills",-.42,.45,180],["choir",-.42,-.45,290]])if(n(id))cell(ox,oy,.13+Math.min(4,n(id))*.035,.18,0,hh,.9);
 if(n("over"))for(let i=0;i<5;i++){const x=-.6+i*.24;line([[x,-.3],[x+.1,0],[x-.04,.3]],color(85,.9,48),.027);}
 if(n("ghost")){c.beginPath();c.ellipse(0,0,1.03,width*1.16,0,0,TAU);c.strokeStyle=color(80,.35,205);c.lineWidth=.018;c.stroke();}
 if(p.boss){for(let i=0;i<8;i++){const a=i*TAU/8;cell(Math.cos(a)*.55,Math.sin(a)*.55,.14,.20,a,350);}}
 if(player&&p.muts.some(m=>m.super)){const n=p.muts.filter(m=>m.super).length;for(let i=0;i<Math.min(12,n*2);i++){const a=i*TAU/Math.min(12,n*2)+t*.3;cell(Math.cos(a)*.77,Math.sin(a)*width,.09,.12,a,45);}}
 const jaw=.24+Math.min(.48,n("maw")*.10)+(form==="Raptorial"?.13:0);c.beginPath();c.ellipse(.74,0,.20,jaw,0,-Math.PI/2,Math.PI/2);c.strokeStyle=color(85,.9);c.lineWidth=.045;c.stroke();
 c.restore();
}

const HABITATS=[
 {kinds:["grass","rock","coral"],hues:[151,174,48]},
 {kinds:["kelp","kelp","pods","rock"],hues:[157,191,210]},
 {kinds:["coral","coral","shelf","pods"],hues:[26,42,291]},
 {kinds:["bloom","bloom","pods","kelp"],hues:[282,321,190]},
 {kinds:["rock","crystal","arch"],hues:[190,166,20]},
 {kinds:["vent","vent","shelf","rock"],hues:[16,42,9]},
 {kinds:["arch","crystal","crystal","bloom"],hues:[190,218,270]},
 {kinds:["arch","rib","flesh","rock"],hues:[320,350,270]}
];
export function buildHabitat(zone,world){
 const theme=HABITATS[zone],out=[];
 for(let i=0;i<75+zone*7;i++)out.push({x:Math.random()*world,y:Math.random()*world,s:28+Math.random()*85,kind:theme.kinds[i%theme.kinds.length],hue:theme.hues[i%theme.hues.length],seed:Math.random()*TAU,layer:i%3===0?.68:1,angle:Math.random()*TAU});
 return out;
}
export function drawHabitat(c,props,t,cam,w,h,beat=0){
 for(const p of props){
  const x=cam.x+(p.x-cam.x)*p.layer,y=cam.y+(p.y-cam.y)*p.layer;
  if(Math.abs(x-cam.x)>w*.5+p.s*3||Math.abs(y-cam.y)>h*.5+p.s*3)continue;
  c.save();c.translate(x,y);c.rotate(p.angle);const swell=1+beat*(["rock","shelf","crystal"].includes(p.kind)?.035:.12);c.scale(p.s*swell,p.s*swell);
  const col=(l,a)=>"hsla("+p.hue+" 55% "+Math.min(90,l+beat*9)+"% / "+Math.min(1,a*(1+beat*.25))+")",wave=Math.sin(t*.8+p.seed);
  c.lineCap="round";c.lineJoin="round";c.strokeStyle=col(48,.4);c.fillStyle=col(22,.5);c.lineWidth=.045;
  if(p.kind==="grass"||p.kind==="kelp"){
   for(let i=-3;i<=3;i++){let a=i*.17;const len=(p.kind==="kelp"?1.8:1.05)+.18*Math.cos(i+p.seed),sway=wave*.18;c.beginPath();c.moveTo(i*.08,0);c.bezierCurveTo(a-.18,-len*.4,a+sway,-len*.7,a+sway,-len);c.bezierCurveTo(a+sway+.13,-len*.76,a+.14,-len*.34,i*.08,0);c.fillStyle=col(32+i*2,.40);c.fill();c.strokeStyle=col(55,.34);c.stroke();}
  }else if(p.kind==="coral"){
   for(let i=0;i<7;i++){const a=-Math.PI/2+(i-3)*.28,l=.8+.25*Math.cos(i+p.seed),ex=Math.cos(a)*l,ey=Math.sin(a)*l;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(ex*.3,ey*.65,ex,ey);c.lineWidth=.11;c.strokeStyle=col(45,.45);c.stroke();for(const side of [-1,1]){c.beginPath();c.moveTo(ex*.55,ey*.55);c.lineTo(ex*.8+side*.21,ey*.9);c.lineWidth=.055;c.stroke();}c.beginPath();c.arc(ex,ey,.07,0,TAU);c.fillStyle=col(75,.38);c.fill();}
  }else if(["rock","shelf","crystal"].includes(p.kind)){
   const n=p.kind==="crystal"?5:7;for(let j=0;j<(p.kind==="crystal"?3:1);j++){c.save();c.translate(j*.25-.2,-j*.15);const grad=c.createLinearGradient(-.65,-.8,.6,.6);grad.addColorStop(0,col(48,.47));grad.addColorStop(1,col(9,.65));c.fillStyle=grad;c.beginPath();for(let i=0;i<=n;i++){const a=i*TAU/n,r=.5+.13*Math.sin(i*2.9+p.seed);let xx=Math.cos(a)*r,yy=Math.sin(a)*r*(p.kind==="crystal"?1.8:.65);if(i===0)c.moveTo(xx,yy);else c.lineTo(xx,yy);}c.closePath();c.fill();c.stroke();c.beginPath();c.moveTo(0,-.55);c.lineTo(.18,.15);c.lineTo(-.25,.32);c.strokeStyle=col(68,.22);c.stroke();c.restore();}
  }else if(p.kind==="vent"){
   c.beginPath();c.moveTo(-.6,.25);c.lineTo(-.33,-.65);c.lineTo(.33,-.65);c.lineTo(.58,.25);c.closePath();c.fill();c.stroke();c.beginPath();c.ellipse(0,-.66,.30,.11,0,0,TAU);c.fillStyle=col(62,.65);c.fill();for(let i=0;i<6;i++){const u=((t*.45+i/6+p.seed)%1);c.beginPath();c.arc(Math.sin(i+p.seed+t)*u*.22,-.7-u*1.5,.035+u*.07,0,TAU);c.strokeStyle=col(70,.5*(1-u));c.stroke();}
  }else if(p.kind==="arch"||p.kind==="rib"){
   for(let i=0;i<4;i++){const offset=i*.14;c.beginPath();c.moveTo(-.8+offset,.3);c.bezierCurveTo(-1+offset,-1.3,.85+offset,-1.3,.78+offset,.3);c.lineWidth=.11;c.strokeStyle=col(57,.25);c.stroke();}
  }else{
   const count=p.kind==="pods"?5:p.kind==="flesh"?9:7;
   for(let i=0;i<count;i++){const a=i*TAU/count,r=.48+.07*wave,xx=Math.cos(a)*r,yy=Math.sin(a)*r;c.beginPath();c.ellipse(xx,yy,.28,.14,a,0,TAU);c.fillStyle=col(38,.40);c.fill();c.stroke();c.beginPath();c.arc(xx,yy,.055,0,TAU);c.fillStyle=col(78,.25+.12*wave);c.fill();}c.beginPath();c.arc(0,0,.23+.025*wave,0,TAU);c.fillStyle=col(61,.35);c.fill();
  }
  c.restore();
 }
}

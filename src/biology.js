// Functional biological parts, body plans, and combinatorial adaptations.
export const ROW_SIZE=4;
export const dnaCost=p=>32+12*p.nodes+18*Math.floor(p.nodes/ROW_SIZE);
const count=(p,id)=>p.muts.filter(m=>m.id===id).length;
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
["Living Arsenal","heart","needle",p=>{p.coolMul*=.85;}]
];
export function synergies(p){const added=[];for(const [name,a,b,apply] of COMBOS)if(count(p,a)&&count(p,b)&&!p.synergies.includes(name)){apply(p);p.synergies.push(name);added.push(name);}return added;}
const TAU=Math.PI*2;
export function drawOrganism(c,p,t,beat=0){
 const player=p.kind==="player",r=p.r,hue=player?166:Math.round((p.hue??.4)*360);
 const form=player?p.form:({grazer:"Serpentine",hunter:"Raptorial",lancer:"Raptorial",urchin:"Carapace",mite:"Colonial",leviathan:"Medusoid"}[p.kind]||"Primitive");
 const n=id=>player?(id==="pulse"?Math.max(count(p,id),p.arsenal?.pulse||0):count(p,id)):0, color=(l,a=1,h=hue)=>"hsla("+h+" 80% "+l+"% / "+a+")";
 c.save();c.translate(p.x,p.y);c.rotate(p.face||0);c.scale(r,r);c.globalCompositeOperation="source-over";
 c.globalAlpha=player&&p.iframes>0?.72:1;
 const glow=c.createRadialGradient(0,0,.1,0,0,2.5);glow.addColorStop(0,color(60,.18));glow.addColorStop(1,color(60,0));c.fillStyle=glow;c.beginPath();c.arc(0,0,2.5,0,TAU);c.fill();
 const line=(pts,stroke,w=.035)=>{c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=stroke;c.lineWidth=w;c.stroke();};
 const cell=(x,y,rx,ry,angle=0,h=hue,alpha=1)=>{c.save();c.translate(x,y);c.rotate(angle);const g=c.createRadialGradient(-rx*.25,-ry*.3,0,0,0,Math.max(rx,ry));g.addColorStop(0,color(75,.33*alpha,h));g.addColorStop(.65,color(45,.22*alpha,h));g.addColorStop(1,color(30,.09*alpha,h));c.beginPath();c.ellipse(0,0,rx,ry,0,0,TAU);c.fillStyle=g;c.fill();c.lineWidth=.035;c.strokeStyle=color(80,.8*alpha,h);c.stroke();c.beginPath();c.ellipse(-rx*.09,0,rx*.37,ry*.39,0,0,TAU);c.strokeStyle=color(75,.44*alpha,h);c.lineWidth=.022;c.stroke();c.restore();};
 const length=p.boss?3:form==="Serpentine"?5:form==="Colonial"?4:form==="Medusoid"?2:3,grow=player?Math.min(1,(p.stage||1)-1):0;
 for(let i=length+grow;i>=1;i--){const s=Math.max(.12,.55-i*.055),x=-i*.43,y=Math.sin(t*5-i*.68+(p.wob||0))*.075*i;cell(x,y,s*1.2,s);if(form==="Serpentine"||n("fins"))for(const side of [-1,1]){const reach=.24+Math.min(4,n("fins"))*.12;line([[x,y],[x-.13,y+side*(s+reach)],[x-.53,y+side*(s+reach*.6)]],color(80,.65),.026);}}
 const width=p.boss?1.02:form==="Carapace"?1.05:form==="Medusoid"?1.03:form==="Raptorial"?.68:.76;cell(0,0,form==="Raptorial"?1.07:.83,width,0,hue,n("ghost")?.6:1);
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
 if(n("over"))for(let i=0;i<5;i++){const x=-.6+i*.24;line([[x,-.3],[x+.1,0],[x-.04,.3]],color(85,.9,48),.027);}
 if(n("ghost")){c.beginPath();c.ellipse(0,0,1.03,width*1.16,0,0,TAU);c.strokeStyle=color(80,.35,205);c.lineWidth=.018;c.stroke();}
 if(p.boss){for(let i=0;i<8;i++){const a=i*TAU/8;cell(Math.cos(a)*.55,Math.sin(a)*.55,.14,.20,a,350);}}
 const jaw=.24+Math.min(.48,n("maw")*.10)+(form==="Raptorial"?.13:0);c.beginPath();c.ellipse(.74,0,.20,jaw,0,-Math.PI/2,Math.PI/2);c.strokeStyle=color(85,.9);c.lineWidth=.045;c.stroke();
 c.restore();
}

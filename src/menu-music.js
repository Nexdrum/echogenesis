// Dedicated eight-bar title themes. Pitches are semitone offsets, not
// scale-degree/chord-index substitutions; each phrase has a written cadence.
// All onsets use the existing sixteenth-note clock. No extra scheduler.
const major=[0,2,4,5,7,9,11],minor=[0,2,3,5,7,8,10],pent=[0,3,5,7,10],dorian=[0,2,3,5,7,9,10],phrygian=[0,1,4,5,7,8,10];
// Each melody event: [sixteenth, semitone offset above the root+24, length in beats].
export const MENU_SONGS={
 primordial:{title:"First Breath",root:45,bpm:82,scale:pent,pad:[[0,3,7],[5,7,12],[3,7,10],[0,5,7]],
  lead:"flute",mel:[
   [[0,0,1.5],[8,3,.75],[12,5,.7]],[[0,7,1.5],[8,5,.75],[12,3,.7]],
   [[0,5,1.5],[8,7,.75],[12,10,.7]],[[0,12,1.5],[8,10,.75],[12,7,.7]],
   [[0,3,1.5],[8,5,.75],[12,7,.7]],[[0,10,1.5],[8,7,.75],[12,5,.7]],
   [[0,3,1.5],[8,0,1.5]],[[0,5,1],[4,3,.75],[8,0,1.5]]]},
 neoclassical:{title:"A Living Overture",root:48,bpm:84,scale:major,pad:[[0,4,7],[9,12,16],[5,9,12],[7,11,14]],
  lead:"harp",mel:[
   [[0,7,1],[4,4,.85],[8,2,.85],[12,4,.85]],[[0,7,1],[4,12,1],[8,11,.85],[12,7,.85]],
   [[0,9,1],[4,7,.85],[8,4,.85],[12,0,.85]],[[0,4,1],[4,7,.85],[8,9,1.5]],
   [[0,9,1],[4,5,.85],[8,4,.85],[12,5,.85]],[[0,12,1],[4,9,.85],[8,7,.85],[12,5,.85]],
   [[0,7,1],[4,11,.85],[8,14,.85],[12,12,.85]],[[0,11,1],[4,7,.85],[8,2,1],[12,0,.85]]]},
 spectral:{title:"Refraction",root:48,bpm:76,scale:major,pad:[[0,4,7],[9,12,16],[5,9,12],[7,11,14]],
  lead:"glass",mel:[
   [[0,7,1.6],[8,4,.85],[12,2,.85]],[[0,4,.85],[4,7,.85],[8,12,1.6]],
   [[0,9,1.6],[8,7,.85],[12,4,.85]],[[0,0,.85],[4,4,.85],[8,7,1.6]],
   [[0,5,1.6],[8,9,.85],[12,12,.85]],[[0,16,.85],[4,12,.85],[8,9,1.6]],
   [[0,7,1.6],[8,11,.85],[12,14,.85]],[[0,12,.85],[4,11,.85],[8,7,1.2],[14,2,.4]]]},
 chiptune:{title:"New Life",root:48,bpm:104,scale:major,pad:[[0,4,7],[9,12,16],[5,9,12],[7,11,14]],
  lead:"pulse",mel:[
   [[0,0,.45],[2,4,.45],[4,7,.85],[8,7,.45],[10,9,.45],[12,7,.85]],
   [[0,4,.85],[4,2,.45],[6,4,.45],[8,0,1.4]],
   [[0,9,.45],[2,12,.45],[4,16,.85],[8,12,.45],[10,9,.45],[12,7,.85]],
   [[0,4,.85],[4,7,.45],[6,9,.45],[8,12,1.4]],
   [[0,5,.45],[2,9,.45],[4,12,.85],[8,12,.45],[10,14,.45],[12,12,.85]],
   [[0,9,.85],[4,7,.45],[6,9,.45],[8,5,1.4]],
   [[0,7,.45],[2,11,.45],[4,14,.85],[8,11,.45],[10,9,.45],[12,7,.85]],
   [[0,4,.85],[4,2,.85],[8,7,.85],[12,0,.85]]]},
 dub:{title:"Low Tide",root:43,bpm:84,scale:major,pad:[[0,4,7],[9,12,16],[5,9,12],[7,11,14]],
  lead:"melodica",mel:[
   [[2,4,.85],[6,7,1.3],[12,9,.65]],[[0,7,1.2],[8,4,.65],[12,2,.65]],
   [[2,0,.85],[6,4,1.3],[12,7,.65]],[[0,9,1.6],[10,7,.65]],
   [[2,5,.85],[6,9,1.3],[12,12,.65]],[[0,9,1.2],[8,7,.65],[12,5,.65]],
   [[2,7,.85],[6,11,1.3],[12,14,.65]],[[0,11,.85],[6,7,.85],[12,2,.65]]]},
 funk:{title:"Living Motion",root:43,bpm:96,scale:dorian,pad:[[0,3,7,10],[5,9,12,15],[3,7,10,14],[7,10,14,17]],
  lead:"clav",mel:[
   [[1,3,.35],[3,7,.35],[6,10,.6],[10,7,.35],[14,3,.35]],[[1,5,.35],[4,7,.6],[7,10,.35],[11,12,.6]],
   [[1,9,.35],[3,12,.35],[6,15,.6],[10,12,.35],[14,9,.35]],[[1,7,.35],[4,9,.6],[7,12,.35],[11,10,.6]],
   [[1,7,.35],[3,10,.35],[6,14,.6],[10,10,.35],[14,7,.35]],[[1,3,.35],[4,7,.6],[7,10,.35],[11,12,.6]],
   [[1,10,.35],[3,14,.35],[6,17,.6],[10,14,.35],[14,10,.35]],[[1,7,.35],[4,5,.6],[7,2,.35],[11,0,.6]]]},
 flamenco:{title:"Quiet Ember",root:40,bpm:88,scale:phrygian,pad:[[5,8,12],[3,7,10],[1,5,8],[0,4,7]],
  lead:"picado",mel:[
   [[0,12,.85],[4,8,.85],[8,5,.85],[12,7,.65]],[[0,8,.85],[4,12,.85],[8,8,.85],[12,5,.65]],
   [[0,10,.85],[4,7,.85],[8,3,.85],[12,5,.65]],[[0,7,.85],[4,10,.85],[8,7,.85],[12,3,.65]],
   [[0,8,.85],[4,5,.85],[8,1,.85],[12,5,.65]],[[0,8,.85],[4,13,.85],[8,8,.85],[12,5,.65]],
   [[0,7,.85],[4,4,.85],[8,1,.45],[10,0,.45],[12,4,.65]],[[0,7,.85],[4,4,.85],[8,1,.65],[12,0,.85]]]}
};
export function menuScore(base,id){
 const a=MENU_SONGS[id];return {...base,root:a.root,bpm:a.bpm,scale:a.scale,pad:a.pad,style:a.title,sub:a.title+" · "+a.bpm+" BPM",menuArrangement:id};
}
export function scheduleMenuMusic(m,s,t,z,voice,drum){
 const id=z.menuArrangement,a=MENU_SONGS[id];if(!a)return;
 const i=s%16,bar=Math.floor(s/16)%8,beat=60/z.bpm,ch=z.pad[Math.floor(bar/2)],out=m.themeModBus||m.musicBus;
 const v=(n,d,level,kind=a.lead,oct=24,route=out)=>voice(m,t,z.root+oct+n,d*beat,level,kind,route);
 const perc=(kind,level)=>drum(m,t,kind,level);
 for(const [at,n,d] of a.mel[bar])if(at===i)v(n,d,id==="spectral"?.13:id==="flamenco"?.12:.13);
 switch(id){
 case "primordial":
  if(i===0){v(ch[0],2.7,.09,"throat",0);v(ch[2],2.8,.048,"flute",0);perc("kick",.10);}
  if(i===8)v(ch[0],1.5,.12,"bass",-12);
  if(i===4||i===12)v(ch[i===4?1:2],.6,.07,"bone",12);
  if(i===10)perc("rattle",.045);if(i===14&&bar%2)perc("skin",.05);
  break;
 case "neoclassical":
  if(i===0||i===8)v(ch[i===0?0:2],1.85,.15,"cello",0);
  if(i%4===2)v(ch[(i/4|0)%ch.length],.65,.065,"harp",12);
  if(i===0){v(ch[1],3.4,.054,"violin",12);v(ch[2],3.4,.046,"woodwind",12);}
  if(i===12&&bar%2)v(ch[0],.7,.08,"cello",12);
  break;
 case "spectral":
  // Consonant fundamentals carry the harmony; inharmonic bowl is an accent only.
  if(i===0){
   v(ch[0],3.65,.105,"bass",-12);
   for(const n of ch)v(n,3.55,.057,"clear",0);
  }
  if(i===6||i===14)v(ch[i===6?1:2],.7,.034,"clear",12);
  if(i===0&&bar%2===0)v(ch[0],1.6,.035,"bowl",12);
  if(i===8&&bar===7)perc("cymbal",.022);
  break;
 case "chiptune":
  if(i%4===0)v(ch[i===0||i===8?0:2],.74,.17,"bass",-12);
  if(i%4===2)v(ch[(Math.floor(i/4)+bar)%ch.length],.32,.049,"arp",12);
  if(i===0||i===8)perc("kick",.11);if(i===4||i===12)perc("snare",.07);
  if(i%2===0)perc("hat",.024);
  break;
 case "dub":
  if(i===0||i===6||i===10)v(ch[i===6?2:0],i===0?1.3:.8,.23,"bass",-12,m.musicBus);
  if([2,6,10,14].includes(i)&&!(bar===7&&i>=10))for(const n of ch)v(n,.33,.052,"skank",12);
  if(i===0)v(ch[1],1.8,.055,"organ",12);
  if(i===8){perc("kick",.22);perc("rim",.095);}
  if(i%4===2)perc("hat",.034);if(i===15)perc("shaker",.027);
  break;
 case "funk":
  if([0,3,6,8,11,14].includes(i))v(ch[i===6||i===14?2:0],i===0?.7:.43,.22,i===14?"pop":"bass",i===14?0:-12,m.musicBus);
  if([2,7,10,15].includes(i))for(const n of ch.slice(1,4))v(n,.22,.043,"guitar",12);
  if(i===0&&bar%2===0)for(const n of ch.slice(1,4))v(n,1.5,.038,"organ",12);
  if(i===0||i===6||i===8)perc("kick",.18);if(i===4||i===12)perc("snare",.14);
  if(i===11)perc("ghost",.035);if(i%2===0)perc("hat",.04);
  break;
 case "flamenco":
  if(i===0||i===8)v(ch[0],1.7,.145,"bass",0,m.musicBus);
  if(i%4===2)v(ch[(Math.floor(i/4)+bar)%ch.length],.82,.105,"nylon",12);
  if(i===4||i===12)v(ch[2],.66,.06,"nylon",12);
  if(i===12&&bar%2)perc("palmaSoft",.044);if(i===15&&bar%2)perc("castanet",.027);
  break;
 }
}

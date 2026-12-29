// Resolve the destination, never the depth most recently defeated.
export function rehearsalDestination(expedition){
 if(expedition?.maze)return {kind:"labyrinth",index:0,level:1,label:"Labyrinth"};
 const n=Number.isInteger(expedition?.nextZone)?expedition.nextZone:0;
 const index=expedition?.final?7:Math.max(0,Math.min(7,n));
 return {kind:"depth",index,label:"Depth "+(index+1)};
}
export function rehearsalScore(pack,destination){
 return destination.kind==="labyrinth"?pack.labyrinth[destination.index]:pack.zones[destination.index];
}
// Use the real backing transport, not a parallel audio engine.
// Scheduled voices may finish their natural tails as the next score begins.
export function setRehearsal(music,destination){
 music.setMenu(); // release preview/weapon voices, pressure, boss, drum state
 if(destination){
  if(destination.kind==="labyrinth"){music.setZone(7);music.setLabyrinth(destination.index,destination.level);}
  else music.setZone(destination.index);
  music.setIntensity(Math.min(1,.35+music.zone*.1));
 }
 music.step=0;music.grid=[];music.kickClock=[];music.currentBpm=music.score().bpm;music._delayTarget=undefined;
 if(music.ctx)music.nextTime=music.ctx.currentTime+.06;
 return music.score();
}

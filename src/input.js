// Primary touch owns steering; the secondary finger owns action gestures.
export const SHIELD_HOLD_MS=250;
export class TouchControls {
 constructor(actions,timers={set:(fn,ms)=>setTimeout(fn,ms),clear:id=>clearTimeout(id)}){
  this.actions=actions;this.timers=timers;this.primary=null;this.position=null;this.secondary=new Set();this.action=null;
 }
 down(id,x,y,now){
  if(this.primary===id||this.secondary.has(id))return;
  if(this.primary===null){this.primary=id;this.position={x,y};this.actions.steer(x,y);return;}
  this.secondary.add(id);
  if(this.action||this.secondary.size!==1)return;
  const action={id,now,held:false,timer:null};this.action=action;
  action.timer=this.timers.set(()=>{
   if(this.action!==action||this.primary===null||!this.secondary.has(id))return;
   action.held=true;action.timer=null;this.actions.shield();
  },SHIELD_HOLD_MS);
 }
 move(id,x,y){
  if(id!==this.primary)return;
  this.position={x,y};this.actions.steer(x,y);
 }
 _cancelAction(){
  if(this.action&&this.action.timer!==null)this.timers.clear(this.action.timer);
  this.action=null;
 }
 up(id,now,cancel=false){
  if(id===this.primary){
   this._cancelAction();this.primary=null;this.position=null;this.actions.stop();return;
  }
  this.secondary.delete(id);
  const action=this.action;
  if(!action||id!==action.id)return;
  this._cancelAction();
  if(cancel||this.primary===null||action.held)return;
  // A timer can be delayed on a busy phone. Classify by elapsed time on release too.
  if(now-action.now>=SHIELD_HOLD_MS){this.actions.shield();return;}
  const {x,y}=this.position;this.actions.dash(x,y);
 }
 reset(){this._cancelAction();this.primary=null;this.position=null;this.secondary.clear();this.actions.stop();}
}

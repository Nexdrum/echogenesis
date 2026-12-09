// Primary touch owns steering and the double-tap gesture. Other touches never steer.
export class TouchControls {
 constructor(actions){this.actions=actions;this.primary=null;this.secondary=new Set();this.tap=null;this.previous=null;}
 down(id,x,y,now){
  if(this.primary===id||this.secondary.has(id))return;
  if(this.primary!==null){this.secondary.add(id);if(this.secondary.size===1)this.actions.shield();return;}
  const dash=this.previous!==null&&now-this.previous<=300&&now>=this.previous;
  this.previous=null;this.primary=id;this.tap={x,y,now,moved:false,dash};
  this.actions.steer(x,y);if(dash)this.actions.dash(x,y);
 }
 move(id,x,y){
  if(id!==this.primary)return;
  if(this.tap&&Math.hypot(x-this.tap.x,y-this.tap.y)>24)this.tap.moved=true;
  this.actions.steer(x,y);
 }
 up(id,now,cancel=false){
  if(id!==this.primary){this.secondary.delete(id);return;}
  if(!cancel&&this.tap&&!this.tap.moved&&!this.tap.dash&&now-this.tap.now<=200)this.previous=now;
  else this.previous=null;
  this.primary=null;this.tap=null;this.actions.stop();
 }
 reset(){this.primary=null;this.secondary.clear();this.tap=null;this.previous=null;this.actions.stop();}
}

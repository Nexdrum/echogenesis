// Floating independent sticks. Initial touch chooses a role by screen half.
export class TwinStickControls{
 constructor(actions,width=()=>innerWidth){this.actions=actions;this.width=width;this.moveStick=null;this.aimStick=null;}
 down(id,x,y,at,moveOnly=false){if(this.moveStick?.id===id||this.aimStick?.id===id)return;const role=moveOnly||x<this.width()/2?"moveStick":"aimStick";if(this[role])return;this[role]={id,x,y,dx:0,dy:0};if(role==="aimStick")this.actions.beginAim?.(at);}
 move(id,x,y){const role=this.moveStick?.id===id?"moveStick":this.aimStick?.id===id?"aimStick":null;if(!role)return;const s=this[role],dx=x-s.x,dy=y-s.y,d=Math.hypot(dx,dy),r=48;s.dx=dx/Math.max(r,d);s.dy=dy/Math.max(r,d);const active=d>7;this.actions[role==="moveStick"?"move":"aim"](active?s.dx:0,active?s.dy:0,x,y);}
 up(id,commit=true){if(this.moveStick?.id===id){this.moveStick=null;this.actions.stopMove();}if(this.aimStick?.id===id){this.aimStick=null;this.actions.stopAim(commit);}}
 reset(keepAim=false){this.moveStick=null;this.actions.stopMove();if(!keepAim){this.aimStick=null;this.actions.stopAim(false);}}
}
// Native click can be suppressed for non-primary touch pointers on Android.
// Resolve each touch independently on its own release, without disturbing steering.
export function bindChoiceButton(button,choose){
 let touch=null,lastTouchRelease=-Infinity;
 button.addEventListener("pointerdown",e=>{
  if(button.disabled||e.pointerType==="mouse"||touch!==null)return;
  e.preventDefault();e.stopPropagation();touch=e.pointerId;
  try{button.setPointerCapture(e.pointerId);}catch{}
 });
 button.addEventListener("pointerup",e=>{
  if(touch!==e.pointerId)return;
  touch=null;lastTouchRelease=performance.now();e.preventDefault();e.stopPropagation();
  const b=button.getBoundingClientRect();
  if(!button.disabled&&e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom)choose();
 });
 for(const type of ["pointercancel","lostpointercapture"])button.addEventListener(type,e=>{if(touch===e.pointerId)touch=null;});
 // Mouse, keyboard and accessibility activation remain supported.
 button.addEventListener("click",e=>{if(touch!==null||button.disabled)return;if(e?.pointerType==="touch"||e?.sourceCapabilities?.firesTouchEvents||(e?.detail>0&&performance.now()-lastTouchRelease<700)){e.preventDefault?.();e.stopPropagation?.();return;}choose();});
}

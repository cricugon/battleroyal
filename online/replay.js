import {ITEMS} from '../shared/catalog.js'
import {eyeHeight,posture} from '../shared/stance.js'
import {fallSeconds} from '../shared/fall.js'

const windowMs=3000,rate=.68
// Leave the body in its final pose for a moment before the closing fade.
const fallMs=fallSeconds*1000,fadeMs=180,tailMs=fallMs+80+fadeMs
const mix=(a,b,t)=>a+(b-a)*t
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const melee=id=>ITEMS[id]?.type==='melee'
const strikeLead=160 // ms from the start of the swing to contact

// Keep the recorded shot and shooter untouched. After the recoil, lower
// the sights and gently tilt the replay camera towards the landing.
export function followFall(view,body){
 if(view.vehicle||!(body?.fallProgress>.15))return view
 const d=Math.hypot(body.x-view.x,body.z-view.z)
 const landing=Math.atan2(body.y-(body.jump||0)-view.y+.12-eyeHeight(view),d)
 const t=Math.min(1,(body.fallProgress-.15)/.73)
 const dip=Math.min(melee(view.weapon) ? .93 : .55,Math.max(0,view.pitch-landing))
 return {...view,aim:0,pitch:view.pitch-dip*t*t*(3-2*t)}
}

// Keep the overlay independent of the clip and the respawn clock. A short
// history or a manual skip can return to the countdown before the new life.
export class ReplayTransition{
 constructor(layer){
  this.layer=layer
  this.reset()
  layer.onanimationend=e=>{
   if(e.target===layer&&layer.className==='returning'&&e.animationName==='replayReturn')layer.className=''
  }
 }
 reset(){
  this.layer.className=''
  this.pending=false
 }
 begin(){
  this.pending=true
  this.layer.className='covered'
 }
 // A socket event may arrive between two slow WebGL frames. Don't uncover
 // the old camera while the first frame from the new one is still pending.
 drawn(replaying){
  if(this.layer.className==='covered')this.layer.className=replaying?'opening':'returning'
 }
 // Keep the hit visible before fading towards the earlier of the two cuts.
 finish(after,remaining){
  if(after>tailMs)return true
  if(after>=240&&Math.min(tailMs-after,remaining)<=fadeMs&&this.layer.className==='opening'){
   this.layer.className='closing'
  }
  return false
 }
 reveal(spawned=false){
  if(!this.pending)return
  if(this.layer.className!=='returning')this.layer.className='covered'
  if(spawned)this.pending=false
 }
}

function interpolate(a,b,t){
 if(!b||a.dead!==b.dead||a.vehicle!==b.vehicle||distance(a,b)>5)return {...a}
 const turn=b.yaw-a.yaw
 const pose={...a,x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t),
  posture:mix(posture(a),posture(b),t),
  backSlope:mix(a.backSlope||0,b.backSlope||0,t),
  yaw:a.yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*t,
  pitch:mix(a.pitch,b.pitch,t),jump:mix(a.jump||0,b.jump||0,t)}
 if(a.vault!=null||b.vault!=null){
  pose.vault=mix(a.vault??0,b.vault??1,t)
  if(a.grille||b.grille)pose.grille=true
  if(a.correos||b.correos)pose.correos=true
  pose.ledge=mix(a.ledge??b.ledge,b.ledge??a.ledge,t)
  pose.gap=mix(a.gap??b.gap,b.gap??a.gap,t)
 }
 return pose
}

// Retain references to already decoded public snapshots, never private inventories
// or video. Both queues are bounded even during packet bursts or a long session.
function remember(queue,item,limit){
 queue.push(item)
 while(queue.length>limit||queue[0].at<item.at-windowMs-400)queue.shift()
}

export class KillReplay{
 constructor(){this.reset()}
 reset(){
  this.frames=[]
  this.shots=[]
  this.pending=this.clip=null
 }
 get active(){return !!this.clip}
 get weapon(){return this.clip?.weapon}
 state(players,at,extras){
  if(!this.active)remember(this.frames,{players,at,extras},72)
 }
 feed(event,myId,at){
  if(!this.active&&event.victimId===myId){
   const fromShot=ITEMS[event.weapon]?.type==='weapon'||melee(event.weapon)||(event.weapon==='explosion'&&event.killerId!=null)
   this.pending=event.weapon==='vehicle'||fromShot?{event,at}:null
  }
 }
 shot(event,at){
  if(this.active)return
  const shot={event,at}
  remember(this.shots,shot,1024)
  // Match.damage sends the feed before Match.fire sends its single trajectory.
  const death=this.pending
  // A driver killed by gunfire is announced as an explosion. The fatal
  // trajectory carries the actual weapon and aim for the killer's camera.
  if(death&&!death.fatal&&event.kill&&event.id===death.event.killerId&&at-death.at<500&&
     (ITEMS[event.weapon]?.type==='weapon'||melee(event.weapon))&&
     (event.weapon===death.event.weapon||death.event.weapon==='explosion'&&!melee(event.weapon)))death.fatal=shot
 }
 begin(me,players,now){
  const death=this.pending
  this.pending=null
  if(this.active||!death||!me.dead||me.id!==death.event.victimId||me.respawn<1000)return false
  const {killerId:killer}=death.event
  const weapon=death.fatal?.event.weapon??death.event.weapon
  const end=death.fatal?.at??death.at
  if(now-end>800||killer===me.id)return false
  const target=players.find(p=>p.id===me.id)
  if(!target)return false
  let finalPose
  if(weapon==='vehicle'){
   // The state following the impact already has the driver's transform.
   // No separate replay stream or synthetic bullet is necessary.
   finalPose=players.find(p=>p.id===killer)
   if(!finalPose?.vehicle||finalPose.dead||distance(finalPose,target)>5)return false
  }else{
   const shot=death.fatal?.event
   if(!shot||!Number.isFinite(shot.x+shot.y+shot.z+shot.endX+shot.endY+shot.endZ))return false
   const dx=shot.endX-shot.x,dy=shot.endY-shot.y,dz=shot.endZ-shot.z
   if(Math.hypot(dx,dy,dz)<.01)return false
   // Match the exact aim and eye height even after a last-moment turn.
   finalPose={x:shot.x,y:shot.y-eyeHeight(shot),z:shot.z,posture:posture(shot),weapon,weaponSkin:shot.weaponSkin,vault:null,gap:null,ledge:null,
    yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(dy,Math.hypot(dx,dz))}
   // Las coordenadas del último disparo ya son las de la ventanilla.
   if(shot.vehicle)Object.assign(finalPose,{vehicle:shot.vehicle,copilot:true})
   if(melee(weapon)){
    // The impact can be right under the lens. Aim at the torso instead
    // of extending a point-blank line past the victim into the ground.
    const x=target.x-shot.x,z=target.z-shot.z,d=Math.hypot(x,z)
    if(d>.15)finalPose.yaw=Math.atan2(-x,-z)
    finalPose.pitch=Math.atan2(target.y+eyeHeight(target)*.72-shot.y,Math.max(.5,d))
    finalPose.aim=0
   }
  }

  // Keep only a continuous stretch of this life. Never fly through a wall
  // between two spawn points, or bridge a long network/visibility gap.
  const frames=[]
  let next=finalPose,time=end
  for(let i=this.frames.length-1;i>=0;i--){
   const frame=this.frames[i]
   if(frame.at>=time)continue
   const shooter=frame.players.find(p=>p.id===killer)
   const victim=frame.players.find(p=>p.id===me.id)
   if(!shooter||shooter.dead||shooter.vehicle!==finalPose.vehicle||!!shooter.copilot!==!!finalPose.copilot||!victim||victim.dead||time-frame.at>400||distance(shooter,next)>4)break
   frames.push(frame)
   next=shooter;time=frame.at
   if(time<=end-windowMs)break
  }
  // A melee attack can be the first event after the two actors enter
  // replication range. Hold the earliest confirmed pose for the wind-up.
  // Don't interpolate across missing history or replay unrelated shots.
  if(melee(weapon)&&end-time<600){
   const early=frames.at(-1)
   let opening=early?.players
   if(!opening){
    if(!players.some(p=>p.id===killer))return false
    opening=players.map(p=>p.id===killer?{...p,...finalPose,dead:false,vehicle:undefined}:
     p.id===me.id?{...p,dead:false,fallHit:undefined}:p)
   }
   frames.push({at:end-600,players:opening,extras:early?.extras??{}})
  }
  // Fit the last three seconds at up to 0.8x. If the death packet arrived
  // too late, trim the lead-in and keep the slower rate for the final shot.
  const budget=me.respawn-tailMs,history=Math.min(windowMs,end-(frames.at(-1)?.at??end))
  const span=history<=budget*.8?history:budget*rate
  if(span<400)return false
  const start=end-span,duration=Math.min(budget,span/rate)
  frames.reverse()
  const last=frames.at(-1)
  const final=last.players.map(p=>{
   if(p.id===killer)return {...p,...finalPose,...(p.vault!=null&&{jump:0})}
   // A victim caught over a wall falls to one side on the live server.
   // Hold their last airborne pose until the hit instead of sliding to the ground.
   if(p.id===me.id&&p.vault==null&&!p.vehicle)return {...p,x:target.x,y:target.y,z:target.z,jump:target.jump,
    posture:posture(target),backSlope:target.backSlope,yaw:target.yaw}
   return p
  })
  frames.push({at:end,players:final,extras:last.extras})
  const shots=this.shots.filter(s=>s.at>=Math.max(time,start)&&s.at<=end)
  const strikes=shots.filter(s=>s.event.id===killer&&melee(s.event.weapon))
  this.clip={frames,shots,strikes,killer,weapon,target,start,span,duration,now,index:0,cursor:0,elapsed:0}
  this.frames.length=this.shots.length=0
  return true
 }
 frame(now){
  const c=this.clip
  if(!c)return null
  const elapsed=Math.max(c.elapsed,now-c.now)
  const progress=Math.min(1,elapsed/c.duration)
  const after=elapsed-c.duration
  const at=progress===1?c.frames.at(-1).at:c.start+progress*c.span
  const dt=Math.min(.145,(elapsed-c.elapsed)*.001*(progress<1?c.span/c.duration:1))
  c.elapsed=elapsed
  while(c.index+1<c.frames.length&&c.frames[c.index+1].at<=at)c.index++
  const a=c.frames[c.index],b=c.frames[c.index+1]
  const t=b?(at-a.at)/(b.at-a.at):0
  const players=a.players.map(p=>{
   const other=b?.players.find(q=>q.id===p.id)
   const pose=interpolate(p,other,t)
   if(progress===1&&p.id===c.target.id){
    // At impact, use the same side of a vault, stance and hit as the live
    // victim. An explosion still shows the driver in the vehicle.
    if(!p.vehicle)return {...c.target,dead:true,fallProgress:Math.min(1,after/fallMs)}
    pose.dead=true
   }
   return pose
  })
  const view=players.find(p=>p.id===c.killer)
  // A melee packet marks the impact. Sample the preceding swing as well,
  // so the hand reaches the victim on the first frame of the fall.
  for(let i=c.strikes.length-1;i>=0;i--){
   const {at:impact,event}=c.strikes[i],ms=at+Math.max(0,after)+strikeLead-impact
   if(ms<0)continue
   const {weapon,left,kill}=event
   if(at>=impact&&(view.weapon||'fists')!==weapon)break
   if(ms<(weapon==='fists'?500:kill?1000:650)&&view.vault==null&&!view.vehicle){
    view.melee={weapon,left,kill,age:ms*.001}
    view.weapon=weapon
    view.aim=0
   }
   break
  }
  const shots=[]
  while(c.cursor<c.shots.length&&c.shots[c.cursor].at<=at)shots.push(c.shots[c.cursor++].event)
  return {view,players,shots,progress,dt,extras:a.extras,after}
 }
}

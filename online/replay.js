import {ITEMS} from '../shared/catalog.js'
import {eyeHeight,posture} from '../shared/stance.js'

const windowMs=3000,rate=.68
const mix=(a,b,t)=>a+(b-a)*t
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)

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
  if(after>650)return true
  if(after>=240&&Math.min(650-after,remaining)<=180&&this.layer.className==='opening'){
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
   const fromShot=ITEMS[event.weapon]?.type==='weapon'||(event.weapon==='explosion'&&event.killerId!=null)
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
     ITEMS[event.weapon]?.type==='weapon'&&(event.weapon===death.event.weapon||death.event.weapon==='explosion'))death.fatal=shot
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
   if(!shooter||shooter.dead||shooter.vehicle!==finalPose.vehicle||!victim||victim.dead||time-frame.at>400||distance(shooter,next)>4)break
   frames.push(frame)
   next=shooter;time=frame.at
   if(time<=end-windowMs)break
  }
  // Keep the slow-motion rate even if the death packet arrives late. A
  // shorter lead-in is preferable to speeding up or delaying the respawn.
  const start=Math.max(time,end-windowMs,end-(me.respawn-480)*rate),span=end-start
  if(span<400)return false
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
  const shots=this.shots.filter(s=>s.at>=start&&s.at<=end)
  // Leave time for the impact and falling animation before the real respawn.
  const duration=span/rate
  this.clip={frames,shots,killer,weapon,victim:me.id,start,span,duration,now,index:0,cursor:0,elapsed:0}
  this.frames.length=this.shots.length=0
  return true
 }
 frame(now){
  const c=this.clip
  if(!c)return null
  const elapsed=Math.max(c.elapsed,now-c.now)
  const progress=Math.min(1,elapsed/c.duration)
  const at=c.start+progress*c.span
  const dt=Math.min(.145,(elapsed-c.elapsed)*.001*(progress<1?c.span/c.duration:1))
  c.elapsed=elapsed
  while(c.index+1<c.frames.length&&c.frames[c.index+1].at<=at)c.index++
  const a=c.frames[c.index],b=c.frames[c.index+1]
  const t=b?(at-a.at)/(b.at-a.at):0
  const players=a.players.map(p=>{
   const other=b?.players.find(q=>q.id===p.id)
   const pose=interpolate(p,other,t)
   if(progress===1&&p.id===c.victim)pose.dead=true
   return pose
  })
  const view=players.find(p=>p.id===c.killer)
  const shots=[]
  while(c.cursor<c.shots.length&&c.shots[c.cursor].at<=at)shots.push(c.shots[c.cursor++].event)
  return {view,players,shots,progress,dt,extras:a.extras,after:elapsed-c.duration}
 }
}

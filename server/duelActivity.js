import {ITEMS,twoPerTeam,weapon} from '../shared/catalog.js'

const SAMPLE=250,IDLE=75000,GRACE=60000
const atLeastFortyPercent=(count,total)=>count*5>=total*2

// Measure play time, not packet frequency. The same player object survives
// respawns and network interruptions. Neither should count as a camera turn
// or a walk from the previous position to the spawn point.
class Participation{
 quiet=0
 constructor(p){this.anchor(p)}
 anchor(p){
  this.life=p.life
  this.vehicle=p.vehicle
  this.x=p.x;this.z=p.z
  this.stepped=false
  this.yaw=p.yaw;this.pitch=p.pitch
 }
 confirm(){
  this.quiet=0
  this.hint=null
 }
 // A minor adjustment alone is weak evidence. Separate scans or two
 // different kinds of input are enough, even without walking or firing.
 signal(kind){
  const first=this.hint
  if(!first||this.quiet-first.at>IDLE){
   this.hint={kind,at:this.quiet}
  }else if(first.kind!==kind||kind==='look'&&this.quiet-first.at>=1500){
   this.confirm()
  }
 }
 sample(p,dt){
  if(!p.connected||p.dead){
   this.paused=true
   return
  }
  this.quiet+=dt
  if(this.paused||p.life!==this.life||p.vehicle!==this.vehicle){
   this.paused=false
   this.anchor(p)
   return
  }
  // Use displacement in the simulated world. Walking into a wall,
  // jumping in place and joystick noise don't refresh the timer.
  const travel=Math.hypot(p.x-this.x,p.z-this.z)
  if(travel>=5){
   this.anchor(p)
   this.confirm()
   return
  }
  if(travel>=1.5&&!this.stepped){
   this.stepped=true
   this.signal('move')
  }

  if(p.vehicle||p.input.yaw!==p.yaw||p.input.pitch!==p.pitch)return
  const aiming=p.input.aim&&!p.holstered&&ITEMS[weapon(p)]
  const turn=p.yaw-this.yaw
  const angle=Math.hypot(Math.atan2(Math.sin(turn),Math.cos(turn)),p.pitch-this.pitch)
  // About 3° normally, 0.3° through the 5x optic. Holding the scope
  // perfectly still or repeatedly toggling it produces no evidence.
  if(angle<(aiming ? .025/aiming.zoom : .055))return
  this.yaw=p.yaw;this.pitch=p.pitch
  if(aiming&&angle*aiming.zoom>=.06)this.confirm()
  else this.signal('look')
 }
}

export class DuelActivity{
 records=new WeakMap()
 constructor(now){this.last=now}
 get blocked(){return this.notice?.stage==='blocked'}
 record(p){
  let entry=this.records.get(p)
  if(!entry){
   entry=new Participation(p)
   this.records.set(p,entry)
  }
  return entry
 }
 // Only successful game actions reach these hooks, never raw requests.
 engage(p){this.record(p).confirm()}
 gear(p){this.record(p).signal('gear')}
 update(players,now){
  if(this.blocked||now-this.last<SAMPLE)return
  // A stalled server can't deliver both warnings in a single tick.
  const dt=Math.min(now-this.last,1000)
  this.last=now
  const group=[...players],eligible=twoPerTeam(group)
  let total=0,inactive=0,offlineIdle=0
  for(const p of group){
   const record=this.record(p)
   record.sample(p,eligible?dt:0)
   if(!p.connected){
    if(record.quiet>=IDLE)offlineIdle++
    continue
   }
   total++
   if(record.quiet>=IDLE)inactive++
  }
  const alert=atLeastFortyPercent(inactive,total)
  // Keep the remaining grace time if a disconnected idle player
  // could restore the threshold by reconnecting during the reservation.
  if(!eligible||(!alert&&offlineIdle&&atLeastFortyPercent(inactive+offlineIdle,group.length))){
   if(this.notice)this.notice.paused=true
   return
  }
  if(!alert){
   this.notice=undefined
   return
  }
  const remaining=this.notice?Math.max(0,this.notice.remaining-dt):GRACE
  this.notice={stage:remaining?'warning':'blocked',inactive,total,remaining}
 }
}

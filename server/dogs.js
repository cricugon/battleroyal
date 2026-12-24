import {canMove,floorY,moveStep,rayLimit} from '../shared/physics.js'
import {DOG_DURATION} from '../shared/streaks.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const between=(lo,hi)=>lo+Math.random()*(hi-lo)
const heading=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z)
let serial=0

// Test at muzzle height, including the vertical separation of the two
// levels on Calle Mayor. A low fence can stop movement even below this ray.
function visible(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,len=Math.hypot(dx,dy,dz)
 return len<.01||rayLimit(a.x,a.y+.62,a.z,dx/len,dy/len,dz/len,len,true,true)>=len
}

function reachable(dog,target){
 return Math.abs(dog.y-target.y)<1.05&&visible(dog,target)&&
  canMove(dog,(dog.x+target.x)/2,(dog.z+target.z)/2)
}

// Search outwards from a player, not from the global player spawn list.
// A clear sight line alone would allow spawning across a low wall. Sample
// the whole approach too, including the correct level of the underpass.
function leg(from,angle,r){
 const dx=-Math.sin(angle)*r,dz=-Math.cos(angle)*r
 const p={x:from.x+dx,z:from.z+dz,tunnel:!!from.tunnel,team:from.team}
 if(!canMove(p,p.x,p.z))return
 const steps=Math.ceil(r/.48)
 for(let i=1;i<steps;i++){
  if(!canMove(p,from.x+dx*i/steps,from.z+dz*i/steps))return
 }
 p.y=floorY(p)
 if(visible(p,from))return p
}

const ahead=[0,.29,-.29,.57,-.57]
function origin(anchor,players,dogs,flank){
 const clear=p=>players.every(q=>distance(p,q)>=11)&&dogs.every(q=>distance(p,q)>=3)
 // Try the player's field of view first, then both directions along narrow
 // streets. The second dog comes from another angle and starts a bit later.
 const start=(anchor.yaw||0)+between(-.18,.18)+(flank?Math.PI:0)
 const bends=[]
 for(let i=0;i<36;i++){
  const angle=start+(ahead[i]??(i-ahead.length+1)*2.4)
  const p=leg(anchor,angle,i<20?between(14,20):between(11.5,17))
  if(p&&clear(p))return p
  if(i<14&&bends.length<3){
   const corner=leg(anchor,angle,between(7,10))
   if(corner)bends.push({corner,angle})
  }
 }
 // Around a corner, keep the last stretch in sight of the player. If the
 // street is blocked, try again next wave instead of sending a distant dog.
 for(const {corner,angle} of bends){
  for(const turn of [1.55,-1.55,.8,-.8,0]){
   const p=leg(corner,angle+turn,between(8,13))
   if(p&&distance(p,anchor)>=12&&clear(p))return {...p,corner}
  }
 }
}

// Reconsider the route a few times per second. Keep the chosen side of a
// wall until the direct approach clears, instead of alternating every tick.
function steer(dog,target,now){
 const goal=target?heading(dog,target):dog.yaw+between(-.5,.5)
 function clear(yaw){
  const x=-Math.sin(yaw),z=-Math.cos(yaw)
  return canMove(dog,dog.x+x*.6,dog.z+z*.6)&&canMove(dog,dog.x+x*1.2,dog.z+z*1.2)
 }
 if(target&&now<dog.skirtUntil){
  if(visible(dog,target)&&clear(goal)){
   dog.skirtUntil=0
   return goal
  }
  // Follow the edge and turn back around its corner as soon as possible.
  for(const angle of [-.65,-.3,0,.4,.85,1.4,2,2.6,Math.PI]){
   const next=dog.heading+dog.side*angle
   if(clear(next))return next
  }
 }
 if(clear(goal))return goal
 dog.skirtUntil=now+2400
 for(const angle of [.55,1.08,1.6,2.1,2.65,Math.PI]){
  if(clear(goal+angle*dog.side))return goal+angle*dog.side
  if(clear(goal-angle*dog.side)){
   dog.side*=-1
   return goal+angle*dog.side
  }
 }
 return goal
}

function run(dog,target,now,dt){
 const close=target&&distance(dog,target)<2&&reachable(dog,target)
 const gap=close?Math.max(0,distance(dog,target)-.87):Infinity
 if(now>=dog.steerAt){
  dog.heading=steer(dog,target,now)
  dog.steerAt=now+between(125,190)
 }
 const yaw=close?heading(dog,target):dog.heading
 const delta=Math.atan2(Math.sin(yaw-dog.yaw),Math.cos(yaw-dog.yaw))
 dog.yaw+=Math.max(-dt*12,Math.min(dt*12,delta))
 const step=Math.min(gap,(target?dog.pace:5)*dt)
 const x=dog.x,z=dog.z
 if(step>0)moveStep(dog,-Math.sin(dog.yaw)*step,-Math.cos(dog.yaw)*step)
 dog.y=floorY(dog)
 dog.speed=dt>0?Math.hypot(dog.x-x,dog.z-z)/dt:0
}

// Stagger arrivals. A respawn takes 5 s plus up to 7 s of protection,
// so the second pass in a 30 s duel reward has little time to get there.
const waveTime=600
const active=p=>p&&p.connected&&!p.dead
const huntable=(p,team,now)=>active(p)&&p.team!==team&&p.shieldUntil<=now+waveTime

function release(dog,now){
 // Run past the victim after a bite, or leave combat if the route closed.
 dog.target=undefined
 dog.corner=dog.pass=null
 dog.skirtUntil=0
 dog.retireAt=now+2500
}

export class Pack{
 constructor(team,owner,now){
  this.team=team
  this.owner=owner
  this.life=owner.life
  this.endsAt=now+DOG_DURATION
  this.nextWave=this.now=now
  this.dogs=[]
  this.bites=new Map()
  this.fallen=new Map()
  this.nextAttack=new Map()
  this.patrol=0
 }
 kill(dog){
  const i=this.dogs.indexOf(dog)
  if(i<0)return false
  this.dogs.splice(i,1)
  dog.dead=true
  this.fallen.set(dog.id,this.now+1000)
  // Shooting a pursuer buys time before its replacement can set off.
  if(dog.target!==undefined)this.nextAttack.set(dog.target,this.now+1800)
  return true
 }
 pursuing(id){
  return this.dogs.reduce((n,d)=>n+Number(d.target===id),0)
 }
 send(anchor,players,hunt,flank){
  const pos=origin(anchor,players,this.dogs,flank)
  if(!pos)return false
  const now=this.now,yaw=heading(pos,pos.corner||anchor)
  const dog={...pos,id:'d'+(++serial).toString(36),team:this.team,
   yaw,heading:yaw,speed:0,pace:between(7.7,8.5),side:Math.random()<.5?1:-1,
   steerAt:now,skirtUntil:0,biteAt:0,retireAt:now+between(5200,6800)}
  if(hunt){
   dog.target=anchor.id
   dog.reactAt=Math.max(now+1600,anchor.shieldUntil+1500)
   dog.best=distance(pos,anchor)
   dog.progressAt=now
  }else{
   // A pass is a fixed point on the street. Never track a teammate or a
   // shielded player's movements just to make the patrol visible.
   const offset=dog.side*1.35
   const x=anchor.x+Math.cos(yaw)*offset,z=anchor.z-Math.sin(yaw)*offset
   dog.pass=canMove(anchor,x,z)?{x,y:anchor.y,z}:{x:anchor.x,y:anchor.y,z:anchor.z}
  }
  this.dogs.push(dog)
  return true
 }
 wave(players){
  const now=this.now
  this.nextWave=now+waveTime
  for(const [id,until] of this.fallen)if(until<=now)this.fallen.delete(id)
  const connected=[...players.values()].filter(p=>p.connected)
  const alive=connected.filter(active)
  const opponents=connected.filter(p=>p.team!==this.team)
  const allies=alive.filter(p=>p.team===this.team)
  const ready=p=>this.nextAttack.get(p.id)??0
  const enemies=opponents.filter(p=>huntable(p,this.team,now)&&ready(p)<=now)
   .sort((a,b)=>ready(a)-ready(b))
  const limit=Math.min(16,4+Math.ceil(opponents.length*1.5))
  const hunters=Math.min(2*opponents.length,limit-Math.min(4,allies.length))
  const patrols=limit-hunters
  // Leave room for the first wave after respawn, even if everyone on the
  // other team is still waiting. Never teleport a visible dog to a new life.
  this.dogs=this.dogs.filter(d=>d.target!==undefined||now<d.retireAt||
   now<d.retireAt+2400&&alive.some(p=>distance(d,p)<18))
  if(!alive.length)return
  // Give every exposed rival a first pursuer before sending flankers.
  // Failed searches also rotate to the back so a blocked alley cannot
  // consume the search budget for an entire team.
  let budget=4,assigned=this.dogs.filter(d=>d.target!==undefined).length
  for(let n=0;n<2;n++){
   for(const p of enemies){
    if(assigned>=hunters||this.dogs.length>=limit||!budget)break
    if(this.pursuing(p.id)!==n||ready(p)>now)continue
    budget--
    const sent=this.send(p,alive,true,n>0)
    if(sent)assigned++
    this.nextAttack.set(p.id,now+(sent?1800:waveTime))
   }
  }
  // Alternate streets near allies and rivals. In a short-handed game the
  // reserves keep running where the action is, not across the whole village.
  const observers=[...allies,...opponents.filter(active)]
  for(let i=0;i<observers.length&&budget&&this.dogs.length-assigned<patrols;i++){
   const p=observers[this.patrol++%observers.length]
   budget--
   this.send(p,alive,false,false)
  }
 }
 step(match,dt){
  const {now,players}=match
  this.now=now
  if(now>=this.endsAt){this.dogs.length=0;return}
  if(now>=this.nextWave)this.wave(players)
  for(const dog of this.dogs){
   let target=players.get(dog.target)
   if(dog.target!==undefined){
    const gap=active(target)?distance(dog,target):Infinity
    if(gap<dog.best-.85){dog.best=gap;dog.progressAt=now}
    if(!huntable(target,this.team,now)||gap>32||now-dog.progressAt>2500&&(gap>2||!reachable(dog,target))){
     release(dog,now)
     target=null
    }
   }
   if(dog.corner&&distance(dog,dog.corner)<1.6){
    dog.corner=null;dog.steerAt=now;dog.skirtUntil=0
   }
   if(dog.pass&&distance(dog,dog.pass)<2.8)dog.pass=null
   run(dog,dog.corner||target||dog.pass,now,dt)
   if(!target||now<dog.reactAt||now<target.shieldUntil||distance(dog,target)>1.3)continue
   if(now<this.bites.get(target.id)||!reachable(dog,target))continue
   dog.biteAt=now
   this.bites.set(target.id,now+1800)
   match.damage(target,this.owner,'dogs',this.life)
   release(dog,now)
  }
 }
}

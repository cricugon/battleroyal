import {canMove,floorY,moveStep,rayLimit} from '../shared/physics.js'
import {DOG_DURATION} from '../shared/streaks.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const between=(lo,hi)=>lo+Math.random()*(hi-lo)
const heading=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z)
const turn=Math.PI*2
let serial=0

// Test at muzzle height, including the vertical separation of the two
// levels on Calle Mayor. A low fence can stop movement even below this ray.
function visible(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,len=Math.hypot(dx,dy,dz)
 return len<.01||rayLimit(a.x,a.y+.62,a.z,dx/len,dy/len,dz/len,len)>=len
}

function reachable(dog,target){
 return Math.abs(dog.y-target.y)<1.05&&visible(dog,target)&&
  canMove(dog,(dog.x+target.x)/2,(dog.z+target.z)/2)
}

function origin(target,players,dogs,spawns){
 const valid=p=>canMove(p,p.x,p.z)&&players.every(q=>distance(p,q)>=14)&&dogs.every(q=>distance(p,q)>=4)
 if(target){
  // Try different sides of the street, favouring an unobstructed approach.
  const start=between(0,turn)
  for(let i=0;i<20;i++){
   const a=start+i*2.4,r=between(17,26)
   const p={x:target.x+r*Math.sin(a),z:target.z+r*Math.cos(a)}
   if(!valid(p))continue
   p.y=floorY(p)
   if(visible(p,target))return p
  }
 }
 const start=Math.floor(Math.random()*spawns.length)
 for(let i=0;i<spawns.length;i++){
  const p=spawns[(start+i)%spawns.length]
  if(valid(p))return {x:p.x,y:floorY(p),z:p.z}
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

export class Pack{
 constructor(team,owner,now){
  this.team=team
  this.owner=owner
  this.life=owner.life
  this.endsAt=now+DOG_DURATION
  this.nextWave=now
  this.dogs=[]
  this.bites=new Map()
 }
 kill(dog){
  const i=this.dogs.indexOf(dog)
  if(i<0)return false
  this.dogs.splice(i,1)
  dog.dead=true
  return true
 }
 pursuing(id){
  return this.dogs.reduce((n,d)=>n+Number(d.target===id),0)
 }
 wave(match,enemies){
  const {now,spawns}=match,players=[]
  let opponents=0
  for(const p of match.players.values()){
   if(!p.connected)continue
   if(!p.dead)players.push(p)
   if(p.team!==this.team)opponents++
  }
  // Keep patrols near combat. In a 1v1 the last victim can spend 5 s dead
  // plus 7 s shielded, so idle patrols rotate after that grace period.
  this.dogs=this.dogs.filter(d=>now<d.retireAt||players.some(p=>distance(d,p)<18))
  const limit=Math.min(9,3+Math.max(1,Math.ceil(opponents/2)))
  while(this.dogs.length<limit){
   const choices=enemies.filter(p=>this.pursuing(p.id)<2)
   const fresh=choices.filter(p=>!this.pursuing(p.id))
   const pool=fresh.length?fresh:choices
   const p=pool[Math.floor(Math.random()*pool.length)]
   const pos=origin(p,players,this.dogs,spawns)
   if(!pos)break
   const target=p&&distance(pos,p)<45?p:null
   const yaw=target?heading(pos,target):between(0,turn)
   this.dogs.push({...pos,id:'d'+(++serial).toString(36),team:this.team,
    yaw,heading:yaw,speed:0,pace:between(7.7,8.5),side:Math.random()<.5?1:-1,
    steerAt:now,reactAt:now,skirtUntil:0,retireAt:now+(target?between(7500,11500):12000),biteAt:0,target:target?.id})
  }
  this.nextWave=now+2500
 }
 step(match,dt){
  const {now,players}=match
  if(now>=this.endsAt){this.dogs.length=0;return}
  const eligible=p=>p&&p.team!==this.team&&p.connected&&!p.dead&&now>=p.shieldUntil
  const enemies=[...players.values()].filter(eligible)
  if(now>=this.nextWave)this.wave(match,enemies)
  for(const dog of this.dogs){
   let target=players.get(dog.target)
   if(!eligible(target)||distance(dog,target)>55){
    target=null
    dog.target=undefined
    let best=45
    for(const p of enemies){
     const d=distance(dog,p)
     if(!p.dead&&d<best&&this.pursuing(p.id)<2){target=p;best=d}
    }
    if(target){dog.target=target.id;dog.steerAt=now;dog.reactAt=now+850;dog.skirtUntil=0}
   }
   run(dog,target,now,dt)
   if(!target||now<dog.reactAt||distance(dog,target)>1.3)continue
   // The victim has time to escape or fire even if two dogs arrive together.
   if(now<this.bites.get(target.id)||!reachable(dog,target))continue
   dog.biteAt=now
   this.bites.set(target.id,now+1800)
   match.damage(target,this.owner,'dogs',this.life)
  }
 }
}

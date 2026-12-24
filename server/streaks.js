import {Pack} from './dogs.js'
import {floorY} from '../shared/physics.js'
import {inBounds} from '../shared/perimeter.js'
import {UAV_KILLS,AIR_KILLS,DOG_KILLS,UAV_DURATION,AIR_DELAY,inStrike} from '../shared/streaks.js'

const round=n=>Math.round(n*100)/100

// This state belongs to one duel. A delayed kill is credited to the owner
// even after death, but can never count towards a different life's streak.
export class Streaks{
 constructor(){
  this.uavUntil={red:0,blue:0}
  this.strikes=[]
  this.serial=0
  this.packs=new Map()
  this.waiting=[]
 }
 award(match,p,life){
  if(p.dead||p.life!==life||match.players.get(p.id)!==p)return
  p.streak++
  if(p.streak===UAV_KILLS)p.uavs++
  if(p.streak===AIR_KILLS)p.airstrikes++
  if(p.streak===DOG_KILLS){
   if(this.packs.has(p.team)){
    this.waiting.push({owner:p,life})
    match.notice(p,'Tu jauría saldrá cuando termine la actual')
   }else this.packs.set(p.team,new Pack(p.team,p,match.now))
  }
 }
 activate(match,p,{type,x,z}){
  const {team}=p,now=match.now
  if(type==='uav'&&p.uavs>0){
   if(this.uavUntil[team]>now)return match.notice(p,'Tu equipo ya tiene un UAV activo')
   p.uavs--
   match.activity?.engage(p)
   this.uavUntil[team]=now+UAV_DURATION
  }
  if(type==='airstrike'&&p.airstrikes>0){
   if(!inBounds(x,z,0,true))return match.notice(p,'Objetivo fuera del mapa')
   if(this.strikes.some(s=>s.team===team&&s.at>now))return match.notice(p,'Ya hay un ataque aliado en camino')
   p.airstrikes--
   match.activity?.engage(p)
   this.strikes.push({id:++this.serial,owner:p,life:p.life,team,x,z,y:floorY({x,z}),at:now+AIR_DELAY})
   match.notice(p,'Ataque aéreo en camino')
  }
 }
 step(match,dt){
  const now=match.now
  for(let i=this.strikes.length-1;i>=0;i--){
   const s=this.strikes[i]
   if(now>=s.at&&!s.hit){
    s.hit=true
    // Test the current position, never the position at launch.
    for(const p of match.players.values()){
     if(inStrike(p,s))match.damage(p,s.owner,'airstrike',s.life)
    }
   }
   if(now>=s.at+3500)this.strikes.splice(i,1)
  }
  for(const [team,pack] of this.packs){
   if(now>=pack.endsAt){
    this.packs.delete(team)
    const index=this.waiting.findIndex(w=>w.owner.team===team)
    if(index!==-1){
     const [{owner,life}]=this.waiting.splice(index,1)
     const next=new Pack(team,owner,now)
     next.life=life
     this.packs.set(team,next)
    }
   }else pack.step(match,dt)
  }
 }
 state(now){
  const strikes=this.strikes.map(({id,x,y,z,at,team})=>({id,x,y,z,team,remaining:at-now}))
  const packs=[],dogs=[],fallen=[]
  for(const pack of this.packs.values()){
   packs.push({team:pack.team,remaining:pack.endsAt-now})
   for(const [id,until] of pack.fallen)if(until>now)fallen.push(id)
   for(const d of pack.dogs)dogs.push({id:d.id,team:d.team,x:round(d.x),y:round(d.y),z:round(d.z),
    yaw:round(d.yaw),bite:d.biteAt?Math.max(0,400-(now-d.biteAt)):0})
  }
  return {strikes,packs,dogs,fallen}
 }
}

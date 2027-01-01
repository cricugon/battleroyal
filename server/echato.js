import {distance} from '../shared/catalog.js'
import {rayLimit,floorY} from '../shared/physics.js'
import {traceShot,shotDirection} from '../shared/ballistics.js'
import {eyeHeight} from '../shared/stance.js'
import {monteroSeat} from '../shared/montero.js'
import {Patrol,leg,heading} from './echatoNav.js'
import {safeZone} from '../shared/shops.js'

const {sin,cos,atan2,hypot,PI}=Math
const aimAccuracy=.70
export const echatoRange=30
const angle=a=>atan2(sin(a),cos(a))
const limit=(v,m)=>Math.max(-m,Math.min(v,m))
const point=(p,h)=>({x:p.x,y:p.y+h,z:p.z})
const eyes=p=>p.vehicle?.montero?monteroSeat(p.vehicle,p.copilot):point(p,p.vehicle?1.19:eyeHeight(p))
const alive=p=>p?.connected&&!p.dead&&!p.cinematic&&!safeZone(p)

// El mismo trazado que usa el fusil, también para las ventanillas y la
// separación entre la carretera y el túnel. Sin visibilidad no hay disparo.
function clear(match,a,b,blocker){
 const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,d=hypot(x,y,z)
 if(d<.1)return true
 const dir={x:x/d,y:y/d,z:z/d}
 return rayLimit(a.x,a.y,a.z,dir.x,dir.y,dir.z,d,true,false,false,undefined,match.homes)>=d-.04&&
  traceShot(a,dir,d,blocker?[blocker]:[],match.cars).distance>=d-.04
}

export function visible(match,a,b){
 if((a.homeFloor??0)!==(b.homeFloor??0))return false
 // El ocupante más cercano puede tapar al del otro lado, incluso si
 // sigue bajo la tregua y Echato no puede elegirlo como objetivo.
 const car=b.vehicle
 const other=car?.montero&&match.players.get(b.copilot?car.driver:car.copilot)
 return clear(match,eyes(a),eyes(b),other)
}

export class Echato{
 constructor(match,body,random=Math.random){
  this.match=match
  this.p=body
  this.random=random
  this.patrol=new Patrol(match,body,random)
  this.alerts=new WeakMap()
  this.scanAt=this.moveAt=this.aimAt=this.burstAt=0
  this.hideUntil=this.hurtUntil=this.clueUntil=0
  this.side=random()<.5?1:-1
  this.bursts=0
 }
 canDetect(a,now=this.match.now){
  return alive(a)&&!a.homeFloor&&!(a.shieldUntil>now||a.echatoIgnoreUntil>now)&&distance(this.p,a)<=echatoRange
 }
 killed(a){
  // El descanso pertenece a la víctima, incluso si el bot cambia de vida.
  a.killedByEchato=true
  if(this.target&&this.target!==a)return
  this.target=this.clue=this.peek=null
  this.scanAt=this.hurtUntil=0
 }
 heard(a){
  if(this.target||!this.canDetect(a))return
  this.clue={x:a.x+this.random()*5-2.5,z:a.z+this.random()*5-2.5}
  this.clueUntil=this.match.now+4700
  this.scanAt=0
 }
 hurt(a){
  if(!this.canDetect(a))return
  this.heard(a)
  this.hurtUntil=this.match.now+2300
  this.moveAt=0
 }
 // Barrido limitado a un cono frontal. A corta distancia puede oír pasos
 // y, si recibe fuego, se vuelve para buscar al que disparó.
 scan(now){
  const {match,p}=this
  let best,score=Infinity
  for(const a of match.players.values()){
   if(!this.canDetect(a,now))continue
   const target=eyes(a),d=distance(p,target)
   if(d>6&&now>=this.hurtUntil&&Math.abs(angle(heading(p,target)-p.yaw))>1.31)continue
   const rank=d-(a===this.target?7:0)
   if(rank>=score||!visible(match,p,a))continue
   best=a;score=rank
  }
  if(best!==this.target){
   this.target=best
   // Margen para ver al tirador al encontrárselo o al salir de cobertura.
   // No modifica el ritmo del fusil entre ráfagas sobre el mismo rival.
   this.reactAt=now+730+this.random()*310
   this.moveAt=this.aimAt=this.burstAt=0
   this.remaining=this.bursts=0
   this.strafe=null
  }
  if(best){
   this.clue={x:best.x,z:best.z}
   this.clueUntil=now+5500
  }
  this.scanAt=now+110
 }
 // Busca una esquina o un coche que tape la línea de tiro al agacharse.
 // Guarda el punto desde donde veía al rival para asomarse tras la pausa.
 cover(target,now){
  const {match,p}=this,from=eyes(target),yaw=heading(p,target)
  for(const d of [2.4,4.7,7]){
   for(const a of [1.46,-1.46,2.14,-2.14,.91,-.91,2.76,-2.76]){
    const q=leg(match,p,yaw+a*this.side,d)
    if(!q||distance(q,target)<3)continue
    q.y=floorY(q)
    if(clear(match,from,point(q,1.13)))continue
    this.coverPoint=q
    this.peek={x:p.x,z:p.z}
    this.hideUntil=Math.max(p.reloadAt,now+700+d*160+this.random()*540)
    this.bursts=0
    return true
   }
  }
  return false
 }
 maneuver(a,now){
  const {p,match}=this,d=distance(p,a)
  const seekCover=p.reloadAt||now<this.hurtUntil||this.bursts>=2
  const withdraw=seekCover||d<4
  this.moveAt=now+770+this.random()*660
  if(seekCover&&this.cover(a,now))return
  this.side*=-1
  const yaw=heading(p,a)
  // En calles estrechas retrocede por el eje si no puede cambiar de lado.
  const sidestep=withdraw?2.16:d>24?1.2:1.55
  this.strafe=null
  const turns=withdraw?[sidestep,-sidestep,PI,1.35,-1.35]:[sidestep,-sidestep,1.35,-1.35,0]
  for(const turn of turns){
   const q=leg(match,p,yaw+turn*this.side,withdraw?3.7:1.87)
   if(q&&distance(q,a)>2){this.strafe=q;break}
  }
 }
 turn(yaw,pitch,dt){
  const p=this.p
  p.yaw=angle(p.yaw+limit(angle(yaw-p.yaw),dt*4.9))
  p.pitch+=limit(pitch-p.pitch,dt*2.7)
 }
 walk(q,run=false,aim=false){
  const {p}=this
  const moving=q&&distance(p,q)>.4
  const delta=moving?heading(p,q)-p.yaw:0
  p.input={yaw:p.yaw,pitch:p.pitch,forward:moving?cos(delta):0,right:moving?-sin(delta):0,
   run,aim,firing:false}
 }
 engage(a,now,dt){
  if(!this.canDetect(a,now))return
  const {p,match}=this,from=eyes(p)
  const target=a.vehicle?.montero?monteroSeat(a.vehicle,a.copilot,true):a,d=distance(p,target)
  // La mira sigue muestras espaciadas, con error lateral en metros. Las
  // ráfagas cortas y la corrección entre ellas dan tiempo para reaccionar.
  if(now>=this.aimAt){
   // Con desvío uniforme, la probabilidad de acertar a un blanco
   // centrado es inversamente proporcional al ancho de la dispersión.
   const error=(.4+d*.016)/aimAccuracy
   const height=a.vehicle?.montero?-.17:a.vehicle?1.13:eyeHeight(a)*.72
   this.yaw=heading(p,target)+atan2((this.random()*2-1)*error,Math.max(d,1))
   this.pitch=limit(atan2(target.y+height+(this.random()-.5)*.27-from.y,d),1.38)
   this.aimAt=now+105+this.random()*50
  }
  this.turn(this.yaw,this.pitch,dt)
  this.walk(this.strafe,false,!p.reloadAt)
  if(now<this.reactAt||now<this.burstAt||p.reloadAt||p.nextShot>now||
   Math.abs(angle(this.yaw-p.yaw))>.055||Math.abs(this.pitch-p.pitch)>.05)return
  if(!visible(match,p,a))return
  // El peatón que se cruza tapa el tiro. Esperar, sin disparar a la multitud.
  const actors=match.traffic?.actors
  if(actors&&traceShot(from,shotDirection(p.yaw,p.pitch),d+1,actors,[]).distance<d+1)return
  if(!this.remaining){
   this.remaining=this.random()<.54?2:3
   // Aviso privado al iniciar el ataque, aunque falle o dé al coche.
   // Si hay impacto, el aviso normal de la herida muestra el daño.
   if(now>=(this.alerts.get(a)??0)){
    match.notice(a,p.name+' te está disparando')
    this.alerts.set(a,now+6000)
   }
  }
  match.fire(p)
  this.aimAt=0
  if(!--this.remaining){
   this.burstAt=now+620+this.random()*530
   this.bursts++
  }
 }
 step(dt){
  const {p,match}=this,now=match.now
  if(!alive(p))return
  const w=p.weapons[p.slot]
  if(!p.reloadAt&&(!w.mag||w.mag<10&&(!this.target||this.hideUntil>now))){
   match.action(p,{type:'reload'})
  }
  p.stance='stand'
  if(now>=this.hideUntil){
   if(now>=this.scanAt||this.target&&!this.canDetect(this.target,now))this.scan(now)
   if(this.target){
    this.peek=null
    if(now>=this.moveAt)this.maneuver(this.target,now)
   }
  }
  if(now<this.hideUntil){
   const arrived=distance(p,this.coverPoint)<.63
   if(arrived)p.stance='crouch'
   this.turn(heading(p,arrived?this.peek:this.coverPoint),0,dt)
   this.walk(arrived?null:this.coverPoint,true)
   this.target=null
   return
  }
  if(this.target)return this.engage(this.target,now,dt)
  if(now>=this.clueUntil||this.clue&&distance(p,this.clue)<1.3)this.clue=null
  if(this.peek&&(!this.clue||distance(p,this.peek)<.72||now>this.hideUntil+1700))this.peek=null
  const q=this.peek||this.patrol.follow(this.clue)
  this.turn(heading(p,q),-.035,dt)
  // Al llegar al último lugar donde vio u oyó al jugador, entrar andando.
  const investigating=this.clue&&distance(p,this.clue)<10
  this.walk(q,!this.peek&&!investigating)
 }
}

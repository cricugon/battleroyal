import {createWildlife,huntValue,carcassMs,pickupRange} from '../shared/wildlife.js'
import {huntRecord} from '../shared/captures.js'
import {CAPACITY,load} from '../shared/catalog.js'
import {skinMs,liftMs,gameParts,cargoVehicle,speciesName,condition,gameCount,huntShare} from '../shared/hunting.js'
import {atHunter,monteroReturnMs} from '../shared/montero.js'
import {inVega,plotAt} from '../shared/vega.js'
import {shotDamage} from '../shared/ballistics.js'
import {floorY,rayLimit} from '../shared/physics.js'

const labels={head:'Cabeza',legs:'Patas',belly:'Vientre',torso:'Pecho'}
const round=x=>Math.round(x*100)/100
const near=(p,a,r)=>Math.hypot(a.x-p.x,a.y-p.y,a.z-p.z)<=r
const item=({id,species,size,points,damage,coto})=>({id,species,size,points,damage,dead:true,...(coto&&{coto}),
 value:huntValue({species,size,points,damage})})

// Solo la sala pública tiene fauna. Una pieza está en el suelo, en manos de
// alguien o en un vehículo. La recogida retira el original en el mismo turno.
export class Hunting{
 constructor(match){
  this.match=match
  this.wild=createWildlife()
  this.plotOwners=new Map()
  this.drops=new Map()
 }
 tick(now,dt,players){
  this.wild.tick(now,dt,players,this.match.cars)
  for(const [id,a] of this.drops)if(now-a.deadAt>=carcassMs)this.drops.delete(id)
  for(const p of players){
   const h=p.hunt
   if(h?.mode!=='skin')continue
   if(!near(p,h.origin,1.3)||p.jump){
    this.drop(p)
    this.match.notice(p,'Despiece interrumpido · La pieza sigue en el suelo')
   }else if(now-h.started>=skinMs){
    const parts=gameParts(h.animal)
    ;(p.gameBag??=[]).push(...parts)
    delete p.hunt
    const net=parts.reduce((sum,t)=>sum+t.price-huntShare(t.price,t.coto,p.id),0)
    this.match.notice(p,'Despiece guardado · '+net+' monedas en tienda')
   }
  }
 }
 // Un cartucho causa una sola herida por animal. El primer obstáculo
 // (incluido un coche o un jugador) limita también el rayo de caza.
 trace(hits,o,d,limit,gun,p){
  const found=this.wild.trace(o,d,limit)
  if(!found||found.distance>=limit)return limit
  const {animal,zone,distance}=found
  if(!this.match.huntMission.canHit(p,animal))return distance
  const impact=hits.get(animal)??{zone,amount:0}
  if(zone==='head')impact.zone=zone
  impact.amount+=shotDamage(gun,'torso',distance)
  hits.set(animal,impact)
  return distance
 }
 hit(p,a,{zone,amount}){
  if(a.dead)return
  this.wild.hit(a,zone,amount,this.match.now)
  // El coto se fija al caer, antes de que alguien recoja o mueva la pieza.
  if(a.dead&&!a.locked){
   const plot=plotAt(a.x,a.z)?.id,owner=this.plotOwners.get(plot)
   if(owner)a.coto={plot,owner}
  }
  if(a.dead)this.match.capture?.(p,huntRecord(a,zone,this.match.now))
  const price=a.dead?huntValue(a).whole:0
  const status=!a.dead?'Herido':a.locked?condition(a)+' · Para el Cazador':
   !p.huntUnlocked?'Completa «Doce puntas»':condition(a)+' · '+(price-huntShare(price,a.coto,p.id))+' monedas'
  this.match.notice(p,speciesName(a)+' · '+labels[zone]+' · '+status)
 }
 // El movimiento solo se publica a observadores cercanos, fuera de las
 // bases fiables de jugadores, a menos frecuencia que una partida normal.
 visible(p){
  const list=[]
  const add=a=>{
   if(!near(p,a,245))return
   list.push([a.id,a.species==='deer'?1:0,a.size,a.points,round(a.x),round(a.y),round(a.z),
    round(a.yaw),a.state,round(a.speed||0),round(a.head||0),a.damage||0,a.dead?a.deadAt:0,
    ...(a.dead?[{...(a.value??huntValue(a)),...(a.locked&&{reserved:true}),...(a.coto&&{coto:a.coto})}]:[])])
  }
  if(inVega(p.x,p.z))for(const a of this.wild.animals.values())add(a)
  for(const a of this.drops.values())add(a)
  return list
 }
 // Altas, muertes, recogidas y salidas de alcance son fiables. Entre ellas
 // solo se actualiza el movimiento, sin reenviar los cuerpos ni sus precios.
 publish(socket,p,now){
  if(!socket.data.wildlifeKey&&!this.drops.size&&!inVega(p.x,p.z))return
  const rows=this.visible(p)
  const key=rows.map(a=>a[0]+'@'+a[12]).join(',')
  if(key!==(socket.data.wildlifeKey??'')){
   socket.data.wildlifeKey=key
   socket.emit('wildlife',rows,now)
  }else{
   const living=rows.filter(a=>a[8]!=='dead')
   if(living.length)socket.volatile.emit('wildlife',living,now,true)
  }
 }
 release(a,p){
  this.drops.set(a.id,{...a,x:p.x,y:floorY(p),z:p.z,yaw:p.yaw,state:'dead',deadAt:this.match.now})
 }
 drop(p){
  if(!p.hunt)return
  this.release(p.hunt.animal,p.hunt.origin??p)
  delete p.hunt
 }
 eject(c){
  if(!c.cargo)return
  this.release(c.cargo,c)
  for(const a of c.extraCargo??[])this.release(a,c)
  delete c.cargo
  delete c.extraCargo
  delete c.cargoClaim
 }
 action(p,{action,id}){
  const m=this.match,now=m.now,h=p.hunt
  if(p.team||p.bot||p.jump||p.vehicle||p.barSeat!=null||p.boardSeat!=null||p.vegaBusy||
   p.trading||p.vault||p.dead||p.smoke||p.cinematic||!p.connected)return
  if(h&&(h.mode==='skin'||now-h.started<liftMs))return
  const notice=text=>m.notice(p,text)
  const mission=m.missionFor(p)
  if(mission){
   if(mission!==m.huntMission||!mission.canHandle(p,action,id))return
  }else if(!p.huntUnlocked)return notice('Completa «Doce puntas» frente al cuartel para recoger caza')
  if(action==='sell'&&h?.mode==='carry'&&h.animal.id===id&&atHunter(p)){
   return m.counter?.sellToHunter(p)
  }
  if(action==='drop'&&h)return this.drop(p)
  if(action==='load'||action==='unload'){
   if(!!h!==(action==='load'))return
   const c=cargoVehicle(m.cars,p,!h)
   if(!c||c.id!==id)return notice('Acércate a un vehículo libre')
   if(h){
    if(c.cargo)(c.extraCargo??=[]).push(h.animal)
    else c.cargo=h.animal
    delete p.hunt
    notice(c.vespino?'Pieza atada al Vespino':c.montero?'Montero · '+gameCount(c)+'/3 piezas':'Pieza en el maletero')
   }else{
    p.hunt={mode:'carry',animal:c.cargo,started:now}
    p.input.firing=p.input.aim=false
    p.reloadAt=0
    if(c.extraCargo?.length)c.cargo=c.extraCargo.shift()
    else delete c.cargo
    delete c.cargoClaim
   }
   if(c.montero&&!mission)c.returnAt=now+monteroReturnMs
   m.emit('parked',m.carState(c))
   return
  }
  if(action!=='skin'&&action!=='take'||h&&action!=='skin')return
  const source=this.drops.has(id)?this.drops:this.wild.animals
  let animal=h?.animal
  if(!h){
   const body=source.get(id)
   if(body?.locked&&mission!==m.huntMission)return notice('Ciervo reservado para el Cazador')
   if(!body?.dead||!near(p,body,pickupRange(body))||now-body.deadAt>=carcassMs)return notice('La pieza ya no está a tu alcance')
   const dx=body.x-p.x,dy=body.y+.4-p.y-1.25,dz=body.z-p.z,r=Math.hypot(dx,dy,dz)
   if(r>.1&&rayLimit(p.x,p.y+1.25,p.z,dx/r,dy/r,dz/r,r,true,false)<r-.15)return notice('Hay un obstáculo')
   animal=body.value?body:item(body)
  }
  if(animal.id!==id)return
  const skin=action==='skin'
  if(skin){
   const kg=gameParts(animal).reduce((sum,t)=>sum+t.weight,0)
   if(load(p)+kg>CAPACITY+.0001)return notice('Necesitas '+kg.toFixed(2)+' kg libres en la mochila')
  }
  if(!h)source.delete(id)
  p.reloadAt=0
  p.input.aim=p.input.firing=false
  p.hunt={animal:item(animal),mode:skin?'skin':'carry',started:now,
   ...(skin&&{origin:{x:p.x,y:p.y,z:p.z,yaw:p.yaw}})}
 }
}

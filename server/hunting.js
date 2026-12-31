import {createWildlife,huntValue,carcassMs,pickupRange,speciesCodes,fallMs,wildlifeRange} from '../shared/wildlife.js'
import {huntRecord} from '../shared/captures.js'
import {bagCapacity,load,ITEMS} from '../shared/catalog.js'
import {skinMs,liftMs,gameParts,cargoVehicle,cargoPiece,speciesName,condition,gameCount,huntShare,
 illegalGame,poachingLocked,poachingNotice,smallGame,smallGameLot,animalWeight} from '../shared/hunting.js'
import {atHunter,monteroReturnMs} from '../shared/montero.js'
import {inVega,plotAt,canMoveVega,vegaHeight} from '../shared/vega.js'
import {huntTowerFootprint} from '../shared/huntTowers.js'
import {baitError} from '../shared/huntBait.js'
import {lynxNotice} from './lynxNotice.js'
import {shotDamage} from '../shared/ballistics.js'
import {floorY,rayLimit} from '../shared/physics.js'

const labels={head:'Cabeza',legs:'Patas',belly:'Vientre',torso:'Pecho',wings:'Ala'}
const round=x=>Math.round(x*100)/100
const near=(p,a,r)=>Math.hypot(a.x-p.x,a.y-p.y,a.z-p.z)<=r
const item=({id,species,size,points,damage,coto,visited,catchInfo})=>({id,species,size,points,damage,dead:true,...(coto&&{coto}),...(visited&&{visited}),
 ...(catchInfo&&{catchInfo}),
 value:huntValue({species,size,points,damage})})

// Solo la sala pública tiene fauna. La recogida retira el original en el
// mismo turno en que la pieza va a la mochila o a los brazos del cazador.
export class Hunting{
 constructor(match){
  this.match=match
  this.wild=createWildlife()
  this.plotOwners=new Map()
  this.drops=new Map()
 }
 tick(now,dt,players){
  this.wild.tick(now,dt,players,this.match.cars,this.drops)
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
    if(parts.length)this.match.publicCoins?.work?.(p,'skin')
    const net=parts.reduce((sum,t)=>sum+t.price-huntShare(t.price,t.coto,p.id),0)
    this.match.notice(p,'Despiece guardado · '+net+' monedas en tienda')
   }
  }
 }
 // Un cartucho causa una sola herida por animal. El primer obstáculo
 // (incluido un coche o un jugador) limita también el rayo de caza.
 trace(hits,o,d,limit,gun,p){
  const lesson=this.match.huntMission
  const found=this.wild.trace(o,d,limit,lesson.owner===p&&lesson.loaned)
  if(!found||found.distance>=limit)return limit
  const {animal,zone,distance}=found
  if(!lesson.canHit(p,animal))return distance
  // Incluso si la dispersión alcanza dos bandadas, solo se cobra un buitre.
  if(animal.species==='vulture'&&!hits.has(animal)){
   for(const a of hits.keys())if(a.species==='vulture')return distance
  }
  const impact=hits.get(animal)??{zone,amount:0}
  if(zone==='head')impact.zone=zone
  impact.amount+=shotDamage(gun,'torso',distance)
  hits.set(animal,impact)
  return distance
 }
 hit(p,a,{zone,amount}){
  if(!this.wild.hit(a,zone,amount,this.match.now))return false
  // El coto se fija al caer, antes de que alguien recoja o mueva la pieza.
  if(a.dead&&!a.locked&&!illegalGame(a)&&!smallGame(a)){
   const plot=plotAt(a.x,a.z)?.id,owner=this.plotOwners.get(plot)
   if(owner)a.coto={plot,owner}
  }
  if(a.dead){
   // deadAt se reinicia al soltar la pieza. La autoría y el instante de
   // la baja pertenecen al tiro mortal, incluso si otro jugador la recoge.
   a.catchInfo={hunter:p.name,at:this.match.now,weight:animalWeight(a),zone,damage:a.damage}
   this.match.capture?.(p,huntRecord(a,zone,this.match.now))
  }
  const price=a.dead?huntValue(a).whole:0
  // La baja ocurre una sola vez. La misma pieza puede cambiar de manos
  // o pasar por el maletero tantas veces como se quiera.
  if(price>0&&!a.locked&&p.huntUnlocked&&!p.huntPermit&&!poachingLocked(p,a)){
   this.match.publicCoins?.work?.(p,smallGame(a)?'smallGame':'hunt')
  }
  const status=!a.dead?'Herido':a.locked&&a.species==='boar'?'Déjalo en la senda':
   a.locked?condition(a)+' · Para el Cazador':
   !p.huntUnlocked?'Completa «Doce puntas»':poachingLocked(p,a)?poachingNotice:
   condition(a)+' · '+(price-huntShare(price,a.coto,p.id))+' monedas'
  this.match.notice(p,speciesName(a)+' · '+labels[zone]+' · '+status)
  return true
 }
 // El movimiento solo se publica a observadores cercanos, fuera de las
 // bases fiables de jugadores, a menos frecuencia que una partida normal.
 visible(p){
  const list=[]
  const add=a=>{
   if(!near(p,a,wildlifeRange))return
   list.push([a.id,speciesCodes.indexOf(a.species),a.size,a.points,round(a.x),round(a.y),round(a.z),
    round(a.yaw),a.state,round(a.speed||0),round(a.head||0),a.damage||0,a.dead?a.deadAt:0,
    ...(a.dead?[{...(a.value??huntValue(a)),...(a.locked&&{reserved:true}),...(a.coto&&{coto:a.coto}),
     ...(a.fallHeight&&{fallHeight:a.fallHeight})}]:[])])
  }
  if(inVega(p.x,p.z))for(const a of this.wild.animals.values())add(a)
  for(const a of this.drops.values())add(a)
  return list
 }
 // Altas, muertes, recogidas y salidas de alcance son fiables. Entre ellas
 // solo se actualiza el movimiento, sin reenviar los cuerpos ni sus precios.
 publish(socket,p,now){
  if(this.wild.lures.size||socket.data.baitKey){
   const points=[]
   if(inVega(p.x,p.z))for(const bait of this.wild.lures.values()){
    const {id,x,z,at,arrival,species}=bait,own=id===p.id
    // Los demás ven el alimento en el suelo. Solo quien lo colocó
    // recibe el tiempo de su espera, sin publicar la identidad del dueño.
    if(own||Math.hypot(p.x-x,p.z-z)<80)points.push({species,x,z,at,...(own&&{arrival})})
   }
   const key=points.map(b=>b.at+'@'+b.x+','+b.z).join('|')
   if(key!==(socket.data.baitKey??'')){
    socket.data.baitKey=key
    socket.emit('huntBaits',points)
   }
  }
  if(!socket.data.wildlifeKey&&!this.drops.size&&!inVega(p.x,p.z))return
  const rows=this.visible(p)
  const key=rows.map(a=>a[0]+'@'+a[12]+(a[13]?.eaten?'!':'')).join(',')
  if(key!==(socket.data.wildlifeKey??'')){
   socket.data.wildlifeKey=key
   socket.emit('wildlife',rows,now)
  }else{
   const living=rows.filter(a=>a[8]!=='dead')
   if(living.length)socket.volatile.emit('wildlife',living,now,true)
  }
 }
 placeBait(p,id){
  const m=this.match,wild=this.wild
  if(typeof id!=='string'||!Object.hasOwn(p.bag,id)||!(p.bag[id]>0)||ITEMS[id]?.type!=='lure')return
  const problem=baitError(p,id)
  if(problem)return m.notice(p,problem)
  const {species,name}=ITEMS[id],lynx=species==='lynx'
  if(wild.lures.has(p.id))return m.notice(p,'Ya tienes un cebo puesto. Espera a que se consuma.')
  const x=p.x-Math.sin(p.yaw)*1.15,z=p.z-Math.cos(p.yaw)*1.15
  if(Math.abs(p.y-vegaHeight(p.x,p.z))>.25||huntTowerFootprint(x,z,.42)||!canMoveVega(p,x,z)||m.carAt(x,z)){
   return m.notice(p,'Busca terreno libre delante de ti en la Vega.')
  }
  const place=()=>{
   if(p.dead||!p.connected||m.players.get(p.id)!==p||!(p.bag[id]>0)||wild.lures.has(p.id))return false
   const bait=wild.lure({id:p.id,species,x,z,at:m.now},p.cabins)
   if(!bait){
    if(lynx)lynxNotice(m,p,wild.lynxBlock(m.now))
    else m.notice(p,'Busca un claro con sitio para que se acerque el animal.')
    return false
   }
   m.consume(p,id,1)
   m.notice(p,name+' colocado · Busca un puesto de espera')
   return true
  }
  if(lynx)return this.reserveLynxBait?.(p,place)
  if(place())m.inventory?.save(p)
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
 action(p,{action,id,mount}){
  const m=this.match,now=m.now,h=p.hunt
  if(p.team||p.bot||p.jump||p.vehicle||p.barSeat!=null||p.boardSeat!=null||p.vegaBusy||
   p.trading||p.vault||p.dead||p.smoke||p.cinematic||!p.connected)return
  if(h&&(h.mode==='skin'||now-h.started<liftMs))return
  const notice=text=>m.notice(p,text)
  const mission=m.missionFor(p)
  if(action==='bait'){
   if(mission&&mission===m.huntMission&&!h)return mission.placeSample(p,id)
   if(!mission&&!h)return this.placeBait(p,id)
   return
  }
  if(mission){
   if(mission!==m.huntMission||!mission.canHandle(p,action,id))return
  }else if(!p.huntUnlocked)return notice('Completa «Doce puntas» frente al cuartel para recoger caza')
  if(action==='drop'&&h)return this.drop(p)
  if(poachingLocked(p,h?.animal))return notice(poachingNotice)
  if(!mission&&atHunter(p)&&p.ambushUnlocked&&!p.huntPermit){
   if(!p.taxidermySeen&&['taxidermyIntro','sell','sellSmall'].includes(action))return m.counter?.introduceTaxidermy(p)
   if(p.taxidermySeen&&action==='taxidermy')return m.counter?.orderTrophy(p,id,mount)
  }
  if(action==='sellSmall'&&!mission&&!h&&atHunter(p))return m.counter?.sellSmall(p,id)
  if(action==='sell'&&h?.mode==='carry'&&h.animal.id===id&&atHunter(p)){
   return m.counter?.sellToHunter(p)
  }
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
    const animal=cargoPiece(c,p)
    if(poachingLocked(p,animal))return notice(poachingNotice)
    p.hunt={mode:'carry',animal,started:now}
    p.input.firing=p.input.aim=false
    p.reloadAt=0
    if(animal!==c.cargo)c.extraCargo.splice(c.extraCargo.indexOf(animal),1)
    else if(c.extraCargo?.length)c.cargo=c.extraCargo.shift()
    else delete c.cargo
    delete c.cargoClaim
   }
   if(c.montero&&!mission)c.returnAt=now+monteroReturnMs
   if(!mission){
    m.inventory?.save(p)
    m.fleet?.checkpoint()
   }
   m.emit('parked',m.carState(c))
   return
  }
  if(action!=='skin'&&action!=='take'||h&&action!=='skin')return
  const source=this.drops.has(id)?this.drops:this.wild.animals
  let animal=h?.animal
  if(!h){
   const body=source.get(id)
   if(body?.locked&&mission!==m.huntMission)return notice('Pieza reservada para el Cazador')
   if(!body?.dead||!near(p,body,pickupRange(body))||now-body.deadAt>=carcassMs)return notice('La pieza ya no está a tu alcance')
   if(body.eaten)return notice('Los buitres han estropeado la pieza')
   if(poachingLocked(p,body))return notice(poachingNotice)
   if(body.fallHeight&&now-body.deadAt<fallMs(body.fallHeight))return
   const dx=body.x-p.x,dy=body.y+.4-p.y-1.25,dz=body.z-p.z,r=Math.hypot(dx,dy,dz)
   if(r>.1&&rayLimit(p.x,p.y+1.25,p.z,dx/r,dy/r,dz/r,r,true,false,false,p.cabins)<r-.15)return notice('Hay un obstáculo')
   animal=body.value?body:item(body)
  }
  if(animal.id!==id)return
  const skin=action==='skin'
  if(skin&&(illegalGame(animal)||smallGame(animal)))return notice('Esta pieza no se puede despiezar')
  if(smallGame(animal)){
   const lot=smallGameLot(animal)
   if(load(p)+lot.weight>bagCapacity(p)+.0001)return notice('Necesitas '+lot.weight.toFixed(2)+' kg libres en la mochila')
   source.delete(id)
   ;(p.gameBag??=[]).push(lot)
   return notice(lot.name+' en la mochila · '+lot.price+' monedas')
  }
  if(skin){
   const kg=gameParts(animal).reduce((sum,t)=>sum+t.weight,0)
   if(load(p)+kg>bagCapacity(p)+.0001)return notice('Necesitas '+kg.toFixed(2)+' kg libres en la mochila')
  }
  if(!h)source.delete(id)
  p.reloadAt=0
  p.input.aim=p.input.firing=false
  p.hunt={animal:item(animal),mode:skin?'skin':'carry',started:now,
   ...(skin&&{origin:{x:p.x,y:p.y,z:p.z,yaw:p.yaw}})}
 }
}

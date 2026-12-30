import {animalWeight,condition,speciesName} from '../shared/hunting.js'
import {wallSlots,floorSlots} from '../shared/taxidermy.js'
import {furnitureLocal} from '../shared/furniture.js'

const date=new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',day:'2-digit',month:'2-digit',year:'numeric'})
const time=new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit',second:'2-digit'})
const zones={head:'la cabeza',torso:'el pecho',belly:'el vientre',legs:'las patas',wings:'el ala'}
const mass=n=>n<1?Math.round(n*1000)+' g':n.toLocaleString('es-ES',{maximumFractionDigits:2})+' kg'

export function trophyCard(t){
 const info=t.catchInfo
 const recorded=info?.weight>0&&Number.isFinite(info.weight)
 const kg=recorded?info.weight:animalWeight(t)
 const weight=kg>0?(recorded?'':'Peso estimado · ')+mass(kg):'Peso sin registrar'
 const hunter=info?.hunter?((t.species==='partridge'||t.species==='pigeon'?'Cazada':'Cazado')+' por '+info.hunter):'Cazador sin registrar'
 const stamp=Number.isSafeInteger(info?.at)&&info.at>0&&info.at<=8640000000000000?
  date.format(info.at)+' · '+time.format(info.at):'Fecha sin registrar'
 const detail=[]
 if(t.species==='deer')detail.push(t.points?t.points*2+' puntas':'Sin cuernas')
 else if(t.species==='boar')detail.push('Colmillos de talla '+t.points)
 else if(t.size)detail.push('Talla '+Math.round(t.size*100)+' %')
 if(zones[info?.zone])detail.push('Tiro en '+zones[info.zone])
 if(Number.isFinite(info?.damage))detail.push(condition({species:t.species,damage:info.damage}))
 return {title:speciesName(t),weight,hunter,stamp,detail:detail.join(' · ')}
}

// La distancia se mide al centro del soporte. Al mirar entre dos piezas
// cercanas se prefiere la más centrada y se evita el parpadeo al girar.
export function nearbyTrophy(cabin,position,yaw,previous){
 if(!cabin?.room)return null
 const {x,z}=furnitureLocal(cabin,position.x,position.z)
 yaw-=(cabin.rot??0)*Math.PI/2
 const fx=-Math.sin(yaw),fz=-Math.cos(yaw)
 let best=null,score=Infinity
 function check(t,slot){
  if(!t)return
  const dx=slot.x-x,dz=slot.z-z
  const distance=Math.hypot(dx,dz)
  if(!distance||distance>2.25)return
  const facing=(dx*fx+dz*fz)/distance
  if(facing<.6)return
  const cost=distance+3*(1-facing)-(t===previous ? .08 : 0)
  if(cost<score){score=cost;best=t}
 }
 const {walls,floor}=cabin.room
 for(let i=0;i<wallSlots.length;i++)check(walls[i],wallSlots[i])
 for(let i=0;i<floorSlots.length;i++){
  const place=floorSlots[i]
  if(floor[i]?.kind==='shelf'&&(x-place.x)*Math.sign(place.x)>0)continue
  check(floor[i]?.trophy,place)
 }
 return best
}

export function createTrophyCard(hud){
 const card=document.createElement('aside')
 card.id='trophyCard'
 card.hidden=true
 card.setAttribute('role','status')
 card.setAttribute('aria-atomic','true')
 card.innerHTML='<header><strong></strong><b></b></header><span></span><time></time><small></small>'
 hud.append(card)
 const [head,hunter,stamp,detail]=card.children
 let current=null
 return (cabin,position,yaw)=>{
  const t=nearbyTrophy(cabin,position,yaw,current)
  if(t===current)return
  current=t
  card.hidden=!t
  if(!t)return
  const data=trophyCard(t)
  head.firstElementChild.textContent=data.title
  head.lastElementChild.textContent=data.weight
  hunter.textContent=data.hunter
  stamp.textContent=data.stamp
  detail.textContent=data.detail
 }
}

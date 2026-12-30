import {point,pond} from './charca.js'
import {START as HOME} from './housing.js'
import {bonanzaGate,atBonanza,atArquilloExit} from './n322.js'
import {docks,deep,inWater,parking,beach} from './arquillo.js'
import {rollFish} from './fish.js'
import {missingTackle} from './tackle.js'
import {discardPlan,missingGrams} from './fishSpace.js'

const [x,z]=point(0,6.65)
export const START={x,y:pond.y,z,yaw:Math.atan2(x-pond.x,z-pond.z)}
export const TITLE='El negocio del sedal'
export const GATE=bonanzaGate
export const isFishing=m=>m?.kind==='fishing'||m?.kind==='angling'
export const drivingLesson=m=>m?.kind==='fishing'&&m.phase==='drive'
export const fishingPose=m=>isFishing(m)&&!drivingLesson(m)
const investor='Inversor Misterioso'
function scene(...lines){
 let end=0
 return lines.map(line=>{
  const [actor,text,duration]=Array.isArray(line)?line:[investor,line]
  const start=end
  end+=duration??Math.ceil(text.length/10)+2.4
  return [start,end,actor,text]
 })
}
const intro=scene(
 'Anda, ven. Aquí es donde se me ocurren los negocios. Me siento a pescar y se me olvida el teléfono.',
 ['Tú','¿Y no le da miedo que se le escape alguna oportunidad?'],
 'Lo que me da miedo es que me espantes las carpas. Toma mi caña. Tapa el anzuelo con miga de pan.',
 'Lanza al centro. Cuando se hunda el corcho, da un tirón corto y recoge a vueltas. Sin dejar flojo el sedal.'
)
const invite=scene(
 '¡Mira qué carpa! En esta charca las conocemos a todas. Devuélvela, que esta mañana ya la he pescado yo.',
 ['Tú','¿Y dónde se saca uno de los grandes?'],
 'En el Arquillo. Allí tengo un barco. Del motor me encargo yo.',
 '¿Ves el Ribera granate? Conduce tú. Tira por la nacional, pasa el Bonanza y sigue hasta el desvío de la laguna.'
)
// El reloj de la charla solo corre con el alumno al volante. La radio
// sigue en el coche incluso si se apea a mitad de una anécdota.
const road=scene(
 'Despacio con los baches, que en la guantera llevo medio Brasil.',
 ['Tú','¿En billetes?'],
 'En planos. Mira, ese doblez de ahí es el Amazonas.',
 'Una vez vendí en Manaos seis pisos con vistas al río.',
 ['Tú','¿Los seis daban al Amazonas?'],
 'Solo el primero. Pero le puse un espejo al balcón de enfrente.',
 ['Tú','¿Y los otros cinco?'],
 'Se asomaban por turnos. Una comunidad estupenda.',
 'Aquí quise hacer lo mismo con vistas a la charca de Angelón.',
 ['Tú','¿Y qué pasó?'],
 'Que el único que se interesó fue un crío pelirrojo.',
 'Me preguntó si con el bajo entraba el derecho a poner cangrejeras.',
 ['Tú','Ese sí que sabe negociar.'],
 'Me ofreció dos kilos de cangrejos de entrada. Aún me lo estoy pensando.'
)
export function roadAside(m,now){
 if(!drivingLesson(m)||m.drivingAt==null)return
 const elapsed=(now-m.drivingAt+(m.drivenMs??0))/1000-1.5
 const row=road.find(([a,b])=>elapsed>=a&&elapsed<b)
 if(row)return {speaker:row[2],text:row[3],age:(elapsed-row[0])*1000}
}
// El barrido y la travesía forman una sola cinemática que se puede saltar.
export const PAN_SECONDS=6
export const LAND_MS=4300,HOLD_MS=LAND_MS*.6
export const onShore=m=>m?.phase==='ride'&&m.boardedAt==null
const ride=scene(
 [null,'',PAN_SECONDS],
 ['Tú','¿No decía que esto tenía motor?'],
 'Dos cilindros. Uno en cada pernera. Con estos gemelos remonté yo el Amazonas buscando terrenos.',
 'En Brasil compré un solar en la mismísima orilla. Iba a hacer tres áticos y una piscina en la azotea.',
 ['Tú','¿Y llegó a hacer la piscina?'],
 'Se me adelantó el río. Cuando volví con el albañil, al solar ya se llegaba en barca.',
 'Ahora alquilo las barcas. Hay que saber diversificar. Anda, prueba ahí, junto al cambio de color.'
)
const dry=[
 scene('Ni tocarlo. Cambia la miga y vuelve a lanzar, que ahí abajo hay una perca como mi maletín.'),
 scene(['Tú','Llevamos dos y el corcho no se ha movido.'], 'La tercera es la buena. Eso me dijo a mí el del segundo solar.'),
 scene('Nada. Hoy no firman ni los peces. Recoge, que te llevo a Robledo.')
]
const back=scene(['Tú','¿Y si vuelvo otro día?'],
 'Pasa el Bonanza por la nacional. En la playeta coges un hidropedal y lo devuelves donde lo encontraste.')
const goodbye=reserved=>scene(
 'Trae mi caña, que la tengo desde lo del Amazonas. En Súper M y en el estanco tienes cañas y cebos. Uno por lance, pique o no.',
 'En Todos contra todos te compran allí los peces enteros. Pagan por especie y peso.',
 reserved?'Por cierto, lo de tu piso sigue según lo previsto. Pronto avanzarán las obras. Aquí no sube el río.':
 'Y piénsatelo, que las viviendas se acaban. A este paso, en cuanto vuelvas de pescar no me queda ni una.',
 ['Tú',reserved?'Guárdeme una barca por si acaso.':'A ver si voy a ser yo el que pique.']
)
const films={intro,invite,ride,return:back,outro:goodbye(false),paid:goodbye(true)}
export function dialogue(m){
 return m.phase==='dry'?dry[m.tries-1]:films[m.phase==='outro'&&m.reserved?'paid':m.phase]
}
export const fishingFilm=m=>isFishing(m)&&!!dialogue(m)
const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
export const canLearn=p=>!p.fishingDone&&!p.vehicle&&!p.jump&&!p.vault&&!p.team&&!p.hunt&&gap(p,START)<2.4&&Math.abs(p.y-START.y)<1.9
export const atGate=atBonanza
export const atLakeAccess=p=>atGate(p)||atArquilloExit(p)
export const canLeave=p=>Math.abs(p.x-parking.x)<=15&&Math.abs(p.z-parking.z)<5.5
export const dockAt=p=>nearestDock(p,4.8)
export function nearestDock(p,radius=7.5){
 const i=docks.reduce((best,d,i)=>gap(p,d)<gap(p,docks[best])?i:best,0)
 return gap(p,docks[i])<=radius?i:-1
}
// Se embarca por el pantalán actual, aunque se saliera por otro. La clase
// del Inversor tiene su propia embarcación y no ocupa plazas de pesca libre.
export function dockCrew(players,dock){
 if(dock<0)return
 let full
 for(const p of players){
  const boat=p.fishing??p.pedal
  if(!(boat?.kind==='angling'||boat?.free)||boat.passenger||dockAt(p.fishing??p)!==dock)continue
  if(!boat.mate)return p
  full=p
 }
 return full
}
function phase(m,name,now,ms=0){
 m.phase=name;m.since=now
 m.duration=dialogue(m)?.at(-1)[1]*1000||ms
}
export function learn(now,reserved=false){
 const m={kind:'fishing',...START,started:now,reserved,tries:0,dock:0}
 phase(m,'intro',now)
 return m
}
export function board(now,dock){
 return {kind:'angling',started:now,phase:'boat',since:now,dock,...docks[dock],lake:true,speed:0}
}
export function moveBoat(m,dt,input){
 if(m.passenger||m.mateFishing)return
 const forward=input.forward||0,right=input.right||0
 m.yaw-=right*dt*1.72
 m.speed+=((forward>0?6.5:3.6)*forward-m.speed)*Math.min(1,dt*4)
 const x=m.x-Math.sin(m.yaw)*m.speed*dt,z=m.z-Math.cos(m.yaw)*m.speed*dt
 if(inWater(x,z,1.8)){m.x=x;m.z=z}
 else m.speed=0
}
function passage(m,now,skip=false){
 const returning=m.phase==='return',a=returning?deep:docks[m.dock],b=returning?docks[m.dock]:deep
 const lead=returning?0:PAN_SECONDS*1000
 if(!skip&&now-m.since<lead){
  Object.assign(m,beach,{speed:0})
  return
 }
 m.boardedAt??=Math.min(m.since+lead,now)
 const duration=m.duration-lead
 const u=skip?1:Math.min(1,(now-m.since-lead)/duration)
 const dx=b.x-a.x,dz=b.z-a.z
 Object.assign(m,{x:a.x+dx*u,z:a.z+dz*u,y:0,yaw:Math.atan2(-dx,-dz),speed:Math.hypot(dx,dz)*1000/duration})
}
export function driveLesson(m,now,car,driving){
 if(!drivingLesson(m))return false
 if(!driving||!car?.investor||car.id!==m.carId||car.destroyed){
  if(m.drivingAt!=null){
   m.drivenMs=(m.drivenMs??0)+now-m.drivingAt
   delete m.drivingAt
  }
  return false
 }
 m.drivingAt??=now
 if(!atGate(car))return false
 m.radioStartedAt=car.radioStartedAt??m.drivingAt
 delete m.drivingAt
 delete m.drivenMs
 delete m.carId
 m.lake=true
 phase(m,'ride',now)
 passage(m,now)
 return true
}
function missed(m,now){
 m.missed=true
 phase(m,m.kind==='angling'?'boat':'bait',now)
}
// Tanto la picada como la captura se resuelven aquí, nunca con datos del cliente.
export function stepFishing(m,now,p,dt=0,input={},skip=false,rng=Math.random){
 if(m.phase==='boat'){moveBoat(m,dt,input);return}
 // Una preparación abandonada no puede inmovilizar a la pareja para siempre.
 // El anzuelo todavía no ha entrado al agua y se conserva el cebo.
 if(m.mate&&(m.phase==='bait'||m.phase==='cast')&&now-m.since>=45000)return phase(m,'boat',now)
 if(m.phase==='ride'||m.phase==='return')passage(m,now,skip)
 if(m.phase==='reel'&&now-m.lastPull>3200)return missed(m,now)
 if(!m.duration||now-m.since<m.duration&&!(skip&&fishingFilm(m)))return
 switch(m.phase){
  case 'intro':return phase(m,'bait',now)
  case 'wait':
   if(m.lake&&m.kind==='fishing'){m.tries++;return phase(m,'dry',now)}
   if(m.lake&&rng()<.23)return missed(m,now)
   return phase(m,'bite',now,m.lake?2700:4900)
  case 'bite':return missed(m,now)
  case 'catch':
   delete m.fish;delete m.released
   return phase(m,m.lake?'boat':'invite',now)
  case 'invite':
   phase(m,'drive',now)
   return 'spawn'
  case 'ride':
   Object.assign(m,deep,{speed:0})
   return phase(m,'bait',now)
  case 'dry':
   if(m.tries<3)return phase(m,'bait',now)
   phase(m,'return',now)
   return passage(m,now)
  case 'return':
   delete m.boardedAt
   delete m.radioStartedAt
   Object.assign(m,HOME,{lake:false,speed:0})
   return phase(m,'outro',now)
  case 'outro':return 'done'
 }
}
export function fishAction(m,now,p,expected,rng=Math.random){
 if(m.phase!==expected||m.duration&&now-m.since>=m.duration)return
 const free=m.kind==='angling'
 switch(m.phase){
  case 'boat':
   if(dockAt(m)>=0)return 'dock'
   if(!p.fishingDone||missingTackle(p))return
   m.missed=false;m.speed=0
   return phase(m,'bait',now)
  case 'bait':
   m.missed=false
   return phase(m,'cast',now)
  case 'cast':
   if(now-m.since<800)return
   if(free){
    if(!p.fishingDone||missingTackle(p))return phase(m,'boat',now)
    // El cebo se pierde cuando el anzuelo entra en el agua, incluso sin picada.
    if(--p.bag.bait===0)delete p.bag.bait
    phase(m,'wait',now,4000+Math.floor(rng()*8500))
    return 'launched'
   }
   return phase(m,'wait',now,m.lake?5400:3600)
  case 'bite':
   m.progress=0;m.lastPull=now
   return phase(m,'reel',now)
  case 'reel':{
   if(now-m.lastPull<260||now-m.lastPull>3200)return
   m.lastPull=now
   m.progress=Math.min(1,m.progress+.2)
   if(m.progress<1)return
   m.fish=rollFish(now+'-'+(p.id??'solo'),rng,!free)
   if(free&&missingGrams(p,m.fish)>0)return phase(m,'space',now)
   landFish(m,now,p,!free)
  }
 }
}
function landFish(m,now,p,released){
 m.released=released
 if(!released)(p.fishBag??=[]).push(m.fish)
 // Al decidir ya está en la mano. Continúa la misma animación.
 const held=m.phase==='space'?Math.min(HOLD_MS,now-m.since):0
 phase(m,'catch',now-held,LAND_MS)
}
export function chooseCatch(m,now,p,v,drop){
 if(m.kind!=='angling'||m.phase!=='space'||v?.phase!=='space'||!m.fish||v.fishId!==m.fish.id)return
 if(v.release===true)return landFish(m,now,p,true)
 const plan=discardPlan(p,m.fish,v.discard)
 if(!plan||(!drop&&plan.some(row=>row.slot!=null)))return
 for(const row of plan){
  if(row.lot){
   const bag=p[row.item+'Bag']
   bag.splice(bag.indexOf(row.lot),1)
  }else if(row.slot==null){
   if((p.bag[row.item]-=row.count)===0)delete p.bag[row.item]
  }
  drop?.(row)
 }
 landFish(m,now,p,false)
}
export function place(p,at){
 Object.assign(p,{x:at.x,y:at.y,z:at.z,yaw:at.yaw,pitch:0,jump:0,vx:0,vz:0,vy:0,deck:null,vault:null})
}
export function arrive(p,car,slot=0){
 const point=car||p
 const saved={x:point.x,y:point.y,z:point.z,yaw:point.yaw,car,slot}
 if(car){
  // Dos hileras en los laterales y un paso despejado en el centro.
  const side=slot%2?1:-1
  Object.assign(car,{x:parking.x+side*(4+Math.floor(slot/2)%4*3),y:0,z:-4110+Math.floor(slot/8)*4.6,
   yaw:Math.PI,driver:null,speed:0,steer:0,lakeOwner:p.id??'solo'})
  delete car.returnAt
  p.vehicle=null
 }
 place(p,beach)
 return saved
}
export function depart(p,saved){
 const {x,y,z,car}=saved,yaw=saved.yaw+Math.PI
 if(car){
  delete car.lakeOwner
  Object.assign(car,{x,y,z,yaw,speed:0,steer:0})
 }
 place(p,{x,y,z,yaw})
}

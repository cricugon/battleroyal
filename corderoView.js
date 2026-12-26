import {beacon} from './mowingField.js'
import {ground} from './world.js'
import {charangaMusic,sheepdogBark} from './sound.js'
import {createCorderoField} from './corderoField.js'
import {createCorderoCook} from './corderoCook.js'
import {createCorderoScene} from './corderoScene.js'
import * as lamb from './shared/cordero.js'
import {sceneLines} from './shared/corderoStory.js'

const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const layby={x:304,z:-1541}
const where={intro:'Pista polideportiva',stop:'Camino del cementerio',handoff:'Parque · Pista polideportiva',thanks:'Explanada del Bar Nuevo',party:'Bar Nuevo · La Amapola'}
const steps={
 wood:['Recoge la leña junto a los árboles.','Coger leña'],
 logs:['Lleva los palos hasta la hoguera.','Colocar la leña'],
 fire:['Prende la leña para calentar la sartén.','Encender el fuego'],
 oil:['Echa un buen chorro de aceite.','Echar aceite'],
 garlic:['Dora los ajos en el aceite.','Añadir ajos'],
 meat:['Echa la carne en la sartén.','Añadir la carne'],
 salt:['Dale su punto de sal.','Echar sal'],
 stir1:['Remueve la carne para que se dore.','Dar una vuelta'],
 stir2:['Dale una segunda vuelta a la carne.','Remover otra vez'],
 wine:['Echa un chorro de vino Tío Boquije a la carne.','Echar vino Tío Boquije'],
 stir3:['Remueve la carne para repartir el vino.','Dar otra vuelta'],
 stir4:['Dale una última vuelta antes de retirar la sartén.','Dar la última vuelta'],
 pan:['Retira la sartén del fuego.','Coger la sartén'],
 carryPan:['Lleva la sartén a la parte trasera de la pickup.','Cargar sartén'],
 carry:['Lleva la oveja a la parte trasera de la pickup.','Subir la oveja'],
 outbound:['Acércate agachado a una oveja sin que te vean el pastor ni el perro.','Coger oveja']
}
function objective(m,p,car){
 const atWheel=p.vehicle===m.carId
 const truck={point:car||lamb.PARK,kind:'pickup',label:'Pickup',radius:1.9}
 if(!car||car.destroyed||m.phase==='board')return {...truck,line:'Sube a la pickup del Camino de Viveros.'}
 if(m.phase==='outbound'){
  if(distance(car,lamb.FIELD)>42){
   if(!atWheel)return {...truck,line:'Vuelve a la pickup para acercarla al rebaño.'}
   return {point:layby,line:'Sigue la ruta por Huertas. Pasado el cementerio, mira a la izquierda.',label:'Rebaño',radius:4,route:'flock'}
  }
  if(atWheel)return {point:layby,line:'Aparca junto al camino. Baja y acércate agachado al rebaño.',label:'Rebaño',radius:4}
  return {point:lamb.FLOCK[lamb.nearestSheep(p)],label:'Oveja',radius:1.1}
 }
 if(m.phase==='carry'||m.phase==='carryPan')return {point:lamb.tailgate(car),label:'Caja de la pickup',radius:1.25,kind:'dump'}
 if(m.phase==='return'||m.phase==='deliver'){
  if(!atWheel)return {...truck,line:'Sube a la pickup para llevar la '+(m.phase==='return'?'oveja al parque.':'sartén al bar.')}
  if(m.phase==='deliver')return {point:lamb.BAR,kind:'dump',label:'Bar Nuevo',radius:lamb.BAR_RADIUS,route:'bar',line:'Sube la sartén a la explanada del Bar Nuevo.'}
  return {point:lamb.PARK,kind:'dump',label:'Parque',radius:lamb.PARK_RADIUS,route:m.fined?'flock':'back',
   line:m.fined||distance(car,lamb.PARK)<280?'Lleva la oveja al parque junto a la pista.':'Vuelve al parque por el cuartel o sigue el camino hasta la N-322.'}
 }
 const logs=m.phase==='wood'
 return {point:logs?lamb.WOOD:lamb.FIRE,label:logs?'Leña':'Hoguera',radius:1.35,
  line:p.vehicle?'Baja de la pickup junto a la pista.':undefined}
}
export function createCorderoView(scene,driverModel,impact){
 const movie=createCorderoScene(scene,driverModel)
 let field,cook,marker,loadingId,bark,bite,active=false
 function hide(){
  if(marker)marker.group.visible=marker.diamond.visible=false
  movie.hide()
  field?.dispose()
  cook?.dispose()
  field=cook=bark=bite=loadingId=null
  active=false
  charangaMusic()
 }
 function mark(p,playing,now,{point,kind='load',label,radius=1.8,route}){
  p.corderoMarker={x:point.x,z:point.z,kind,label,route,mission:'cordero'}
  const gap=distance(p,point)
  if(!playing||gap>165)return
  if(!marker){
   marker=beacon()
   scene.add(marker.group,marker.diamond)
  }
  marker.group.visible=true
  marker.diamond.visible=gap>radius
  marker.update({...point,y:ground(point.x,point.z)},kind,now,radius)
 }
 function aside(m,now){
  const shout=m.dogKilledAt??m.alertAt
  if(shout==null||now-shout>=lamb.ESCAPE_MS||!['outbound','carry','return'].includes(m.phase))return
  return {speaker:'Pastor',age:now-shout,text:m.dogKilledAt!=null?
   '¡Mi perro! ¡Ven aquí, sinvergüenza, que te parto el palo en las costillas!':
   '¡Suelta la oveja, so ladrón! ¡Que te parto el palo en las costillas!'}
 }
 function paint(p,m,car,playing,now){
  p.corderoMarker=loadingId=null
  if(marker)marker.group.visible=marker.diamond.visible=false
  if(m?.kind!=='cordero'){
   if(active)hide()
   if(m||!p.corderoEligible)return
   mark(p,playing,now,{point:lamb.START,kind:p.corderoBusy?'busy':'start',radius:lamb.START_RADIUS})
   if(lamb.canStartCordero(p))return {near:true,prompt:'Empezar misión',action:p.corderoBusy?null:'corderoStart',
    line:p.corderoBusy?'Fabio ya ha mandado a alguien a por el cordero.':'Fabio necesita ayuda para la comida de San Antonio.'}
   return
  }
  const {phase}=m,t=Math.max(0,(now-m.since)/1000)
  active=true
  charangaMusic(playing&&phase==='party'?t:undefined,playing&&(phase==='handoff'||phase in lamb.DURATIONS||phase==='deliver'||phase==='thanks'))
  if(lamb.isFilm(phase)){
   field?.hide()
   cook?.hide()
   const row=sceneLines(m)?.find(([a,b])=>t>=a&&t<b)
   return {film:true,where:where[phase],row,view:movie.update(m,t,row)}
  }
  movie.paint(m,p,car,now)
  const frame={mission:m,player:p,car,now}
  if(phase==='outbound'&&distance(p,lamb.FIELD)<130||['carry','return'].includes(phase))field??=createCorderoField(scene)
  field?.update(frame)
  if(phase in lamb.DURATIONS||phase==='deliver')cook??=createCorderoCook(scene,driverModel)
  const view=cook?.update(frame)
  if(m.actionAt!=null)return {film:true,where:steps[phase][1],view}
  if(phase==='return'&&now-m.loadedAt<850)loadingId=m.carId
  const obj=objective(m,p,car)
  const [instruction,prompt]=steps[phase]||[]
  let line=obj.line||instruction,remaining
  if(m.alertAt!=null&&m.escapedAt==null){
   remaining=Math.max(0,lamb.ESCAPE_MS-(now-m.alertAt))
   line=m.sheep==null?'¡Te ha visto! Coge una oveja y sal del prado.':'¡Sal del prado con la oveja! Aléjate del rebaño.'
  }
  if(m.dogAttackAt!=null&&m.dogKilledAt==null){
   const elapsed=now-m.dogAttackAt,beat=Math.floor(elapsed/960)
   if(playing&&bark!==beat){bark=beat;sheepdogBark(distance(p,lamb.dogAt(m)))}
   if(playing&&m.dogBiteAt!=null&&bite!==m.dogBiteAt){
    bite=m.dogBiteAt
    impact.animate([{opacity:.95},{opacity:0}],{duration:480})
   }
   remaining=Math.max(0,Math.min(remaining??Infinity,lamb.DOG_MS-elapsed))
   line='¡El perro te ataca! Dispárale antes de que se agote el tiempo.'
   obj.point=lamb.dogAt(m)
   obj.label='Perro pastor'
  }
  mark(p,playing,now,obj)
  const action=lamb.canAct(m,p,car)?'corderoAct':null
  if(!action&&remaining==null)line+='  '+Math.round(distance(p,obj.point))+' m'
  return {film:false,line,action,prompt,remaining}
 }
 return {title:lamb.TITLE,paint,aside,hide,get loadingId(){return loadingId}}
}

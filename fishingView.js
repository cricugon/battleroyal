import {beacon} from './mowingField.js'
import {pedaloMusic} from './sound.js'
import {createFishingScene} from './fishingScene.js'
import {createArquillo} from './arquillo.js'
import {inLake,docks,parking,beach} from './shared/arquillo.js'
import {bagCapacity} from './shared/catalog.js'
import {monteroFishingNotice} from './shared/montero.js'
import {missingTackle,practiceWeight} from './shared/tackle.js'
import {atRobledoExit,atArquilloExit,east} from './shared/n322.js'
import {inCubillo,mechanic} from './shared/cubillo.js'
import {START,TITLE,GATE,canLearn,atGate,dialogue,canLeave,nearestDock,dockAt,dockCrew,isFishing,drivingLesson,onShore} from './shared/fishing.js'

const lakeName='Laguna del Arquillo'
const boats=docks.map((d,dock)=>({...d,dock}))
const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const baitCount=p=>p.bag?.bait===1?'1 cebo':(p.bag?.bait??0)+' cebos'
const kg=n=>Number(n.toFixed(3)).toLocaleString('es-ES')+' kg'
function hint(m,t,p){
 const free=m.kind==='angling'
 switch(m.phase){
  case 'boat':{
   if(dockAt(m)>=0){
    if(m.passenger)return ['Vas de acompañante. Podrás pescar cuando salgáis del pantalán.','Bajar a la playeta']
    if(m.mate)return ['Tú llevas el timón. Alejaos del pantalán para pescar los dos.','Bajar a la playeta']
    if(p.lakePlayers)return ['Espera aquí si quieres que suba alguien más. Usa los controles de movimiento para salir.','Atracar y bajar']
    return ['Avanza y gira con los controles de movimiento. Solo puedes bajar en la playeta.','Atracar y bajar']
   }
   const range=Math.round(gap(m,beach))
   const need=missingTackle(p)
   const result=m.missed&&t<4?'Se ha escapado. ':''
   if(m.mate){
    const role=m.passenger?'Acompañante':m.mateFishing?'Tu compañero pesca. El hidropedal está parado':'Llevas el timón'
    return [result+role+' · '+(need||baitCount(p))+' · Playeta a '+range+' m',need?null:'Pescar']
   }
   if(need)return [result+need+' Vuelve a la playeta ('+range+' m) y pasa por Súper M o el estanco.']
   return [result+baitCount(p)+' · Playeta a '+range+' m · Atraca allí para bajar.','Pescar']
  }
  case 'bait':return [m.missed?'Se soltó. Ceba otra vez y tira al hundirse el corcho.':
   !m.lake?'Aprieta una miga de pan alrededor del anzuelo.':
   free?baitCount(p)+' · Gastas uno al lanzar. Espacio libre · '+kg(Math.max(0,bagCapacity(p)-(p.weight??practiceWeight(p)))):
   'Lance '+(m.tries+1)+' de 3 · Prueba suerte en aguas profundas.','Poner cebo']
  case 'cast':return [t<.8?'Preparando el anzuelo…':'Lleva la caña hacia atrás y lanza el sedal.',t>=.8?'Lanzar':null]
  case 'wait':return ['Vigila el corcho. Espera a que se hunda.']
  case 'bite':return ['¡Pica! Da un tirón antes de que suelte el cebo.','Clavar el anzuelo']
  case 'reel':return ['Pulsa varias veces para recoger sedal. Mantén la tensión.','Recoger · '+Math.round(m.progress*5)+'/5']
  case 'space':return ['El pez no cabe en la mochila. Decide si quieres hacer sitio.']
  case 'catch':return [m.fish.name+' · '+kg(m.fish.weight)+' · '+(!free?'Devuélvela a la charca.':m.released?
    'Vuelve al agua.':(p.lakeTrip===true?m.fish.price+' monedas · ':'')+'En la mochila.')]
 }
}
export function createFishingView(scene,driverModel){
 const light=beacon(),movie=createFishingScene(scene,driverModel)
 scene.add(light.group,light.diamond)
 let lake
 function hide(){
  pedaloMusic()
  light.group.visible=light.diamond.visible=false
  movie.dispose()
  lake?.dispose()
  lake=null
 }
 function paint(p,m,playing,now,car){
  pedaloMusic(m,now,playing)
  light.group.visible=light.diamond.visible=false
  p.fishingMarker=null
  p.lakeBoat=null
  const active=isFishing(m),water=active?m.lake:inLake(p.x,p.z)
  if(water){
   lake??=createArquillo(scene)
   lake.update(now/1000)
   // En el barrido aún se ven todos amarrados. Al zarpar, el primero
   // acompaña al Inversor hasta la vuelta y deja su amarre vacío.
   const sailing=m?.kind==='fishing'&&!onShore(m)
   const moored=boats.filter(b=>(!active||gap(m,b)>2.8&&(!sailing||b.dock!==m.dock))&&
    !p.lakePlayers?.some(q=>q.pedal&&gap(q,b)<2.8))
   movie.paint(p,now,moored)
  }else if(lake){
   lake.dispose()
   lake=null
   movie.paint(p,now,[])
  }
  if(drivingLesson(m)){
   movie.hide()
   const driving=p.vehicle===m.carId
   const destination=driving?GATE:car
   const line=driving?'Sigue la N-322 hasta el Arquillo, tras el Bonanza y la ITV':'Sube al Ribera granate con el Inversor'
   if(!destination)return {title:TITLE,line}
   const distance=gap(p,destination),radius=driving?5:1.75
   const label=driving?'Acceso al Arquillo':'Ribera del Inversor'
   p.fishingMarker={x:destination.x,z:destination.z,kind:'dump',mission:'fishing',label,trip:true}
   if(playing&&distance<220){
    light.group.visible=true
    light.diamond.visible=distance>radius
    light.update(destination,'dump',now,radius)
   }
   return {title:TITLE,line:line+' · '+Math.round(distance)+' m'}
  }
  if(active){
   const t=Math.max(0,(now-m.since)/1000),lines=dialogue(m)
   const row=lines?.find(([a,b])=>t>=a&&t<b)??lines?.at(-1)
   const pose=m.phase==='boat'?{...m,x:p.x,z:p.z,yaw:p.yaw}:m
   const view=movie.update(pose,t,row)
   if(m.mate)p.lakeBoat=movie.boat
   const where=water?lakeName:m.phase==='outro'?'Casa del Inversor · Calle Mayor':'Parque de Angelón'
   if(lines)return {film:true,title:TITLE,row,where,view}
   const [line,prompt]=hint(m,t,p)
   return {title:m.kind==='angling'?lakeName:TITLE,view,line,prompt,action:prompt?'fishingAct':null}
  }
  movie.hide()
  if(m)return
  const cubillo=inCubillo(p.x,p.z)
  const destination=water?parking:p.fishingDone?cubillo?east:GATE:START
  const distance=gap(p,destination)
  const title=water||p.fishingDone?lakeName:TITLE
  p.fishingMarker={...destination,kind:water?'dump':'start',mission:'fishing',label:title}
  if(playing&&distance<155){
   const radius=water?1.6:p.fishingDone?3.3:2.1
   light.group.visible=true
   light.diamond.visible=distance>radius
   light.update(destination,p.fishingMarker.kind,now,radius)
  }
  if(water){
   if(canLeave(p))return p.lakeFromCubillo?
    {near:true,title,line:'Regresa a la N-322 junto al taller.',action:'lakeExit',prompt:'Volver a El Cubillo'}:
    {near:true,title,line:'Regresa por la N-322 a Venta Bonanza.',action:'lakeExit',prompt:'Volver a Robledo'}
   const dock=nearestDock(p)
   if(dock>=0){
    const rider=p.lakePlayers&&dockCrew(p.lakePlayers,dock)
    if(rider?.pedal.mate)return {near:true,title,line:'Las dos plazas están ocupadas. Prueba en otro pantalán.'}
    if(rider)return {near:true,title,line:'Queda una plaza. Para ir a solas, elige otro pantalán.',action:'lakeBoard',prompt:'Subir de acompañante'}
    return {near:true,title,line:'Elige un hidropedal en la playeta. Vuelve al aparcamiento para salir.',action:'lakeBoard',prompt:'Subir al hidropedal'}
   }
   return {near:true,title,line:'Acércate a los hidropedales o vuelve al aparcamiento.'}
  }
  if(canLearn(p))return {near:true,title,line:'El Inversor Misterioso quiere enseñarte a pescar.',action:'fishingStart',prompt:'Empezar misión'}
  if(cubillo&&p.id==='solo'&&gap(p,mechanic)<3)return {near:true,title:'Taller García González',line:'Entra en Todos contra todos para probar un kart con el Mecánico.'}
  if(atGate(p))return {near:true,title:'N-322 · Venta Bonanza',line:'¿Quieres ir a El Cubillo o a la laguna del Arquillo?',action:'roadChoice',prompt:'Elegir destino'}
  if(atRobledoExit(p))return {near:true,title:'N-322 · Robledo',line:'¿Volver a Robledo por la Venta Bonanza?',action:'roadHome',prompt:'Volver a Robledo'}
  if(atArquilloExit(p)){
   if(!p.fishingDone)return {near:true,title:lakeName,line:'Completa «'+TITLE+'» en la charca de Angelón para viajar.'}
   const warning=monteroFishingNotice(p.vehicle,'lake')
   if(warning)return {near:true,title,line:warning}
   return {near:true,title,
    line:missingTackle(p)?missingTackle(p)+' Equípate en Súper M o el estanco.':baitCount(p)+' · Tu vehículo te esperará en la playeta.',
    action:'lakeTravel',prompt:'Ir a la laguna del Arquillo'}
  }
 }
 return {paint,hide}
}

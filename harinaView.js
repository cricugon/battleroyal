import {createHarinaScene} from './harinaScene.js'
import {START,START_RADIUS,PARK,TITLE,canStartHarina,isFilm} from './shared/harina.js'
import {sceneLines} from './shared/harinaStory.js'
import {POVEDILLA,JUNCTION,ALCARAZ,HORCAJO} from './shared/povedilla.js'
import {beacon} from './mowingField.js'
import {ground} from './world.js'
import {routeMetres} from './harinaRoute.js'

const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const altar={...START,kind:'start',mission:'harina',label:TITLE}
const busy={...altar,kind:'busy',label:'El cura está ocupado'}
const patrol='Control · Alcaraz'
function location(phase,t){
 if(phase==='load')return 'Parroquia de Povedilla'
 if(phase==='intro'||phase==='finish'){
  if(phase==='finish'&&t>=12&&t<29)return 'Sacristía · Robledo'
  return 'Iglesia de la Purísima'
 }
 return patrol
}
function guide(phase,p){
 if(phase==='home')return 'Entrega la harina al cura en la calle Correos, junto al atrio.'
 if(phase==='return'){
  if(p.x<JUNCTION.x-130)return 'Vuelve a Robledo por la N-322.'
  if(p.z>JUNCTION.z-30)return 'Frena y gira a la izquierda hacia Alcaraz.'
  if(p.z<ALCARAZ.z+220)return '¡Alto! Detente junto a la patrulla de Alcaraz.'
  return 'Sigue por la N-322 hacia Robledo.'
 }
 if(p.z<JUNCTION.z-220){
  if(p.z>ALCARAZ.z-280)return 'Deja Alcaraz a tu izquierda y sigue hasta el desvío de Povedilla.'
  if(p.z>HORCAJO.z-300)return 'Sigue por la nacional hasta Alcaraz.'
  return 'Toma la N-322 hacia Horcajo y Alcaraz. Sigue la ruta del radar.'
 }
 if(p.x>JUNCTION.x-40)return 'Reduce la velocidad. Gira a la derecha hacia Povedilla.'
 return 'Sigue hasta la entrada de Povedilla. Te esperan en la parroquia.'
}

export function createHarinaView(scene,driverModel){
 const film=createHarinaScene(scene,driverModel),light=beacon()
 scene.add(light.group,light.diamond)
 function hide(){
  light.group.visible=light.diamond.visible=false
  film.hide()
 }
 function paint(p,job,car,playing,now){
  p.harinaMarker=null
  light.group.visible=light.diamond.visible=false
  if(job&&job.kind!=='harina'){film.hide();return}
  if(job&&isFilm(job.phase)){
   const t=Math.max(0,(now-job.since)/1000)
   const row=sceneLines(job)?.find(([start,end])=>t>=start&&t<end)
   return {film:true,row,where:location(job.phase,t),view:film.update(job,t,row)}
  }
  if(job&&playing)film.paint(job,p,car,now)
  else film.hide()
  let point,line
  if(!job)point=p.harinaBusy?busy:altar
  else if(!car||p.vehicle!==job.carId||job.phase==='board'){
   const q=car??(job.checkpoint?POVEDILLA:PARK)
   point={x:q.x,y:q.y,z:q.z,mission:'harina',kind:'car',label:'Cupra FR'}
   line=job.checkpoint?'Sube al Cupra con la harina para volver a Robledo.':
    distance(p,START)<8?'Sal por la puerta principal y sube al Cupra negro del cura.':'Sube al Cupra negro marcado en el radar.'
  }else{
   const out=job.phase==='outbound',back=job.phase==='return'
   point={...(out?POVEDILLA:back?ALCARAZ:PARK),mission:'harina',route:true,
    kind:out?'load':back?'checkpoint':'dump',label:out?'Parroquia':back?'Alcaraz':'Iglesia de Robledo'}
   line=guide(job.phase,p)
   if(back&&now-job.loadedAt<4900)line='Punto de control guardado. Vuelve a Robledo.'
  }
  p.harinaMarker=point
  const gap=distance(point,p),radius=!job?START_RADIUS:point.kind==='car'?1.84:5
  if(playing&&gap<175){
   light.group.visible=true
   light.diamond.visible=gap>radius
   light.update({...point,y:point.y??ground(point.x,point.z)},point.kind,now,radius)
  }
  if(!job&&canStartHarina(p))return {near:true,prompt:'Empezar misión',action:p.harinaBusy?null:'harinaStart',
   line:p.harinaBusy?'El cura ya ha prestado el Cupra.':'El cura necesita que le traigas harina de Povedilla.'}
  if(job)return {line:line+'  '+Math.round(point.route?routeMetres(p,job.phase):gap)+' m'}
 }
 return {paint,hide}
}

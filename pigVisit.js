import {createPigBarn} from './pigBarnView.js'
import {createJosuaView} from './josuaView.js'
import {beacon} from './mowingField.js'
import {barnDoor,demoPen,inPigBarn,josuaStart,nearPigBarn,pigPens,penPoint} from './shared/pigBarn.js'
import {besideJosua,atStation,areaLabel} from './shared/pigVisit.js'
import {TITLE,pigTasks} from './shared/josua.js'
import {CARE_DONE,PIG_AREA} from './shared/pigCare.js'
import {inNava} from './shared/nava.js'

const gap=(p,t)=>Math.hypot(p.x-t.x,p.z-t.z)
const chores=mask=>pigTasks.map((_,i)=>i).filter(i=>!(mask&(1<<i)))
const distance=(p,t)=>gap(p,t)>1.58?' · '+Math.round(gap(p,t))+' m':''
const stepLabel=i=>'Faena '+(i+1)+' de 4'
const waiting={title:TITLE,near:true,line:'Vuelve a Josua en la entrada.'}

export function createPigVisit(scene,driverModel,solo){
 const josua=createJosuaView(scene,driverModel)
 const light=beacon(),penLight=beacon()
 scene.add(light.group,light.diamond,penLight.group,penLight.diamond)
 let building
 function clear(){
  for(const lamp of [light,penLight])lamp.group.visible=lamp.diamond.visible=false
 }
 function hide(){clear();josua.hide()}
 function paint(p,m,playing,now){
  clear()
  const run=m?.kind==='pigs'?m:null
  p.pigDemoMask=run&&!run.pen?(1<<run.index)-1:0
  p.pigMarker=null
  const farm=p.pigFarm,mine=pigPens[p.pigPen-1],inside=inPigBarn(p.x,p.z)
  const nearby=nearPigBarn(p.x,p.z)
  const allowed=!solo&&!p.team&&(mine||p.navaOwned?.length)
  const pens=p.pigPens??[]
  if(!building&&inNava(p.x,p.z))building=createPigBarn(scene)
  building?.update(p,pens,now)
  const movie=josua.paint(p,m,playing,now,pens)
  if(movie)return movie
  if(solo||m&&!run||p.dead||!inNava(p.x,p.z))return
  const mark=(t,kind='load',r=1.48,lamp=light)=>{
   if(lamp===light)p.pigMarker={x:t.x,z:t.z,kind}
   if(!playing||!nearby)return
   lamp.update(t,kind,now,r)
   lamp.group.visible=true
   lamp.group.scale.y=gap(p,t)<2.5?.22:.91
   lamp.diamond.visible=gap(p,t)>2.5
  }
  if(!allowed){
   if(besideJosua(p))return {title:'Josua · La Nava',near:true,line:'Compra una parcela de secano en el Ayuntamiento para aprender a criar gorrinos.'}
   return
  }
  if(run?.phase==='work'){
   const i=run.index,t=demoPen.tasks[i],job=pigTasks[i]
   mark(t)
   return {title:TITLE+' · '+stepLabel(i),line:'Josua · '+job.tip+distance(p,t),
    action:atStation(p,t)?'pigAct':null,details:{index:i},prompt:job.label}
  }
  if(run){
   mark(josuaStart)
   if(!besideJosua(p))return {...waiting,line:waiting.line+'  '+Math.round(gap(p,josuaStart))+' m'}
   return run.phase==='offer'?{title:TITLE,line:'Josua te ofrece un corral por 3.000 monedas.',prompt:'Ver oferta',action:'pigTrade',details:{offer:true}}:
    {title:TITLE,line:'Ya has atendido a los tres gorrinos.',prompt:'Hablar con Josua',action:'pigAct'}
  }
  if(!inside){
   mark(nearby?josuaStart:barnDoor,mine?'load':'start',2.4)
   return
  }
  mark(josuaStart,mine?'load':'start',2.4)
  if(besideJosua(p)){
   if(!mine)return {title:TITLE,near:true,line:'Josua te enseña a criar gorrinos y a conseguir purín para la Nava.',prompt:'Hablar con Josua',action:'pigStart'}
   return {title:'Josua · Corral '+mine.id,near:true,line:'Gorrinos a 500 monedas. Tu corral está a '+Math.round(gap(p,mine))+' m por el pasillo.',action:'pigTrade',prompt:'Ver mi corral'}
  }
  if(!mine||!farm?.count)return
  const door=penPoint(mine,0,6)
  const heading='Corral '+mine.id+' · '+farm.count+(farm.count===1?' gorrino':' gorrinos')
  if(farm.mask===CARE_DONE){
   if(gap(p,mine)<8)return {title:heading,near:true,line:'Todo listo por hoy · Purín para '+areaLabel(farm.attended*PIG_AREA)+' guardado. Vuelve mañana.'}
   return
  }
  const todo=chores(farm.mask)
  const index=todo.find(i=>atStation(p,mine.tasks[i]))??todo[0]
  const station=mine.tasks[index],job=pigTasks[index]
  const near=atStation(p,station)
  const dist=gap(p,mine)
  const target=dist>10?door:station
  mark(target,'load',1.45,penLight)
  p.pigMarker={x:target.x,z:target.z,kind:'load'}
  const warning=farm.missed>=3?'Último día para salvarlos. ':''
  const line=dist>10?'Busca el corral '+mine.id+' en el pasillo.':job.label+' · '+(4-todo.length)+'/4 hechas.'
  return {title:heading,line:warning+line+distance(p,target),near:true,
   action:near?'pigAct':null,details:{index,rev:farm.rev},prompt:job.label}
 }
 return {paint,hide}
}

import {beacon} from './mowingField.js'
import {createCrayfishScene} from './crayfishScene.js'
import * as net from './shared/crayfish.js'
import {monteroFishingNotice} from './shared/montero.js'
import {RIVER_SPOTS,RIVER_PARK,RIVER_TURN,RIVER_GATE} from './shared/river.js'
import {quarry,atQuarryGate,atRock,facingRock,inQuarry} from './shared/quarry.js'

const riverName='Río · Villanueva de la Fuente'
const quarryName='Cantera de El Horcajo'
const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const distance=(p,q)=>Math.round(gap(p,q))+' m'
const time=(m,i,now)=>Math.max(0,Math.floor((now-m.nets[i].since)/1000))
function stoneHint(p,m,now){
 const title=quarryName
 if(!inQuarry(p.x,p.z)){
  if(!m.carId&&!p.vehicle)return {title,line:'Sigue a pie o vuelve a Robledo desde Pausa.'}
  if(p.z>quarry.z+12)return {title,line:'Te has pasado. Da la vuelta y toma la entrada de la cantera.'}
  if(p.vehicle&&Math.cos(p.yaw)>.5)return {title,line:'Regreso a Robledo por la N-322. También puedes volver desde Pausa.'}
  return {title,line:(p.z<quarry.z-90?'Sigue hacia Alcaraz hasta la curva de los chopos.':'Frena y gira a la derecha antes de El Horcajo.')+' · '+distance(p,quarry)}
 }
 if(p.vehicle)return {title,line:'Aparca y baja. El frente de piedra está al fondo, junto al remolque.'}
 if(!p.pickaxe)return {title,line:'Compra el pico en Súper M o el estanco. Puedes volver a Robledo desde Pausa.'}
 if(!atRock(p))return {title,line:'Acércate a la pared del fondo junto al remolque · '+distance(p,quarry)}
 if(p.stance==='prone')return {title,line:'Incorpórate para usar el pico.'}
 if(!facingRock(p))return {title,line:'Mira de frente a la piedra para picar.'}
 const busy=p.swing?.pickaxe,hit=m.lastStone
 const gain=hit&&now-hit.at<1400?'+'+hit.amount+' · ':''
 return {title,line:gain+'Piedra × '+p.stone+' · El remolque la guarda sin límite en tu inventario.',
  action:busy?'quarryStop':'quarryMine',prompt:busy?'Dejar de picar':'Picar piedra'}
}
function stock(p){
 const n=p.bag?.liver??0
 return !p.traps||!n?'Compra '+(!p.traps?'cangrejeras':'hígado')+' en Súper M o el estanco.':
  p.traps+(p.traps===1?' red':' redes')+' · '+n+(n===1?' cebo':' cebos')
}
function drive(p,car,free){
 if(!free&&(!car?.nico||!p.vehicle))return [car,'Sube al Ribera verde con las cañas en la baca.']
 if(free&&p.vehicle&&(p.x< -525&&p.z>1700?Math.sin(p.yaw)<-.4:Math.cos(p.yaw)>.5)){
  return [RIVER_GATE,'Regreso a Robledo por la N-322. También puedes volver desde Pausa.']
 }
 if(gap(p,RIVER_PARK)<11)return [RIVER_PARK,'Frena, baja del vehículo y acércate a la orilla.']
 if(p.z<RIVER_TURN.z-42)return [RIVER_TURN,p.z<1530?
  'Sigue la N-322 por El Horcajo y Alcaraz hasta el desvío de Villanueva de la Fuente.':
  'Gira a la derecha hacia Villanueva de la Fuente, antes de Povedilla.']
 return [RIVER_PARK,p.x>-520&&p.z>RIVER_TURN.z+13?'Te has pasado. Vuelve al desvío de Villanueva.':'Baja por el ramal y aparca junto al río.']
}
function lesson(p,m,now){
 switch(m.phase){
  case 'meet':return 'Acércate a Axel para ver cómo se prepara la cangrejera.'
  case 'watch':{
   const left=net.readyIn(m,0,now)
   return left?'Espera con Axel · '+left+' s':'¡Han picado! Revisa la cangrejera con Axel.'
  }
  case 'bait':return 'Acércate al segundo puesto y ceba la red prestada con hígado de cerdo.'
  case 'set':return 'Deja la cangrejera en el agua junto a la orilla.'
  case 'wait':return time(m,1,now)<20?'Espera a que piquen · '+net.readyIn(m,1,now)+' s':
   time(m,1,now)<60?'¡Han picado! Recoge o espera hasta el minuto · '+time(m,1,now)+' s':'Saca la red. Ya no entran más cangrejos.'
 }
}
function freeHint(p,m,now,action){
 const timers=m.nets.map((n,i)=>n?'Red '+(i+1)+' · '+(time(m,i,now)<60?time(m,i,now)+' s':'lista'):'').filter(Boolean)
 const detail=action?.note??(action?.type==='lift'?'Puedes recoger desde los 20 s. Máximo a los 60 s.':
  action?.type==='set'?'Gastas un hígado al dejar la red.':stock(p))
 return (timers.length?timers.join(' / ')+' · ':action?'':'Acércate a un puesto de la orilla. ')+detail
}
export function createCrayfishView(scene,driverModel){
 const film=createCrayfishScene(scene,driverModel),lights=RIVER_SPOTS.map(()=>beacon())
 for(const l of lights)scene.add(l.group,l.diamond)
 function reset(){for(const l of lights)l.group.visible=l.diamond.visible=false}
 function hide(){reset();film.hide()}
 function paint(p,m,car,playing,now){
  reset()
  p.crayfishMarker=p.riverMarker=null
  function mark(point,kind='dump',route=false,i=0){
   if(!point)return
   const d=gap(p,point)
   const {x,y,z}=point
   if(!i)p.crayfishMarker={x,y,z,yaw:point.yaw,kind,mission:'crayfish',label:m?.kind==='river'||point===RIVER_GATE?riverName:net.TITLE,route}
   if(!playing||d>155)return
   const light=lights[i],radius=point===RIVER_PARK?6:point===RIVER_GATE?3:kind==='start'?2:1.2
   light.group.visible=d>1.5||!m
   light.diamond.visible=d>radius+1
   light.update(point,kind,now,radius)
  }
  const free=m?.kind==='river'
  if(!free&&m?.kind!=='crayfish'){
   film.hide()
   if(p.quarryAccess&&!m&&!p.team&&!p.lakeTrip){
    p.riverMarker={...RIVER_GATE,kind:'start',mission:'crayfish',label:p.crayfishDone?'Cantera y río':'Ir a la cantera'}
    mark(RIVER_GATE,'start',false,1)
    if(atQuarryGate(p)){
     const warning=monteroFishingNotice(p.vehicle,'quarry')
     return {near:true,title:'N-322 · Hacia Alcaraz',
      line:warning||(!p.vehicle?'Ven en un coche o en Vespino.':p.crayfishDone?'Cantera de El Horcajo o río de Villanueva.':'La cantera está a la derecha, antes de El Horcajo.'),
      action:p.vehicle&&!warning?(p.crayfishDone?'roadChoice':'quarryTravel'):null,prompt:p.crayfishDone?'Cantera o río':'Ir a la cantera'}
    }
   }
   if(m||p.team||!p.fishingDone||p.lakeTrip||p.savingCrayfish)return
   if(!p.crayfishDone){
    mark(net.START,p.crayfishBusy?'busy':'start')
    if(net.canStart(p))return p.crayfishBusy?{near:true,title:net.TITLE,line:'Axel está enseñando a otro pescador.'}:
     {near:true,title:net.TITLE,line:'Alguien te llama desde detrás del árbol.',action:'crayfishStart',prompt:'Empezar misión'}
    return
   }
   if(p.quarryAccess)return
   p.riverMarker={...RIVER_GATE,kind:'start',mission:'crayfish',label:'Ir al río'}
   mark(RIVER_GATE,'start',false,1)
   if(net.atGate(p)){
    const warning=monteroFishingNotice(p.vehicle,'river')
    if(warning)return {near:true,title:riverName,line:warning}
    return {near:true,title:riverName,line:p.vehicle?stock(p):'Acércate al límite conduciendo un vehículo.',
     action:p.vehicle?'riverTravel':null,prompt:'Ir al río a pescar'}
   }
   return
  }
  if(free&&p.quarryAccess&&(m.quarry||inQuarry(p.x,p.z))){
   film.hide()
   mark(quarry,'dump',true)
   p.crayfishMarker.label=quarryName
   p.crayfishMarker.quarry=true
   return stoneHint(p,m,now)
  }
  const t=Math.max(0,(now-m.since)/1000),row=net.line(m,t),title=free?riverName:net.TITLE
  const view=film.update(m,t,row,p,car,now)
  if(net.isFilm(m))return {film:true,view,title,row,where:m.phase==='intro'?'Charca · Parque de Angelón':riverName}
  if(m.phase==='drive'||free&&(p.vehicle||gap(p,RIVER_PARK)>36)){
   if(free&&!m.carId&&!p.vehicle)return {title,line:'Sigue a pie hasta el río o elige «Volver a Robledo» en la pausa.'}
   const [target,text]=drive(p,car,free)
   mark(target,'dump',target!==car)
   return {title,line:text+(target&&gap(p,target)>12?' · '+distance(p,target):'')}
  }
  const a=net.interaction(m,p,now)
  let line
  if(free){
   RIVER_SPOTS.forEach((point,i)=>mark(point,m.nets[i]?'busy':'dump',false,i))
   line=freeHint(p,m,now,a)
  }else{
   mark(RIVER_SPOTS[m.phase==='meet'||m.phase==='watch'?0:1])
   line=lesson(p,m,now)
  }
  return {title,line,action:a?.type?'crayfishAct':null,details:a?.type?{op:a.type,spot:a.spot}:null,prompt:a?.prompt}
 }
 return {paint,hide}
}

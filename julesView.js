import {beacon} from './mowingField.js'
import {ground} from './world.js'
import {stand,setAt} from './fiestaMotion.js'
import {createJules} from './julesActors.js'
import {createJulesScene,createJulesEscort,createFieldTractor} from './julesScene.js'
import {createJulesSale} from './julesSale.js'
import {julesFence,julesStart} from './shared/julesYard.js'
import {navaDemo,navaPlots,inNava,canFarmNava} from './shared/nava.js'
import {atNava,atNavaEnd,atTurn,atEntry} from './shared/vegaTravel.js'
import {atFieldPost} from './fieldPosts.js'
import {TITLE,atJules,julesLines,objective,near,workSteps} from './shared/jules.js'
import {passMs} from './shared/navaCrops.js'
import {createBikeEncounter} from './bikeIntroView.js'

const chores={readyPlow:'Labrar la tierra',readySow:'Sembrar cebada',readyFeed:'Abonar con purín'}
export function createJulesView(scene,driverModel,solo){
 const halo=beacon()
 scene.add(halo.group,halo.diamond)
 const machines=new Map()
 const son=solo?null:createBikeEncounter(scene,driverModel)
 let farmer,story,escort,last=0
 function clearFields(){
  for(const machine of machines.values())machine.hide()
  machines.clear()
 }
 function hide(){
  halo.group.visible=halo.diamond.visible=false
  if(farmer)farmer.visible=false
  story?.hide()
  escort?.hide()
  son?.hide()
  clearFields()
 }
 function animateFields(p,now){
  if(!p.navaFields||!inNava(p.x,p.z))return clearFields()
  for(const plot of navaPlots){
   const f=p.navaFields[plot.id],age=now-f?.since
   let machine=machines.get(plot.id)
   const sale=f?.tool==='sell'
   const active=f?.tool&&age>=0&&age<passMs(f)
   const origin=sale?f.buyerAt:plot.gate
   if(!active||!origin||!near(p,origin,sale?100:280)){
    if(machine){machine.hide();machines.delete(plot.id)}
    continue
   }
   if(!machine||machine.sale!==sale){
    machine?.hide()
    const driver=canFarmNava(p,plot.id)?driverModel:undefined
    machine=sale?createJulesSale(scene):createFieldTractor(scene,driver)
    machine.sale=sale
    machines.set(plot.id,machine)
   }
   if(sale)machine.update(f.buyerAt,age/1000)
   else machine.update(plot,f.tool,age/1000,f)
  }
 }
 function paint(p,m,car,playing,now){
  p.navaNow=now
  p.julesMarker=p.hiddenTractor=null
  halo.group.visible=halo.diamond.visible=false
  const run=m?.kind==='nava',drive=run&&p.vehicle===m.carId
  if(run){son?.hide();p.bikeMarker=null}
  const dt=Math.max(0,Math.min(.1,(now-last)/1000))
  last=now
  if(!solo)animateFields(p,now)
  const waiting=run&&workSteps[m.phase]&&near(p,navaDemo.gate,100)
  if(waiting||!run&&near(p,julesStart,100)){
   if(!farmer){
    farmer=createJules()
    scene.add(farmer)
   }
   const {x,z,yaw}=waiting?{x:navaDemo.gate.x+.95,z:navaDemo.gate.z-3.7,yaw:-.23}:julesFence
   setAt(farmer,x,ground(x,z),z,yaw)
   farmer.visible=true
   stand(farmer,now/1000)
  }else if(farmer)farmer.visible=false
  if(drive&&car&&['travel','drive'].includes(m.phase)){
   escort??=createJulesEscort(scene,ground)
   escort.update(car,dt)
  }else escort?.hide()
  if(run&&julesLines[m.phase]){
   if(m.phase!=='intro')p.hiddenTractor=m.carId
   const age=Math.max(0,(now-m.since)/1000)
   const row=julesLines[m.phase].find(line=>age<line[1])??julesLines[m.phase].at(-1)
   story??=createJulesScene(scene,driverModel)
   return {title:TITLE,film:true,row,where:m.phase==='intro'?'Cubillico · La era de Jules':'La Nava · Finca de Jules',view:story.update(m,age,row)}
  }
  story?.hide()
  const workshop=son?.paint(p,m,playing,now)
  if(m?.kind==='bikeIntro')return workshop
  if(m&&!run)return
  function mark(point,label,kind,radius){
   const {x,z}=point
   p.julesMarker={x,z,kind,label,mission:'jules'}
   const d=Math.hypot(p.x-x,p.z-z)
   if(playing&&d<160){
    halo.group.visible=true
    halo.diamond.visible=d>3
    halo.update({x,z,y:ground(x,z)},kind==='goal'?'load':kind==='car'?'mini':'start',now,radius)
    if(d<3)halo.group.scale.y*=.32
   }
   return Math.round(d)+' m'
  }
  const task=(line,prompt,action,title=TITLE)=>({title,near:!m,line,prompt,action,details:{phase:m?.phase}})
  if(!run){
   const shopping=!solo&&p.navaUnlocked
   if(shopping||p.vegaVisited&&!p.navaUnlocked)mark(julesStart,shopping?'Tienda de Jules':TITLE,'start',2)
   if(workshop)return workshop
   if(shopping&&atJules(p))return task('Tractores, aperos, semillas y abonos.','Tienda de Jules','julesShop','Cubillico · Jules')
   if(!p.navaUnlocked&&atJules(p))return p.vegaVisited?
    task('Jules te espera junto a la valla de la explanada.','Hablar con Jules','navaStart'):
    task('Visita primero la Vega por el camino del cementerio.')
   const guide=solo&&atFieldPost(p)
   if(guide)return task('Cultivos, rentos y actividades.','Leer guía de la '+(guide==='nava'?'Nava':'Vega'),'fieldGuide','Ayuntamiento de Robledo')
   if(solo&&(atTurn(p)||atEntry(p)||atNava(p)||atNavaEnd(p))){
    const prompt=atNava(p)?'Volver a Robledo':atNavaEnd(p)?'Ir a la Vega':p.navaUnlocked?'Elegir destino':atTurn(p)?'Ir a la Vega':'Volver a Robledo'
    return task('Puedes viajar a pie o con tu vehículo.',prompt,'navaRoute','Camino del cementerio')
   }
   return
  }
  const point=objective(m,car,drive)??m.park
  if(workSteps[m.phase]){
   const gap=mark(point,'Finca de Jules','goal',3)
   if(!near(p,navaDemo.gate,5))return task('Vuelve a la finca de Jules · '+gap)
   return task('Finca de Jules · '+({readyPlow:'1',readySow:'2',readyFeed:'3'})[m.phase]+' de 3',chores[m.phase],'navaAct')
  }
  if(!drive)return task('Sube al tractor de Jules · '+mark(point,'Tractor','car',1.65))
  if(m.phase==='travel'){
   if(solo&&atTurn(p))return task('Toma el desvío de la derecha.','Ir a la Nava con Jules','navaRoute')
   return task('Baja por Huertas y gira a la derecha hacia la Nava · '+mark(point,'La Nava','goal',4))
  }
  return task('Frena junto a la primera finca de la izquierda · '+mark(point,'Finca de Jules','goal',5))
 }
 return {paint,hide}
}

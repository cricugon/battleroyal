import {MathUtils} from 'three'
import {beacon} from './mowingField.js'
import {ground} from './world.js'
import {makeCast} from './fiestaScene.js'
import {stand,frame,narrow,setAt,talk,shot,pulse} from './fiestaMotion.js'
import {hold,piece} from './corderoModel.js'
import {createAxel} from './crayfishModels.js'
import {axeModel} from './poplarView.js'
import {createWoodFurniture} from './woodFurniture.js'
import {START} from './shared/birdSite.js'
import {REACH,atAxel,onFoot} from './shared/birds.js'
import {lowered} from './shared/stance.js'
import {inVega,vegaEntry,frontage,groves} from './shared/vega.js'
import {vegaTurn} from './shared/vegaTravel.js'
import {nearPoplar,poplars,felled} from './shared/poplar.js'
import {TITLE,GOAL,scenes,woodAside,gap,entrance} from './shared/woodLesson.js'

const {smoothstep:step}=MathUtils
function bench(){
 return piece('Mesa de trabajo de Axel',({box})=>{
  for(const x of [-.61,.61])for(const z of [-.27,.27])box(0x875338,x,.39,z,.097,.78,.087)
  for(const z of [-.27,.27])box(0x754633,0,.24,z,1.3,.092,.05)
  for(let i=0;i<5;i++)box(i%2?0xc68a50:0xd9a260,0,.81,.3-i*.15,1.52,.083,.147)
  box(0x4c6777,.46,.85,.27,.25,.15,.23)
  box(0x283644,.46,.95,.18,.27,.055,.049)
  box(0x283644,.46,.95,.32,.27,.055,.049)
  for(const x of [-.6,-.38,-.16])box(0xefd195,x,.879,-.04,.205,.048,.5)
 })
}

function actors(cast,m,p,t,row){
 const park=m.phase==='intro'||m.phase==='outro',waiting=!row&&!scenes[m.phase]
 const base=park?START:{...m.goal,x:frontage-3.1,yaw:0}
 setAt(cast.root,base.x,base.y,base.z,base.yaw)
 for(const node of cast.root.children)node.visible=false
 const kid=cast.get('axel',()=>cast.shade(createAxel()))
 kid.visible=true
 if(waiting){
  const turn=Math.atan2(p.x-base.x-1.6,p.z-base.z+1.6)
  setAt(kid,1.6,0,-1.6,turn)
  talk(stand(kid,t),t,0,{wave:pulse(t%12,1,1.7,2.1,2.9)})
  return
 }
 const player=cast.actor('driver')
 player.visible=true
 const start=row?.[0]??0,dt=t-start
 const speaking=row?step(dt,0,.27)*step(row[1]-2-t,0,.32):0
 const me=row?.[2]==='Tú',idx=scenes[m.phase].indexOf(row)
 const gift=m.phase==='gift',made=m.phase==='made',tool=m.phase==='lesson'
 const reveal=step(t,.6,2.2)
 const x=gift||made?1.18:.78
 setAt(player,-x,0,.11,1.14)
 setAt(kid,x,0,-.17,-1.08)
 const a=stand(kid,t),b=stand(player,t+.4)
 const gesture=pulse(dt,.1,.76,2.4,3.8)
 talk(a,t,me?0:speaking,{wave:park&&idx===0?gesture:0,show:!park&&idx===2?gesture:0,open:idx===3?gesture:0})
 talk(b,t,me?speaking:0,{open:me?gesture*.88:0})
 b.Head.rotateX(.21)
 a.Head.rotateX(-.17)
 if(tool){
  const axe=cast.get('hacha',axeModel),give=step(t,scenes.lesson[1][0],scenes.lesson[1][0]+2.5)
  axe.visible=true
  setAt(axe,.48-.89*give,.71+.27*give+.14*Math.sin(Math.PI*give),.16,1.22)
  axe.rotation.z=-.42+.86*give
  hold(a,1,axe,0,.09,0,1-step(give,.32,.8))
  hold(b,-1,axe,0,.03,0,step(give,.2,.6))
 }
 if(gift||made){
  const prop=gift?cast.get('mesa',bench):cast.get('leñero',()=>createWoodFurniture('rack'))
  prop.visible=true
  setAt(prop,0,0,-.23,-.26*(1-reveal))
  prop.scale.setScalar(.012+.988*reveal)
  if(gift){
   const axe=cast.get('hacha',axeModel)
   axe.visible=true
   setAt(axe,-.24,.91,.036,0)
   axe.rotation.set(0,0,-1.54)
   axe.scale.setScalar(reveal)
  }
  a.Head.rotateX(.35*reveal)
  b.Head.rotateX(.18*reveal)
 }
 const w=1+.64*narrow()
 if(me)return frame(base,player,1.52,-.72,.05,1.49)
 if(park&&idx>0)return frame(base,kid,1.74,.65,-.04,1.46)
 if(tool&&idx===1)return shot(base,-.25,1.32,1.94*w,0,1.05,.03)
 const d=gift||made?3.5:2.9
 return shot(base,.3-.44*step(dt,0,8),1.43+.22*step(dt,0,9),w*(d-.3*step(t,0,6)),0,.94,0)
}

function nextTree(p,now){
 let best,dist=Infinity
 for(const tree of poplars){
  const d=gap(p,tree)
  if(d<dist&&!felled(p.poplars?.[tree.id],now)){best=tree;dist=d}
 }
 return best
}
export function createWoodView(scene,driverModel){
 const halo=beacon()
 scene.add(halo.group,halo.diamond)
 let cast
 function hide(){
  halo.group.visible=halo.diamond.visible=false
  cast?.dispose()
  cast=null
 }
 function paint(p,m,car,playing,now){
  const run=m?.kind==='wood'
  if(!run)hide()
  else halo.group.visible=halo.diamond.visible=false
  if(m&&!run)return
  const mark=(point,label,kind='load',radius=2)=>{
   p.birdMarker={x:point.x,z:point.z,kind,label,mission:'wood'}
   const range=gap(p,point)
   if(playing&&range<140){
    halo.group.visible=true
    halo.diamond.visible=range>3
    halo.update(point.y==null?{...point,y:ground(point.x,point.z)}:point,kind,now,radius)
    if(range<=3)halo.group.scale.y*=.34
   }
   return Math.round(range)+' m'
  }
  const task=(line,prompt,action)=>({near:true,title:TITLE,line,prompt,action})
  if(!run&&p.birdsDone&&!p.birdsPending&&!p.birdGear?.birds.length&&!inVega(p.x,p.z)){
   mark(START,TITLE,'start',REACH)
   if(atAxel(p))return task('Axel quiere enseñarte las choperas de la Vega.',p.woodDone?'Repetir con Axel':'Hablar con Axel','woodStart')
  }
  if(!run||m.phase==='cut'){
   const tree=onFoot(p)&&!p.birdBlocked&&nearPoplar(p,p.poplars,now)
   const count=run?'Leña cortada · '+m.cut+' / '+GOAL:'Madera · '+(p.wood?.logs??0)
   if(run){
    cast??=makeCast(scene,m.goal,driverModel)
    actors(cast,m,p,(now-m.since)/1000)
    if(m.readyAt)return task('¡Veinte maderas! Axel tiene algo para ti.')
   }
   if(p.swing||p.woodPending)return task(count+' · Cortando…')
   if(tree){
    if(lowered(p))return task('Ponte de pie para cortar leña.')
    const hits=p.poplars?.[tree.id]?.hits??0
    return task(count,'Cortar leña · '+(hits===5?1:hits+1)+'/5','woodChop')
   }
   if(!run)return
   const target=nextTree(p,now)
   if(!target)return task('No quedan chopos en pie. Vuelven a crecer en 24 horas.')
   const range=mark(target,'Chopo','load',.74)
   return task(count+' · Acércate y mira al tronco · '+range)
  }
  const t=Math.max(0,(now-m.since)/1000)
  if(scenes[m.phase]){
   const row=scenes[m.phase].find(([a,b])=>t>=a&&t<b)
   cast??=makeCast(scene,START,driverModel)
   const view=actors(cast,m,p,t,row)
   return {title:TITLE,film:true,view,row,where:m.phase==='intro'||m.phase==='outro'?'Parque de Angelón':'Chopera · La Vega'}
  }
  if(m.phase==='craft'){
   cast??=makeCast(scene,m.goal,driverModel)
   actors(cast,m,p,t)
   return task('Inventario → Mesa de trabajo → Leñero · 20 maderas','Abrir inventario','woodBag')
  }
  if(cast)hide()
  if(m.phase==='drive'&&car){
   const nearby=groves.find(g=>gap(car,entrance(g))<12)
   if(nearby||p.vehicle){
    const goal=nearby?entrance(nearby):m.goal
    const text=nearby?(p.vehicle?'Frena y baja del Ribera':'Acércate a la entrada'):'Aparca junto a la chopera'
    return task(text+' · '+mark(goal,'Chopera','load',3))
   }
  }
  if(p.vehicle!==m.carId)return task('Sube al Ribera con Axel · '+mark(car??m.park,'Ribera','mini'))
  if(m.phase==='travel')return task('Sigue Huertas hasta el desvío · '+mark(vegaTurn,'La Vega','load',4))
  if(m.phase==='return')return task('Vuelve por el camino a Robledo · '+mark(vegaEntry,'Robledo','return',4))
  return task('Aparca en el parque de Angelón · '+mark(m.park,'Parque de Angelón','return',5))
 }
 return {title:TITLE,aside:woodAside,paint,hide}
}

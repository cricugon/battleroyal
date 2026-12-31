import {MathUtils,Matrix4,Quaternion,Vector3} from 'three'
import {beacon} from './mowingField.js'
import {ground} from './world.js'
import {makeCast} from './fiestaScene.js'
import {stand,frame,narrow,setAt,talk,shot,pulse} from './fiestaMotion.js'
import {piece} from './corderoModel.js'
import {armIK} from './online/avatarArms.js'
import {closedHand} from './firstPersonGloves.js'
import {createAxel} from './crayfishModels.js'
import {axeModel} from './poplarView.js'
import {createWoodFurniture} from './woodFurniture.js'
import {START} from './shared/birdSite.js'
import {REACH,atAxel,onFoot} from './shared/birds.js'
import {birdWait,saleFirst} from './shared/birdSales.js'
import {lowered} from './shared/stance.js'
import {inVega,vegaEntry,frontage,groves} from './shared/vega.js'
import {vegaTurn} from './shared/vegaTravel.js'
import {nearPoplar,felled,treeHits,treeLimit} from './shared/poplar.js'
import {TITLE,GOAL,scenes,woodAside,gap,entrance,freeChopError,cuttingTool} from './shared/woodLesson.js'
import {TITLE as henTitle,hasHenRequirements,henAside} from './shared/henLesson.js'
import {createHenLessonView} from './henLessonView.js'
import {woodSaleScene} from './woodSaleScene.js'
import {woodBuyer} from './shared/woodBuyer.js'
import {nearFurnitureStall,vendorPoint,furnitureDisplay} from './shared/streetMarket.js'
import {marketLines} from './shared/marketIntro.js'

const {smoothstep:step}=MathUtils
const marketTitle='Mercadillo de Mayor'
function marketScene(p,m,now){
 const t=Math.max(0,(now-m.since)/1000)
 const row=marketLines.find(r=>t<r[1])??marketLines.at(-1),index=marketLines.indexOf(row)
 const [start,end]=row
 p.marketBeat={t,index,speaking:pulse(t,start,start+.24,end-2.45,end-2.16)}
 const base={...vendorPoint,y:ground(vendorPoint.x,vendorPoint.z)},portrait=narrow()
 const approach=step(t,0,3.8)
 // Al mencionar la mesa recorre la exposición real, con los demás
 // muebles a su espalda. Luego vuelve al tendero para el regateo.
 let view
 if(index===2&&t-start>1.3&&end-t>1.4){
  const table=furnitureDisplay.find(piece=>piece.kind==='table')
  const slide=step(t-start,1.3,end-start-1.4)
  view=shot({...table,y:ground(table.x,table.z)},-1.12+.96*slide,1.5,2.1+portrait,.1,.76,-.38)
 }else if(index===0){
  view=shot(base,-1.62+1.34*approach,1.6,4.55+portrait-2.85*approach,.05,1.25+.18*approach,0)
 }else{
  const angle=index===3||index===4?.54:-.22
  view=shot(base,angle+.1*Math.sin(t*.61),1.58,1.7+.58*portrait+.15*Math.sin(t*.38),0,1.45,0)
 }
 return {title:marketTitle,where:'Calle Mayor · Puesto de muebles',film:true,row,view}
}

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

const up=new Vector3(),across=new Vector3(),back=new Vector3(),grip=new Vector3(),wrist=new Vector3()
const basis=new Matrix4(),turn=new Quaternion(),palm=new Quaternion()
let glove
// Los avatares tienen una mano abierta de una sola pieza. Durante la lección
// usamos los mismos guantes con dedos cerrados que al cortar en la Vega.
function gloves(actor,active){
 const b=actor.userData.joints
 for(const side of ['L_','R_']){
  const hand=b[side+'Hand'],fore=b[side+'Forearm']
  let mitt=fore.userData.woodGlove
  if(active&&!mitt){
   glove??=closedHand(true)
   mitt=fore.userData.woodGlove=glove.clone()
   mitt.position.copy(hand.position)
   mitt.scale.set(side==='L_'?-.00112:.00112,.00112,.00112)
   mitt.quaternion.setFromUnitVectors(up.set(0,0,-1),back.copy(hand.position).normalize())
   mitt.rotateZ(Math.PI)
   mitt.userData.rest=mitt.quaternion.clone()
   fore.add(mitt)
  }
  if(!mitt)continue
  mitt.visible=active
  mitt.quaternion.copy(mitt.userData.rest)
  hand.scale.setScalar(active?.24:1)
 }
}

// Apuntar la muñeca, no la palma, al punto que deja el mango justo
// dentro de los dedos. Resolver en el pecho respeta la escala de Axel.
function grasp(b,side,axe,height,k){
 if(k<=0)return
 const key=side>0?'L_':'R_',chest=b.Spine2,upper=b[key+'UpperArm'],fore=b[key+'Forearm']
 const mitt=fore.userData.woodGlove
 chest.worldToLocal(axe.localToWorld(grip.set(0,height,0)))
 chest.worldToLocal(axe.localToWorld(up.set(0,height+1,0))).sub(grip).normalize()
 back.set(side*.35,-.2,-1)
 across.crossVectors(up,back).normalize()
 back.crossVectors(across,up)
 wrist.copy(grip).addScaledVector(back,60*mitt.scale.z)
 if(k<1)wrist.lerp(chest.worldToLocal(mitt.getWorldPosition(grip)),1-k)
 armIK(upper,fore,wrist,side,0,0)
 palm.setFromRotationMatrix(basis.makeBasis(across,up,back))
 turn.copy(upper.parent.quaternion).multiply(upper.quaternion).multiply(fore.quaternion)
 mitt.quaternion.slerp(turn.invert().multiply(palm),k)
}

function handover(axe,a,b,t,near){
 // Axel ofrece la empuñadura. Deja un instante con las dos manos
 // sujetando puntos distintos antes de retirar la suya y separarse.
 const offer=step(t,-.85,.48),take=step(t,1.9,3.55)
 axe.visible=true
 axe.position.set(.447-.523*offer-.298*take,.704+.226*offer+.116*take,.13+.057*offer+.145*take)
 axe.rotation.set(0,1.27,.32-.72*offer-.12*take,'ZXY')
 a.Head.rotateX(.21*near)
 b.Head.rotateX(.23*near)
 b.Spine.rotateX(.16*near)
 grasp(a,1,axe,.195,1-step(t,1.38,1.95))
 grasp(b,-1,axe,0,step(t,-.04,.93))
}

function actors(cast,m,p,t,row){
 const park=m.phase==='intro'||m.phase==='outro',waiting=!row&&!scenes[m.phase]
 const base=park?START:{...m.goal,x:frontage-3.1,yaw:0}
 setAt(cast.root,base.x,base.y,base.z,base.yaw)
 for(const node of cast.root.children)node.visible=false
 const kid=cast.get('axel',()=>cast.shade(createAxel()))
 kid.visible=true
 const tool=m.phase==='lesson'
 gloves(kid,tool)
 if(waiting){
  const turn=Math.atan2(p.x-base.x-1.6,p.z-base.z+1.6)
  setAt(kid,1.6,0,-1.6,turn)
  talk(stand(kid,t),t,0,{wave:pulse(t%12,1,1.7,2.1,2.9)})
  return
 }
 const player=cast.actor('driver')
 player.visible=true
 gloves(player,tool)
 const start=row?.[0]??0,dt=t-start
 const speaking=row?step(dt,0,.27)*step(row[1]-2-t,0,.32):0
 const me=row?.[2]==='Tú',idx=scenes[m.phase].indexOf(row)
 const gift=m.phase==='gift',made=m.phase==='made'
 const reveal=step(t,.6,2.2)
 const pass=t-scenes.lesson[1][0],near=tool?pulse(pass,-1,.38,2,3.55):0
 const x=gift||made?1.18:tool?.65-.315*near:.78
 setAt(player,-x,0,tool?.044:.11,1.14+.24*near)
 setAt(kid,x,0,tool?-.08:-.17,-1.08-.3*near)
 const pace=.65*Math.sin(Math.PI*near)
 const a=stand(kid,t,pace),b=stand(player,t+.4,pace)
 const gesture=pulse(dt,.1,.76,2.4,3.8)
 const reminder=m.phase==='outro'&&row===scenes.outro.at(-1)
 talk(a,t,me?0:speaking,{wave:park&&idx===0?gesture:0,show:reminder||!park&&idx===2?gesture:0,open:idx===3?gesture:0})
 talk(b,t,me?speaking:0,{open:me?gesture*.88:0})
 b.Head.rotateX(.21)
 a.Head.rotateX(-.17)
 if(tool)handover(cast.get('hacha',axeModel),a,b,pass,near)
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
 if(tool&&idx===1)return shot(base,.075,1.25,(1.89-.60*near)*w,-.046,1.09,.12)
 const d=gift||made?3.5:2.9
 return shot(base,.3-.44*step(dt,0,8),1.43+.22*step(dt,0,9),w*(d-.3*step(t,0,6)),0,.94,0)
}

export function createWoodView(scene,driverModel){
 const halo=beacon(),yard=createHenLessonView(scene,driverModel)
 scene.add(halo.group,halo.diamond)
 let cast,sale,guide
 // El objetivo de Axel se busca solo en la chopera de la lección. Si
 // el jugador gira o se mueve unos pasos, la indicación sigue estable.
 function nextTree(p,goal,now){
  if(guide&&guide.gateZ===goal.z&&gap(guide,p)<2&&!felled(p.poplars?.[guide.tree.id],now))return guide.tree
  const grove=groves.find(g=>g.gateZ===goal.z)
  if(!grove)return
  let best,dist=Infinity
  for(const tree of grove.trees){
   const d=(p.x-tree.x)**2+(p.z-tree.z)**2
   if(d<dist&&!felled(p.poplars?.[tree.id],now)){best=tree;dist=d}
  }
  guide=best&&{x:p.x,z:p.z,gateZ:goal.z,tree:best}
  return best
 }
 function hide(){
  guide=null
  halo.group.visible=halo.diamond.visible=false
  yard.hide()
  cast?.dispose()
  cast=null
  sale?.dispose()
  sale=null
 }
 function paint(p,m,car,playing,now){
  if(m?.kind==='woodSale'){
   if(!sale){
    hide()
    sale=woodSaleScene(scene,driverModel,m)
   }
   return sale.paint(now)
  }
  const hens=m?.kind==='hens',run=m?.kind==='wood'||hens
  if(!run)hide()
  else halo.group.visible=halo.diamond.visible=false
  if(m?.kind==='marketIntro')return marketScene(p,m,now)
  p.marketBeat=null
  if(m&&!run)return
  if(!m&&playing&&!p.crossing&&!p.hunt&&!p.swing&&!p.smoke&&!p.vy&&nearFurnitureStall(p)){
   return {title:marketTitle,near:true,action:p.marketSeen?'marketShop':'marketTalk',
    prompt:p.marketSeen?'Ver muebles':'Hablar con el Mueblista',line:'Muebles del puesto y de otros jugadores.'}
  }
  const mark=(point,label,kind='load',radius=2,mission=m?.kind??'wood')=>{
   p.birdMarker={x:point.x,z:point.z,kind,label,mission}
   const range=gap(p,point)
   if(playing&&range<140){
    halo.group.visible=true
    halo.diamond.visible=range>3
    halo.update(point.y==null?{...point,y:ground(point.x,point.z)}:point,kind,now,radius)
    if(range<=3)halo.group.scale.y*=.34
   }
   return Math.round(range)+' m'
  }
  const task=(line,prompt,action)=>({near:true,title:hens?henTitle:TITLE,line,prompt,action})
  if(!run&&hasHenRequirements(p)&&!p.woodSaving&&!p.birdsPending&&(p.hensDone||!saleFirst(p,now))&&!inVega(p.x,p.z)){
   const title=p.hensDone?'Axel · Gallinas y pájaros':henTitle
   if(p.hensDone)mark(START,title,'return',REACH,'birds')
   else mark(START,title,'start',REACH,'hens')
   if(atAxel(p))return {near:true,title,prompt:'Hablar con Axel',action:p.hensDone?'henShop':'hensStart',
    line:p.hensDone?'Comprar gallinas y vender pájaros.':'¡Chis, chis! Axel quiere llevarte a ver sus gallinas.'}
  }
  if(!run&&!p.woodDone&&!p.woodSaving&&p.birdsDone&&!p.birdsPending&&!saleFirst(p,now)&&!inVega(p.x,p.z)){
   mark(START,TITLE,'start',REACH)
   if(atAxel(p))return task(birdWait(p,now)||'Axel quiere enseñarte las choperas de la Vega.','Hablar con Axel','woodStart')
  }
  if(!m&&playing&&gap(p,woodBuyer)<65){
   halo.update(woodBuyer,'load',now,1.32)
   halo.group.visible=true
   halo.group.scale.y=.35
   halo.diamond.visible=gap(p,woodBuyer)>3
  }
  if(!run||m.phase==='cut'){
   const tree=onFoot(p)&&!p.birdBlocked&&nearPoplar(p,p.poplars,now,run)
   const count=run?'Leña cortada · '+m.cut+' / '+GOAL:'Madera · '+(p.wood?.logs??0)
   if(run){
    cast??=makeCast(scene,m.goal,driverModel)
    actors(cast,m,p,(now-m.since)/1000)
    if(m.readyAt)return task('¡Veinte maderas! Axel tiene algo para ti.')
   }
   const sawing=!run&&cuttingTool(p)==='chainsaw'
   if(p.swing||p.woodPending)return task(count+(sawing?' · Talando…':' · Cortando…'))
   if(tree){
    const missing=!run&&freeChopError(p)
    if(missing)return task(missing)
    if(lowered(p))return task('Ponte de pie para cortar leña.')
    const hits=treeHits(p.poplars?.[tree.id],now),limit=treeLimit(tree),remaining=limit-hits
    if(sawing)return task(count+' · Motosierra','Talar · '+remaining+(remaining===1?' madera':' maderas'),'woodChop')
    const left=(remaining===1?'Queda 1':'Quedan '+remaining)+(tree.limit!=null?' en el árbol':' en el chopo')
    return task(run?count:count+' · '+left,'Cortar leña · '+(hits+1)+'/'+limit,'woodChop')
   }
   if(!run)return
   const target=nextTree(p,m.goal,now)
   if(!target)return task('Buscando dos chopos para la prueba…')
   const range=mark(target,'Chopo','load',.74)
   return task(count+' · Acércate y mira al tronco · '+range)
  }
  if(hens){
   const lesson=yard.paint(p,m,car,now,mark)
   if(lesson)return lesson
  }
  const t=Math.max(0,(now-m.since)/1000)
  if(!hens&&scenes[m.phase]){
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
  if(!hens&&m.phase==='drive'&&car){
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
 const aside=(m,now,p)=>(m.kind==='hens'?henAside:woodAside)(m,now,p)
 return {title:TITLE,henTitle,aside,paint,hide}
}

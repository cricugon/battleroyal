import {MathUtils} from 'three'
import {makeCast} from './fiestaScene.js'
import {frame,narrow,pulse,reach,setAt,shot,stand,talk} from './fiestaMotion.js'
import {attach,hold,piece} from './corderoModel.js'
import {createAxel} from './crayfishModels.js'
import {makeCoop} from './coopModel.js'
import {createHenChores,eggBasket} from './henChores.js'
import {START} from './shared/birdSite.js'
import {onFoot} from './shared/birds.js'
import {coopTask,inCoop} from './shared/coop.js'
import {stationAt,stationNames} from './shared/henVisit.js'
import {gap} from './shared/woodLesson.js'
import {CHORE_MS,TITLE,DEMO,GOAL,scenes} from './shared/henLesson.js'

const {smoothstep:step}=MathUtils
const instructions=['Entra al patio y acércate al comedero rojo.','Ve al bebedero azul del patio.','Entra en la caseta y acércate a los nidos.']
const task=(line,prompt,action,details)=>({title:TITLE,line,prompt,action,details,near:true})

function showBasket(cast,kid,b,t){
 const basket=cast.get('cesta',eggBasket)
 const lift=step(t,0,1.3)
 const {x,z}=kid.position
 basket.visible=true
 setAt(basket,x-.26,.419+.172*lift,z+.14+.135*lift,-.67)
 hold(b,-1,basket,0,.268,0)
 const stain=kid.userData.stain??=attach(kid,piece('El cuarto huevo',({oval})=>{
  oval(0xffb400,0,0,0,.028,.022,.015)
  oval(0xf79a15,.012,-.037,.003,.008,.046,.006)
  oval(0xffca34,.012,-.083,.004,.011,.016,.009)
 }),.069,.782,.107)
 const drip=step(t,6.6,9)
 stain.visible=drip>0
 stain.scale.set(1,drip,1)
 b.Head.rotateX(.42*lift+.23*drip)
 b.Head.rotateY(-.21*lift+.51*drip)
}

function sceneShot(cast,kid,phase,row,t){
 const park=phase==='intro'||phase==='outro',gate=phase==='lesson',inside=phase==='made'
 const base=park?START:DEMO
 const i=scenes[phase].indexOf(row),[a,b,speaker]=row
 const me=speaker==='Tú',elapsed=t-a
 const speaking=pulse(t,a,a+.27,b-2.37,b-2.08)
 const gesture=pulse(elapsed,.13,.86,2.1,3.54)
 const player=cast.actor('driver')
 player.visible=true
 const spread=park?.81:gate?.98:inside?.966:1.13
 const z=park?0:gate?3.72:inside?-1.75:.41
 const counting=phase==='outro'&&i>=3,ask=phase==='intro'&&i===0
 const warning=phase==='water'&&i===2
 const nameBasket=t-scenes.outro[3][0]
 const show=(gate&&i!==1||!park&&!inside&&!me&&i===0)?gesture:0
 const floor=park||gate?0:.087
 setAt(player,-spread,floor,z+.11,1.21)
 setAt(kid,spread,floor,z-.12,-1.14+(counting?.67*step(nameBasket,0,1.21):0))
 const host=stand(kid,t),guest=stand(player,t+.47)
 talk(host,t,me?0:speaking,{wave:ask?gesture:0,show,open:!show&&!me&&!ask&&!counting&&!warning?.89*gesture:0,smile:warning?0:.79})
 talk(guest,t,me?speaking:0,{open:me?.77*gesture:0,smile:warning?0:.48})
 host.Head.rotateX(-.16+.31*show)
 guest.Head.rotateX(.23+.31*show+(counting?.28:0))
 if(warning)host.Head.rotateY(.17*Math.sin(5.1*t)*gesture)
 if(ask){
  const tap=pulse(elapsed,3.31,4.37,6.39,7.36)
  reach(host,1,.076,-.073,.176,tap)
  host.Head.rotateX(.53*tap)
 }
 if(counting){
  showBasket(cast,kid,host,nameBasket)
  // Los tres huevos de la cesta y el reguero ocupan el mismo plano.
  if(i===4)return shot(base,.25,1.27,.91+.49*narrow(),.626,.652,.098)
  if(i===5)return shot(base,.48,1.021,1.23+.55*narrow(),.8-.113*narrow(),.93,.01)
 }
 const pan=step(elapsed,0,b-a)
 if(gate&&i===0&&elapsed<5.4)
  return shot(base,(2.16-2.3*pan)*(1-.96*narrow()),3.58-1.42*pan,7.33+4*narrow()-1.6*pan,0,.972,.86)
 if(gate&&i===3)
  return shot(base,-1.44+.48*pan,.73,2.46,.21,.376,.66)
 if(phase==='water'&&i===0&&elapsed<5)
  return shot(base,.026+.22*pan,.842,2.48,1.61,.397,1.91)
 if(gate&&i===4&&elapsed<4)return shot(base,.01,1.19,2.18,-1.81,.36,1.55)
 if(phase==='water'&&i===1&&elapsed<4)return shot(base,.29,1.13,1.71,1.85,.48,1.49)
 if(phase==='eggs'&&i===0&&elapsed<4)
  return shot(base,.51-1.12*pan,.834,-1.25+.46*narrow(),-.16,.596,-2.91)
 // En Angelón la barandilla de la charca queda a dos metros del
 // árbol. En vertical alternamos primeros planos para no cruzarla.
 if(park&&i===0&&narrow()<.32)return shot(base,.17-.28*pan,1.52,1.87,0,1.05,0)
 if(!park&&i===scenes[phase].length-1&&elapsed>4&&(gate||narrow()<.26)){
  const distance=gate?2.99+3.16*narrow():inside?2.19:2.22
  return shot(base,.23-.36*pan,1.55,z+distance,0,1.02,z)
 }
 if(me)return frame(base,player,1.54-.09*gesture,park?-.42:-.73,.02)
 return frame(base,kid,1.68-.14*gesture,park?.34:.71,-.014,1.52)
}

export function createHenLessonView(scene,driverModel){
 const tools=createHenChores(scene,driverModel)
 let cast,coop
 function removeCoop(){
  if(!coop)return
  coop.removeFromParent()
  coop.userData.dispose()
  coop=null
 }
 function hide(){
  tools.dispose()
  removeCoop()
  cast?.dispose()
  cast=null
 }
 function paint(p,m,car,now,mark){
  const {phase,index}=m
  const ms=Math.max(0,now-m.since),t=ms/1000
  const where=m.demo?'Gallinero de prácticas · La Vega':'Parque de Angelón'
  if(cast)cast.root.visible=false
  if(m.demo){
   if(!coop){
    coop=makeCoop()
    setAt(coop,DEMO.x,0,DEMO.z,0)
    scene.add(coop)
   }
   const gathering=phase==='task'&&index===2
   const bath=phase==='water'?t:phase==='work'&&index===1?0:null
   coop.userData.update(now,{count:4,bath,mask:index>1?3:index,eggs:index!==2?0:gathering?(ms<930?1:0):4})
  }else removeCoop()
  if(phase==='task'){
   const view=tools.paint(m.demo,index,ms,4)
   return {title:TITLE,where,film:true,row:[0,CHORE_MS/1000,'',stationNames[index]],view}
  }
  tools.hide()
  const lines=scenes[phase]
  if(lines||phase==='work'||phase==='drive'&&m.demo){
   const base=m.demo?DEMO:START
   cast??=makeCast(scene,base,driverModel)
   cast.root.visible=true
   setAt(cast.root,base.x,base.y,base.z,base.yaw)
   for(const node of cast.root.children)node.visible=false
   const kid=cast.get('axel',()=>cast.shade(createAxel()))
   kid.visible=true
   if(kid.userData.stain)kid.userData.stain.visible=false
   if(lines){
    const row=lines.find(r=>t<r[1])??lines.at(-1)
    return {title:TITLE,where,film:true,row,view:sceneShot(cast,kid,phase,row,t)}
   }
   const x=phase==='drive'?1.21:-1.31,z=phase==='drive'?3.69:.26
   setAt(kid,x,phase==='drive'?0:.087,z,Math.atan2(p.x-base.x-x,p.z-base.z-z))
   talk(stand(kid,t),t,0,{wave:pulse(t%9,.26,.88,1.61,2.28)})
  }
  if(phase==='drive'){
   const close=car&&gap(GOAL,car)<14
   if(close||p.vehicle){
    const hint=!close?'Aparca junto al gallinero':p.vehicle?'Frena y baja del Ribera':'Ve al portillo del gallinero'
    return task(hint+' · '+mark(GOAL,'Gallinero','load',1.31))
   }
  }
  if(phase==='work'){
   const name=stationNames[index],point=coopTask(m.demo,index)
   const range=mark(point,name,'load',.67)
   const current=stationAt(m.demo,p)===index&&onFoot(p)
   const line=(index+1)+'/3 · '+instructions[index]
   return current?task(line,name,'hensAct',{index}):task(line+' · '+range)
  }
  if(phase==='return'&&m.demo&&inCoop(m.demo,p))
   return task('Sal por el portillo · '+mark(GOAL,'Salida','return',.8))
 }
 return {paint,hide}
}

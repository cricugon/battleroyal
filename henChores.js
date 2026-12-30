import {MathUtils} from 'three'
import {makeCast} from './fiestaScene.js'
import {face,narrow,pulse,setAt,shot,stand} from './fiestaMotion.js'
import {hold,piece} from './corderoModel.js'
import {equipment,doChore} from './pigTools.js'
import {coopTask} from './shared/coop.js'
import {turnVector} from './shared/furniture.js'
import {CHORE_MS} from './shared/henLesson.js'

const {PI,sin}=Math
const {smoothstep:step}=MathUtils

export function eggBasket(count=3){
 return piece('Cesta de mimbre de Axel · '+count,({oval,ring,rod})=>{
  oval(0x9a6029,0,0,0,.149,.061,.149)
  for(let i=0;i<6;i++)ring(i%2?0xd89a52:0xbc7c39,0,i*.015,0,.13+i*.005,.011,PI/2)
  for(const s of [-1,1])rod(0x995521,.154*s,.076,0,.154*s,.121,0,.011)
  ring(0xb8732e,0,.119,0,.154,.011,0,PI)
  for(const [x,z,c] of [[-.063,-.034,0xe3aa74],[.06,-.035,0xf5dfc2],[-.061,.06,0xffefca]].slice(0,count))
   oval(c,x,.083,z,.043,.058,.043,.42,.12,12)
 })
}
function gather(tools,player,base,t,eggs){
 const count=MathUtils.clamp(eggs-1,0,3)
 const basket=tools.get('cesta'+count,()=>eggBasket(count))
 const egg=tools.get('huevo',()=>piece('Huevo del ponedero',({oval})=>oval(0xf1bc81,0,0,0,.044,.058,.044,0,0,12)))
 const bend=pulse(t,.05,.83,1.18,2.17),carry=step(t,1.04,2.72)
 const lift=sin(PI*carry)
 const b=stand(setAt(player,0,.087,.111*bend,0),t,0,.52*bend)
 b.Spine.rotateX(.13+.29*bend)
 b.Spine1.rotateX(.17*bend)
 b.Head.rotateX(.43-.29*bend)
 b.Head.rotateY(.25*carry-.14)
 face(b,t,0,.77)
 basket.position.set(.248-.084*carry,.659-.193*bend+.078*carry,.33+.17*bend+.09*carry)
 basket.rotation.y=.56
 hold(b,1,basket,0,.27,0)
 egg.position.set(.248*carry-.126*lift,.616+.206*carry+.253*lift,.885-.447*carry-.176*lift)
 egg.rotation.x=.59*carry
 egg.visible=t>=.93
 hold(b,-1,egg,-.048,.025,-.014,pulse(t,0,.93,2.69,3.43))
 return shot(base,-1.58-.31*narrow(),1.042+.31*carry,-.48-.32*narrow(),.07,.769+.205*carry,.544)
}

// El curso y los gallineros en propiedad comparten los gestos en las mismas
// coordenadas. El servidor aplica por separado cada tarea en modo libre.
export function createHenChores(scene,driverModel){
 let cast,tools
 function hide(){
  if(cast)cast.root.visible=false
 }
 function dispose(){
  if(!cast)return
  cast.root.traverse(node=>{if(node.isInstancedMesh)node.dispose()})
  cast.dispose()
  cast=tools=null
 }
 function paint(center,index,elapsedMs,eggs=1){
  const base=coopTask(center,index)
  if(!base)return hide()
  const t=MathUtils.clamp(elapsedMs,0,CHORE_MS)/1000
  base.yaw=[-PI/2,PI/2,PI][index]+(center.rot??0)*PI/2
  if(index!==2){
   const shift=turnVector(index===0?.26:-.26,0,center.rot)
   base.x+=shift.x
   base.z+=shift.z
  }
  cast??=makeCast(scene,base,driverModel)
  cast.root.visible=true
  setAt(cast.root,base.x,0,base.z,base.yaw)
  const player=cast.actor('driver')
  tools??=equipment(cast)
  tools.hide()
  if(index===2)return gather(tools,player,base,t,eggs)
  doChore(tools,player,base,index===0?0:3,t,true)
  const side=index===0?-1:1,zoom=narrow()
  return shot(base,side*(1.71-.17*step(t,.4,2)),1.54+.43*zoom,-.095-.81*zoom,0,.87,.61)
 }
 return {paint,hide,dispose}
}

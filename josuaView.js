import {MathUtils} from 'three'
import {makeCast} from './fiestaScene.js'
import {frame,narrow,pulse,setAt,shot,stand,talk} from './fiestaMotion.js'
import {createPigs,createJosua} from './pigModels.js'
import {equipment,doChore} from './pigTools.js'
import {TITLE,pigLines,pigTasks,taskMs} from './shared/josua.js'
import {josuaStart,demoPen,pigPens,nearPigBarn} from './shared/pigBarn.js'

const {PI,sin,hypot}=Math
const {smoothstep:step}=MathUtils
const where='La Nava · Naves de Josua'

function chat(josua,player,phase,row,t){
 const [a,b,name]=row,he=name==='Josua',intro=phase==='intro'
 const i=pigLines[phase].indexOf(row)
 const speaking=pulse(t,a,a+.23,b-2.37,b-2.09)
 const emphasis=pulse(t,a+.16,a+.94,b-2.38,b-1.42)
 const pointsToPens=intro?i===2||i===5:i===2||i===7
 const show=pointsToPens?emphasis:0
 const warning=!intro&&i===6
 const settle=step(t,0,1.3)
 setAt(josua,0,.009,0,.236-.38*show)
 setAt(player,.42,.009,1.79-.14*settle,PI+.24+.31*show)
 const host=stand(josua,t)
 const guest=stand(player,t+.452)
 talk(host,t,he?speaking:0,{
  wave:intro&&i===0?pulse(t,.08,.67,1.69,2.52):0,
  open:he&&!show&&!warning?.68*emphasis:0,show,smile:warning?0:.83
 })
 host.Head.rotateX(.052+.136*show)
 if(warning)host.Head.rotateY(.14*sin(t*4.4)*emphasis)
 talk(guest,t,he?0:speaking,{open:he?0:.68*emphasis,smile:warning?0:.56})
 guest.Head.rotateX(-.076+.061*sin(t*5.5)*emphasis)
 guest.Head.rotateY(.29*show)
 // Al nombrar los animales se ve el mismo grupo que el jugador va a cuidar.
 if((intro?i===2:i===0)&&t>a+2.4&&t<b-1.17){
  const shift=step(t,a+2.4,b-1.17)
  return shot(demoPen,.94-.49*shift,.769,4.87+.55*narrow(),.07,.459,2.84)
 }
 if(!he)return frame(josuaStart,player,1.54-.09*emphasis,.628,.04)
 if(i===0&&t<a+4.25||pointsToPens||i===pigLines[phase].length-1){
  const portrait=narrow()
  return shot(josuaStart,-2.71-1.76*portrait,1.57,.96+2.32*portrait,.18,1.217,.822)
 }
 return frame(josuaStart,josua,1.71-.15*emphasis,-.619,.06)
}

export function createJosuaView(scene,driverModel){
 let cast,pigs,host,player,tools
 function hide(){
  if(cast)cast.root.visible=false
  if(pigs)pigs.root.visible=false
 }
 function paint(p,m,playing,now,pens){
  const active=m?.kind==='pigs'
  if(!active&&!nearPigBarn(p.x,p.z))return hide()
  if(!cast){
   cast=makeCast(scene,josuaStart,driverModel)
   cast.root.name='Naves de Josua'
   host=cast.shade(cast.get('josua',createJosua))
   pigs=createPigs(scene)
  }
  cast.root.visible=true
  host.visible=true
  tools?.hide()
  if(player)player.visible=false
  pigs.update(p,pens,now,active?m:null)
  const task=active&&m.phase==='task'
  const point=task?(m.pen?pigPens[m.pen-1]:demoPen)?.tasks[m.index]:null
  const base=point??josuaStart
  setAt(cast.root,base.x,base.y,base.z,base.yaw)
  const lines=active&&pigLines[m.phase]
  if(lines||point){
   const t=Math.max(0,(now-m.since)/1000)
   player??=cast.actor('driver')
   player.name='Visitante de Josua'
   player.visible=true
   if(point){
    host.visible=false
    tools??=equipment(cast)
    const length=taskMs/1000
    const row=[0,length,'',pigTasks[m.index].label]
    const view=doChore(tools,player,point,m.index,Math.min(length,t))
    return {title:TITLE,where,film:true,task:true,row,view}
   }
   const row=lines.find(r=>t<r[1])??lines.at(-1)
   return {title:TITLE,where,film:true,row,view:chat(host,player,m.phase,row,t)}
  }
  const t=(now%60000)/1000
  const distance=hypot(p.x-base.x,p.z-base.z)
  const hello=playing&&distance<9&&!m?pulse(t%8,.06,.65,2.04,2.83):0
  setAt(host,0,.009,0,.076*sin(t))
  talk(stand(host,t),t,0,{wave:hello,smile:.58})
 }
 return {paint,hide}
}

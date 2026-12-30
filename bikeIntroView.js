import {MathUtils} from 'three'
import {makeCast} from './fiestaScene.js'
import {narrow,turn,setAt,stand,talk,pulse,shot,frame,face,reach} from './fiestaMotion.js'
import {shadow} from './corderoModel.js'
import {miniMotoModel} from './julesMachinery.js'
import {ground} from './world.js'
import {beacon} from './mowingField.js'
import {bikeShopSpot,atBikeShop,canSeeBikeShop} from './shared/vespino.js'
import {bikeLines} from './shared/bikeIntro.js'

const {sin,cos,hypot}=Math
const {smoothstep:step}=MathUtils
const base={...bikeShopSpot,y:ground(bikeShopSpot.x,bikeShopSpot.z)+.018,yaw:0}
const name='Cristóbal',title='Taller de Vespino'
const height=(x,z)=>ground(base.x+x,base.z+z)-base.y+.019

// El niño permanece en la minimoto. La mano izquierda sigue en el
// manillar mientras con la derecha enseña las piezas o saluda al vecino.
function pose(moto,b,t,travel,yaw,steer,speaking,wave,point,secret){
 const x=-.35+sin(.51)*travel,z=-1.04+cos(.51)*travel
 setAt(moto,x,height(x,z),z,yaw)
 moto.userData.pose(travel,t,steer)
 face(b,t,speaking,.8)
 b.Head.rotateX(-.18+.48*point)
 b.Head.rotateY(-.44*point-.62*secret)
 if(wave)reach(b,-1,-.53-.091*sin(t*9),.337+.056*sin(t*7),.26,wave)
 if(point)reach(b,-1,-.41,-.49,.18,point)
 if(secret)reach(b,-1,-.134,.135,.271,secret)
}
function sceneFrame(player,moto,boy,t){
 player.visible=true
 const i=bikeLines.findIndex(r=>r[1]>t),row=bikeLines[i]??bikeLines.at(-1)
 const [start,end,speaker]=row
 const talks=pulse(t,start,start+.24,end-2.36,end-2.1)
 const gesture=pulse(t,start+.18,start+1.09,end-2.38,end-1.6)
 const stop=step(t,.12,2.4),hello=pulse(t,2.45,3.1,4.2,4.9)
 const motor=i===2?gesture:0,secret=i===6?gesture:0
 const p=narrow()
 pose(moto,boy,t,(stop-1)*2.4,.51,.1*sin(t*1.83),speaker===name?talks:0,hello,motor,secret)
 const x=.68,z=.87
 setAt(player,x,height(x,z),z,turn(-2.39,-2.65,stop))
 const b=stand(player,t+.76)
 talk(b,t,speaker==='Tú'?talks:0,{open:speaker==='Tú'?gesture:0,smile:.67})
 b.Head.rotateX(.21+.21*motor)
 if(i===0&&t<3.65)return shot(base,-3.15-p,1.21,.47+1.5*p,-.29,.89,-1.23+.46*stop)
 if(i===1||i===4)return frame(base,player,1.51-.16*gesture,.53,-.04)
 if(i===2&&t-start>2&&t<end-1.57)return shot(base,-1.69-.58*p,.676,.04+.72*p,-.35,.61,-.95)
 if(i===3||i===5)return shot(base,-2.29-1.54*p,1.41,.84+.78*p,.05,.97,-.23)
 return shot(base,-.56-.2*p,1.35,.58+.65*p-.18*secret,-.38,1.06,-1.05)
}

export function createBikeEncounter(scene,driverModel){
 let cast,moto,halo,boy,visitor
 function hide(){
  if(cast)cast.root.visible=false
  if(halo)halo.group.visible=halo.diamond.visible=false
 }
 function paint(p,m,playing,now){
  hide()
  p.bikeMarker=null
  const intro=m?.kind==='bikeIntro'
  if(!intro&&(!canSeeBikeShop(p)||m?.kind==='nava'))return
  const d=hypot(p.x-base.x,p.z-base.z)
  if(!m)p.bikeMarker={...bikeShopSpot,mission:'bikeShop',kind:'start',label:title}
  if(!intro&&d>110)return
  if(!cast){
   cast=makeCast(scene,base,driverModel)
   cast.root.name='Taller de Cristóbal'
   moto=cast.get('minimoto',()=>{
    const bike=miniMotoModel()
    shadow(bike,.53,1.06)
    return bike
   })
   boy=moto.getObjectByName(name).userData.joints
   halo=beacon()
   scene.add(halo.group,halo.diamond)
  }
  cast.root.visible=true
  if(intro){
   const t=Math.max(0,(now-m.since)/1000)
   const row=bikeLines.find(r=>t<r[1])??bikeLines.at(-1)
   visitor??=cast.actor('driver')
   visitor.name='Cliente del Vespino'
   return {title,where:'Cubillico · La explanada',film:true,row,view:sceneFrame(visitor,moto,boy,t)}
  }
  // Evitar que quede el doble del jugador al saltar la presentación.
  if(visitor)visitor.visible=false
  const t=(now%60000)/1000
  pose(moto,boy,t,0,.51,.17*sin(1.34*t),0,d<13?pulse(t%6,0,.52,1.32,1.73):0,0,0)
  if(m||!playing)return
  halo.update(base,'load',now,2)
  halo.group.visible=true
  halo.group.scale.y=d<4?.27:1.04
  halo.diamond.visible=d>3
  if(!p.dead&&!p.vehicle&&!p.jump&&!p.vy&&!p.vault&&!p.crossing&&!p.hunt&&!p.smoke&&atBikeShop(p))
   return {title,near:true,action:'bikeShop',line:'Motor, manejo, asiento y pintura para tu Vespino.',prompt:'Hablar con Cristóbal'}
 }
 return {paint,hide}
}

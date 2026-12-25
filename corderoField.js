import * as T from 'three'
import {blocked,ground} from './world.js'
import {makeAvatar} from './online/avatarModel.js'
import {FIELD,FLOCK,dogAt,shepherdAt} from './shared/cordero.js'
import {sheep,sheepdog,SHEEP_SEAT} from './corderoAnimals.js'
import {attach,baseGroup,carrier,carry,hold,piece,shadow,pickupDeck} from './corderoModel.js'
import {face,reach,setAt,stand,turn} from './fiestaMotion.js'

const {sin,cos,hypot,PI}=Math
const {smoothstep:step,lerp:mix}=T.MathUtils
const place=(model,{x,z,yaw})=>setAt(model,x,ground(x,z),z,yaw)
function shepherd(){
 const man=makeAvatar({body:0,skin:3,hair:1,hairColor:5,outfit:8})
 const {joints:b}=man.userData
 attach(b.Head,piece('Boina de paño',({oval,rod})=>{
  oval(0x302d28,.009,.176,-.007,.135,.054,.143,-.06,-.12)
  oval(0x23221e,0,.159,-.008,.109,.024,.126)
  rod(0x221f1c,.019,.211,-.014,.021,.235,-.015,.009)
  // Patillas canas y bigote.
  for(const s of [-1,1]){
   oval(0x928879,s*.077,.061,.025,.013,.046,.032,.17)
   oval(0x95816a,s*.021,.031,.117,.025,.009,.012,0,-s*.33)
  }
 }))
 const staff=attach(man,piece('Cayado de olivo',({rod,oval})=>{
  rod(0x704526,0,-1.074,0,0,.439,0,.018)
  rod(0x392c20,0,-1.077,0,0,-1.019,0,.019)
  for(let i=0;i<8;i++){
   const node=j=>[.068-.068*cos(j*.45),.437+.076*sin(j*.45),0]
   rod(0x774425,...node(i),...node(i+1),.018)
   oval(0x774425,...node(i+1),.018,.018,.018)
  }
  for(let i=0;i<8;i++)rod(i%2?0xa47646:0x9a683e,0,-.083+i*.02,0,0,-.063+i*.02,0,.02)
 }))
 shadow(man,.42,.3)
 man.userData.act=(t,alert)=>{
  stand(man,t)
  const lift=alert*(.86+.12*sin(6.7*t))
  b.Spine.rotateX(.132*alert)
  face(b,t,alert)
  b.Head.rotateX(.13*(1-alert)-.17*alert)
  staff.position.set(-.335-.12*lift,1.076+.62*lift,.214+.087*lift)
  staff.rotation.set(-.07-.38*lift,.07,.092-1.42*lift,'YZX')
  hold(b,-1,staff,0,0,0)
  reach(b,1,.32+.1*sin(t*4),-.021+.135*cos(t*4),.529,alert)
 }
 return man
}
function pasture(root){
 const field=attach(root,baseGroup('Rebaño en la linde'))
 attach(field,piece('Rastrojo del rebaño',({part})=>{
  for(const {x,z,yaw} of FLOCK)for(let i=0;i<11;i++){
   const a=x+.49*sin(yaw)+.093*i*sin(4*i),b=z+.49*cos(yaw)+.112*i*cos(11*i)
   for(let j=0;j<5;j++){
    const h=.116+.033*sin(54*j+7*i)
    const blade=new T.ConeGeometry(.019,h,3).rotateZ(.73*cos(j*3)).rotateY(j*2.39+i)
    part(blade,(j+i)%2?0xa2a13c:0x848437,a+.04*cos(j),ground(a,b)+h*.23,b+.04*sin(j))
   }
  }
 }))
 const flock=FLOCK.map((spot,i)=>{
  const ewe=place(attach(field,sheep(i)),spot)
  ewe.scale.setScalar(.91+.074*sin(i*13.8))
  shadow(ewe,.36,.56)
  return ewe
 })
 const dog=attach(field,sheepdog()),man=attach(field,shepherd())
 shadow(dog,.32,.49)
 function paint(m,now){
  const t=(now-m.started)/1000
  const alert=m.alertAt!=null?step(now-m.alertAt,0,403):0
  const dead=m.dogKilledAt!=null?step(now-m.dogKilledAt,0,386):0
  place(man,shepherdAt(m,now))
  man.userData.act(t,alert)
  place(dog,dogAt(m,now))
  dog.userData.pose(dead===1?m.dogKilledAt/1000:t,m.dogAttackAt!=null?1-dead:0,dead)
  for(const [i,ewe] of flock.entries()){
   ewe.visible=m.sheep!==i
   if(!ewe.visible)continue
   const wary=alert>.5||sin(t*.72+3.8*i)>.715
   ewe.userData.pose(t,wary?'alert':'graze')
  }
 }
 return {field,paint,dispose:()=>man.userData.dispose()}
}
// Al parar en la pista se recuerda el punto de entrega, aunque el conductor
// mueva la pickup durante el salto. Buscar suelo libre detrás del portón.
function dropOff(car,stamp){
 const {x,y,z,yaw}=car
 for(const side of [.32,-.32,0,.89,-.89]){
  const u=x-3.68*sin(yaw+side),v=z-3.68*cos(yaw+side)
  if(!blocked(u,v,.44))return {stamp,x,y,z,yaw,u,v,side}
 }
 return null
}
function jumpDown(animal,landing,now){
 const {x,y,z,yaw,u,v,stamp,side}=landing
 const t=(now-stamp)/1000,k=step(t,.29,1.29),fold=1-step(t,0,.28)
 const h=ground(u,v)
 const base=mix(y+.912,h,k)+1.08*4*k*(1-k)
 animal.position.set(mix(x-1.05*sin(yaw),u,k),base,mix(z-1.05*cos(yaw),v,k))
 animal.rotation.set(-.19*sin(2*PI*k),yaw+PI+side*step(t,.26,1.42),0)
 animal.scale.setScalar(1)
 animal.userData.pose(t,t<.27?'rest':t<1.29?'walk':'alert',fold)
}

export function createCorderoField(scene){
 const root=attach(scene,baseGroup('El pastor y su rebaño'))
 const hands=carrier(root),animal=attach(root,sheep())
 const local=baseGroup('Caja de la pickup'),at=new T.Vector3(),target=new T.Vector3()
 let herd,landing
 function hide(){root.visible=false}
 function update({mission:m,player:p,car,now}){
  hide()
  if(m?.phase==='wood'&&car){
   if(landing?.stamp!==m.since)landing=dropOff(car,m.since)
   if(!landing)return
   root.visible=animal.visible=true
   hands.visible=false
   if(herd)herd.field.visible=false
   jumpDown(animal,landing,now)
   return
  }
  if(!m||!['board','outbound','carry','return'].includes(m.phase))return
  const near=hypot(p.x-FIELD.x,p.z-FIELD.z)<115
  const loading=m.phase==='return'&&m.loadedAt!=null&&now-m.loadedAt<850&&car
  const carrying=m.phase==='carry'
  if(!near&&!loading&&!carrying)return
  root.visible=true
  if(near){
   herd??=pasture(root)
   herd.paint(m,now)
  }
  if(herd)herd.field.visible=near
  hands.visible=animal.visible=!!(loading||carrying)
  if(!animal.visible)return
  const t=(now-m.started)/1000
  carry(hands,p,t,.203,.739,.76)
  animal.userData.pose(t,'carry')
  animal.scale.setScalar(.78)
  hands.localToWorld(at.set(0,-.235,0))
  const aim=(p.yaw||0)+1.87
  const spot=FLOCK[m.sheep]
  const picked=step(now-m.since,0,537)
  if(carrying&&spot&&picked<1){
   at.lerp(target.set(spot.x,ground(spot.x,spot.z),spot.z),1-picked)
   animal.scale.setScalar(.91-.13*picked)
  }
  setAt(animal,at.x,at.y,at.z,carrying?turn(spot?.yaw??aim,aim,picked):aim)
  if(loading){
   const u=step(now-m.loadedAt,0,850)
   hands.visible=u<.22
   pickupDeck(local,car,ground)
   local.localToWorld(target.set(...SHEEP_SEAT))
   animal.position.lerp(target,u)
   animal.position.y+=.587*sin(PI*u)
   animal.rotation.y=turn(aim,car.yaw+PI,u)
   animal.scale.setScalar(.78+.22*u)
   animal.userData.pose(t,u>.75?'rest':'carry',step(u,.69,1))
  }
 }
 function dispose(){
  root.removeFromParent()
  herd?.dispose()
  herd=null
 }
 return {update,hide,dispose}
}

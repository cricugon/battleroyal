import * as T from 'three'
import {START,PARK,HOTEL,STOP,dialogue,PERFORMANCE_AT,CELL_AT,roadblockActive} from './shared/fiesta.js'
import {ground} from './world.js'
import {makePerson} from './models.js'
import {makeFiestaActor,holdGuitar,sitFiestaActor} from './fiestaActors.js'
import {createPickup,createVan,createPatrol,createGear,rideSeats,gearSpots} from './fiestaVehicles.js'
import {face,frame,narrow,policeReaction,pulse,reach,setAt,shot,stand,talk,turn} from './fiestaMotion.js'
import {createParty} from './fiestaStage.js'
import {checkpoint,secondControl,station,behindBars} from './fiestaArrest.js'

const {sin,cos,hypot,PI}=Math
const {lerp:mix,smoothstep:step}=T.MathUtils
const band=['guitar','slim','violet']
const park={...PARK,y:ground(PARK.x,PARK.z)}
const fair={...START,yaw:PI}
const pickupSeat=[.44,1.52,.46]
const groundAt=(base,x,z)=>ground(base.x+x*cos(base.yaw)+z*sin(base.yaw),
 base.z+z*cos(base.yaw)-x*sin(base.yaw))-base.y

function makeCast(scene,base,driverModel){
 const root=new T.Group(),items=new Map()
 let driver,lipY
 function seat(){
  const model=driverModel?.()??makePerson(4)
  driver=model.userData.joints
  lipY=[driver.LMouthCorner.position.y,driver.RMouthCorner.position.y]
  return model
 }
 root.name='Que no pare la feria'
 setAt(root,base.x,base.y,base.z,base.yaw)
 scene.add(root)
 const floor=new T.CircleGeometry(.46,16).rotateX(-PI/2)
 const color=new Float32Array(floor.attributes.position.count*4)
 color[3]=.53
 floor.setAttribute('color',new T.Float32BufferAttribute(color,4))
 const shade=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})
 function get(id,make){
  if(!items.has(id)){
   const node=make()
   root.add(node)
   items.set(id,node)
  }
  return items.get(id)
 }
 function shadow(person){
  const disc=new T.Mesh(floor,shade)
  disc.position.y=.006
  person.add(disc)
  person.userData.groundShadow=disc
  return person
 }
 function actor(id){
  return get(id,()=>{
   if(id!=='driver')return shadow(makeFiestaActor(id))
   const player=driverModel?.()??makePerson(4)
   player.userData.dispose??=()=>player.children[0].skeleton.dispose()
   return shadow(player)
  })
 }
 function pickup(t,aperture=0,fill=0,answer=0){
  const truck=get('pickup',createPickup)
  truck.userData.pose(0,0,0,{driver:'cine',driverModel:seat,time:t,brake:1,fill})
  if(driver&&fill){
   driver.Head.rotateY(.76+.08*sin(2*t))
   driver.Head.rotateX(.055*sin(4*t))
   const shift=answer*.005*sin(t*21)
   driver.LMouthCorner.position.y=lipY[0]+shift
   driver.RMouthCorner.position.y=lipY[1]+shift
  }
  truck.userData.tailgate.rotation.x=-aperture*PI/2
  return truck
 }
 function gear(i){return get('gear'+i,()=>createGear(i))}
 function dispose(){
  for(const node of items.values())node.userData.dispose?.()
  root.removeFromParent()
  shade.dispose();floor.dispose()
 }
 return {get,actor,gear,pickup,root,shade:shadow,dispose}
}

function introduction(cast,t,speaking){
 const b=cast.actor('fabio')
 // A la salida del óculo, Fabio camina de la caseta a la luz de la plaza.
 const k=step(t,0,2.4),show=pulse(t,9.3,10.12,12,13)+pulse(t,16,16.75,20.56,22)
 setAt(b,.78-.5*k,.016,-1.96+1.93*k,-.22-.39*show+.16*k)
 talk(stand(b,t,sin(PI*k)),t,speaking,{wave:pulse(t,.39,.93,2.09,2.85),
  show,open:pulse(t,3.54,4.27,5.63,6.53)+pulse(t,23.33,24.2,26.55,27.75)})
 if(t<4.2)return frame(fair,b,4.1-2.67*step(t,0,4.2),-.38+.144*t,.18,2.57-1.11*step(t,0,3.9))
 if(t<8)return frame(fair,b,1.14+.27*step(t,4.2,8),-.42+.08*(t-4.2),-.04)
 if(t<13)return frame(fair,b,1.89-.33*step(t,8,13),.44-.046*(t-8),-.13)
 if(t<16.45)return frame(fair,b,1.27-.13*step(t,13,16.45),-.26+.11*(t-13),.06)
 // La pickup solo forma parte del plano. El servidor escoge una plaza
 // libre al terminar la introducción, incluso si se salta esta toma.
 if(t>=16.45){
  const truck=cast.get('pickup',createPickup)
  setAt(truck,fair.x-park.x,park.y-fair.y,fair.z-park.z,park.yaw-PI)
  truck.rotation.x=-.11;truck.rotation.order='YXZ'
 }
 if(t<20.6){
  const a=-1.05-.68*step(t,16.45,20.6),d=4.2+2.9*narrow()
  return shot(park,d*sin(a),1.31+sin(PI*(t-16.45)/4.15),d*cos(a),0,.87,0)
 }
 if(t<23.5)return frame(fair,b,1.73+.16*step(t,20.6,23.5),-.38,-.16)
 return frame(fair,b,1.36-.61*step(t,23.5,28),.19-.047*(t-23.5),.03)
}

// Un mismo movimiento sirve para subir y bajar por el portón abatido.
// Primero apoyar la pierna adelantada, impulsarse y pasar el pie de atrás.
// Después de girar se interpola la pelvis hasta la superficie del banco.
function climb(actor,i,q,t,x,z,y,yaw,voice,leaving=false){
 const [sx,sy,sz,a]=rideSeats[i],k=step(q,0,.32),lift=step(q,.36,.606)
 const cross=step(q,.298,.85),sit=step(q,.763,1)
 const px=mix(mix(x,sx*.58,k),sx,cross)
 const pz=mix(mix(z,-2.97,k),sz,cross)
 const height=mix(mix(y,.91,lift),sy,sit)
 setAt(actor,px,height+.025*(1-sit),pz,turn(turn(yaw,leaving?PI:0,k),a,step(q,.57,.97)))
 actor.userData.groundShadow.visible=q<.36
 if(q>=.763)sitFiestaActor(actor,t,i,sit)
 else{
  const b=stand(actor,t,.95*pulse(q,.025,.135,.29,.36)+.81*pulse(q,.59,.63,.684,.763))
  const push=pulse(q,.22,.35,.455,.66),high=pulse(q,.29,.38,.42,.6),trail=pulse(q,.42,.57,.64,.76)
  b.Spine.rotateX(.34*push)
  b.Pelvis.position.y-=.107*push
  b.L_Thigh.rotateX(-1.85*high)
  b.L_Calf.rotateX(1.38*high)
  b.L_Foot.rotateX(.38*high)
  b.R_Thigh.rotateX(-1.31*trail)
  b.R_Calf.rotateX(1.47*trail)
  if(i===0)holdGuitar(actor,t)
  else{
   b.R_UpperArm.rotateX(-1.3*push)
   b.L_UpperArm.rotateZ(.69*push)
  }
 }
 face(actor.userData.joints,t,voice,.88)
}

// Localizar las asas con la pose y la altura del pecho en este fotograma.
const hand=new T.Vector3()
function grasp(actor,object,weight,caseBox=false){
 const b=actor.userData.joints
 for(const s of [-1,1]){
  hand.set(s*(caseBox?.316:.22),caseBox?.14:.369,0)
  object.localToWorld(hand)
  b.Spine2.worldToLocal(hand)
  reach(b,s,hand.x,hand.y,hand.z,weight)
 }
}

// Los bultos salen del suelo, permanecen entre las manos al avanzar y
// pasan por encima del lateral antes de entrar en la caja de la pickup.
function liftGear(cast,i,t,age,start,x,z,actor,voice){
 const [u,h,v,yaw]=gearSpots[i],caseBox=i===2
 const dx=caseBox?0:1,dz=1-dx
 const pickup=step(age,.46,1.43),walk=step(age,1.38,2.92)
 const crouch=pulse(age,-.08,.46,.74,1.37),over=step(age,2.01,2.99)
 const slide=step(age,2.92,3.77),down=step(age,3.34,4.21)
 const px=mix(x,caseBox?0:-1.273,walk),pz=mix(z,caseBox?-2.91:v,walk)
 const py=.029,a=caseBox?0:PI/2
 setAt(actor,px,py,pz,turn(start,a,step(age,-.53,.1)))
 const b=stand(actor,t,sin(walk*PI),.97*crouch)
 b.Spine.rotateX(.57*crouch+.22*slide)
 b.Head.rotateX(.47*crouch)
 face(b,t,voice,.71)
 const current=cast.gear(i)
 const lift=(caseBox?.84:.68)*pickup+(caseBox?.31:.72)*over
 setAt(current,mix(px+.464*dx,u,slide),mix(lift,h,down),mix(pz+.464*dz,v,slide),turn(a,yaw,slide))
 grasp(actor,current,pulse(age,-.2,.53,3.13,3.57),caseBox)
}

function loading(cast,t,voice,wait=false){
 const van=cast.get('van',createVan)
 const c=cos(HOTEL.yaw),s=sin(HOTEL.yaw)
 setAt(van,6*c-3*s,0,6*s+3*c,.16)
 van.userData.animate(t)
 const [rafa,santi,curro]=band.map(cast.actor)
 const a=wait?0:t
 const last=step(a,3,7)
 const x=-2.69+.45*last,z=-4.89+.38*last
 const v=who=>who===voice.role?voice.weight:0
 if(a<21.82){
  setAt(rafa,x,.023,z,.81+.15*last)
  const b=stand(rafa,t,.46*sin(last*PI))
  face(b,t,v(0),.97)
  b.Spine2.rotateY(-.093*cos(t))
  holdGuitar(rafa,t,false)
 }else climb(rafa,0,(a-21.82)/4.21,t,x,z,0,.96,v(0))
 if(a<12.5){
  setAt(santi,-2.46,.022,-1.98,1.74)
  talk(stand(santi,t),t,v(1),{show:wait?0:pulse(a,8.52,9.23,11.3,12.29)})
 }else if(a<17.01){
  liftGear(cast,0,t,a-13,1.74,-2.46,-1.98,santi,v(1))
 }else if(a<24.26){
  const k=step(a,17.01,20.57)
  setAt(santi,-1.27-2.32*k+.53*step(a,21,24),.03,-.48-4.1*k,turn(PI/2,-2.52,pulse(a,17,17.46,19.86,20.65)))
  talk(stand(santi,t,sin(PI*k)),t,0)
 }else climb(santi,1,(a-24.26)/3.96,t,-3.06,-4.58-.95*pulse(a,24.26,24.99,25.15,25.59),0,1.57,0)
 if(a<16.84){
  setAt(curro,-2.78,.023,-3.26,1.46)
  talk(stand(curro,t),t,v(2),{open:wait?0:pulse(a,15.03,15.55,16.16,16.84)})
 }else if(a<21.53){
  liftGear(cast,1,t,a-17.35,1.46,-2.78,-3.26,curro,v(2))
 }else if(a<23.51){
  const k=step(a,21.53,23.51)
  setAt(curro,-1.27-1.04*k,.02,-.48-2.37*k,turn(PI/2,-2.69,pulse(a,21.53,21.89,22.94,23.51)))
  stand(curro,t,sin(PI*k))
 }else if(a<27.54){
  liftGear(cast,2,t,a-23.69,1.57,-2.31,-2.85,curro,0)
 }else climb(curro,2,(a-27.54)/2.78,t,0,-2.91,0,0,0)
 if(a<12.5)setAt(cast.gear(0),-1.996,0,-1.98,PI/2)
 else if(a>=17.01)setAt(cast.gear(0),...gearSpots[0])
 if(a<16.84)setAt(cast.gear(1),-2.316,0,-3.26,PI/2)
 else if(a>=21.53)setAt(cast.gear(1),...gearSpots[1])
 if(a<23.51)setAt(cast.gear(2),-2.31,0,-2.386,0)
 else if(a>=27.54)setAt(cast.gear(2),...gearSpots[2])
 if(wait)return
 cast.pickup(t,pulse(t,14.12,15.11,30.23,30.95))
 const p=narrow()
 if(t<3.12)return shot(HOTEL,.51-1.34*step(t,0,3.12),2.33,-7.76-2.14*p,-3.17,1.12,-2.7)
 if(t<8)return frame(HOTEL,rafa,1.86-.61*step(t,3.12,8),-.41+.099*(t-3.12),.083)
 if(t<12.5)return frame(HOTEL,santi,1.39-.35*step(t,8,12.5),-.36+.1*(t-8),-.18)
 if(t<15)return shot(HOTEL,-1.23,1.74,-4.37,-2.43,.93,-1.64)
 if(t<17.6)return shot(HOTEL,-.86,1.72,-5.24-1.05*p,-2.45,1.14,-2.09)
 if(t<22){
  const k=step(t,17.6,22)
  return shot(HOTEL,-4.18,2.64+.46*k,-1.71+1.02*k,-2.7+1.73*k,.91,-3.22+2.63*k)
 }
 if(t<26.2){
  const k=step(t,22,25.27)
  return shot(HOTEL,2.89+.68*p,2.07+.55*k,-5.06,-.53-(1-k)*1.6*p,1.39,-2.29-(1-k)*2*p)
 }
 if(t<29.12)return shot(HOTEL,-3.2,2.85,-5.16-p,-.36,1.4,-1.98)
 return shot(HOTEL,1.65+.37*(t-29.12),2.4,-4.23-.63*p,0,1.68,-1.36)
}

function police(cast,phase,t,voice,wait=false){
 const patrol=cast.get('patrol',createPatrol)
 const guard=cast.actor('guard'),red=cast.actor('red')
 const tx=5.1,tz=.83
 setAt(patrol,tx,groundAt(STOP,tx,tz),tz,-.28)
 patrol.userData.animate?.(t)
 const age=wait?0:phase==='stop'?t:32
 const approaching=step(age,1.3,4.61),lean=step(age,6.6,8.74)
 const pass=phase==='paid',back=phase==='refused'
 const move=pass||back?step(t,4.22,7.44):0
 const x=2.47-1.01*approaching+1.24*move,z=3.96-3.36*approaching-.22*move
 const u=3.38-1.21*lean+.98*move,v=-.26-.84*lean-.78*move
 setAt(guard,x,groundAt(STOP,x,z)+.02,z,-2.69+1.06*approaching-.56*move)
 setAt(red,u,groundAt(STOP,u,v)+.02,v,-1.23+.46*lean+.47*move)
 for(const [i,actor] of [guard,red].entries()){
  const speed=i?sin(lean*PI):sin(approaching*PI)
  const stop=i?0:wait?.63:pulse(age,-.3,.51,1.56,2.49)
  const paper=pass&&!i?pulse(t,.3,1.2,2.81,3.64):0
  const b=stand(actor,t,Math.max(speed,sin(move*PI)))
  talk(b,t,i===voice.role?voice.weight:0,{smile:pass?.49:0,
   show:i&&back?pulse(t,.65,1.43,5.14,6.7):!i&&pass?pulse(t,4.13,5.34,7.94,8.95):0,
   open:!wait&&phase==='stop'&&!i?pulse(t,21.03,21.68,24.7,25.9):0})
  if(i)b.Head.rotateY(-.39*pulse(age,7,8.7,11.1,13.4))
  policeReaction(b,age,!!i)
  if(stop)reach(b,-1,-.21,.38,.48,stop)
  if(paper)reach(b,-1,-.164,.036,.589,paper)
  if(pass&&!i){
   const receipt=cast.get('ticket',()=>{
    const page=new T.Mesh(new T.PlaneGeometry(.105,.18),new T.MeshStandardMaterial({color:0xfdf6d9,side:T.DoubleSide}))
    page.userData.dispose=()=>{page.geometry.dispose();page.material.dispose()}
    return page
   })
   receipt.visible=paper>.48
   receipt.rotation.set(.85,1.12,.05)
   receipt.position.copy(b.R_Hand.position)
   b.R_Hand.parent.localToWorld(receipt.position)
   cast.root.worldToLocal(receipt.position)
   receipt.position.x-=.091
  }
 }
 if(wait)return
 cast.pickup(t,0,1,voice.role===-1?voice.weight:0)
 const p=narrow()
 if(phase==='choice')return shot(STOP,.99,1.53,1.71,1.73,1.18,.03)
 if(back)return frame(STOP,red,1.13+.66*step(t,0,5),.17-.047*t,.06)
 if(pass&&t<4.1)return shot(STOP,.956,1.52,-.22,1.32,1.31,.53)
 if(pass)return shot(STOP,-1.05,2.12,4.71+p,2.13,1.14,.91)
 if(t<2.8)return shot(STOP,.16+.49*step(t,0,2.8),1.56,1.11,2.54,1.34,3.65)
 if(t<7)return shot(STOP,.99,1.58,z+.98-.21*step(t,3.8,6.9)+.45*p,x-.12*p,1.39,z)
 // En vertical abrir el plano sin retroceder hasta el primer guardia.
 if(t<11.38)return shot(STOP,1.15+.18*(u-2.17)-.1*p,1.74,Math.min(.22,v+.68+.76*p),u,1.54,v)
 if(t<14)return shot(STOP,3.75,2.33,-3.41,0,1.61,-1.04)
 if(t<21){
  const k=step(t,14,21)
  return shot(STOP,2.86-k*1.25,1.67-.23*k,2.24-.94*k,...pickupSeat)
 }
 if(t<26)return shot(STOP,.87,1.48,-.01,x,1.43,z)
 return frame(STOP,red,1.07+.37*step(t,26,32),-.03-.044*(t-26),-.1)
}

function unloading(cast,t){
 const truck=cast.pickup(t,step(t,0,.61))
 // Al abrir en pendiente, el borde está más bajo que la cabina.
 truck.rotation.x=-.087
 for(const [i,role] of band.entries()){
  const x=[-.35,-1.59,1.19][i],z=-4.8-.39*i
  const body=cast.actor(role)
  const time=t-[2.99,1.86,.49][i]
  const q=1-T.MathUtils.clamp(time/2.87,0,1)
  const k=step(time,2.9,5.83)
  const a=x-2.09*k,d=z-3.2*k
  climb(body,i,q,t,a,d,groundAt(park,a,d),PI+.48,0,true)
  if(q===0)stand(body,t,.94*sin(k*PI))
  body.position.y+=.087*step(q,.23,.69)*body.position.z
  if(!i){holdGuitar(body,t);continue}
  const cargo=cast.gear(i)
  const [u,h,v,yaw]=gearSpots[i]
  const lift=step(time,.03,.87)
  const {x:bx,y:by,z:bz}=body.position
  const angle=body.rotation.y
  const high=mix(by,by-.46,step(q,.762,1))
  const s=i===2?.86:.682
  // La maleta pasa de la caja a las manos de Curro. Santi sujeta
  // el altavoz por sus dos asas antes de bajar por el portón.
  setAt(cargo,mix(u,bx+.402*sin(angle),lift),mix(h+v*.087,high+s,lift),
   mix(v,bz+.402*cos(angle),lift),turn(yaw,angle,lift))
  grasp(body,cargo,step(time,-.15,.42),i===2)
 }
 // El alcalde se acerca por el otro lateral y recoge el segundo altavoz.
 const fabio=cast.actor('fabio'),cargo=cast.gear(0)
 const move=step(t,2.26,6.72),pick=step(t,.28,1.93)
 const k=step(t,0,6.9)
 const x=1.38+.41*sin(PI*move),z=-.464-6.02*move
 const yaw=turn(-PI/2,PI-.16,step(t,2.14,2.93))
 setAt(fabio,x,groundAt(park,x,z)+.02,z,yaw)
 const b=stand(fabio,t,sin(move*PI))
 b.Spine.rotateX(.44*pulse(t,0,.32,1,1.91))
 const angle=turn(PI,yaw,pick)
 setAt(cargo,mix(.44,x+.42*sin(yaw),pick),mix(.86,fabio.position.y+.69,pick)+.61*sin(PI*pick),
  mix(-.483,z+.42*cos(yaw),pick),angle)
 grasp(fabio,cargo,step(t,0,.47))
 if(t<2.8)return shot(park,-3.05-.46*k,2.35,-4.75-1.6*k,0,1.18,-1.82-2.51*k)
 return shot(park,-3.58+1.34*k,1.89,-7.47-1.68*k,-.05,.94,-1.34-4.5*k)
}

export function createFiestaScene(scene,driverModel){
 let key,cast,party
 function dispose(){
  party?.dispose()
  cast?.dispose()
  party=cast=key=null
 }
 function hide(){if(cast)dispose()}
 function use(id,base){
  if(id!==key){
   dispose()
   cast=makeCast(scene,base,driverModel)
   key=id
  }
  cast.root.visible=true
 }
 function paint(m,p,car,now){
  if(!m||m.kind!=='fiesta'){dispose();return}
  const age=Math.max(0,now-m.since)/1000
  const quiet={role:-1,weight:0}
  if(m.phase==='outbound'&&hypot(p.x-HOTEL.x,p.z-HOTEL.z)<120){
   use('hotel',HOTEL)
   loading(cast,age,quiet,true)
  }else if((m.phase==='return'||m.phase==='detour')&&hypot(p.x-STOP.x,p.z-STOP.z)<117){
   use('approach',STOP)
   police(cast,m.phase,age,quiet,true)
  }else if(roadblockActive(m)&&hypot(p.x-checkpoint.x,p.z-checkpoint.z)<117){
   use('roadblock',checkpoint)
   secondControl(cast,age,0,true)
  }else dispose()
 }
 function update(m,age,car){
  const phase=m.phase
  const lines=dialogue[phase]||[],index=lines.findIndex(row=>age<row[1])
  const [a,b,,text]=lines[index]||[]
  const weight=text?step(age,a,a+.18)*step(b-age,2,2.21):0
  if(phase==='intro'){
   use('intro',fair)
   return introduction(cast,age,weight)
  }
  if(phase==='load'){
   use('hotel',HOTEL)
   return loading(cast,age,{role:[0,1,2,0][index],weight})
  }
  if(phase==='arrest'){
   if(age<CELL_AT){
    use('roadblock',checkpoint)
    return secondControl(cast,age,weight)
   }
   use('cell',station)
   return behindBars(cast,age-CELL_AT,weight)
  }
  if(phase==='outro'){
   if(age<PERFORMANCE_AT){
    use('unload',park)
    return unloading(cast,age)
   }
   use('party',fair)
   party??=createParty(cast)
   return party.update(age,weight)
  }
  use('stop',STOP)
  const role=phase==='paid'?0:phase==='refused'?1:[0,1,-1,0,1][index]
  return police(cast,phase,age,{role,weight})
 }
 return {update,paint,hide,dispose}
}

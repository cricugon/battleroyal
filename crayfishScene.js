import * as T from 'three'
import {makeCast} from './fiestaScene.js'
import {face,frame,narrow,pulse,reach,setAt,shot,stand,talk} from './fiestaMotion.js'
import {hold,piece} from './corderoModel.js'
import {START} from './shared/fishing.js'
import {aside,MOTION} from './shared/crayfish.js'
import {RIVER_SPOTS,RIVER_WATER} from './shared/river.js'
import {ground} from './world.js'
import {createAxel,makeTrap,makeLiver} from './crayfishModels.js'

const {sin,cos,PI,atan2,hypot}=Math
const {smoothstep:step,lerp:mix,clamp}=T.MathUtils
// En la gravera +X recorre los tres puestos y +Z se adentra en el río.
const bank={...RIVER_SPOTS[0],yaw:RIVER_SPOTS[0].yaw+PI}
const water=RIVER_WATER-bank.y
const places=RIVER_SPOTS.map(p=>p.z-bank.z)
const width=()=>1+.64*narrow()
function visible(node){node.visible=true;return node}
function axel(cast){return visible(cast.get('axel',()=>cast.shade(createAxel())))}
function driver(cast){return visible(cast.actor('driver'))}

function introduction(cast,t,k,him,me){
 const kid=axel(cast),player=driver(cast),w=width()
 // Árbol del paseo junto al pretil de la charca, en U=3.43, V=8.48.
 const peek=step(t,.65,1.66),walk=step(t,2.56,5.69)
 const x=3.84-.18*peek-2.27*walk,z=2.04-.67*peek-1.11*walk-.27*sin(PI*walk)
 const spot=shot(START,x,0,z,0,0,0)
 setAt(kid,x,ground(spot.x,spot.z)-START.y+.012,z,atan2(-x,-z))
 setAt(player,0,.02,0,atan2(x,z))
 const a=stand(kid,t,1.27*sin(PI*walk),.56*(1-peek)),b=stand(player,t+.4)
 talk(a,t,him,{wave:pulse(t,.94,1.49,2.4,2.96),show:pulse(k,.76,.8,.86,.89),open:pulse(k,.51,.55,.59,.63)})
 a.Head.rotateX(-.25)
 a.Spine2.rotateZ(-.23*pulse(t,.45,.96,1.8,2.3))
 talk(b,t,me,{open:me*.47})
 b.Head.rotateX(.13+walk*.13)
 if(t<2.56)return shot(START,3.43-1.53*w,1.22,1.83-.77*w,3.52,.99,1.78-.36*peek)
 if(t<6.2)return shot(START,.57+.26*walk,1.69-.39*walk,-1.62*w,x*.68,.88,z*.66)
 if(me)return frame(START,player,1.06,-.57,.04)
 if(k>.2&&k<.31||k>.73&&k<.86)return shot(START,.2+.12*sin(.58*t),1.61,2.34*w,.72,.95,.1)
 if(k>.51&&k<.65)return shot(START,.32,1.5,-1.3*w,1,.97,.14)
 return frame(START,kid,.73+.047*sin(.6*t),.43+.05*sin(.92*t),-.039,1.69)
}

// Un cabo une el asa a la piqueta incluso cuando la red queda sumergida.
// El flotador acompaña el agua, sin mover la red que está en el fondo.
const axis=new T.Vector3(0,1,0),delta=new T.Vector3()
function rope(cast,i,start,end){
 const line=visible(cast.get('rope'+i,()=>piece('Cabo de la cangrejera',({rod})=>rod(0xccc494,0,0,0,0,1,0,.004,6))))
 delta.subVectors(end,start)
 line.position.copy(start)
 line.scale.y=delta.length()
 line.quaternion.setFromUnitVectors(axis,delta.normalize())
}
function buoy(cast,i,t,splash){
 const x=places[i]+.11
 const bob=visible(cast.get('buoy'+i,()=>piece('Boya de la cangrejera',({oval,rod})=>{
  oval(0xff621c,0,.02,0,.067,.1,.067)
  rod(0xffffef,0,.018,0,0,.047,0,.068,12)
  rod(0x28251e,0,.11,0,0,.212,0,.009)
  rod(0xff621c,0,.17,0,0,.216,0,.012)
 })))
 setAt(bob,x,water+.013*sin(4*t+i),1.68,0)
 bob.rotation.z=.074*sin(3*t+i)
 const foam=visible(cast.get('foam'+i,()=>{
  const geometry=new T.RingGeometry(.956,1,28).rotateX(-PI/2)
  const material=new T.MeshBasicMaterial({color:0xe9ffff,transparent:true,depthWrite:false})
  const ring=new T.Mesh(geometry,material)
  ring.userData.dispose=()=>{geometry.dispose();material.dispose()}
  return ring
 }))
 const radius=(t*1.03+i*.3)%1
 foam.position.set(x,water+.015,1.68)
 foam.scale.setScalar(.08+radius*(.21+.53*splash))
 foam.material.opacity=(.28+.5*splash)*(1-radius)
}
function net(cast,i,bait,count,t){
 const trap=visible(cast.get('net'+i,makeTrap))
 trap.userData.fill(bait,count,t)
 return trap
}
function stake(cast,i){
 const peg=visible(cast.get('peg'+i,()=>piece('Piqueta de amarre',({rod})=>{
  rod(0x665038,0,-.22,0,0,.01,0,.022)
  rod(0xedbc5b,0,-.034,0,0,0,0,.024)
 })))
 return setAt(peg,places[i]+.38,.14,.41,0).position
}
function idleNet(cast,i,t,submerged){
 const trap=net(cast,i,true,0,t)
 if(!submerged){
  setAt(trap,places[i]+.32,.596,.2,0)
  return
 }
 setAt(trap,places[i]+.11,water-.074,1.68,0)
 rope(cast,i,stake(cast,i),trap.position)
 buoy(cast,i,t,0)
}

// Al subir, el agua sale por varios puntos de la malla, no por el asa.
function drip(cast,position,t,flow){
 const drops=visible(cast.get('drops',()=>{
  const geo=new T.SphereGeometry(1,5,3)
  const mat=new T.MeshBasicMaterial({color:0xbce7ed,transparent:true,opacity:.76,depthWrite:false})
  const node=new T.InstancedMesh(geo,mat,18)
  node.instanceMatrix.setUsage(T.DynamicDrawUsage)
  node.frustumCulled=false
  node.userData.dispose=()=>{node.dispose();geo.dispose();mat.dispose()}
  return node
 }))
 const distance=position.y-.59-water
 for(let i=0;i<drops.count;i++){
  const h=(t*2.7+.61*i)%1,angle=i*2.4,r=.126+.03*sin(i*7.7)
  const size=flow*.005*(1-.83*h)
  matrix.makeScale(size,size*(2+5*h),size)
  matrix.setPosition(r*cos(angle),-distance*h*h,r*sin(angle))
  drops.setMatrixAt(i,matrix)
 }
 drops.instanceMatrix.needsUpdate=true
 drops.position.copy(position)
 drops.position.y-=.59
}

// La mano marca el punto de suspensión de la red. Una vez en el agua
// se afloja el cabo y el actor lo deja atado hasta el momento de izar.
const grip=new T.Vector3(),hand=new T.Vector3(),matrix=new T.Matrix4()
function palm(group,b,v){
 const target=b.L_Hand.position
 b.L_Forearm.localToWorld(v.copy(target).setLength(target.length()+.064))
 group.worldToLocal(v)
}
function rig(cast,i,person,t,{down=0,stow=0,bait=1,count=0,grab=1}){
 const x=places[i],s=person.children[0].scale.y
 const b=person.userData.joints
 const trap=net(cast,i,bait>=.98,count,t)
 const pull=sin(PI*down)
 b.Spine.rotateX(.18*down)
 b.Head.rotateX(.18+.21*down-.15*count/(count+1))
 reach(b,1,.15-.055*pull,.05-.29*down+.029*sin(2*t),.47+.088*pull)
 palm(cast.root,b,hand)
 grip.copy(hand)
 grip.x=mix(grip.x,x+.11,down)
 grip.y=mix(grip.y,water-.074,down)
 grip.z=mix(grip.z,1.68,down)
 trap.position.set(mix(x+.32,grip.x,grab),mix(.596,grip.y,grab),mix(.2,grip.z,grab))
 trap.rotation.set(.05*sin(t)*grab-.15*pull,.14*sin(1.7*t),.042*sin(2.4*t)*grab)
 if(grab<1)hold(b,1,trap,0,0,0)
 if(bait<.98){
  const snack=visible(cast.get('liver',makeLiver))
  const add=step(bait,.06,.6),drop=step(bait,.6,.98)
  setAt(snack,mix(x-.23*s,grip.x,add),mix(1.45*s,grip.y-.085,add)+.049*sin(PI*add)-.46*drop,
   mix(.18+.4*s,grip.z+.05,add),.28*sin(t))
  hold(b,-1,snack,.015,-.028,0,1-drop)
 }else if(down<.1&&count){
  hold(b,-1,trap,-.145,-.31,0,1-down*10)
 }else reach(b,-1,-.12,-.15+.09*sin(t*4),.426,pull)
 if(down>.004){
  if(stow){
   hand.lerp(stake(cast,i),stow)
   hold(b,1,cast.root,hand.x,hand.y,hand.z,pulse(stow,0,.4,.66,1))
  }
  rope(cast,i,hand,grip)
  if(down>.79)buoy(cast,i,t,pull)
 }
 if(count&&grip.y>.59+water&&pull>.01)drip(cast,grip,t,pull)
 return trap.position
}

function demonstrate(cast,t,k,him,me,show){
 const kid=axel(cast),player=driver(cast),w=width()
 const down=show?1-step(t,1.25,4.54):step(k,.526,.624)
 const stow=show?1-step(t,.02,1.27):step(k,.636,.677)
 const bait=show?1:step(k,.34,.411)
 const offer=show?step(k,.69,.8):0
 setAt(kid,0,.01,.15,.18+.21*offer)
 setAt(player,1.02,.01,-.12,-1.04)
 const a=stand(kid,t,0,down*((1-stow)*.29+sin(stow*PI)*.64)),b=stand(player,t+.4)
 if(!show&&stow===1){
  idleNet(cast,0,t,true)
  talk(a,t,him,{open:.34*him})
  a.Head.rotateY(.58)
  a.Head.rotateX(-.11)
  talk(b,t,me)
  b.Head.rotateX(.23)
  if(k<.751)return shot(bank,-1.55*w,.75,1.73*w,.06,.4,1.08)
  if(k>.902)return shot(bank,1.43*w,1.68,1.82*w,.62,.86,.27)
  return shot(bank,.71+.12*sin(t*.71),1.26,1.08*w,.04,.97,.19)
 }
 face(a,t,him,.8)
 a.Head.rotateY(.38*step(k,.6,.79))
 talk(b,t,me,{open:.36*me})
 b.Head.rotateX(.41)
 const pos=rig(cast,0,kid,t,{down,stow,bait,count:show?18:0})
 if(offer)reach(a,-1,-.28,.046,.42,offer)
 // Contraplano desde el río, plano de detalle del cebo o las pinzas, y
 // vuelta a los dos actores con el puesto siguiente a la derecha.
 if(show&&t<4.64)return shot(bank,-.79*w,.36+.64*(1-down),2.29*w,.11,pos.y*.54+.22,.44+down*.78)
 if(show&&k<.35)return shot(bank,pos.x+.34*w,pos.y-.24,pos.z+.35*w,pos.x,pos.y-.464,pos.z)
 if(show&&k>.7)return shot(bank,1.61*w,1.52,1.68*w,.43,.89,.17)
 if(!show&&k>.12&&k<.23)return shot(bank,-.68*w,1.53,1.58*w,.12,.91,.39)
 if(!show&&k>.245&&k<.327)return shot(bank,-.28*w,1.21,.85*w,-.016,1.013,.43)
 if(!show&&k>=.327&&k<.456)return shot(bank,-.39*w,1.23,1.1*w,.08,.725,.51)
 if(!show&&k>.505&&k<.751)return shot(bank,-1.55*w,1.43-.68*down,1.73*w,.06,.73-down*.33,.51+.57*down)
 if(me)return frame(bank,player,1.24,.6)
 return shot(bank,.11+.22*sin(.62*t),1.12,1.64*w,.015,.86,.27)
}
function lift(cast,t,k,him,me,count){
 const x=places[1],w=width()
 const player=driver(cast),kid=axel(cast)
 const down=1-step(t,.72,4.12),walk=step(t,.02,3.97)
 setAt(player,x,.01,.14,-.12)
 setAt(kid,(x-1.04)*walk,.01,-.26,1.18)
 const a=stand(kid,t,1.44*sin(PI*walk)),b=stand(player,t+.48,0,down*(.41+.51*step(.6-t,0,.59)))
 talk(a,t,him,{wave:pulse(k,.71,.8,.93,.99),smile:1})
 face(b,t,me,1)
 b.Head.rotateY(-.46*step(k,.57,.79))
 const pos=rig(cast,1,player,t,{down,stow:1-step(t,0,.74),count})
 if(t<4.28)return shot(bank,x-.84*w,1.19-.69*down,2.36*w,x,pos.y*.6+.23,.46+.88*down)
 if(k<.18||k>.43&&k<.54)return shot(bank,pos.x-.35*w,pos.y-.24,pos.z+.42*w,pos.x,pos.y-.466,pos.z)
 if(me)return frame(bank,player,1.11,-.65)
 if(k<.31||k>.64&&k<.76)return shot(bank,x+.15*sin(t*.49),1.47,2.03*w,x-.45,.98,.21)
 return frame(bank,kid,.82+.061*sin(t*.6),.61,.05,1.79)
}

function movement(cast,t,motion,k){
 const {spot:i,type,count}=motion
 const x=places[i],w=width()
 const lower=type==='set',raise=type==='lift'
 const down=lower?step(k,.31,.89):raise?1-step(k,.05,.79):0
 const grab=lower?step(k,0,.31):raise?1:1-step(k,.73,1)
 const stow=lower?step(k,.9,1):raise?1-step(k,0,.13):0
 const player=driver(cast)
 setAt(player,x,.01,.15,0)
 const b=stand(player,t,0,.86*(1-grab)+.38*down)
 face(b,t,0,raise?.9:.2)
 const pos=rig(cast,i,player,t,{down,grab,stow,count:raise?count:0,bait:lower||raise?1:step(k,.11,.73)})
 if(!lower&&!raise)return shot(bank,x-.78*w,1.51,1.52*w,x,pos.y-.164,.61)
 return shot(bank,x-.93*w,1.05-.51*down,1.91*w,x+.11,pos.y*.59+.104,.55+.89*down)
}

export function createCrayfishScene(scene,driverModel){
 let cast
 function hide(){
  cast?.dispose()
  cast=null
 }
 function update(m,t,row,p,car,now){
  const {phase,motion,nets}=m
  const visit=phase==='intro',drive=phase==='drive',free=m.kind==='river'
  if((drive&&(!car||car.nico))||(!visit&&!drive&&hypot(p.x-bank.x,p.z-bank.z)>80))return hide()
  const base=visit?START:drive?car:bank
  if(!cast){
   cast=makeCast(scene,base,driverModel)
   cast.root.name='Axel y las cangrejeras'
  }
  setAt(cast.root,base.x,base.y,base.z,base.yaw)
  for(const node of cast.root.children)node.visible=false
  const k=clamp(t*1000/(m.duration||4200),0,1)
  const speech=row?step(t,row[0],row[0]+.31)*step(row[1]-t,0,.32):aside(m,now)?1:0
  const me=row?.[2]==='Tú'?speech:0,him=me?0:speech
  if(visit)return introduction(cast,t,k,him,me)
  if(drive){
   const kid=axel(cast),at=shot(base,-1.43,0,.2,0,0,0)
   setAt(kid,-1.43,ground(at.x,at.z)-base.y+.013,.2,atan2(p.x-at.x,p.z-at.z)-base.yaw)
   talk(stand(kid,t),t,him,{wave:.34+.29*sin(t*2)})
   return
  }
  if(phase==='show'||phase==='demo')return demonstrate(cast,t,k,him,me,phase==='show')
  if(phase==='finish')return lift(cast,t,k,him,me,m.catchCount)
  if(!free){
   const kid=axel(cast)
   const angle=atan2(p.z-bank.z,bank.x-p.x)
   setAt(kid,0,.01,.12,angle)
   const a=stand(kid,t)
   talk(a,t,him,{open:.41*him,show:.67*pulse(t,1,2.3,3.6,4.9)})
   a.Head.rotateX(-.18)
  }
  for(let i=0;i<places.length;i++){
   if(motion?.spot===i)continue
   if(nets?.[i]||m.baited===i)idleNet(cast,i,t,!!nets?.[i])
  }
  // En multijugador conservar el último plano hasta que el servidor
  // confirme que se puede volver al control en primera persona.
  if(motion)return movement(cast,t,motion,clamp((now-motion.at)/MOTION,0,1))
 }
 return {update,hide,dispose:hide}
}

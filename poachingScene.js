import {MathUtils,Quaternion,Vector3} from 'three'
import {face,lips,narrow,pulse,reach,setAt,shot,stand,turn} from './fiestaMotion.js'
import {attach,hold,piece} from './corderoModel.js'
import {armIK} from './online/avatarArms.js'
import {seatHunter} from './hunter.js'
import {makeWildlife} from './vegaWildlife.js'
import {vegaEntry,vegaHeight,vegaNormal} from './shared/vega.js'
import {HUNTER,HUNT_STOP} from './shared/huntTutorial.js'
import {HUNT_BOAR,poachingLines} from './shared/poaching.js'

const {lerp:mix,smoothstep:step}=MathUtils
const {PI,sin,cos,atan2,max}=Math
const up=new Vector3(0,1,0),normal=new Vector3(),slope=new Quaternion(),hand=new Vector3()
const floor=(x,z)=>vegaHeight(vegaEntry.x+x,vegaEntry.z+z)
const stride=k=>sin(PI*k)
const stop=HUNT_STOP.z-vegaEntry.z

// Primero se ve la tierra removida y después el mismo jabalí que espera
// en la senda. En este plano la pieza todavía pertenece a la sala.
export function boarArrival(valley,hunter,t,speech){
 const b=hunter.userData.joints,p=narrow()
 const point=pulse(t,.96,1.82,4.27,5.25)+pulse(t,17.78,18.75,20.18,20.91)
 face(b,t,speech(HUNTER),.33)
 b.Head.rotateY(-.83*point+.57*pulse(t,21.13,22.07,24.22,25.25))
 reach(b,-1,-.28,.071,.42,point)
 const pan=step(t,3.54,8.75)
 if(t<3.54)return shot(valley,-1.86-.61*p,1.53,.28+.36*point,-.35,1.32,.194)
 if(t<8.75)return shot(valley,-2.16-7.1*pan,1.38+2.6*pan,20.45+7*pan,
  -6.21-10.54*pan,.63+4.12*pan,27.56+2.64*pan)
 if(t<13.12)return shot(HUNT_BOAR,-3.39+.72*step(t,8.75,13.12)-p,.65,1.49,0,.49,.11)
 if(t<18)return shot(HUNT_BOAR,-1.39-.66*p,.72,1.77-.35*step(t,13.12,18),0,.46,.64)
 if(t<23.25)return shot(valley,-1.52-.26*p,1.56,.087+.12*point,-.43,1.4,.137)
 if(t<27.25){
  const k=step(t,23.25,27.25)
  return shot(valley,2.4-1.6*k,3.58-1.72*k,12.86+7.13*k,-3.12,.63,25.87)
 }
 if(t<31.56)return shot(HUNT_BOAR,-2.93+.97*step(t,27.25,31.56)-p,1.53,1.54,0,.53,.42)
 return shot(HUNT_BOAR,-3.56-2.85*step(t,31.56,36)-p,1.47,1.65,0,.5,.13)
}

// En la toma privada las coordenadas son relativas a la entrada de la
// Vega, con el mismo norte que el mundo y la misma pendiente bajo las patas.
function animal(cast,id,species,size,points=0){
 return cast.get(id,()=>makeWildlife({id,species,size,points}))
}
function groundPose(node,x,z,yaw){
 const y=floor(x,z)
 node.position.set(x,y,z)
 normal.copy(vegaNormal(vegaEntry.x+x,vegaEntry.z+z))
 node.quaternion.setFromAxisAngle(up,yaw).premultiply(slope.setFromUnitVectors(up,normal))
}

// Dos llegan casi a la vez. El tercero viene retrasado y se posa al lado
// libre. La altura de los tres depende del punto donde cayó la pieza.
const paths=[
 [.94,-.17,-25,-6,9.3,8.34],
 [-.93,.18,-27,4,10.6,9.41],
 [.01,-1.29,-31,-1,12.4,11.86]
]
function banquet(cast,m,t){
 const bait=m.bait||HUNT_BOAR,x=bait.x-vegaEntry.x,z=bait.z-vegaEntry.z
 const boar=animal(cast,m.deerId||1,'boar',HUNT_BOAR.size,HUNT_BOAR.points)
 groundPose(boar,x,z,bait.yaw)
 boar.userData.pose(t,{dead:true,value:{eaten:t>=17}})
 let lead
 for(const [i,[side,front,fromX,fromZ,height,landing]] of paths.entries()){
  const dx=side*cos(bait.yaw)+front*sin(bait.yaw)
  const dz=front*cos(bait.yaw)-side*sin(bait.yaw)
  const bird=animal(cast,-1-i,'vulture',1.03-i*.054)
  const u=Math.max(0,1-t/landing)**1.39
  const X=x+dx+u*fromX,Z=z+dz+u*fromZ
  const y=floor(x+dx,z+dz)+(height+1.23)*u
  const altitude=max(0,y-floor(X,Z))
  const yaw=turn(atan2(-fromX,-fromZ),atan2(-dx,-dz),step(t,landing-1.65,landing))
  if(altitude>.06){
   bird.position.set(X,y,Z)
   bird.rotation.set(0,yaw,0)
  }else groundPose(bird,X,Z,yaw)
  const peck=t-12.31-i*.59
  const head=step(peck,0,.72)*(.866+.134*cos(peck*7.2))
  const groundNormal=altitude>.06&&altitude<2?vegaNormal(vegaEntry.x+X,vegaEntry.z+Z):null
  bird.userData.pose(t,{state:u?'fly':'feed',altitude,head,groundNormal})
  if(!i)lead=bird.position
 }
 return {lead,x,y:bait.y,z,yaw:bait.yaw}
}

// Se asoma por la cara norte de la carrasca que hay junto a la primera
// senda. Antes de volver a la espesura se detiene a mirar hacia el puesto.
function crossing(cast,t){
 const lynx=animal(cast,-4,'lynx',1.06)
 lynx.visible=t>24.7&&t<49
 if(!lynx.visible)return
 const leave=step(t,42.71,47.82),come=step(t,26.86,31.98)
 const x=15.04+.83*(1-come)-.86*stride(come)+.95*leave
 const z=-23.14-5.43*come+5.73*leave
 const yaw=turn(-2.87,-1.48,step(t,30.23,32.36))
 groundPose(lynx,x,z,turn(yaw,.15,step(t,42.17,43.32)))
 const speed=1.1*stride(come)+1.62*stride(leave)
 lynx.userData.pose(t,{speed,state:'walk'})
 return lynx.position
}

// Como en el pulgar en alto del Cazador, el modelo del vecino no tiene
// falanges. Al cerrar la palma asoma el índice, primero a los labios y
// luego, sin levantar el codo del todo, hacia la carrasca.
const rest=new Quaternion(),bend=new Quaternion(),direction=new Quaternion()
const pole=new Vector3(-.66,-.83,.77)
export function hush(hunter,quiet,point=0){
 const {joints:b}=hunter.userData,k=max(quiet,point)
 let finger=hunter.userData.indexFinger
 if(!k){
  if(finger?.visible){
   finger.visible=false
   b.R_Hand.scale.setScalar(1)
  }
  return
 }
 if(!finger){
  finger=attach(b.R_Forearm,piece('Cazador · índice',({oval,rod})=>{
   oval(0xc8916c,0,.033,0,.036,.052,.04)
   for(let i=0;i<3;i++)oval(0xd79c77,.015,.069-.02*i,-.023,.031,.011,.016)
   oval(0xd19a73,.029,.045,.009,.014,.036,.019,.16)
   rod(0xe4ac87,.001,.067,-.007,.005,.146,-.015,.01,9)
   oval(0xe4ac87,.005,.146,-.015,.01,.011,.01)
  }))
  finger.position.copy(b.R_Hand.position)
  hunter.userData.indexFinger=finger
 }
 finger.visible=true
 const upper=b.R_UpperArm,fore=b.R_Forearm
 rest.copy(upper.quaternion)
 bend.copy(fore.quaternion)
 if(quiet){
  lips(b,hand)
  hand.x-=.012
  hand.y-=.145
  hand.z+=.048
 }else hand.set(-.156,.476,.48)
 armIK(upper,fore,hand,-1,0,0,pole)
 upper.quaternion.slerp(rest,1-k)
 fore.quaternion.slerp(bend,1-k)
 b.R_Hand.scale.setScalar(1-.94*k)
 finger.scale.setScalar(k)
 fore.getWorldQuaternion(finger.quaternion).invert()
 finger.quaternion.multiply(b.Head.getWorldQuaternion(direction))
 if(point)finger.rotateX(PI/2)
}

// Están agachados a la sombra del talud. Al oír al jugador, el Cazador
// le pide silencio sin levantarse. Se incorporan cuando el lince ya se ha ido.
function observers({hunter,car,cast},t,speech){
 const player=cast.actor('driver'),door=car.userData.passengerDoor
 setAt(car,0,0,stop,PI)
 const rise=step(t,54.95,56.04),walk=step(t,55.72,59.86)
 const returnToCar=step(t,56.18,60.68)
 const startTurn=step(t,54.96,56.14),enter=step(t,60.2,61.55),sit=step(t,60.62,61.63)
 const look=pulse(t,36.98,37.83,41.33,42.58)+pulse(t,47.51,48.35,53.42,54.57)
 const point=pulse(t,23.72,25.44,28.79,30.15)
 const pause=pulse(t,20.88,21.81,22.95,23.7)
 const watch=1-startTurn
 const glance=pulse(t,37.3,37.97,42.09,43.2)+pulse(t,48.01,49.34,53.68,54.28)
 const upAhead=pulse(t,-1,0,4.27,9.5)
 const px=3.08-4.52*step(t,56.14,59.25),pz=-26.44+6.23*returnToCar
 setAt(player,px,floor(px,pz)+.016,pz,turn(1.82-.79*glance,-.61,startTurn))
 const you=stand(player,t+.4,stride(returnToCar),1-rise)
 face(you,t,speech('Tú'),-.16)
 you.Head.rotateY(-.61*glance)
 you.Head.rotateX(-.32*upAhead-.22*watch+.18*glance)
 const x=mix(3.12-1.63*walk,.405,enter),z=mix(-25.42+6.61*walk,stop-.15,enter)
 const heading=turn(1.92+.83*look,-.24,startTurn)-1.51*step(t,59,60.01)
 setAt(hunter,x,mix(floor(x,z)+.016,.652,sit),z,turn(heading,-PI,enter))
 hunter.userData.groundShadow.visible=enter<.23
 door.rotation.y=1.28*pulse(t,59.49,60.26,61.47,62.24)
 const b=hunter.userData.joints
 if(t>=60.2){
  hush(hunter,0)
  seatHunter(hunter,t,sit)
  b.L_Thigh.rotateX(-1.28*stride(step(t,60.2,60.88)))
  b.L_Calf.rotateX(.99*stride(step(t,60.2,60.88)))
  b.Spine.rotateX(.68*stride(enter))
 }else{
  stand(hunter,t,stride(walk),1-rise)
  b.Head.rotateX(-.29*upAhead-.22*watch+.18*look)
  b.Head.rotateY(.55*look-.16*point)
  b.Spine2.rotateY(-.23*point+.12*look)
  hush(hunter,pause,point)
 }
 face(b,t,speech(HUNTER),-.08)
 hold(b,-1,door,-.03,.15,-.68,pulse(t,59.11,59.64,60.18,60.88))
 hold(b,-1,door,.056,.06,-.53,pulse(t,61.05,61.47,62.12,62.25))
}

export function observe(actors,m,t,speech){
 const {cast}=actors
 const {x,y,z,lead,yaw}=banquet(cast,m,t)
 const cat=crossing(cast,t)
 observers(actors,t,speech)
 const p=narrow()
 function view(fov,...args){
  return {...shot(vegaEntry,...args),fov:fov+12*p}
 }
 const [,arrive,eat,reveal,ask,warning,depart]=poachingLines.watch
 if(t<3.68){
  const track=step(t,0,3.68)
  return view(54,lead.x+4.18+p,lead.y-1.38+track,lead.z+3.26-1.92*track,
   lead.x-.54,lead.y+.18,lead.z+.73)
 }
 if(t<arrive[0]){
  const dive=step(t,3.68,8.25)
  return view(53,lead.x-3.98-p,lead.y+2.48,lead.z+2.27,
   lead.x+1.64-1.38*dive,lead.y-.59,lead.z+.27)
 }
 if(t<12.11)return view(51,x-3.63-p,y+1.92,z+2.65-.74*step(t,8.25,12.11),x,y+.16,z)
 if(t<eat[0]){
  const side=1.71+.52*p-.38*step(t,12.11,17)
  return view(44,x+side*cos(yaw)+1.55*sin(yaw),y+1.07,
   z+1.55*cos(yaw)-side*sin(yaw),x+.66*cos(yaw),y+.38,z-.66*sin(yaw))
 }
 if(t<20.66)return view(49,x-2.54-p,y+1.86-.48*step(t,17,20.66),z-1.98,x,y+.1,z)
 if(t<23.86)return view(46,4.66+.6*p,1.19,-25.23,3.12,.87,-25.6)
 if(t<reveal[0])return view(47,4.18+.45*p,1.03,-26.44,3.07,.91,-25.54)
 if(t<31.43)return view(44,cat.x-2.46-p,cat.y+.72,cat.z-1.87,cat.x,cat.y+.37,cat.z-.17)
 if(t<34.76)return view(42,cat.x-1.94-.58*p,cat.y+.63,cat.z-.49,cat.x-.41,cat.y+.26,cat.z)
 if(t<ask[0])return view(46,cat.x-1.58-.64*p,cat.y+.61,cat.z+1.27,cat.x-.12,cat.y+.36,cat.z)
 if(t<warning[0])return view(44,4.39+.54*p,.98,-25.57,3.06,.88,-26.33)
 if(t<47.72){
  const track=step(t,42.75,47.72)
  return view(45,12.41-p,4.51,-29.22+3.2*track,cat.x,cat.y+.39,cat.z)
 }
 if(t<depart[0])return view(44,4.32+.54*p,1.09,-26.29,3.08,.88,-25.49)
 if(t<55.52)return view(47,5.21+p,1.11,-25.89,3.09,.92,-25.91)
 if(t<59.38){
  const walk=step(t,55.52,59.38)
  return view(53,5.19+p,2.23,-26.72+3.22*walk,2.1-.98*walk,.98,-24.86+4.49*walk)
 }
 return view(53,3.44+p,1.44,stop+1.58-.96*step(t,59.38,62.25),1.01-.44*step(t,60,61.56),1.14,stop)
}

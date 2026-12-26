import * as T from 'three'
import {createPatrol} from './fiestaVehicles.js'
import {frame,lips,narrow,policeReaction,pulse,reach,setAt,shot,stand,talk} from './fiestaMotion.js'
import {armIK} from './online/avatarArms.js'
import {ground} from './world.js'
import {createCupra,BAG_SEATS,sportBag} from './cupraModel.js'
import {hold,piece} from './corderoModel.js'
import {parishioner} from './harinaActors.js'

const {sin,cos,PI}=Math
const {smoothstep:step,lerp:mix}=T.MathUtils
function height(base,x,z){
 const c=cos(base.yaw),s=sin(base.yaw)
 return ground(base.x+c*x+s*z,base.z+c*z-s*x)-base.y
}
function place(base,node,x,z,yaw){
 return setAt(node,x,height(base,x,z)+.011,z,yaw)
}
function cupra(cast,base,t,open=0,fill=0,driver=null){
 const car=cast.get('cupra',createCupra)
 const data=car.userData
 data.pose(0,0,0,{driver:driver?'cine':null,driverModel:driver,time:t,brake:1,fill})
 const pitch=Math.atan((height(base,0,-1)-height(base,0,1))*.5)
 const roll=Math.atan((height(base,1,0)-height(base,-1,0))*.5)
 car.rotation.set(pitch,0,roll,'YXZ')
 car.position.y=height(base,0,0)+.013
 data.open(open)
 return car
}

export function showCar(cast,base,t){
 cupra(cast,base,t)
 const u=step(t,35.6,39.17)
 return shot(base,-1.647-1.566*u,1.694-.903*u,4.62-1.21*u+3.86*narrow(),0,.782,0)
}

function startHatch(b,car,t,from,until,side){
 const k=step(t,from,until)
 const lift=pulse(t,from-.52,from+.013,from+.568,until+.11)
 b.Spine.rotateX(.33*lift*(1-k))
 hold(b,side,car.getObjectByName('Portón y alerón'),-.175*side,-.593,-1.074,lift)
}

// El asa acompaña a las manos en el trayecto. Una vez sobre el umbral,
// las bolsas se deslizan hasta los mismos anclajes que tienen circulando.
const anchor=new T.Vector3(),hand=new T.Vector3()
function transfer(cast,car,index,person,b,t,carry,slide,grip){
 const bag=cast.get('bolsa'+index,sportBag)
 car.localToWorld(anchor.set(...BAG_SEATS[index]))
 cast.root.worldToLocal(anchor)
 const sway=.015*sin(7*t)*(1-slide)
 const h=(person.name==='Cura'?.712:.464)+sway+.279*carry
 person.localToWorld(hand.set(0,h,.382+.074*carry))
 cast.root.worldToLocal(hand)
 bag.position.copy(hand).lerp(anchor,slide)
 bag.position.y+=.134*sin(slide*PI)
 bag.rotation.set(car.rotation.x*slide,person.rotation.y*(1-slide),car.rotation.z*slide,'YXZ')
 b.Spine.rotateX((.164+.437*slide)*grip)
 b.Head.rotateX(.316*grip)
 for(const s of [-1,1])hold(b,s,bag,.059*s,.472,0,grip)
}

function loadBag(cast,base,car,t,say,index){
 const pilar=index===0,sign=pilar?-1:1,who=pilar?'Pilar':'Rosario'
 const lady=cast.get(who,()=>cast.shade(parishioner(who)))
 const age=t-index*5.81
 const walk=step(age,.46,4.92),lift=step(age,3.54,4.8),slide=step(age,4.52,5.84)
 const release=step(age,5.87,6.51),away=step(age,6.12,8.17)
 const forward=step(t,14.2,17.26)
 const x=sign*(.549-.171*walk+.788*away+.133*forward)
 const z=-6.435+4.161*walk-.767*away+.776*forward
 const yaw=-.066*sign*(1-away)-sign*.493*away+.684*forward
 place(base,lady,x,z,yaw)
 const b=stand(lady,t+.392*index,sin(PI*walk)+sin(PI*away)+.66*sin(PI*forward))
 talk(b,t,say(who),{wave:pulse(t,16.9+index,18+index,20.36+index,22.64),smile:.87})
 b.Head.rotateY(-.372*away)
 transfer(cast,car,index,lady,b,t,lift,slide,1-release)
}

export function loading(cast,base,t,say){
 const open=pulse(t,.93,2.38,15.15,16.6)
 const car=cupra(cast,base,t,open)
 const approach=step(t,0,.92),out=step(t,1.54,3.5),close=pulse(t,13.07,15.16,16.94,18.86)
 const back=step(t,18.29,21.5)
 const you=place(base,cast.actor('driver'),.765-.358*approach+1.493*out-1.538*close,-2.671-.525*sin(PI*out)+.164*close+1.741*back,
  -.485-1.125*out+1.495*close+.274*back)
 const b=stand(you,t,sin(PI*approach)+sin(PI*out)+sin(PI*close)+sin(PI*back))
 talk(b,t,0,{smile:.66,wave:pulse(t,20.24,21,22.21,23)})
 startHatch(b,car,t,.93,2.38,-1)
 hold(b,-1,car.getObjectByName('Portón y alerón'),.161,-.596,-1.065,pulse(t,14.66,15.24,16.61,17.13))
 for(let i=0;i<2;i++)loadBag(cast,base,car,t,say,i)
 const p=narrow()
 if(t<2.8)return shot(base,-3.04-1.525*p,2.303-.631*step(t,0,2.8),1.555,-.264,1.364,-4.331)
 if(t<4.64)return shot(base,-1.38-.63*p,1.464,-2.281,-.424,1.187,-6.192+3.747*step(t,.46,4.92))
 if(t<7.79)return shot(base,-1.893-.643*p,1.379-.183*step(t,4.64,7.79),-3.231,-.336,1.069,-2.01)
 if(t<10.17)return shot(base,1.446+.339*p,1.551,-2.804,.427,1.16,-6.1+3.4*step(t,6.18,10.52))
 if(t<12.88)return shot(base,-.673-.552*p,1.518,-2.165-.11*p,.291,1.04,-2.182)
 if(t<14.77)return shot(base,.104,1.345-.19*step(t,12.88,14.77),-2.502-.657*p,0,.81,-1.619)
 if(t<16.9)return shot(base,.481,1.751-.264*step(t,13.2,16.9),-4.462-1.284*p,.21,1.047,-2.226)
 if(t<20.1)return shot(base,.307-.511*step(t,16.9,20.1)+.464*p,1.551,-2.086,-1.31,1.242,-2.31)
 return shot(base,3.911+1.46*p,1.9,-1.674+.453*step(t,20.1,23),.491,1.077,-2.297)
}

export function unload(cast,base,t,say){
 const car=cupra(cast,base,t,step(t,.45,1.86))
 const p=narrow()
 for(let i=0;i<2;i++){
  const priest=i===0,sign=priest?-1:1
  const person=priest?cast.get('Cura',()=>cast.shade(parishioner('Cura'))):cast.actor('driver')
  const age=t-.64*i,walk=step(age,.887*i,2.95),grasp=step(age,2.45,3.37)
  const slide=1-step(age,3.38,4.82),lift=1-step(age,4.46,5.86)
  const retreat=step(age,4.37,6.24),turn=step(age,6.06,7.42),leave=step(age,6.83,12.92)
  const x=sign*(priest?2.45-2.03*walk:.437)+.086*retreat-3.112*leave
  const z=-2.359-.229*(1-walk)-(.845+1.11*i)*retreat-4.057*leave
  const yaw=(priest?1.531*(1-walk):-.182*(1-walk))-.089*sign-2.438*turn
  place(base,person,x,z,yaw)
  const b=stand(person,t+.396*i,(priest?sin(PI*walk):0)+sin(PI*retreat)+.47*sin(PI*turn)+step(age,7.04,7.82))
  talk(b,t,say(priest?'Cura':'Tú'),{smile:priest?.8:.21})
  b.Head.rotateY(sign*.248*pulse(t,4.98,6.74,9.12,11.38))
  if(!priest)startHatch(b,car,t,.45,1.86,-1)
  transfer(cast,car,i,person,b,t,lift,slide,grasp)
 }
 if(t<2.92)return shot(base,-3.189-1.371*p,1.982-.53*step(t,0,2.92),-4.777,-.118,1.304,-2.312)
 if(t<5.68)return shot(base,-1.968-.779*p,1.616,-1.855,-.151,1.291,-2.324)
 if(t<8.51)return shot(base,-2.263-1.182*p,1.593,-5.245,-.228,1.189,-3.545)
 const k=step(t,8.51,12)
 return shot(base,-1.205-.936*k,1.938,-6.223-3.414*k-1.646*p,-.511-2.072*k,1.365,-4.005-3.09*k)
}

function cabin(cast,base,t,say,driverModel,open,outside){
 const car=cupra(cast,base,t,open,1,outside?null:driverModel)
 const b=car.getObjectByName('Conductor').children[0]?.userData.joints
 if(b){
  b.Head.rotateY(.783+.079*sin(1.7*t))
  b.Head.rotateX(-.114+.04*sin(t*4.4))
  for(const s of ['L','R']){
   const lip=b[s+'MouthCorner']
   lip.userData.restY??=lip.position.y
   lip.position.y=lip.userData.restY+.0068*say('Tú')*sin(t*21)
  }
 }
 return car
}

// Primero se asoman al vehículo. Sólo el ramal de la inspección lleva
// a los dos guardias a la zaga y abre el portón y la primera cremallera.
export function checkpoint(cast,base,phase,t,say,driverModel){
 const patrol=cast.get('patrulla',createPatrol)
 place(base,patrol,-.098,5.62,-1.211)
 patrol.userData.animate(t)
 const wait=phase==='approach',stop=phase==='stop',inspect=phase==='inspect',pass=phase==='cortijo'
 const age=wait?0:stop?t:24
 const walk=step(age,1.36,5.2),check=step(age,4.63,9.19)
 const release=pass?step(t,8.44,12.52):inspect?step(t,42.01,45.82):0
 const move=inspect?step(t,9.6,14.23):0,search=inspect?step(t,9.06,12.19):0
 const turn=inspect?step(t,12.13,15.26):0
 const x=.223+1.179*walk+.621*sin(PI*walk)+(inspect?-1.27:.559)*release+.57*sin(PI*move)-1.839*move
 const z=3.63-3.391*walk+(inspect?.43:1.969)*release-3.171*move-.717*sin(PI*move)
 const lean=inspect?pulse(t,17.42,18.96,21.14,22.17)+pulse(t,31.76,33.43,34.49,35.88):0
 const u=1.745+.106*check+.376*sin(PI*check)-1.429*turn+(inspect?.851:.577)*release
 const v=3.91-4.726*check-1.867*search-.064*turn+.217*lean
 const guard=place(base,cast.actor('guard'),x,z,-3.14+1.22*walk+.79*release-1.529*sin(PI*move)+2.444*move)
 const red=place(base,cast.actor('red'),u,v,-2.944+1.245*check-1.43*sin(PI*search)+1.55*turn+(inspect?1.39:.478)*release)
 const b=stand(guard,t,sin(PI*walk)+sin(PI*move)+sin(PI*release))
 const r=stand(red,t+.31,sin(PI*check)+sin(PI*search)+sin(PI*turn)+sin(PI*release))
 talk(b,t,say('Guardia'),{smile:.34,show:pulse(age,16.23,17,18.95,19.86),wave:pass?pulse(t,9.41,10,12,12.53):0})
 talk(r,t,say('Guardia pelirrojo'),{smile:.44,open:pulse(age,10.04,11.02,12.6,13.48),
  wave:inspect?pulse(t,43.04,43.82,44.93,45.92):0})
 if(wait||age<3)reach(b,-1,-.276,.436,.43,wait?.78:pulse(age,-.27,.45,1.68,2.43))
 b.Head.rotateX(.18*walk)
 r.Head.rotateX(.24*check)
 if(wait)return
 const p=narrow(),outside=inspect&&t>=11.87
 const open=inspect?pulse(t,12.63,14.01,41.01,42.3):0
 const car=cabin(cast,base,t,say,driverModel,open,outside)
 if(inspect&&outside)return inspectBoot(cast,base,car,t,say,b,r)
 if(stop){
  if(t<2.84)return shot(base,-.722-.76*p,1.42,.664+.427*step(t,0,2.84),.61,1.352,3.566)
  if(t<5.4)return shot(base,2.937+1.139*p,1.746,-1.524,1.19,1.246,3.029-2.927*walk)
  if(t<8.29)return shot(base,.874,1.322,-.723-.434*p,1.38,1.402,.241)
  if(t<12.5)return shot(base,.911,1.501,-.105+.521*p,1.795,1.643,-.822)
  if(t<16.13)return shot(base,3.69+1.133*p,1.617,.543-.4*step(t,12.5,16.13),1.311,1.318,-.283)
  if(t<19.98)return shot(base,.937,1.37,-.513-.261*p,1.432,1.377,.212)
 }
 if(phase==='choice'||stop)return shot(base,1.27+.268*p,1.466,1.634+.729*p,.863,1.227,-.174)
 if(t<4.88||inspect&&t<7&&say('Tú'))return shot(base,.946+.232*p,1.181,-.302+.249*step(t,0,4.88),.384,1.164,-.268)
 if(t<8.93)return shot(base,.936,1.32,-.635-.427*p,1.422,1.379,.24)
 return shot(base,3.665+1.668*p,1.575,-2.287,1.14,1.318,.473+.62*release)
}

// El pellizco termina justo en el labio inferior, incluso cuando el
// guardia inclina o gira la cabeza. No apuntar al centro de la cara.
const restUpper=new T.Quaternion(),restFore=new T.Quaternion()
function sample(b,k){
 if(!k)return
 lips(b,hand)
 hand.y-=.01
 hand.z+=.01
 const a=b.R_UpperArm,f=b.R_Forearm
 restUpper.copy(a.quaternion)
 restFore.copy(f.quaternion)
 armIK(a,f,hand,-1,0,.14)
 a.quaternion.slerp(restUpper,1-k)
 f.quaternion.slerp(restFore,1-k)
}

function inspectBoot(cast,base,car,t,say,b,r){
 const open=pulse(t,18.97,20.33,39.68,40.46)
 const bend=pulse(t,17.77,18.96,21.35,22.16)+pulse(t,32.13,33.35,34.06,35.39)
 const pinch=pulse(t,32.86,33.78,34.19,35.25)
 const taste=pulse(t,34.38,35.56,36.98,37.61)
 const bag=car.userData.bags[1]
 bag.userData.open(open)
 const gather=step(t,13.62,16),depart=step(t,41.95,45.87)
 const player=place(base,cast.actor('driver'),2.155-.528*gather+.466*depart,-3.398+.429*gather+2.736*depart,-1.384+1.45*sin(PI*depart))
 talk(stand(player,t+.4,.42*sin(PI*gather)+sin(PI*depart)),t,say('Tú'),{
  open:pulse(t,29.88,30.73,32.89,33.49),smile:.21})
 b.Head.rotateY(.204*sin(t*3.1))
 b.Spine.rotateX(.168*pulse(t,17.24,18.11,21.43,22.02))
 r.Spine.rotateX(.63*bend)
 r.Head.rotateX(.31*bend)
 startHatch(b,car,t,12.63,14.01,1)
 hold(r,1,bag,.195-.33*open,.334+.205*sin(open*PI),-.149+.227*open,pulse(t,18.03,18.98,20.26,20.92))
 policeReaction(b,t-17.76,false)
 policeReaction(r,t-16.39,true)
 hold(r,-1,bag,0,.312,0,pinch)
 sample(r,taste)
 hold(r,1,bag,.121,.46,.046,pulse(t,39.19,39.71,40.52,40.86))
 hold(r,1,car.getObjectByName('Portón y alerón'),.17,-.595,-1.065,pulse(t,40.61,41.27,42.33,42.71))
 const powder=cast.get('muestra',()=>piece('Una pizca de harina',({oval})=>{
  for(let i=0;i<9;i++)oval(0xfff9df,.009*sin(i*3),.007*sin(i*6),.012*cos(i*4),.011,.008,.009)
 }))
 powder.visible=t>=33.84&&t<36.16
 powder.position.copy(r.R_Hand.position).setLength(r.R_Hand.position.length()+.14)
 r.R_Forearm.localToWorld(powder.position)
 cast.root.worldToLocal(powder.position)
 const p=narrow()
 if(t<15.68)return shot(base,-1.75-1.35*p,1.54,-4.744,.421,1.228,-2.336)
 if(t<18.69)return shot(base,-1.42-.624*p,1.618,-1.888,.332,1.469,-2.709)
 if(t<22.02)return shot(base,.085-.479*p,1.544+.362*p,-2.326,.372,.934,-1.682)
 if(t<26.89)return shot(base,-1.108-.559*p,1.64,-1.973,.227,1.53,-2.852)
 if(t<30)return shot(base,-1.241-.355*p,1.591,-2.352+.273*p,-.442,1.468,-2.93)
 if(t<33.45)return frame(base,player,1.204,.527-.21*step(t,30,33.45),0,1.56)
 if(t<35.23)return shot(base,.799+.326*p,1.366+.256*p,-2.07,.343,.916,-1.69)
 if(t<39.36)return shot(base,-.313-.742*p,1.566,-2.231,.363,1.661,-2.694)
 if(t<42.87)return shot(base,-2.013-.853*p,1.36,-4.498,.276,1.229,-2.167)
 return shot(base,3.376+1.451*p,1.574,-4.036,.723,1.347,-2.328)
}

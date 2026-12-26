import * as T from 'three'
import {makeCast} from './fiestaScene.js'
import {createPatrol,createPickup} from './fiestaVehicles.js'
import {frame,narrow,policeReaction,pulse,reach,setAt,shot,stand,talk} from './fiestaMotion.js'
import {START,PARK,BAR,STOP} from './shared/cordero.js'
import {sceneLines,handoffSeconds} from './shared/corderoStory.js'
import {ground} from './world.js'
import {seatSheep,sheep} from './corderoAnimals.js'
import {knifeModel} from './firstPersonMelee.js'
import {armIK} from './online/avatarArms.js'
import {hold,piece} from './corderoModel.js'
import {panBoard,skillet} from './corderoMeal.js'
import {barParty,salon} from './corderoParty.js'

const {PI,sin,cos,hypot}=Math
const {smoothstep:step,lerp:mix}=T.MathUtils
function height(base,x,z){
 const c=cos(base.yaw),s=sin(base.yaw)
 return ground(base.x+c*x+s*z,base.z+c*z-s*x)-base.y
}
function place(base,node,x,z,yaw){
 return setAt(node,x,height(base,x,z)+.014,z,yaw)
}
function park(base,truck){
 const pitch=Math.atan((height(base,0,-1)-height(base,0,1))/2)
 const roll=Math.atan((height(base,1,0)-height(base,-1,0))/2)
 truck.rotation.set(pitch,0,roll,'YXZ')
 truck.position.y=height(base,0,0)+.017
}
function intro(cast,t,say){
 const walk=step(t,0,2.77),show=pulse(t,46,46.84,50.4,51.25)
 const fabio=place(START,cast.actor('fabio'),-.34+.21*walk,-2.62+1.85*walk,.13-.78*show)
 const you=place(START,cast.actor('driver'),.18,1.08,-2.97+.19*show)
 talk(stand(fabio,t,sin(PI*walk)),t,say('Fabio'),{
  wave:pulse(t,.32,.88,2.31,3.21)+pulse(t,52.56,53.42,54.2,54.9),show,
  open:pulse(t,18.3,19.53,22.64,23.91)+pulse(t,34,34.9,37.18,38.52)})
 const b=stand(you,t+.35)
 talk(b,t,say('Tú'),{smile:.3,open:pulse(t,10,10.64,12.88,14.01)+pulse(t,25,26,28.9,29.88)+pulse(t,41,41.75,43.89,45.07)})
 b.Head.rotateY(.45*show)
 if(t<4){
  const k=step(t,0,4)
  return shot(START,-1.47+.82*k,2.34-.72*k,2.63-2.24*k,-.13,1.21+.19*k,fabio.position.z)
 }
 if(t<8)return frame(START,fabio,1.27-.32*step(t,4,8),-.4+.08*(t-4))
 if(t<15)return frame(START,you,1.11+.32*step(t,8,15),.41-.069*(t-8))
 if(t<20)return shot(START,1.43-.39*step(t,15,20),1.65,1.42,-.01,1.29,-.51)
 if(t<25)return frame(START,fabio,1.34-.54*step(t,20,25),.29-.073*(t-20))
 if(t<31)return frame(START,you,1.65-.58*step(t,25,31),-.42+.06*(t-25))
 if(t<36)return frame(START,fabio,1.16+.17*step(t,31,36),-.18+.078*(t-31))
 if(t<40)return shot(START,-2.44-.58*step(t,36,40)-1.96*narrow(),1.68,.22,.11,1.22,-.084)
 if(t<46)return frame(START,you,1.37-.57*step(t,40,46),.15-.06*(t-40))
 if(t<48.8)return frame(START,fabio,1.51,.49,-.13)
 if(t<52.6){
  const pickup=cast.get('pickup',createPickup)
  const dx=PARK.x-START.x,dz=PARK.z-START.z,c=cos(START.yaw),s=sin(START.yaw)
  setAt(pickup,c*dx-s*dz,0,s*dx+c*dz,0)
  park(PARK,pickup)
  pickup.rotation.y=PARK.yaw-START.yaw
  pickup.position.y+=PARK.y-START.y
  const k=step(t,48.8,52.6),a=.56+.47*k,d=5.56+2.7*narrow()
  return shot(PARK,d*sin(a),2.52-1.11*k,d*cos(a),0,1,0)
 }
 return frame(START,fabio,1.74-.55*step(t,52.6,55),-.34)
}

function ticket(){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 canvas.width=256;canvas.height=354
 g.fillStyle='#fffbda';g.fillRect(0,0,256,354)
 g.textAlign='center'
 g.fillStyle='#193c36';g.font='bold 22px Arial';g.fillText('GUARDIA CIVIL',128,36)
 g.fillStyle='#ba2518';g.font='bold 41px Arial';g.fillText('MULTA',128,91)
 g.fillStyle='#102536';g.font='20px Arial'
 g.fillText('A LA ATENCIÓN DE',128,139)
 g.font='italic bold 40px Georgia';g.fillText('Fabio',128,191)
 g.font='bold 23px Arial';g.fillText('10 monedas',128,242)
 for(let i=0;i<4;i++)g.fillRect(16,261+i*19,224,2)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const paper=new T.Mesh(new T.PlaneGeometry(.17,.235),new T.MeshStandardMaterial({map,side:T.DoubleSide}))
 paper.userData.dispose=()=>{paper.geometry.dispose();map.dispose();paper.material.dispose()}
 return paper
}
function control(cast,t,say,waiting=false){
 const car=cast.get('patrol',createPatrol)
 place(STOP,car,-.56,5.51,-1.14)
 car.userData.animate(t)
 const age=waiting?0:t
 const walk=step(age,1.41,4.76),check=step(age,3.72,8.35)
 const leave=step(age,26.47,30.73),pass=step(age,29.61,33.11)
 const x=.317+1.21*walk+.51*sin(PI*walk)+.603*leave
 const z=3.651-2.84*walk+1.06*leave
 const u=1.69+.367*sin(PI*check)-.219*pass
 const v=3.56-4.81*check+1.64*pass
 const guard=place(STOP,cast.actor('guard'),x,z,-3.04+1.16*walk-.56*leave)
 const red=place(STOP,cast.actor('red'),u,v,-2.94+1.39*check-.29*pass)
 const b=stand(guard,t,sin(PI*walk)+sin(PI*leave))
 const r=stand(red,t+.27,sin(PI*check)+sin(PI*pass))
 talk(b,t,say('Guardia'),{smile:.35,open:pulse(age,5.13,5.87,6.91,7.77)})
 talk(r,t,say('Guardia pelirrojo'),{smile:.31,show:pulse(age,36.57,37.73,39.06,39.81)})
 b.Head.rotateY(-.48*pulse(age,5.34,6.1,14.68,15.78))
 r.Head.rotateY(.76*pulse(age,12.31,13.43,24.33,25.46))
 r.Head.rotateX(.21*pulse(age,7.07,8.36,11.66,12.61))
 r.Spine.rotateX(.25*pulse(age,7.24,8.03,11.86,12.53))
 policeReaction(b,age-21.1,false)
 const halt=waiting?.73:pulse(age,-.32,.42,1.67,2.46)
 if(halt)reach(b,-1,-.28,.45,.46,halt)
 if(waiting)return
 const truck=cast.pickup(t)
 park(STOP,truck)
 const driver=truck.getObjectByName('Conductor').children[0].userData.joints
 driver.Head.rotateY(.76+.08*sin(2*t))
 driver.Head.rotateX(.055*sin(4*t))
 for(const s of ['L','R']){
  const lip=driver[s+'MouthCorner']
  lip.userData.restY??=lip.position.y
  lip.position.y=lip.userData.restY+.005*say('Tú')*sin(t*21)
 }
 const ewe=cast.get('sheep',sheep)
 if(ewe.parent!==truck.children[0])truck.children[0].add(ewe)
 seatSheep(ewe,t)
 if(t>=26.25){
  // El pelirrojo extiende el boletín a través de la ventanilla.
  const offer=step(t,32,33.4),give=step(t,33.45,34.5),pen=pulse(t,26.28,26.82,29.21,29.71)
  const slip=cast.get('multa',ticket)
  setAt(slip,u-.348-.217*offer-.43*give,red.position.y+1.18+.199*offer-.31*give,v+.14-.056*offer,2.88)
  slip.rotation.x=-1.24+.66*offer
  slip.visible=t<34.39
  r.Head.rotateX(.36*pen)
  const hand=pulse(t,26.28,26.82,33.63,34.16)
  if(hand)hold(r,-1,slip,-.064,-.09,0,hand)
  if(pen)hold(r,1,slip,.021*sin(t*24),.03,0,pen)
  // El volante inmóvil no vuelve a calcular el brazo. Conservar su agarre
  // para soltarlo un momento, recoger el papel y volver a la postura inicial.
  if(t>32.62){
   for(const joint of [driver.L_UpperArm,driver.L_Forearm]){
    joint.userData.steering??=joint.quaternion.clone()
    joint.quaternion.copy(joint.userData.steering)
   }
   if(t<35.04)hold(driver,1,slip,.038,.06,0,pulse(t,32.62,33.58,34.36,35.04))
  }
 }
 const p=narrow()
 if(t<2.71)return shot(STOP,-.34+.5*step(t,0,2.71),1.56,1.08,.54,1.29,3.87)
 if(t<5.12)return shot(STOP,1.16,1.54,z-1.43-.42*p,x,1.28,z)
 if(t<8)return shot(STOP,1.04,1.48,-.01-.18*p,x,1.39,z)
 if(t<11.85)return shot(STOP,-.61+.82*step(t,8,11.85),2.12,-3.56-.55*p,.53-.39*p,1.45,-1.41)
 if(t<16)return shot(STOP,.69,1.82-.24*step(t,11.85,16),-.61+.35*p,u,1.59,v)
 if(t<20.43)return shot(STOP,1.281,1.64-.16*step(t,16,20.43),.616,.418,1.483,.136)
 if(t<25)return shot(STOP,3.96+.77*p,2.38,-3.85+.9*step(t,20.43,25),.49,1.266,-.83)
 if(t<29)return shot(STOP,.96,1.5,z-.733-p*.44,x,1.369,z)
 if(t<32)return shot(STOP,1.061,1.771,v-.741-.284*p,u,1.506,v)
 if(t<35)return shot(STOP,1.216,1.56,-.39-.376*p,1.127,1.295,.45)
 return shot(STOP,1.07,1.65,-.26-.29*step(t,35,40)-.196*p,u,1.616,v)
}

const tucked=new T.Vector3(),elbowOut=new T.Vector3()
const upperRest=new T.Quaternion(),lowerRest=new T.Quaternion()
// El portón baja hacia atrás. La oveja se acerca por la caja hasta que
// Fabio puede pasarle el brazo izquierdo por debajo y levantarla.
function handoff(cast,t){
 const arrive=step(t,0,1.58),open=step(t,1.69,2.52)
 const standUp=step(t,1.9,2.72),walk=step(t,2.52,3.98)
 const grasp=step(t,3.46,4.13),lift=step(t,4.07,5.1)
 const back=step(t,4.34,5.48),turn=step(t,5.04,6.27)
 const leave=step(t,5.76,8.46)
 const truck=cast.pickup(t,open)
 park(PARK,truck)
 const x=-1.52+1.31*arrive-.14*back-.52*leave
 const z=-3.94+1.26*arrive-.28*open-.87*back-3.54*leave
 const yaw=.86*(1-arrive)+(PI+.16)*turn
 const fabio=place(PARK,cast.actor('fabio'),x,z,yaw)
 const bend=pulse(t,1.72,2.49,2.79,3.41)*.38+pulse(t,3.26,4.04,4.3,4.94)*.31
 const gait=sin(PI*arrive)+.47*sin(PI*open)+sin(PI*back)+.52*sin(PI*turn)+step(t,5.83,6.34)
 const b=stand(fabio,t,gait,bend*.58)
 b.Spine.rotateX(bend)
 b.Head.rotateX(.21+.21*open-.21*lift+.04*sin(t*4))
 b.Head.rotateY(.39*pulse(t,4.89,5.71,6.44,7.23))
 b.Spine.rotateZ(.078*lift)
 hold(b,1,truck.userData.tailgate,0,.32,-.037,pulse(t,1.17,1.67,2.52,2.96))

 // El filo apunta al suelo por el lado libre y sigue la palma al girar.
 const knife=cast.get('knife',knifeModel)
 reach(b,-1,-.38,-.39+.05*sin(6*t),.25+.12*gait*sin(5*t))
 knife.position.copy(b.R_Hand.position).setLength(b.R_Hand.position.length()+.064)
 b.R_Forearm.localToWorld(knife.position)
 cast.root.worldToLocal(knife.position)
 knife.scale.set(.0013,.0014,.0018)
 knife.rotation.set(2.44+.12*gait*sin(5*t),yaw-1.11,.12,'YXZ')

 const ewe=cast.get('sheep',sheep)
 const bed=ewe.position.set(0,.912,-1.05-1.11*walk)
 truck.localToWorld(bed)
 cast.root.worldToLocal(bed)
 const sway=.018*gait*sin(10*t)
 const cradle=step(t,5.57,6.34)
 tucked.set(.354+.09*sin(PI*turn)-.223*cradle,.465+sway-.084*cradle,.303+.039*cradle)
  .applyQuaternion(fabio.quaternion).add(fabio.position)
 bed.lerp(tucked,lift)
 bed.y+=.226*sin(PI*lift)
 // Al recogerla la cabeza sigue hacia el parque, sin girar hacia el portón.
 ewe.rotation.set(-.06*lift,PI-.33*lift+1.69*turn,.035*lift*sin(6*t),'YXZ')
 ewe.userData.pose(t,t<1.9?'rest':t<2.52?'alert':t<4.07?'walk':'carry',1-standUp)
 if(grasp){
  // El codo rodea el vellón por fuera al acomodarla bajo el brazo.
  const curl=step(t,4.4,5.74)
  ewe.localToWorld(tucked.set(-.24*curl,.436+.345*curl,.147-.094*curl))
  elbowOut.set(1-.51*curl,.04+.96*curl,-.2+.4*curl)
  b.Spine2.worldToLocal(tucked)
  const arm=b.L_UpperArm,fore=b.L_Forearm
  upperRest.copy(arm.quaternion)
  lowerRest.copy(fore.quaternion)
  armIK(arm,fore,tucked,1,0,.064,elbowOut)
  arm.quaternion.slerp(upperRest,1-grasp)
  fore.quaternion.slerp(lowerRest,1-grasp)
 }

 const phone=narrow()
 if(t<2.56)return shot(PARK,-2.62-.65*phone+.51*arrive,1.93,-4.76-.9*phone,
  -.51+.34*arrive,1.13,-2.26)
 if(t<5.12)return shot(PARK,1.77+1.04*phone+.38*lift,1.67-.28*lift,-2.88-.56*lift,
  .03,1.23,-2.14-.35*walk-.65*lift-.15*phone)
 const follow=step(t,5.12,handoffSeconds),floor=fabio.position.y
 return shot(PARK,x+.12-.43*follow,floor+1.29-.19*follow,z-2.72-1.76*phone+.73*follow,
  x-.21+.38*phone*(1-turn),floor+1.03+.16*follow,z-.21)
}

function buffet(){
 return piece('Mesa de San Antonio',({box,rod})=>{
  box(0xece7cf,0,.812,0,1.297,.041,.978,.015)
  for(const s of [-1,1]){
   box(0xd23e31,0,.717,.484*s,1.296,.17,.011)
   for(let i=-13;i<=13;i++)box(0xffd68c,i*.048,.716,.494*s,.024,.139,.005)
   for(const v of [-1,1])rod(0x5c5b61,.52*s,.78,.342*v,.52*s,.024,-.394*v,.022)
  }
 })
}
function thanks(cast,t,say,fined){
 const truck=cast.get('pickup',()=>{
  const pickup=createPickup()
  pickup.children[0].add(panBoard())
  return pickup
 })
 park(BAR,truck)
 truck.userData.tailgate.rotation.x=-PI/2*step(t,0,1.06)
 const tray=cast.get('tray',skillet),table=cast.get('table',buffet)
 const counter=-3.711
 place(BAR,table,0,counter,0)
 const grab=step(t,.68,1.45),lift=step(t,1.45,2.13),move=step(t,2.12,5.33)
 const drop=step(t,5.34,6.36),rest=step(t,6.48,7.11)
 const y=mix(1.284+.096*lift-.226*step(t,3.53,5.23),table.position.y+.839,drop)
 const z=mix(-1.34,counter,move)
 setAt(tray,0,y,z,0)
 const x=1.34-.171*grab-.206*step(t,3.92,5.39)+.121*rest
 const a=step(t,7.34,9.23),end=pulse(t,fined?30:15,fined?32:17,fined?36:20,fined?37:21)
 const handover=fined?pulse(t,9.73,10.77,15.55,16.56):0
 const fabio=place(BAR,cast.actor('fabio'),-x+.475*a+.077*handover,z+.824*rest,1.57+.22*sin(move*PI)-.12*a-.46*end)
 const you=place(BAR,cast.actor('driver'),x-.32*a-.245*handover,z+.812*rest,-1.57-.21*sin(move*PI)+.17*a-.25*end)
 const b=stand(fabio,t,sin(move*PI)+.58*sin(a*PI))
 const p=stand(you,t+.61,sin(move*PI)+.49*sin(a*PI))
 for(const [j,s] of [[b,-1],[p,1]]){
  talk(j,t,say(s>0?'Tú':'Fabio'),{smile:handover?.12:.87,
   open:s<0?pulse(t,7.23,7.94,8.46,9.27)+pulse(t,19.72,20.49,21.37,22.33):0,
   show:s<0?pulse(t,fined?33.2:17.2,fined?34:18,fined?36:20,fined?37:21):0})
  const held=grab-rest
  j.Head.rotateX(.32*held)
  j.Spine.rotateX(.25*held+.17*drop*(1-rest))
  if(held)for(const side of [-1,1])hold(j,side,tray,s*.48,.16,side*.091*s,held)
 }
 if(fined&&t>9.2){
  const page=cast.get('ticket',ticket)
  const give=step(t,10.71,12.36),read=step(t,13.81,15.23),lower=step(t,22,23.26)
  setAt(page,.436-.445*give-.198*read-.134*lower,1.097+.156*handover+.145*read-.39*lower,-3.04-.043*give+.046*read,2.324+.346*read)
  page.rotation.x=-.593+.341*read
  page.visible=t<23.27
  const offer=pulse(t,9.32,9.74,12.54,13.13),accept=pulse(t,11.09,11.95,22.95,23.29)
  if(offer)hold(p,-1,page,-.056,-.096,0,offer)
  if(accept)hold(b,1,page,.067,-.076,0,accept)
  b.Head.rotateX(.331*pulse(t,11.71,13.74,17.92,18.79))
  policeReaction(b,t-19.72,false)
 }
 const phone=narrow()
 if(t<2.51)return shot(BAR,-2.41+.84*step(t,0,2.51),2.78,-5.75-1.63*phone,-.15,1.18,-1.31)
 if(t<5.38)return shot(BAR,.086,2.43,z-1.61-.85*phone,0,1.33,z)
 if(t<7.03)return shot(BAR,-1.18,1.56,counter-1.21-.48*phone,-.264,1.035,counter)
 if(t<9)return shot(BAR,.87,1.61,-4.31,-.741,1.37,-2.82)
 if(fined){
  if(t<11.72)return shot(BAR,-.41,1.64,-3.94,.68,1.443,-2.88)
  if(t<15)return shot(BAR,.42,1.71,-3.51,-.14,1.322,-2.98)
  if(t<19)return shot(BAR,.24,1.57,-3.13,-.55,1.46,-2.79)
  if(t<23)return shot(BAR,.68,1.76,-4.37,-.36,1.27,-2.89)
  if(t<27.4)return shot(BAR,.257,1.45,-3.51,-.611,1.47,-2.793)
  if(t<32)return shot(BAR,.061,2.23,-4.31-.33*step(t,27.4,32)-1.69*phone,.072,1.36,-2.75)
 }
 const k=t-(fined?32:9)
 const finish=t-(fined?38.51:22.51)
 if(k<4.2)return shot(BAR,.52,1.51,-3.68-.26*phone,-.56,1.401,-2.76)
 if(k<7.2&&finish<0)return shot(BAR,-1.62,1.724,-4.28-.97*phone,.065,1.27,-2.84)
 if(finish<0)return shot(BAR,.13,1.71+.97*step(k,7.2,13),-3.98-2.58*step(k,7.2,13),-.41,1.234,-2.702)
 const approach=step(finish,0,2.51)
 return shot(salon,-1.32+1.56*approach,2.78-.99*approach,5.46-1.81*approach,0,2.31-.53*approach,0)
}

export function createCorderoScene(scene,driverModel){
 let phase,cast,party
 function hide(){
  party?.dispose()
  cast?.dispose()
  party=cast=phase=null
 }
 function use(name,base){
  if(phase===name)return
  hide()
  phase=name
  cast=makeCast(scene,base,driverModel)
  cast.root.name='San Antonio · '+phase
 }
 function paint(m,player,car,now){
  if(m?.phase==='return'&&!m.fined&&hypot(player.x-STOP.x,player.z-STOP.z)<112){
   use('approach',STOP)
   control(cast,(now-m.since)/1000,()=>0,true)
  }else hide()
 }
 function update(m,t,line){
  if(m.phase==='party'){
   use('party',salon)
   party??=barParty(cast)
   return {...party.update(t),corderoParty:true}
  }
  const cue=Array.isArray(line)?line:sceneLines(m)?.find(([a,b])=>t>=a&&t<b)
  const say=who=>cue?.[2]===who?pulse(t-cue[0],0,.22,cue[3].length/10,cue[3].length/10+.55):0
  if(m.phase==='intro'){
   use('intro',START)
   return intro(cast,t,say)
  }
  if(m.phase==='stop'){
   use('stop',STOP)
   return control(cast,t,say)
  }
  if(m.phase==='handoff'){
   use('handoff',PARK)
   return handoff(cast,t)
  }
  if(m.phase==='thanks'){
   use('thanks',BAR)
   return thanks(cast,t,say,m.fined)
  }
  hide()
 }
 return {update,paint,hide}
}

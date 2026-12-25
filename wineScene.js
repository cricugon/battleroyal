import * as T from 'three'
import {makeEchato} from './online/avatarModel.js'
import {shot,narrow,stand,talk,face,pulse,reach,setAt} from './fiestaMotion.js'
import {storePoint} from './shared/superM.js'
import {estancoPoint} from './shared/estanco.js'
import {barPoint,barPatrol,bartenderName} from './shared/barNuevo.js'
import {START,dialogue,duration} from './shared/wine.js'
import {makeWineCrate,makeWineDoor} from './wineProps.js'

const {PI,sin,cos}=Math
const {smoothstep:step}=T.MathUtils
const home={...START,x:START.x-1.8*sin(START.yaw),z:START.z-1.8*cos(START.yaw)}
const bar=barPoint(0,0)
const sellers={
 super:{base:storePoint(0,0),name:'Tendero',x:-1.253,z:-5.145,y:1.55,yaw:0},
 estanco:{base:estancoPoint(0,0),name:'Estanquero',x:1.606,z:-1.575,y:1.697,yaw:-PI/2},
 bar:{base:bar,name:bartenderName,x:-2.08,z:-3.55,y:1.539,yaw:PI/2}
}

function beat(phase,t,line){
 const lines=dialogue[phase]
 const current=line||lines?.find(row=>row.end>t)||lines?.at(-1)
 if(!current)return {index:0,turn:0,age:0,speaking:0}
 const {start,end,speaker}=current
 const age=t-start
 return {index:lines.findIndex(row=>row.start===start),age,turn:step(t,start,end),
  speaking:speaker==='Tú'?0:step(age,0,.24)*step(end-t,2.1,2.54)}
}

// Los ojos siguen al cliente en los contraplanos. En las respuestas del
// tabernero el encuadre deja libre la parte inferior para elegir la réplica.
function counterCamera(who,phase,t,{index,turn}){
 const {x,z,y,yaw,base}=who
 const choosing=phase==='choice',shop=who!==sellers.bar
 const give=phase==='serve'&&index>=3
 const cuts=shop?[[2.15,.42],[1.44,.05],[1.17,-.35],[1.78,-.19],[1.32,.37],[1.06,-.07]]:
  [[1.87,.13],[1.49,-.29],[1.17,.23],[1.63,.24],[1.14,-.11]]
 const [range,side]=give?[1.81,-.23]:choosing?[1.47,.05]:cuts[(index+(phase.endsWith('Wrong')?2:0))%cuts.length]
 const narrowScreen=narrow()
 const distance=range+(shop?.44:.27)*narrowScreen-.16*turn
 const a=yaw+side+.06*sin(.58*t)
 // Al entregar el vino, dejar la etiqueta por encima de los subtítulos.
 const h=y+(give?.024:.034*sin(t*.4))
 const target=y-(choosing?.35:give?.59:.16)-.046*narrowScreen
 return shot(base,x+sin(a)*distance,h,z+cos(a)*distance,x,target,z)
}
function shops(actor,phase,t,{speaking,index,age}){
 const polite=phase==='estanco',b=stand(actor,t)
 const decline=speaking*(index>=3?(polite?.66:1):.2)
 const surprise=(index===(polite?2:1))?pulse(age,0,.49,1.52,2.31):0
 const beat=speaking*(.48+.38*sin(4.58*t))
 actor.rotation.y=(polite?-PI/2:0)+.079*sin(.79*t)
 b.Spine.rotateX(.061+.066*beat-.11*surprise)
 b.Head.rotateY(.16*decline*sin(5.1*t))
 b.Head.rotateX(-.15*surprise)
 face(b,t,speaking,polite?.48:-.1)
 for(const s of [-1,1]){
  const side=s<0?'R':'L',hand=side+'_Hand'
  const wave=s<0?decline:surprise
  b[side+'InnerEyebrow'].position.y+=.006*surprise
  b[side+'_UpperArm'].rotateX(-.35-.26*beat-.42*wave)
  b[side+'_UpperArm'].rotateZ(s*(.087+.16*wave))
  b[side+'_Forearm'].rotateX(-.93-.29*beat-.69*wave)
  b[hand].rotateY(s*(.53*wave+.175*beat))
  b[hand].rotateZ(-.34*wave*sin(t*4.8))
 }
}

const chest=new T.Vector3(),chestQ=new T.Quaternion(),offset=new T.Vector3()
function grip(b,scale,x,y,z,k){
 if(!k)return
 chest.copy(b.Pelvis.position)
 chestQ.copy(b.Pelvis.quaternion)
 for(const bone of [b.Spine,b.Spine1,b.Spine2]){
  chest.add(offset.copy(bone.position).applyQuaternion(chestQ))
  chestQ.multiply(bone.quaternion)
 }
 chestQ.invert()
 for(const s of [-1,1]){
  offset.set(x+s*.241,y+.143,z).divide(scale).sub(chest).applyQuaternion(chestQ)
  reach(b,s,offset.x,offset.y,offset.z,k)
 }
}

// La pregunta sobre el ferial le hace señalar las mesas. Cuando llegan
// las prisas, saca la caja de debajo de la barra y la deja junto al grifo.
function bartender(b,scale,phase,t,{speaking,index,age},crate,counter){
 const doubt=phase.endsWith('Wrong')?speaking:0
 const laugh=phase==='fair'&&index===4?speaking:0
 const point=phase==='serve'&&index===1?pulse(age,3.8,4.76,6.17,7.02):0
 const serving=phase==='serve'?t-dialogue.serve[3].start:-10
 const down=pulse(serving,-1.23,.04,.57,1.83)
 b.Spine.rotateX(.08+.27*down-.041*laugh)
 b.Head.rotateX(.32*down-.061-.05*laugh)
 b.Head.rotateY(.224*doubt*sin(t*4.32)-.18*down+.273*point)
 b.Head.rotateZ(.09*doubt+.037*sin(2*t))
 face(b,t,speaking,.69-.41*doubt)
 counter(b,scale,speaking*(.67+.26*sin(t*4.4)),point)
 if(serving<-1.23)return
 const lift=step(serving,0,1.79),push=step(serving,1.73,3.57)
 const x=-.296+.13*lift-.054*push,y=.595+.638*lift-.162*push,z=.179+.117*lift+.398*push
 crate.visible=serving>=0
 setAt(crate,-2.08+z,y,-3.55-x,PI/2)
 grip(b,scale,x,y,z,pulse(serving,-1.23,.03,2.86,3.81))
}

function panorama(t,line){
 // El barrido termina antes del primer subtítulo. Después, cada plano
 // sigue el turno de palabra aunque cambie la duración de las frases.
 if(!line?.role){
  const sweep=step(t,0,dialogue.panorama[0].end)
  return shot(bar,.21*sin(sweep*PI),1.69-.13*sweep,-.8-2.52*sweep,
   1.18-3.26*sweep,1.29+.12*sweep,-5.39+1.84*sweep)
 }
 const tall=line.role==='red',last=line===dialogue.panorama.at(-1)
 const z=barPatrol[tall?1:0],head=tall?1.79:1.55
 const turn=step(t,line.start,line.end),portrait=narrow()
 const side=(tall?.58:last?.87:.51)+.09*turn
 const distance=(last?.92:.79)-.11*turn+.21*portrait
 return shot(bar,-.52+side,head+.03-.07*turn,z+distance,
  -.52,head-.14,z-(last?.25:.045)*(1-portrait))
}

function atDoor(person,door,crate,phase,t,{index,speaking,age,turn}){
 const start=phase==='intro'
 const end=duration('outro')/1000
 const last=t-(end-6.73)
 const grasp=start?0:step(t,dialogue.outro[1].start+2.21,dialogue.outro[1].start+4.03)
 const spin=start?0:step(last,0,2.05)
 const approach=start?0:step(last,1.91,3.31)
 const pass=start?0:step(last,3.23,4.71)
 const away=start?0:step(last,4.68,6.59)
 const laugh=(start?index===4:index===1||index===4)?pulse(age,0,.28,1.35,2.07):0
 const sway=.046*sin(t*1.52)
 const slide=step(pass,.1,1),walk=sin(PI*spin)+sin(PI*approach)+sin(PI*away)
 const yaw=start?.08+sway:-PI*(spin-away)+sway*(1-spin)
 setAt(person,start?-.13:.071+.21*spin-.498*away,start?.078:-.034+.112*approach-.108*away,
  start?.733:1.095-.31*approach+.27*away,yaw)
 const b=stand(person,t,.76*walk)
 const show=start&&index===5?pulse(age,.46,1.57,3.11,4.03):0
 const wave=start&&index===0?pulse(age,0,.56,1.62,2.84):0
 const open=start&&(index===2||index===4)?pulse(age,2.63,3.28,5.56,6.34):0
 talk(b,t,speaking,{wave,open,show,smile:.36+.58*laugh})
 b.Head.rotateX(-.17*laugh+.081*sin(11*t)*laugh+.28*(sin(PI*pass)+sin(PI*grasp)))
 b.Head.rotateY(.39*sin(PI*spin)-.25*sin(PI*away))
 b.Spine.rotateX(.044*sin(t*15)*laugh+.12*sin(PI*pass)+.13*sin(PI*grasp))
 door.visible=!start
 if(!start){
  door.userData.hinge.rotation.y=1.72*pulse(last,.422,1.61,4.82,6.48)
  // Primero se ven los cuellos de las botellas en primer plano.
  // Echato se inclina y las dos manos recogen la caja por los lados.
  const x=(index===0?.19:-.21)*(1-grasp),z=1.12-.644*grasp+.524*slide
  const y=.737+.264*grasp+.018*sin(6*t)*walk
  crate.visible=pass<1
  setAt(crate,person.position.x+x*cos(yaw)+z*sin(yaw),person.position.y+y,person.position.z+z*cos(yaw)-x*sin(yaw),yaw)
  grip(b,person.children[0].scale,x,y,z,step(grasp,.1,.79)*(1-step(pass,.14,.56)))
 }
 if(!start&&last>0){
  const tracking=step(last,0,4)
  return shot(home,-1.53+.422*tracking,1.55,2.811-.195*tracking,.045,1.252+.115*away,.61)
 }
 const wide=start&&index===0
 const ranges=wide?4.94-2.18*turn:start?[2,1.79,1.25,1.58,1.24,2.31,1.47,1.86][index]:[1.68,1.62,2.14,1.72,1.93][index]
 const portrait=narrow(),d=(ranges||1.64)+.34*portrait-.16*turn
 const a=(index%2?-.31:.28)+.11*sin(t*.53)
 const center=person.position.x-portrait*(start?.23*show:.24*sin(a))
 return shot(home,person.position.x+d*sin(a),1.506+.08*sin(.9*t),person.position.z+d*cos(a),
  center,start?1.438-.064*d:1.303-.27*grasp,person.position.z)
}

export function createWineScene(scene){
 const cast={}
 let room,person,door,crate,keeper,order
 function serve(b,scale,counter){
  bartender(b,scale,order.phase,order.t,order.action,crate,counter)
 }
 function hide(keepOrder=false){
  if(room)room.visible=false
  if(crate)crate.visible=false
  if(keeper&&!keepOrder){
   delete keeper.userData.order
   keeper=order=null
  }
 }
 function update(m,t,line){
  const {phase}=m
  const street=phase==='intro'||phase==='outro'
  const who=street||phase==='panorama'?null:sellers[phase]||sellers.bar
  hide(who===sellers.bar)
  // Mantener el último plano si aún no llegó el cambio de fase de la sala.
  if(phase==='panorama')return panorama(t,line??dialogue.panorama.at(-1))
  const action=beat(phase,t,line)
  if(street){
   if(!room){
    room=setAt(new T.Group(),home.x,home.y,home.z,home.yaw)
    person=makeEchato()
    door=makeWineDoor()
    room.add(person,door)
    scene.add(room)
   }
   room.visible=true
   if(phase==='outro'){
    crate??=makeWineCrate()
    if(crate.parent!==room)room.add(crate)
   }
   return atDoor(person,door,crate,phase,t,action)
  }
  const actor=cast[who.name]??=scene.getObjectByName(who.name)
  if(actor){
   if(who===sellers.bar){
    keeper=actor
    if(phase==='serve'){
     crate??=makeWineCrate()
     if(crate.parent!==actor.parent)actor.parent.add(crate)
    }
    // Al renderizar el bar, el reloj del salón actualiza a los clientes.
    // Solo el tabernero adopta entonces la pose de la conversación local.
    order={phase,t,action}
    actor.userData.order=serve
   }else shops(actor,phase,t,action)
  }
  return counterCamera(who,phase,t,action)
 }
 function dispose(){
  hide()
  for(const node of [crate,door,person,room]){
   node?.removeFromParent()
   node?.userData.dispose?.()
  }
  room=person=door=crate=keeper=null
 }
 return {update,hide,dispose}
}

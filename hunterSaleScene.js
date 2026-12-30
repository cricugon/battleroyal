import {BoxGeometry,Group,MathUtils,Mesh,MeshLambertMaterial} from 'three'
import {makeCast} from './fiestaScene.js'
import {face,narrow,policeReaction,pulse,reach,setAt,shot,stand,talk} from './fiestaMotion.js'
import {transfer} from './hunterGrip.js'
import {createHunter} from './hunter.js'
import {makeWildlife} from './vegaWildlife.js'
import {ground} from './world.js'
import {huntHouse as portal} from './shared/montero.js'
import {HUNTER,patrolLines} from './shared/huntTutorial.js'
import {illegalGame,smallGame} from './shared/hunting.js'
import {prepareWorkshop,showWorkshop} from './hunterWorkshopScene.js'

const {sin,cos,PI}=Math
const {smoothstep:step}=MathUtils
const s=sin(portal.yaw),c=cos(portal.yaw)
const stride=k=>sin(k*PI)
function place(person,x,z,yaw){
 const y=ground(portal.x+c*x+s*z,portal.z+c*z-s*x)-portal.y
 setAt(person,x,y+.012,z,yaw)
}

// La fachada es estática. Esta hoja, con la misma disposición de seis
// cuarterones, solo se abre en el plano privado del vendedor.
function portalDoor(){
 const root=new Group(),door=new Group(),box=new BoxGeometry(),materials=new Map()
 function board(parent,x,y,z,w,h,d,color){
  if(!materials.has(color))materials.set(color,new MeshLambertMaterial({color}))
  const mesh=new Mesh(box,materials.get(color))
  mesh.position.set(x,y,z)
  mesh.scale.set(w,h,d)
  parent.add(mesh)
 }
 root.position.set(.007,.05,-1.757)
 board(root,0,1.06,0,1.115,2.14,.02,0x100d0c)
 root.add(door)
 door.position.set(-.55,0,.042)
 board(door,.55,1.062,0,1.103,2.12,.059,0x794329)
 for(const x of [.282,.818])for(const y of [.39,1.057,1.724]){
  board(door,x,y,.04,.454,.554,.044,0x4d291b)
  board(door,x,y,.066,.402,.503,.023,0x995937)
 }
 board(door,.9,1.04,.086,.07,.2,.04,0xc58b45)
 board(door,.834,1.07,.126,.19,.04,.065,0xe6b365)
 root.userData.open=k=>{door.rotation.y=-1.51*k}
 root.userData.dispose=()=>{box.dispose();for(const mat of materials.values())mat.dispose()}
 return root
}

function confiscation(actors,m,t,row){
 const {cast,hunter,player}=actors
 const guard=cast.actor('guard'),red=cast.actor('red')
 const lines=patrolLines[m.animal.species]
 const arrival=lines[1][0],reply=lines[2][0],seize=lines[3][0],end=lines[3][1]
 const speaking=name=>row?.[2]===name?pulse(t-row[0],0,.15,row[3].length/10,row[3].length/10+.25):0

 // En cuanto reconoce los uniformes, gira y abre la puerta, sin llegar
 // a tocar la pieza. El jugador sigue sujetándola al volverse.
 const spin=step(t,2.21,2.95),run=step(t,2.74,4.82),pull=pulse(t,2.8,3.39,3.68,4.03)
 const door=cast.get('portal',portalDoor)
 door.userData.open(pulse(t,3.14,3.78,4.76,5.25))
 place(hunter,-.13+.28*stride(run)+.12*run,-.42-1.79*run,.5+2.7*spin)
 hunter.visible=t<4.66
 const b=stand(hunter,t*1.35,stride(run)+.54*stride(spin))
 talk(b,t,speaking(HUNTER),{smile:-.5,open:pulse(t,.47,.86,1.6,2.6)})
 b.Head.rotateY(-.83*pulse(t,.1,.61,2.05,2.62))
 b.Spine.rotateX(.25*stride(run))
 reach(b,-1,-.16,-.18,.54,pull)

 const look=step(t,2.86,4.42),retreat=step(t,seize+2.8,seize+3.68)
 const heading=PI+.43+(PI-.68)*look
 place(player,.31+.09*retreat+.5*pulse(t,2.6,3.34,4.96,6.32),.12-.27*retreat,heading)
 const you=stand(player,t+.4,.67*stride(look)+.47*stride(retreat))
 face(you,t,0,-.32)
 you.Head.rotateX(.35*pulse(t,.13,.8,1.84,2.46)+.34*step(t,seize+3,seize+4))
 you.Head.rotateY(-.46*pulse(t,reply-.48,reply+.36,seize-.63,seize))

 // La pareja cruza Huertas a pie desde el cuartel. El moreno recibe
 // la pieza con las dos manos y el pelirrojo se asoma al portal.
 const cross=step(t,.23,arrival+.2),beside=step(t,.88,arrival+1.23)
 const advance=step(t,seize-.23,seize+1.07),back=step(t,seize+2.63,seize+3.75)
 const leave=step(t,end-.68,end+1.8),follow=step(t,end-.24,end+2.12)
 const yaw=PI-.25-2.7*leave
 place(guard,-1.64+1.47*cross+.298*advance-.23*back+.38*leave,6.52-4.57*cross-1.14*advance+.63*back+1.7*leave,yaw)
 const dark=stand(guard,t,.95*stride(cross)+.65*(stride(advance)+stride(back))+.91*stride(leave))
 talk(dark,t,speaking('Guardia moreno'),{smile:-.26,open:pulse(t,arrival+1,arrival+2,arrival+3,arrival+4)})
 policeReaction(dark,t-arrival+.54,false)
 dark.Head.rotateX(.23*pulse(t,seize-.25,seize+.76,seize+2.4,seize+3.52))
 dark.Spine.rotateX(.16*stride(advance))
 place(red,-2.62+1.35*beside-.42*follow,6.41-5.01*beside+1.74*follow,2.32-2.58*follow)
 const ginger=stand(red,t+.54,.89*(stride(beside)+stride(follow)))
 talk(ginger,t,speaking('Guardia pelirrojo'),{smile:.19,show:pulse(t,reply+5,reply+5.88,reply+6.84,reply+7.64)})
 ginger.Head.rotateY(.54*pulse(t,arrival-1,arrival+.1,arrival+1,arrival+2))
 policeReaction(ginger,t-reply+6.27,true)
 transfer(actors,you,dark,t<seize?heading-PI:yaw,t-seize,0,0)

 const p=narrow()
 if(t<2.61)return shot(portal,-1.06,1.68,1.38+1.4*p,-.1,1.27,-.41)
 if(t<arrival-.55)return shot(portal,.32,1.58,2+1.15*p,-.03,1.13,-.99)
 if(t<reply){
  const pan=step(t,arrival-.55,arrival+2.12)
  return shot(portal,-.41,1.62,-.89-.46*p,-.61+.19*pan,1.26,2.02)
 }
 if(t<seize-.32)return shot(portal,-.25,1.52,-.03-.48*p,-1.24,1.34,1.37)
 if(t<seize+4.24)return shot(portal,2.36+1.65*p,1.56+.31*p,1.04,.1,1.04,.48)
 if(t<end-.82)return shot(portal,-.48-.24*p,1.57,-.62-.75*p,-.09,1.28,1.43)
 return shot(portal,-2.53-2*p,2.6,4.7+1.85*p,-.1,1.13,1.16)
}

function delivery(actors,m,t,row){
 const {hunter,player}=actors
 const end=m.duration/1000
 const approach=step(t,0,1.07),back=step(t,1.66,2.81)
 const inspect=pulse(t,1.51,2.37,2.97,3.83)
 const turn=step(t,end-1.96,end-.8),home=step(t,end-1.21,end)
 const yaw=.59-.24*back-.22*inspect+(PI-.35)*turn
 place(player,.84-.32*approach+.35*back,.55-.61*approach+.95*back,PI+.59-.2*back)
 const you=stand(player,t+.4,stride(approach)+stride(back))
 talk(you,t,0,{open:pulse(t,3.07,3.54,3.87,4.52)*.44})
 you.Head.rotateX(.21*(1-back)+.14*stride(step(t,end-2.67,end-2.15)))

 // El portal queda detrás, entre la cancela de la escalera y el Montero.
 const x=.017+.115*approach+.13*back-.262*home
 const z=-1.24+.617*approach-.057*back-.39*home
 place(hunter,x,z,yaw)
 const b=stand(hunter,t,.75*stride(approach)+.32*stride(back)+.65*stride(turn)+.51*stride(home))
 const lean=pulse(t,.47,1.05,1.34,1.89)
 b.Spine.rotateX(.183*lean-.064*inspect)
 const speaking=row?pulse(t-row[0],0,.16,row[3].length/10,row[3].length/10+.25):0
 const clean=m.animal.damage===0,ruined=m.animal.damage>=45
 const reaction=pulse(t,3.44,3.82,4.55,5.08)
 const pride=clean&&m.price>=150?pulse(t,3.66,4.19,4.72,5.37):0
 face(b,t,speaking,clean?.68+.52*pride:ruined?-.47:-.12)
 b.Head.rotateX(.23*lean+.46*inspect+(clean?.115*sin(8*t):.05)*reaction-.053*pride)
 b.Head.rotateY(-.32*inspect+.12*(back-turn)-(clean?0:ruined?.31:.14)*sin(9*t)*reaction)
 b.Head.rotateZ(.098*inspect+(clean?0:.125*reaction))
 for(const side of ['L','R'])b[side+'InnerEyebrow'].position.y+=.005*pride
 transfer(actors,you,b,yaw,t,inspect,pride)

 const p=narrow()
 // En el contraplano la cámara ocupa el lugar del vendedor en pantallas estrechas.
 const close=t>=2.1&&t<end-2.09
 player.visible=!close
 if(t<2.1){
  const drift=step(t,1.32,2.1)
  return shot(portal,-1.25-1.1*p+.19*approach-.31*drift,1.88,1.71+.86*p-.54*approach-.32*drift,.32,1.16,-.27)
 }
 if(close){
  const pan=step(t,2.1,end-2.09)
  // Deja las manos por encima de los subtítulos al bajar la pieza.
  return shot(portal,1.25-.26*pan-1.06*p,1.33+.13*pan+.16*p,.11+.4*pan+1.06*p,
   x-.065-.08*inspect+.094*p,1.23+.01*pan+.06*p,z+.15)
 }
 // Plano abierto desde Huertas para seguir el giro hacia la puerta baja
 // y ver el mirador y la escalera de la esquina de García Lorca.
 const k=step(t,end-2.09,end)
 const cx=-6.3+2.1*k,cz=7.6-.8*k,u=-3.6+.98*k
 return shot(portal,cx+(cx-u)*1.3*p,3.16-.76*k+3.1*p,cz+(cz+1)*1.14*p,u,2.9-.18*k,-1)
}

export function createHunterSaleScene(scene,driverModel){
 let actors
 function hide(){
  actors?.cast.dispose()
  actors=null
 }
 function update(m,t,row){
  if(!actors||actors.id!==m.animal?.id||actors.since!==m.since||actors.phase!==m.phase){
   hide()
   const cast=makeCast(scene,portal,driverModel)
   cast.root.name='Venta de caza en Huertas'
   const hunter=cast.get(HUNTER,()=>cast.shade(createHunter()))
   const player=cast.actor('driver')
   actors={cast,hunter,player,id:m.animal?.id,since:m.since,phase:m.phase}
   if(m.animal){
    // Los lotes de mochila llevan un identificador de texto. La pose
    // necesita una semilla numérica para las alas y patas de la pieza.
    const small=smallGame(m.animal),a=small?{...m.animal,id:1}:m.animal
    const piece=cast.get('pieza',()=>makeWildlife(a))
    piece.userData.pose(t,a,'carry')
    if(small)piece.userData.compact=true
    piece.scale.setScalar((small?1:illegalGame(a)?.85:.621)/a.size**.46)
    Object.assign(actors,{piece,size:a.size,boar:a.species==='boar'})
   }
   if(m.phase==='taxidermyIntro'||m.phase==='taxidermy')prepareWorkshop(actors,m,portalDoor)
  }
  if(actors.display)return showWorkshop(actors,m,t,row,place)
  return m.fine?confiscation(actors,m,t,row):delivery(actors,m,t,row)
 }
 return {update,hide}
}

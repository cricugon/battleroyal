import {CatmullRomCurve3,MathUtils,Vector3} from 'three'
import {barPoint,barTables,boardX} from './shared/barNuevo.js'
import {narrow,pulse,reach,setAt,shot,stand,talk} from './fiestaMotion.js'

const {PI,sin,atan2}=Math
const {smoothstep:step,lerp}=MathUtils
const room=barPoint(0,0),table=barTables[0]
const xEnd=boardX-1.42,zEnd=table+.86
const faceTable=atan2(boardX-xEnd,table-zEnd)
// Rodea el extremo de la barra y pasa entre los respaldos y las ventanas.
// La cámara y el actor comparten la trayectoria, incluso si se llega tarde.
const path=new CatmullRomCurve3([
 [-2.08,-3.55],[-2.46,-3.25],[-2.46,-1.11],[-2.28,-.63],
 [-1.76,-.54],[.5,-.57],[2.61,-.63],[3.17,-.79],[xEnd,zEnd]
].map(([x,z])=>new Vector3(x,0,z)))
const spot=new Vector3(),tangent=new Vector3()

function position(p){
 const visit=p?.board?.visit
 if(!visit||!(p.boardNow>=visit.at&&p.boardNow<visit.until))return
 const t=(p.boardNow-visit.at)/1000
 const back=t>8.29
 const progress=back?(visit.until-p.boardNow)/3360:t/3.68
 // Arranque y frenada cortos, con el grueso del trayecto a paso constante.
 const fraction=Math.min(1,.76*progress+.24*step(progress,0,1))
 path.getPointAt(fraction,spot)
 return {t,back,fraction,expel:visit.expel}
}

export function visitKeeper(actor,p,clock){
 const move=!actor.userData.order&&position(p)
 if(!move){
  setAt(actor,-2.08,0,-3.55,PI/2)
  return false
 }
 const {t,back,fraction,expel}=move
 const walk=pulse(fraction,0,.065,.93,1)
 const warn=pulse(t,3.38,3.86,8.05,8.54)
 const point=expel?pulse(t,5.86,6.53,7.72,8.31):0
 const facing=faceTable+1.26*point
 path.getTangentAt(fraction,tangent)
 const direction=atan2(tangent.x,tangent.z)+(back?PI:0)
 // Al arrancar retrocede un paso antes de girar en el hueco de la barra.
 const heading=lerp(PI/2,direction,step(fraction,0,.1))
 // Al volver se gira por la entrada, siempre por el mismo lado de la silla.
 const yaw=back?lerp(facing+2*PI,heading,step(t,8.29,9.05)):lerp(heading,facing,step(fraction,.95,1))
 setAt(actor,spot.x,0,spot.z,yaw)
 const b=stand(actor,clock,2.38*walk)
 const emphasis=pulse(t,3.53,3.95,4.43,4.9)+pulse(t,5.04,5.29,5.61,5.96)
 const wave=expel?0:pulse(t,5.62,6.3,7.62,8.16)
 talk(b,t,warn,{wave,open:.68*emphasis,smile:-1.35})
 if(point){
  b.L_Clavicle.rotateZ(.18*point)
  reach(b,1,.85,.063+.044*sin(t*7),.095,point)
  b.L_Hand.rotateY(-.46*point)
 }
 b.Spine.rotateX(.092*emphasis)
 b.Head.rotateY(.39*warn*sin(t*2.35)-point*.79)
 b.Head.rotateX(.085*warn+.047*emphasis)
 for(const side of ['L','R'])b[side+'InnerEyebrow'].position.y-=.008
 return true
}

export function visitCamera(p){
 if(p.boardSeat==null)return
 const move=position(p)
 if(!move)return
 const {t,expel}=move,vertical=narrow()
 const {x,z}=spot
 // Del otro lado del mostrador al pasillo, con el tapete en primer término.
 if(t<1.46)return shot(room,.23,2.01,-3.12+.94*t,x,1.39,z)
 if(t<3.64)return shot(room,1.12+.57*t,2.16,-3.04,x,1.02,z)
 if(t<5.9){
  const d=1.16+.31*vertical-.12*step(t,3.64,5.9)
  return shot(room,x+.88*d,1.37,z-.48*d,x,1.45,z)
 }
 if(t<8.63){
  const pan=step(t,5.9,8.63)
  return shot(room,4.64+.13*vertical,1.78,-2.51+.28*pan,x-(expel?.18:0),1.19,z)
 }
 // Sobre el tapete, con un poco más de seguimiento en pantalla vertical.
 return shot(room,6.17,2.11,-1.43,lerp(3.35,x,.67*vertical),.93,lerp(-1.82,z,.3+.5*vertical))
}

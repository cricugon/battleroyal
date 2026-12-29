import * as T from 'three'
import {makeCast} from './fiestaScene.js'
import {face,frame,narrow,pulse,reach,setAt,shot,stand,talk,turn} from './fiestaMotion.js'
import {hold} from './corderoModel.js'
import {createHunter,seatHunter,thumbsUp} from './hunter.js'
import {createMonteroModel} from './monteroModel.js'
import {makeWildlife} from './vegaWildlife.js'
import {ground} from './world.js'
import {vegaEntry} from './shared/vega.js'
import {HUNT_DEER,HUNTER,huntFilms} from './shared/huntTutorial.js'
import {poachingFilms,poachingLines,TITLE as poachingTitle} from './shared/poaching.js'
import {boarArrival,hush,observe} from './poachingScene.js'
import {ambushFilms,BAIT,TITLE as ambushTitle} from './shared/ambush.js'
import {towerArrival,layApples,waitForDeer,ambushGoodbye} from './ambushScene.js'

const {lerp:mix,smoothstep:step}=T.MathUtils
const {sin,cos,PI}=Math
// En la explanada, adelantado un par de metros respecto al aparcamiento
// habitual del Montero para dejar espacio libre detrás del portón.
const park={x:124.3,y:26.179128,z:-1081.3,yaw:2.48}
const valley={...vegaEntry,yaw:PI}
const seat=[-.405,.652,.15]
const move=k=>sin(k*PI)
function floor(x,z){
 const s=sin(park.yaw),c=cos(park.yaw)
 return ground(park.x+x*c+z*s,park.z+z*c-x*s)-park.y+.015
}
function place(who,x,z,yaw){return setAt(who,x,floor(x,z),z,yaw)}

function introduction({hunter,car,cast,poaching,ambush},t,speech){
 const player=cast.actor('driver')
 const approach=step(t,.2,2.1),follow=step(t,29.3,33.6)
 const door=car.userData.passengerDoor
 // Antes de montar, bordear el portón. Después se abre la puerta del
 // acompañante y el actor apoya primero la pierna interior en el estribo.
 const circle=step(t,34,38.65),walk=step(t,38.1,39.93),turnIn=step(t,39,39.84)
 const enter=step(t,39.97,41.59),sit=step(t,40.5,41.71)
 const open=pulse(t,39.33,40.1,41.72,42.85)
 door.rotation.y=1.28*open
 place(player,3.43-1.88*follow,-1.89+1.79*follow,
  turn(.86,-1.5,step(t,29.12,30.23))+1.12*step(t,30.77,32.33))
 const you=stand(player,t+.4,move(follow))
 talk(you,t,speech('Tú'),{open:pulse(t,9.3,10.05,11.56,12.58)})
 you.Head.rotateY(-.74*step(t,33,34))
 const x=mix(5.15-.72*approach-1.91*follow-4.01*circle,seat[0],enter)
 const z=mix(-.67-.46*approach-1.48*follow+2.42*walk,seat[2],enter)
 const heading=-2.20+.63*step(t,33.66,34.4)+1.57*step(t,37.95,38.67)+1.33*(turnIn-enter)
 place(hunter,x,z,heading)
 const b=hunter.userData.joints
 if(t<39.96){
  const stride=move(approach)+move(follow)+move(circle)+move(walk)
  stand(hunter,t,Math.min(1,stride*1.3))
  talk(b,t,speech(HUNTER),{smile:1,wave:pulse(t,.57,1.22,2.1,2.9),
   show:pulse(t,4.31,5.08,6.51,7.36)+pulse(t,24.21,25.25,27.28,28.22),
   open:pulse(t,15.2,15.8,18,18.75)})
  // Se protege la vista con la mano mientras busca el rastro en las lindes.
  const search=pulse(t,18.33,19.36,20.87,21.64)
  b.Head.rotateY(-.42*search)
  reach(b,-1,-.114,.356,.173,search)
 }else{
  seatHunter(hunter,t,sit)
  const lift=step(t,39.96,40.74)
  hunter.position.y=mix(floor(x,z),seat[1]*.32,lift)*(1-sit)+seat[1]*sit
  b.L_Thigh.rotateX(-1.34*move(lift))
  b.L_Calf.rotateX(1.02*move(lift))
  b.Spine.rotateX(.71*move(enter))
  b.Head.rotateZ(.19*move(enter))
  face(b,t,speech(HUNTER),.78)
 }
 thumbsUp(hunter,poaching?pulse(t,32.22,32.99,34.06,34.79):pulse(t,21.21,21.96,23.64,24.3))
 if(poaching||ambush)hush(hunter,pulse(t,2.1,2.79,4.61,5.27))
 hunter.userData.groundShadow.visible=enter<.25
 hold(b,-1,door,-.03,.15,-.68,pulse(t,38.98,39.41,40.06,40.81))
 hold(b,-1,door,.056,.06,-.53,pulse(t,41.36,41.76,42.71,43.24))
 const portrait=narrow()
 if(t<3.2)return shot(park,2.91-.33*portrait,2.24-.55*approach,-4.55+.25*t,4.16,1.14,-1.18)
 if(t<8.75)return frame(park,hunter,1.51-.54*step(t,3.2,8.75),.36-.04*(t-3.2),-.054)
 if(t<14.5)return frame(park,player,1.43-.12*step(t,8.75,14.5),-.51+.034*(t-8.75),.03)
 if(t<18.4)return frame(park,hunter,.82-.16*step(t,14.5,18.4),.18,-.01,1.57)
 if(t<21.4)return shot(park,3.81-.9*portrait,1.54,-3.91-.63*portrait+.095*(t-18.4),3.99,1.37,-1.54)
 if(t<24.3)return frame(park,hunter,.996-.097*step(t,21.4,24.3),-.26,-.026,1.51)
 if(t<29.4)return frame(park,hunter,1.82-.36*step(t,24,29.4),.32,-.16)
 if(t<34.4)return shot(park,-2-portrait,2.85-.76*follow,-4.88-1.32*portrait,3.1-1.64*follow,1.03,-.52)
 if(t<38.39)return shot(park,1.4-2.7*circle,1.64,-4.77-.78*portrait,x,1.28,z+.13)
 if(t<40.13)return shot(park,-3.56-.81*portrait,1.42,-1.19+.52*walk,-1,1.15,z+.39)
 if(t<41.84)return shot(park,-2.34-.44*portrait,1.32,-1.36,-.65,1.15,-.09)
 return shot(park,-2.58-.52*portrait,1.46,1.23-.43*step(t,41.84,43.25),-.47,1.4,.136)
}

function arrival({hunter,car,poaching,ambush},t,speech,driverModel){
 // Es la pieza reservada por el servidor, la misma a la que
 // se apunta al salir del plano. No crear un segundo animal de decorado.
 car.userData.pose(0,0,0,{time:t,driver:'cine',driverModel})
 setAt(hunter,...seat,0)
 hunter.userData.groundShadow.visible=false
 seatHunter(hunter,t)
 if(ambush)return towerArrival(valley,hunter,t,speech)
 if(poaching)return boarArrival(valley,hunter,t,speech)
 const b=hunter.userData.joints
 const point=pulse(t,8.06,9.13,11.6,12.28)+pulse(t,19.7,20.4,22.07,22.83)
 face(b,t,speech(HUNTER),.78)
 b.Head.rotateY(-.8*point)
 reach(b,-1,-.26,.051,.435,point)
 const pan=step(t,0,7.24),p=narrow()
 if(t<7.24)return shot(valley,77-64*pan,12-7*pan,18+28*pan,42-48*pan,.29,39-21*pan)
 if(t<10.25)return shot(valley,-1.95-.68*p,1.53,.28+.36*point,-.35,1.32,.194)
 // El eje local del ciervo apunta hacia abajo por la vereda.
 if(t<15.73)return shot(HUNT_DEER,-6.2+1.58*step(t,10.25,15.73)-p,1.45,1.66,0,1.29,.19)
 if(t<18.5)return shot(HUNT_DEER,-1.88-.7*p,2.31,2.46-.11*step(t,15.73,18.5),0,1.73,.65)
 if(t<23)return shot(valley,-1.52-.26*p,1.56,.087+.12*point,-.43,1.4,.137)
 if(t<30.25){
  const advance=step(t,23,30.25)
  return shot(valley,1.8,4.97-2.54*advance,-3.93+19.57*advance,-2.54,.48,18.42+6.04*advance)
 }
 if(t<36.12)return shot(HUNT_DEER,-2.94+.9*step(t,30.25,36.12)-p,1.77,1.45,0,1.68,.7)
 return shot(HUNT_DEER,-4.24-2.74*step(t,36.12,42)-p,1.82,1.64,0,1.14,.074)
}

const anchor=new T.Vector3(),start=new T.Vector3(),rotation=new T.Quaternion(),offset=new T.Quaternion(),inverse=new T.Quaternion()
offset.setFromEuler(new T.Euler(.47,-PI/2,0))
function delivery({hunter,car,cast},t,speech,id){
 const player=cast.actor('driver'),door=car.userData.trunkDoor
 const open=pulse(t,1.25,2.68,13.27,14.82)
 door.rotation.y=open*1.55
 // Tú abres el portón y te apartas con él. El Cazador espera fuera del
 // barrido de la puerta, luego la pieza pasa del suelo del maletero a sus brazos.
 const approach=step(t,.2,1.31),back=step(t,2.64,4.48),cross=step(t,11.4,17.42)
 place(player,.97-.44*approach-1.12*open-.91*back+2.97*cross,-2.46-.02*approach-.71*open-1.09*back-.52*move(cross),
  -.51+.68*open+1.39*back-1.95*cross)
 const you=stand(player,t+.87,move(approach)+move(back)+move(cross))
 talk(you,t,speech('Tú'),{open:pulse(t,23,23.76,25.75,26.61),wave:pulse(t,66,66.63,68.3,69.27)})
 hold(you,1,door,1.09,.21,-.064,pulse(t,.69,1.28,2.56,3.32)+pulse(t,12.6,13.31,14.58,15.42))

 const toward=step(t,1.61,4.74),lift=step(t,5.27,7.59),retreat=step(t,7.23,9.58)
 const swivel=step(t,9.25,11.9),go=step(t,65.12,66.36),home=step(t,66.12,72.58)
 const x=1.66-1.44*toward+.35*retreat+.25*swivel+4.12*home
 const z=-3.48+1.18*toward-.66*retreat+.12*swivel+2.04*home
 const yaw=turn(-.98*(1-toward)+2.05*swivel,1.1,go)
 place(hunter,x,z,yaw)
 const b=stand(hunter,t,move(toward)+move(retreat)+move(home))
 const bend=pulse(t,4.24,5.23,6.07,7.61)
 b.Spine.rotateX(.52*bend)
 b.Spine2.rotateX(.28*bend)
 b.Head.rotateX(.22*bend+.14*lift*(1-go))
 b.Head.rotateY(.15*sin(1.47*t))
 face(b,t,speech(HUNTER),.85)
 const trophy=cast.get('ciervo',()=>{
  const a={...HUNT_DEER,id,dead:true}
  const model=makeWildlife(a)
  model.userData.pose(t,a,'carry')
  return model
 })
 trophy.scale.setScalar(.646)
 anchor.set(0,-.256,.348)
 b.Spine2.localToWorld(anchor)
 cast.root.worldToLocal(anchor)
 trophy.position.copy(start.set(0,.82,-1.51)).lerp(anchor,lift)
 trophy.position.z-=.18*move(lift)
 b.Spine2.getWorldQuaternion(rotation)
 rotation.premultiply(inverse.copy(cast.root.quaternion).invert()).multiply(offset)
 trophy.rotation.set(0,-PI/2,0)
 trophy.quaternion.slerp(rotation,lift)
 for(const side of [-1,1])hold(b,side,trophy,.053,-.043,-side*.408,step(t,4.29,5.25))
 const p=narrow()
 if(t<3.8)return shot(park,2.65+p,2.08,-5.17-.7*p,.24,1.06,-2.15)
 if(t<7.68)return shot(park,1.35+.64*p,1.45+.19*lift,-2.97-1.4*p,.15,.96,-1.99)
 if(t<12.07)return shot(park,3.01+.85*p,1.33,-2.29-1.84*swivel,.42,1.14,-2.8)
 if(t<17.5)return shot(park,2.14-1.17*cross,2.26,-6.82-p,.21,1,-2.65)
 if(t<22)return frame(park,hunter,1.83-.39*step(t,17.5,22),.28,.07,1.62)
 if(t<30.25)return frame(park,player,1.37+.66*step(t,22,30.25),-.57,.012)
 if(t<35)return frame(park,hunter,2.24-.67*step(t,30.25,35),-.12,.09)
 if(t<41)return shot(park,2.55+.58*p,1.28,-2.49-.74*step(t,35,41),1.09,.94,-3.03)
 if(t<47)return frame(park,hunter,1.61+.28*step(t,41,47),.39,-.06)
 if(t<52.75)return shot(park,-.12-.93*p,1.57,-5.49-p,1.13,1.15,-3.14)
 if(t<59)return shot(park,-3.1-p,2.11,-4.42-1.1*p+.84*step(t,52.75,59),.31,1.02,-1.17)
 if(t<66.4)return frame(park,hunter,1.97-.59*step(t,59,65.43),-.27,-.054)
 return shot(park,3.52-1.11*p,1.72,-5.35-.58*p+1.12*home,x,1.04,z)
}

// Primer piso del cuartel, primera ventana de la fachada de Correos.
const barracks={x:137.24,y:33.12,z:-1052.1,yaw:0}
// Esta vez vuelven con el maletero vacío.
function goodbye({cast,hunter},t,speech){
 const player=cast.actor('driver')
 const [,risk,ask,prices,offer,bye]=poachingLines.outro
 const walk=step(t,3.11,5.63),cross=step(t,5.41,9.21),stepBack=step(t,8.48,10.05)
 const glance=pulse(t,4.8,5.71,7.77,9.01)+pulse(t,13.86,14.61,15.92,16.75)
 const lean=pulse(t,35.18,36.46,38.67,39.83)
 const silence=pulse(t,47.26,48.36,49.12,49.86)
 const leave=step(t,49.06,50.07),home=step(t,49.56,54.46)
 const x=-1.49+2.69*cross+.15*lean+3.45*home
 const z=-.19-2.67*walk-.27*move(cross)+1.85*home
 const yaw=turn(-PI,1.18,step(t,5.11,6.43))-.41*stepBack+.36*leave
 place(hunter,x,z,yaw)
 const b=stand(hunter,t,Math.min(1,1.24*(move(walk)+move(cross)+move(home))))
 talk(b,t,speech(HUNTER),{smile:.36,open:pulse(t,24.87,25.61,26.83,27.69),
  show:pulse(t,39.37,40.35,42.22,42.88)})
 b.Spine.rotateX(.21*lean)
 b.Head.rotateX(-.2*glance+.13*lean+.09*silence)
 b.Head.rotateY(-.75*glance+.08*sin(t*1.72))
 reach(b,-1,-.43,.2,.29,pulse(t,4.77,5.44,6.24,6.92))
 hush(hunter,silence)
 const follow=step(t,3.13,5.72),back=step(t,49.72,51.57)
 place(player,1.55+.47*follow-.34*back,-.1-1.91*follow+.85*back,
  turn(-.38,-2.36,follow)+.48*glance+1.23*back)
 const you=stand(player,t+.4,move(follow)+move(back))
 talk(you,t,speech('Tú'),{smile:.13,open:pulse(t,19.1,19.97,22.11,23.33),
  wave:pulse(t,50.6,51.25,52.46,53.35)})
 you.Head.rotateY(.31*glance)
 you.Head.rotateX(-.21*glance)
 const p=narrow()
 if(t<5.68)return shot(park,-3.15-p,1.64,-3.76-.62*p,x,1.09,z)
 if(t<risk[0]){
  const pan=step(t,5.68,risk[0])
  return {...shot(barracks,-5+1.42*pan,-.49+.26*pan,-1.62+1.4*pan,.27-.27*pan,-.31,.77-.77*pan),fov:43+8*p}
 }
 if(t<13.51)return shot(park,3.16+.41*p,1.72,-4.53-.82*p,1.54,1.19,-2.48)
 if(t<ask[0])return frame(park,hunter,1.71-.57*step(t,13.51,ask[0]),.41,-.09)
 if(t<prices[0])return frame(park,player,1.45-.34*step(t,ask[0],prices[0]),.42,.04)
 if(t<29.45)return shot(park,2.87+.51*p,1.53,-3.13-.32*p,1.18,1.32,-2.76)
 if(t<offer[0])return frame(park,hunter,1.83-.56*step(t,29.45,offer[0]),-.36,.09)
 if(t<39.47)return frame(park,hunter,1.09-.13*lean,.38,-.049)
 if(t<bye[0])return shot(park,-.36-.87*p,2.55,-6.84-p,2.66,1.45,-1.92)
 if(t<49.51)return frame(park,hunter,1.34-.28*silence,-.41,.016)
 return shot(park,3.71-2*p,2.11,-6.28-1.21*p+1.01*home,x,1.22,z)
}

export function createHuntScene(scene,driverModel){
 let actors
 function hide(){
  actors?.cast.dispose()
  actors=null
 }
 function update(m,t,row){
  const poaching=m.kind==='poaching',ambush=m.kind==='ambush'
  if(!actors||actors.phase!==m.phase||actors.poaching!==poaching||actors.ambush!==ambush){
   hide()
   const clearing=ambush&&(m.phase==='bait'||m.phase==='watch')
   const base=clearing?{...BAIT,yaw:0}:m.phase==='watch'?vegaEntry:m.phase==='arrival'?valley:park
   const cast=makeCast(scene,base,driverModel)
   cast.root.name=ambush?ambushTitle:poaching?poachingTitle:'Doce puntas'
   const hunter=cast.get(HUNTER,()=>cast.shade(createHunter()))
   const car=clearing?null:cast.get('montero',createMonteroModel)
   if(base===park)car.rotation.z=-.047
   actors={cast,hunter,car,phase:m.phase,poaching,ambush}
  }
  const speech=name=>row?.[2]===name?pulse(t-row[0],0,.18,row[3].length/10,row[3].length/10+.28):0
  if(m.phase==='arrival')return arrival(actors,t,speech,driverModel)
  if(ambush&&m.phase==='bait')return layApples(actors,t,speech)
  if(ambush&&m.phase==='watch')return waitForDeer(actors,t,speech)
  if(m.phase==='watch')return observe(actors,m,t,speech)
  if(m.phase==='outro'){
   // Baja por el mismo estribo y cierra la puerta antes del corte al
   // portón. Recuperamos esos segundos durante la descarga del ciervo.
   const exitTime=3.12
   if(t<exitTime)return introduction(actors,mix(43.25,39.32,t/exitTime),speech)
   actors.car.userData.passengerDoor.rotation.y=0
   actors.hunter.userData.groundShadow.visible=true
   if(ambush)return ambushGoodbye(actors,t,speech,park,place)
   if(poaching)return goodbye(actors,t,speech)
   return delivery(actors,t-exitTime*(1-step(t,exitTime,19)),speech,m.deerId)
  }
  const films=ambush?ambushFilms:poaching?poachingFilms:huntFilms
  return introduction(actors,t*huntFilms.intro/films.intro,speech)
 }
 return {update,hide}
}

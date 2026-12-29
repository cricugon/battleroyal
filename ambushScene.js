import {MathUtils,Quaternion,Vector3} from 'three'
import {face,frame,narrow,pulse,reach,setAt,shot,stand,talk,turn} from './fiestaMotion.js'
import {piece,hold,shadow,baseGroup} from './corderoModel.js'
import {makeWildlife} from './vegaWildlife.js'
import {hush} from './poachingScene.js'
import {vegaHeight,vegaNormal,trailHeads,trailZ} from './shared/vega.js'
import {HUNTER} from './shared/huntTutorial.js'
import {ambushLines,BAIT,TOWER} from './shared/ambush.js'

const {lerp:mix,smoothstep:step,clamp}=MathUtils
const {PI,sin,cos,atan2}=Math
const stride=k=>sin(PI*k)
const xTower=TOWER.x-BAIT.x,yTower=TOWER.y-BAIT.y
const ground=(x,z)=>vegaHeight(BAIT.x+x,BAIT.z+z)-BAIT.y
const up=new Vector3(0,1,0),normal=new Vector3(),slope=new Quaternion()
const camera=(base,fov,...args)=>({...shot(base,...args),fov:fov+11*narrow()})
const fromTower=(...args)=>camera(TOWER,...args)
const fromClearing=(...args)=>camera(BAIT,...args)

// Al llegar se sigue la senda real desde el camino bajo, primero con
// la vista del copiloto y después por encima de la primera curva.
export function towerArrival(valley,hunter,t,speech){
 const [,[bend],[offer,end]]=ambushLines.arrival
 const b=hunter.userData.joints,p=narrow()
 const point=pulse(t,.66,1.58,3.54,4.4)
 const you=pulse(t,offer,offer+1.12,offer+4,offer+5)
 face(b,t,speech(HUNTER),.78)
 b.Head.rotateY(-.92*point+.56*you)
 reach(b,-1,-.28,.071,.42,point)
 if(t<3.36)return shot(valley,-1.81-.55*p,1.54,.35+.28*point,-.35,1.32,.194)
 if(t<bend){
  const k=step(t,3.36,bend),x=valley.x+1+11*k,z=trailZ(trailHeads[0],x)
  const u=x+6.6,v=trailZ(trailHeads[0],u)
  return camera({x,y:vegaHeight(x,z),z},54,-.58,2.1+1.37*k,2.41,
   u-x,1.12+vegaHeight(u,v)-vegaHeight(x,z),v-z)
 }
 if(t<bend+4.33){
  const lift=step(t,bend,bend+4.33)
  return fromClearing(53,-2.8+1.9*lift,6.42+3.1*lift,23-9*lift,3+6*lift,1.34+2.67*lift,1)
 }
 if(t<offer){
  const close=step(t,bend+4.33,offer)
  return fromTower(51,-11.3-3*p+2.29*close,-1.54+2.26*close,8.4+3.9*p-2*close,0,-.3,1.26)
 }
 if(t<offer+4.1)return shot(valley,-1.58-.27*p,1.55,.14+.16*you,-.43,1.4,.137)
 const k=step(t,offer+4.1,end)
 return fromClearing(52,-7+1.61*k,3.91-2*k,9.42-4.3*k,1.2-.85*k,1.19-.86*k,.2)
}

// Boca abierta, dos dobladillos y la fruta estampada a ambos lados.
function sack(){
 return piece('A la espera · bolsa de papel',({box,oval,rod})=>{
  box(0xc89155,0,-.185,0,.224,.022,.308)
  for(const s of [-1,1]){
   box(0xd99c61,.108*s,0,0,.012,.37,.31)
   box(0xe4b273,0,0,.15*s,.22,.37,.012)
   box(0xf0c789,.108*s,.16,0,.017,.041,.32)
   box(0xf0c789,0,.16,.15*s,.22,.04,.019)
   oval(0x9b2717,0,-.004,.157*s,.068,.072,.005)
   rod(0x673915,0,.05,.159*s,.015,.096,.159*s,.006)
   oval(0x55721e,-.022,.08,.157*s,.031,.013,.005,0,-.48)
  }
 })
}
const apples=Array.from({length:12},(_,i)=>{
 const a=2*PI*i/(i<4?4:7),r=i===11?0:i<4?.113:.188,x=r*sin(a),z=r*cos(a)
 return {i,x,z,y:ground(x,z)+(i<4?.194:.073)}
})
const bites=[19.74,21.04,28.93,31.23,33.48,35.18,44.1,46.24]
function fruit(cast,i){
 const skin=[0xd33618,0xec922a,0xbcc235][i%3]
 return cast.get('fruta'+i,()=>piece('A la espera · manzana '+skin,({oval,rod})=>{
  oval(skin,0,0,0,.078,.073,.078)
  rod(0x603919,0,.06,0,.013,.104,0,.005)
  oval(0x80a431,-.023,.085,0,.041,.011,.021,0,-.44)
 }))
}

// La posición y el giro de cada manzana se deducen del reloj de la
// escena, también si se recupera la conexión a mitad del vertido.
function heap(cast,t,bag){
 cast.get('sombra',()=>{
  const group=baseGroup('Montón de manzanas')
  shadow(group,.53,.53)
  group.quaternion.setFromUnitVectors(up,normal.copy(vegaNormal(BAIT.x,BAIT.z)))
  return group
 }).scale.setScalar(bag?step(t,4.6,6.02):1)
 for(const {i,x,y,z} of apples){
  const apple=fruit(cast,i)
  if(!bag){
   // Las del centro desaparecen bajo el hocico al morderlas.
   const eat=i<bites.length?step(t,bites[i],bites[i]+.26):0
   apple.position.set(x,y+.045*eat,z)
   apple.scale.setScalar(1-eat)
   apple.visible=eat<1
   apple.rotation.set(.16,i*2.4,.09*sin(i))
   continue
  }
  const age=t-4.36-(11-i)*.152
  apple.visible=age>=0
  if(!apple.visible)continue
  const drop=clamp(age/.31,0,1),roll=step(age,.31,.66)
  const bounce=stride(step(age,.31,.52))
  const u=mix(.22,x*1.14,drop)-.14*x*roll
  apple.position.set(u,mix(.55,y,drop*drop)+.058*bounce,mix(.069*sin(i),z,drop))
  apple.rotation.set(.16,i*2.4,.09*sin(i)+1.85*(1-drop)+.53*(1-roll))
 }
}

function crouchAt(person,x,z,yaw){
 setAt(person,x,ground(x,z)+.019,z,yaw)
 // La sombra se inclina con la tierra sin inclinar al personaje.
 normal.copy(vegaNormal(BAIT.x+x,BAIT.z+z)).applyAxisAngle(up,-yaw)
 person.userData.groundShadow.quaternion.setFromUnitVectors(up,normal)
}

export function layApples({cast,hunter},t,speech){
 const [,[explain],[ask],[reply],[stairs,end]]=ambushLines.bait
 const player=cast.actor('driver'),bag=cast.get('bolsa',sack)
 const low=pulse(t,1.53,3.28,7.36,9.12),pour=pulse(t,3.16,4.41,6.28,7.29)
 const look=step(t,8.47,9.87),uphill=step(t,reply+3.35,reply+5.25)
 const point=pulse(t,reply+2.73,reply+3.74,reply+6.04,reply+7)
 crouchAt(player,.72,-.074,-1.45-.51*look+3.57*uphill)
 const you=stand(player,t,0,low)
 talk(you,t,speech('Tú'),{open:pulse(t,ask+.35,ask+1.28,ask+2.46,ask+3.29)})
 you.Head.rotateX(.42+.15*low-.35*look-.23*uphill)
 you.Head.rotateY(.15*low-.29*look+.28*uphill)
 you.Spine.rotateX(.17*low)
 bag.visible=t<explain
 if(bag.visible){
  bag.position.set(.35-.057*pour,1.19-.49*low,-.019)
  bag.rotation.z=2.27*pour
  for(const s of [-1,1])hold(you,s,bag,0,s*.081,.147*s)
 }
 heap(cast,t,bag)
 const bend=pulse(t,.32,2.17,6.37,8.38)
 const indicate=pulse(t,1.06,2.35,4.11,4.8)
 const scan=pulse(t,explain+1.16,explain+2.44,explain+5.82,explain+6.76)
 crouchAt(hunter,-.81,-.55,1.12-.29*bend+.29*uphill)
 const b=stand(hunter,t,0,.91*bend)
 talk(b,t,speech(HUNTER),{smile:.87,open:pulse(t,reply+.36,reply+1.3,reply+2.44,reply+3.12)})
 b.Spine.rotateX(.19*indicate)
 b.Head.rotateX(.25*bend+.34*(1-look)-.27*point-.16*uphill)
 b.Head.rotateY(-.15*indicate-.53*scan-.21*point)
 reach(b,-1,-.13,-.032,.56,indicate)
 reach(b,1,.29,.145,.49,point)
 const p=narrow()
 if(t<3.62)return fromClearing(51,.14-.23*low,1.59-.67*low,2.68+2.09*p,.02,.92-.39*low,-.22)
 if(t<6.87){
  const k=step(t,3.62,6.87)
  return fromClearing(43,-.54+.33*k,.63-.29*k,1.29+.55*p,.086,.37-.21*k,0)
 }
 if(t<explain)return fromClearing(51,-.42,1.01+.86*look,2.34+2.07*p,.02,.72+.34*look,-.25)
 if(t<explain+5.6)return frame(BAIT,hunter,1.62-.48*scan,-.61,-.045,1.44)
 if(t<ask)return fromClearing(50,.84,2.11-.38*scan,2.79+1.42*p,-.12,.73,-.17)
 if(t<reply)return frame(BAIT,player,1.54-.37*step(t,ask,reply),-.65,.04)
 if(t<reply+3.44)return frame(BAIT,hunter,1.32+.25*point,-.59,.07)
 if(t<stairs){
  const pan=step(t,reply+3.44,stairs)
  return fromClearing(49,-2.77+1.06*pan,1.68+.46*pan,.36+.17*pan,
   3+14*pan,1.98+5.24*pan,-.18)
 }
 if(t<stairs+4.4){
  const k=step(t,stairs,stairs+4.4)
  return fromTower(52,-3.3+2.2*k,-1.66+2.73*k,10.64+2.31*p-5*k,0,-1.1+2.17*k,3.2-3*k)
 }
 const glance=step(t,stairs+4.4,end)
 return fromTower(39,-1.18,.99+.51*glance,.4-.76*glance,-xTower,-yTower+.57,0)
}

// Este venao solo está en la película. Usa el esqueleto y las pisadas
// de la fauna de la Vega, sin ocupar plaza ni crear una pieza cobrable.
function feeding(cast,t){
 const deer=cast.get('venao',()=>makeWildlife({id:-8,species:'deer',points:6,size:1.21}))
 const move=step(t,5.25,16.53),stop=1-move
 const x=-1.83*stop+.47*stride(move),z=-1.41-10.19*stop
 const yaw=atan2(1.83+1.47*cos(PI*move),10.19)
 const sniff=pulse(t,2.1,3.8,5.51,6.53)*(.23+.07*sin(8*t))
 const bite=step(t,17.45,19.36)*(.872+.058*step(t,29,33)+.017*sin(6.31*t)+.019*sin(2.63*t))
 const chew=pulse(t,21.5,23,26.8,28.61)+pulse(t,35.88,37.58,42.23,43.72)
 normal.copy(vegaNormal(BAIT.x+x,BAIT.z+z))
 deer.position.set(x,ground(x,z),z)
 deer.quaternion.setFromAxisAngle(up,yaw).premultiply(slope.setFromUnitVectors(up,normal))
 deer.userData.pose(t,{speed:5.49*clamp((t-5.25)/11.28,0,1)*clamp((16.53-t)/11.28,0,1),
  head:sniff+.09*stride(move)+bite*(1-.91*chew)})
 return deer.position
}

function observers(hunter,player,t,speech){
 const [,[reply],[antlers],[tower],[ask],[count]]=ambushLines.watch
 const quiet=pulse(t,.32,1,2.06,2.71)+pulse(t,count+.63,count+1.44,count+2.53,count+3.12)
 const whisper=pulse(t,0,.63,1.93,2.82)+pulse(t,tower,tower+1.05,tower+4.57,tower+6.01)
  +pulse(t,count+.57,count+1.43,count+3.16,count+4.33)
 const gaze=pulse(t,reply+.71,reply+1.57,antlers-.64,antlers+.42)
  +pulse(t,ask-.43,ask+.58,count+2.5,count+3.79)
 const notice=pulse(t,2.33,3.2,5.51,6.59)+pulse(t,antlers,antlers+1.24,antlers+2.41,antlers+3.37)
 const fingers=pulse(t,ask+2.48,ask+3.49,count+.13,count+.68)
 const turnBack=step(t,count+4.04,count+5.73)
 const y=yTower+.006
 setAt(hunter,xTower-.99+.29*turnBack,y,-.55,-1.41+.6*whisper+.67*turnBack)
 const b=stand(hunter,t,.32*stride(turnBack))
 talk(b,t,speech(HUNTER),{smile:.57})
 b.Spine.rotateX(.13+.052*notice-.103*whisper)
 b.Head.rotateY(.63*whisper-.29*notice)
 b.Head.rotateX(.16-.23*whisper+.065*sin(2.4*t)*fingers)
 reach(b,1,.26,-.063,.521,notice)
 reach(b,-1,-.114,.144+.033*sin(t*4.4),.334,fingers)
 hush(hunter,quiet)
 setAt(player,xTower-.9,y,.56,-1.72-.62*gaze)
 const you=stand(player,t+.4)
 talk(you,t,speech('Tú'),{smile:.8})
 you.Spine.rotateX(.13-.11*gaze)
 you.Head.rotateY(-.66*gaze)
 you.Head.rotateX(.18-.26*gaze)
}

export function waitForDeer({cast,hunter},t,speech){
 const player=cast.actor('driver')
 const [,[reply],[antlers],[tower],[ask],[count,end]]=ambushLines.watch
 observers(hunter,player,t,speech)
 heap(cast,t,null)
 const {x,y,z}=feeding(cast,t),p=narrow()
 if(t<2.77)return fromTower(46,-2.14-.44*p,1.47,.07-.24*step(t,0,2.77),-.95,1.45,-.54)
 if(t<5.68){
  const pan=step(t,2.77,5.68)
  return fromClearing(36,x+3.4+.84*p,y+1.65,z+2.49-.68*pan,x,y+1.58,z+.85)
 }
 if(t<reply){
  const k=step(t,5.68,reply)
  return fromClearing(31,x+5.41+1.73*p,y+2.41-.37*k,z+3.38,x,y+1.29,z+.45)
 }
 if(t<reply+2.67)return fromTower(48,-2.34-.52*p,1.53,.03,-.91,1.44,.52)
 if(t<antlers){
  const k=step(t,reply+2.67,antlers)
  return fromClearing(44,1.12+.92*p,.54+.31*k,2.28+.47*p,x,y+.49+1.02*k,z+.46)
 }
 if(t<17.54){
  const k=step(t,antlers,17.54)
  return fromClearing(45,x+2.72+.81*p-.62*k,y+1.79,z+2.38,x,y+1.88,z+.95)
 }
 if(t<21.76){
  const lower=step(t,17.54,19.55),pull=step(t,19.55,21.76)
  return fromClearing(43,2.59+.67*p-.96*pull,1.47-.82*lower,1.34-.69*pull,
   0,1.69-1.41*lower,-.32+.21*pull)
 }
 if(t<tower)return fromClearing(46,4.14+1.33*p,1.46,1.46,0,.91,-.91)
 if(t<tower+4.75){
  const k=step(t,tower,tower+4.75)
  return fromTower(52,-3.36-1.33*p+.94*k,1.34,.4-.26*k,-.88,1.26,-.18)
 }
 if(t<ask){
  const k=step(t,tower+4.75,ask)
  return fromClearing(37,6.71-2.16*k+1.37*p,6.43-4.03*k,3.04,x,y+.74,z+.52)
 }
 if(t<ask+3.17)return fromTower(46,-2.39-.56*p,1.51,-.14,-.94,1.44,.54)
 if(t<count+3.43){
  const k=step(t,ask+3.17,count+1.84)
  return fromTower(47,-2.34-.39*p+.38*k,1.49,.07+.11*k,-.95,1.41,-.52)
 }
 const pan=step(t,count+3.43,end)
 return fromClearing(48,4.4+1.4*p+1.6*pan,1.17+.84*pan,1.61+1.37*pan,x,y+1.06-.22*pan,z+.37)
}

// Una tarjeta con dos plumas dibujadas a mano. La sostiene por una
// esquina y la suelta solo cuando el jugador coge el otro extremo.
function recipe(){
 return piece('A la espera · receta del reclamo',({rod,oval,box})=>{
  box(0xeedeb1,0,0,0,.227,.15,.006,.003)
  for(const s of [-1,1]){
   for(let i=0;i<3;i++)box(0x885938,-.046,.043-i*.023,.003*s,.088-.01*i,.005,.002)
   box(0x855634,-.054,-.038,.003*s,.065,.003,.002)
   for(const a of [-1,1]){
    const color=a<0?0x70442c:0xa98245
    oval(color,.055+a*.021,.009,.004*s,.016,.047,.002,0,-.4*a)
    rod(0xede8c5,.055,-.044,.006*s,.055+.036*a,.041,.006*s,.0013)
   }
  }
 })
}
function handOver(cast,hunter,player,t){
 const card=cast.get('receta',recipe)
 const lift=step(t,-1.14,.36),pass=step(t,2.91,4.39),pocket=step(t,5.06,6.94)
 const h=lift-pass,u=pass-pocket
 const b=hunter.userData.joints,you=player.userData.joints
 card.visible=t>=-1.14&&t<6.94
 if(!card.visible)return
 const first=hunter.position.y+1.27,last=player.position.y+1.27
 card.position.set(1.42+.112*h+.176*pass+.11*pocket,
  mix(first,last,pass)+.13*h+.025*u-.29*pocket,-2.81+.16*h+.407*pass+.103*pocket)
 card.rotation.set(-.22-.24*u,.4-.72*h-.33*u,.14+.14*sin(2.51*t))
 card.scale.setScalar(Math.min(lift*3,1,(1-pocket)*3))
 hold(b,1,card,.091-.154*pass,-.041,-.015,pulse(t,-1.14,-.68,4.62,5.39))
 hold(you,1,card,.078,-.041,.014,pulse(t,2.64,4.17,6.45,6.94))
}

export function ambushGoodbye({cast,hunter},t,speech,park,place){
 const player=cast.actor('driver'),p=narrow()
 const [,[ask],[birds],[shed],[give],[limit],[bye,end]]=ambushLines.outro
 const walk=step(t,3.11,5.63),cross=step(t,5.41,9.21),follow=step(t,3.13,5.72)
 const back=step(t,bye+1.73,bye+3.71),home=step(t,bye+2.22,end-.13)
 const glance=pulse(t,limit+4.29,limit+5.27,limit+7.61,limit+8.74)
 const look=pulse(t,give-.38,give+.92,give+4.56,give+5.66)
 const lean=pulse(t,give+2.57,give+4.11,give+4.66,give+5.42)
 const x=-1.49+2.69*cross+3.52*home,z=-.19-2.67*walk-.27*stride(cross)+1.85*home
 const yaw=turn(-PI,.77,step(t,5.11,6.43))+.37*stride(cross)+.36*step(t,bye+1.67,bye+2.68)
 place(hunter,x,z,yaw)
 const b=stand(hunter,t,Math.min(1,1.24*(stride(walk)+stride(cross)+stride(home))))
 talk(b,t,speech(HUNTER),{smile:.66,show:pulse(t,6.29,7.2,8.52,9.43),
  open:pulse(t,shed+2,shed+2.78,shed+4.57,shed+5.61),wave:pulse(t,bye,bye+.58,bye+1.84,bye+2.53)})
 b.Head.rotateY(-.81*glance-.23*look)
 b.Head.rotateX(.38*look-.16*glance)
 b.Spine.rotateX(.17*lean)
 const birdsOut=pulse(t,birds+.41,birds+1.31,birds+3.59,birds+4.42)
 for(const side of [-1,1])reach(b,side,.32*side,.026,.29,birdsOut)
 place(player,1.55+.47*follow-.34*back,-.1-1.91*follow+.85*back,
  turn(-.38,-2.36,follow)+.48*glance+1.23*back)
 const you=stand(player,t+.4,stride(follow)+stride(back))
 talk(you,t,speech('Tú'),{open:pulse(t,ask+.61,ask+1.44,ask+3.18,ask+4.24),
  wave:pulse(t,bye+1.03,bye+1.69,bye+3.22,bye+3.97)})
 you.Head.rotateX(.43*look-.18*glance)
 you.Head.rotateY(.31*glance+.19*look)
 you.Spine.rotateX(.18*lean)
 handOver(cast,hunter,player,t-give)
 if(t<5.68)return shot(park,-3.15-p,1.64,-3.76-.62*p,x,1.09,z)
 if(t<ask)return shot(park,3.18+.86*p,1.86,-5.22-.61*p,x+.25,1.17,z+.24)
 if(t<birds)return frame(park,player,1.51-.38*step(t,ask,birds),-.64,.043)
 if(t<birds+5)return frame(park,hunter,1.58-.18*birdsOut,-.33,-.08)
 if(t<shed)return shot(park,2.66+.78*p,1.49,-3.21-.56*p,1.18,1.32,-2.76)
 if(t<shed+5)return shot(park,.06-.81*p,2.24,-5.94-p,1.49,1.11,-2.28)
 if(t<give)return frame(park,hunter,1.56-.27*step(t,shed+5,give),-.71,-.06)
 if(t<give+2.86)return camera(park,45,2.28+.29*p,1.43,-2.99-.24*p,1.49,1.36,-2.66)
 if(t<give+6.84)return camera(park,47,3.04+.48*p,1.75,-3.49-.42*p,1.61,1.2,-2.45)
 if(t<limit)return frame(park,player,1.4,-.54,-.076)
 if(t<limit+4.44)return frame(park,hunter,1.47-.23*step(t,limit,limit+4.44),-.59,.05)
 if(t<bye)return shot(park,3.34+.39*p,1.55,-4.32-.97*p,1.48,1.27,-2.63)
 return shot(park,3.71-2*p,2.11,-6.29-1.21*p+1.01*home,x,1.22,z)
}

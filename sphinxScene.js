import {MathUtils} from 'three'
import {makeAvatar,makeInvestor} from './online/avatarModel.js'
import {makeCast} from './fiestaScene.js'
import {frame,narrow,pulse,reach,setAt,shot,stand,talk,turn} from './fiestaMotion.js'
import {hold,pickupDeck,piece,shadow} from './corderoModel.js'
import {createSphinx} from './sphinxModel.js'
import {createSphinxRibera,sphinxMount} from './riberaModel.js'
import {START} from './shared/housing.js'
import {HOME,SHOP,TITLE} from './shared/sphinx.js'
import {dialogue} from './shared/sphinxDialogue.js'
import {ground} from './world.js'
import {walkingY} from './walking.js'

const {PI,sin,cos}=Math
const {lerp:mix,smoothstep:step}=MathUtils
const investor='Inversor Misterioso',grocer='Tendero',you='Tú'
const stride=k=>sin(PI*k)
const palletZ=-4.15

// El palé se queda a la puerta de la tienda al terminar la carga.
function pallet(){
 const wood=piece('Palé de Súper M',({box})=>{
  for(const x of [-.31,0,.31]){
   for(const z of [-.77,0,.77])box(0x1c548a,x,.09,z,.13,.12,.19,.008)
   box(0x906039,x,.016,0,.13,.032,1.8)
  }
  for(let i=-5;i<=5;i++){
   box(i%2?0xb5804c:0xcc9b65,0,.164,i*.166,.78,.032,.144,.005)
  }
 })
 shadow(wood,.63,1.28)
 return wood
}

function company(scene,base,driverModel){
 const cast=makeCast(scene,base,driverModel)
 cast.root.name=TITLE
 const shop=base===SHOP
 const friend=cast.get(shop?grocer:investor,()=>cast.shade(shop?
  makeAvatar({body:0,skin:1,hair:2,hairColor:1,outfit:'tendero',glasses:0,hat:0}):makeInvestor()))
 const actors={cast,base,friend,player:cast.actor('driver')}
 // El coche, el palé y la carga comparten la inclinación del terreno.
 // Al soltar la pieza no hay un salto de altura al fondo del maletero.
 const level=cast.root.quaternion.clone()
 pickupDeck(cast.root,base,ground)
 if(base===START)actors.upright=cast.root.quaternion.clone().invert().multiply(level)
 else{
  const car=cast.get('Ribera',createSphinxRibera)
  shadow(car,1.29,2.81)
  if(shop){
   setAt(cast.get('Palé',pallet),0,.017,palletZ,0)
   // Tras las cristaleras no puede verse al mismo hombre en caja.
   const clerk=scene.getObjectByName(grocer)
   if(clerk?.visible){
    clerk.visible=false
    actors.clerk=clerk
   }
  }
  actors.car=car
  actors.hatch=car.getObjectByName('Portón del Ribera')
 }
 return actors
}

// Cada uno sujeta un canto. Los agarres se deslizan hacia las garras
// al entrar la parte trasera en el coche, sin meter los pies bajo el parachoques.
function carry(actor,side,statue,t,speaking,grip,progress,lift,strain,walk){
 const x=side*(.765+.058*progress),z=statue.position.z-.08-.516*progress
 const short=actor.userData.joints.L_Forearm.position.length()<.27
 const low=1-.54*lift+.036*strain+(short?.077-.035*lift:0)
 setAt(actor,x,.027,z,-side*(PI/2-.17*progress))
 actor.userData.pose(0,0,0,{time:t,speed:Math.abs(walk),posture:low*grip,player:true,side:Math.sign(walk)*side*PI/2})
 const b=actor.userData.joints
 talk(b,t,speaking,{smile:-.35})
 b.Spine.rotateX((.4+.07*strain+.013*sin(21*t))*grip)
 b.Head.rotateX(.38*(1-lift)-.24*strain+.046*sin(8*t)*grip)
 b.Head.rotateY(side*.41*progress)
 for(const hand of [-1,1]){
  hold(b,hand,statue,-side*.409,.055,.08+.47*progress-side*hand*.225,grip)
  const prefix=hand>0?'L':'R'
  b[prefix+'_Hand'].rotateY(hand*.86*grip)
  b[prefix+'InnerEyebrow'].position.y-=.005*strain
 }
 return b
}

function freight({car,cast},t,open,secured){
 const statue=cast.get('Esfinge',createSphinx)
 car.userData.pose(0,0,0,{time:t,driver:null})
 car.userData.loaded(secured)
 car.userData.hatch(open)
 statue.visible=!secured
 return statue
}

// Al abrir el maletero y volver al volante hay que bajar y subir el bordillo.
function kerb(player){
 const {x,z}=player.position,s=sin(SHOP.yaw),c=cos(SHOP.yaw)
 const u=SHOP.x+c*x+s*z,v=SHOP.z+c*z-s*x
 player.position.y+=walkingY(u,v)-ground(u,v)
}

function loading(actors,t,speech){
 const {player,friend}=actors
 const open=step(t,5.1,6.85),approach=step(t,14,17.42),brace=step(t,23.1,25.8)
 const heave=pulse(t,26.65,27.24,27.9,28.46),lift=step(t,28.65,30.77)
 const pinch=pulse(t,30.74,31.29,31.62,32.45)
 const push=step(t,31.88,37.14),rest=step(t,37.25,37.98)
 const grip=brace-step(t,38.09,39),breathe=step(t,39,41.25)
 const statue=freight(actors,t,open,t>=39)
 const height=mix(.197,sphinxMount.y+.044,lift)+.04*heave-.038*pinch-.044*rest
 setAt(statue,sphinxMount.x,height,mix(palletZ,sphinxMount.z,push),sphinxMount.yaw)
 statue.rotation.z=.047*pinch-.019*heave
 const p=narrow(),effort=heave+pinch+stride(lift)*.94+stride(push)*.54
 if(t<23.1){
  const point=pulse(t,6.8,7.56,9.12,10.06)+pulse(t,21.14,21.82,22.58,23.1)
  setAt(friend,-.765,.027,palletZ-.08,PI/2-.65*(1-approach))
  const b=stand(friend,t)
  talk(b,t,speech(grocer),{smile:-.35,open:pulse(t,.47,1.15,3.55,4.23)+pulse(t,18.42,19.01,20.07,21.04)})
  b.Head.rotateX(.38*point)
  reach(b,-1,-.28,-.38,.405,point)
  const close=step(t,2.45,4.8)
  const bend=pulse(t,4.36,5.04,5.21,6.17)
  const yaw=turn(-2.31,-.82,close)
  setAt(player,1.29-.41*close-.115*approach,.027,-1.62-.86*close-.44*step(open,0,.62)-1.31*approach,
   turn(yaw,-PI/2,step(t,6.82,9.13))-.41*pulse(t,9.11,10.05,13.55,16.43))
  kerb(player)
  const a=stand(player,t+.4,stride(approach)+stride(close),.54*bend)
  talk(a,t,speech(you),{open:pulse(t,11,11.67,12.58,13.81),smile:0})
  a.Spine.rotateX(.39*bend)
  a.Head.rotateX(.35*step(t,9.31,11.42)+.45*bend)
  hold(a,-1,actors.hatch,.39,-.73,-.106,pulse(t,4.46,5.05,6.02,6.33))
 }else if(t<39){
  carry(player,1,statue,t,speech(you),grip,push,lift,effort,stride(push))
  carry(friend,-1,statue,t,speech(grocer),grip,push,lift,effort,stride(push))
 }else{
  const leave=step(t,43.68,48.32)
  setAt(friend,-.823-.52*breathe,.027,-2.636-.54*breathe,PI/2-.72*leave)
  const b=stand(friend,t,stride(breathe))
  talk(b,t,speech(grocer),{wave:pulse(t,40.5,41.24,42.22,43.18),smile:.18})
  reach(b,-1,-.13,.37,.14,pulse(t,45.55,46.56,47.51,48.58))
  setAt(player,.823+.58*breathe,.027,-2.636-.61*breathe+3.1*leave,-PI/2*(1-step(t,43.37,44.22)))
  kerb(player)
  talk(stand(player,t+.4,stride(breathe)+stride(leave)),t,0)
 }
 // El plano de las garras y la cara llega con «esfinge». Al primer
 // intento fallido se ve la peana separarse apenas dos dedos de la madera.
 if(t<4.2)return shot(SHOP,1.51-.25*t,2.18-.13*t,-6.23-p+.17*t,-.55,1.16,-3.95)
 if(t<7.6)return shot(SHOP,-1.23-.24*p,1.43+.21*open,-3.58-.18*p,.57,1.07+.32*open,-2.4)
 if(t<11)return frame(SHOP,friend,1.13-.17*step(t,7.6,11),.49,-.06)
 if(t<13)return frame(SHOP,player,1.12,-.38,.03)
 if(t<18){
  const pan=step(t,13,17.7)
  return shot(SHOP,.64-.49*pan,.59+.66*pan,-6.07-.38*p+.38*pan,0,.51+.53*pan,-4.75)
 }
 if(t<22.9)return frame(SHOP,friend,1.45-.24*step(t,18,22.9),.61,-.04)
 if(t<26.2)return shot(SHOP,-.42+.48*brace,2.41-.72*brace,-6.55-1.58*p,0,.81-.31*brace,-4.11)
 if(t<28.66)return shot(SHOP,-1.28,.28,-5.51-.56*p,-.37,.24,-4.58)
 if(t<32.4)return shot(SHOP,.23+.72*lift,1.03+.63*lift,-6.41-1.48*p,0,.65+.43*lift,-4.18)
 if(t<35.3)return shot(SHOP,1.53,2.43-.31*push,-4.73-.68*p+.52*push,0,1.07,statue.position.z+.23)
 if(t<39)return shot(SHOP,-.38+.52*rest,1.63,-5.84-1.38*p+.76*push,0,1.13,-2.41)
 if(t<43.4)return shot(SHOP,-.54,1.47,-5.25-.67*p+.47*breathe,-1.21,1.28,-3.06)
 return shot(SHOP,-2.37,1.8,-5.74-.65*p+.12*(t-43.4),-.49,1.18,-2.49)
}

function delivery(actors,t,speech){
 const {friend,player}=actors
 const statue=freight(actors,t,1,t<2.8)
 const take=step(t,9.93,11.24),pull=step(t,11.53,18.65)
 const walk=stride(pull),effort=stride(take)+.45*walk
 setAt(statue,sphinxMount.x,sphinxMount.y+.044*take+.014*walk*sin(6*t),
  sphinxMount.z-2.78*pull,sphinxMount.yaw)
 const grip=step(t,2.91,4.93)
 const a=carry(player,1,statue,t,speech(you),grip,1-pull,1,effort,-walk)
 reach(a,-1,-.28,-.34,.4,pulse(t,.1,.79,2.34,2.87))
 const b=carry(friend,-1,statue,t,speech(investor),take,1-pull,1,effort,-walk)
 reach(b,1,.13,.09,.43,pulse(t,3.02,4.17,6.17,7.31))
 b.Head.rotateX(.37*pulse(t,2.56,3.39,7.81,9.19))
 const p=narrow()
 if(t<3.36)return shot(HOME,-1.96+.44*t,2.14-.2*t,-5.42-1.28*p+.25*t,0,1.12,-2.51)
 if(t<7.26)return shot(HOME,.16,1.31,-3.69-.28*p+.28*step(t,3.36,7.26),-.023,1.43,-2.75)
 if(t<9.5)return shot(HOME,-1.31,1.54,-4.11-.61*p,-.8,1.35,-2.55)
 if(t<12.78)return shot(HOME,1.37,1.45,-4.03-.53*p,.78,1.05,-2.56)
 return shot(HOME,-1.27+.82*pull,2.13-.45*pull,statue.position.z-2.74-1.34*p,0,1.13,statue.position.z)
}

// El portón de Mayor separa los dos decorados. Tras la descarga, el corte
// a la cara del faraón lo descubre ya plantado en el césped del patio.
function patio({cast,friend,player},phase,t,speech,row,index){
 const intro=phase==='intro',offer=phase==='offer',yes=phase==='accept',no=phase==='decline'
 if(!intro){
  cast.get('Esfinge',()=>{
   const stone=createSphinx()
   shadow(stone,.84,1.47)
   return setAt(stone,0,.026,-2.36,-.18)
  })
 }
 const [start,end,who]=row||[]
 const k=row?step(t,start,end):0
 const gesture=pulse(k,.03,.19,.38,.56)
 const arrival=intro?step(t,0,2.25):1
 const admire=offer&&index===2?pulse(k,.01,.16,.71,.99):0
 const doubt=offer&&index===5?pulse(k,.25,.49,.79,.96):0
 const leave=(yes&&index===2||no&&index===1)?step(k,.56,1):0
 const wave=intro&&index===0?pulse(t,.73,1.27,2.09,2.98):leave?stride(leave):0
 const shrug=intro&&index===2||offer&&index===6||no&&index===1
 const bid=offer&&index===9?pulse(k,.36,.53,.91,1):0
 const smile=yes?1:no?.13:.71
 setAt(friend,-.91,.026,-.66-.88*(1-arrival),1.31+.8*admire-.38*(1-arrival))
 const a=stand(friend,t,stride(arrival))
 talk(a,t,speech(investor),{wave,open:shrug?gesture:admire,smile,
  show:intro&&index===3?gesture:0})
 a.Head.rotateX(.13*admire-.07*doubt)
 a.Head.rotateY(.41*admire+.1*sin(t))
 a.Spine.rotateX(.19*bid)
 reach(a,-1,-.28,-.14,.55,bid)
 a.R_Hand.rotateY(-1.25*bid)
 // Se ajusta el ala del sombrero antes de poner precio al favor.
 const hat=offer&&index===4?gesture:0
 reach(a,1,.154,.318,.196,hat)
 setAt(player,.91+.84*leave,.026,-.66+1.33*leave,turn(-1.33-.74*admire-.66*doubt,.63,step(leave,0,.47)))
 const b=stand(player,t+.4,stride(leave))
 talk(b,t,speech(you),{open:who===you?gesture:0,smile:intro?.48:0})
 b.Head.rotateY(-.33*admire-.54*doubt)
 b.Head.rotateX(.18*admire+.28*doubt)
 b.Head.rotateZ(.19*doubt)
 b.RInnerEyebrow.position.y+=.008*doubt
 const p=narrow()
 if(!row)return frame(START,friend,1.32,-.53+.042*sin(.8*t),-.08)
 if(intro&&index===0&&t<4.4){
  const down=step(t,0,4.4)
  return shot(START,-1.66+.95*down,3.54-1.75*down,2.48-.48*down+.5*p,
   -.3,1.53-.32*down,-1.32+.81*down)
 }
 if(offer&&index===2){
  if(k<.28)return shot(START,-.41+.36*k,1.02,-.88+.42*p,-.1,.94,-1.77)
  return shot(START,.26-.75*k,2.06-.49*k,1.09+.66*k+1.19*p,0,1.11,-1.17)
 }
 if(yes&&index===2||no&&index===1){
  return shot(START,.67-.94*k,1.51+.65*k,1.58+.93*k+.57*p,.01+.34*leave,1.19,-.71)
 }
 if(offer&&index===5&&k>.24||intro&&index===3&&k<.42||offer&&index===8&&k<.32){
  return shot(START,.45-.86*k,1.77-.22*k,1.42+.2*k+1.35*p,0,1.17,-.8)
 }
 if(who===you)return frame(START,player,1.33-.21*k,.52+.12*k,.062)
 return frame(START,friend,1.42-.27*k-.14*bid,-.64+.16*k,-.05)
}

export function createSphinxScene(scene,driverModel){
 let actors
 function hide(){
  if(actors?.clerk)actors.clerk.visible=true
  actors?.cast.dispose()
  actors=null
 }
 function update(phase,t){
  const script=dialogue[phase]
  const index=script?.findIndex(([a,b])=>t>=a&&t<b)
  const row=script?.[index]
  const speech=name=>row?.[2]===name?pulse(t-row[0],0,.18,row[3].length/10,row[3].length/10+.28):0
  const base=phase==='load'?SHOP:phase==='offer'&&t<dialogue.offer[2][0]?HOME:START
  // También se puede entrar a mitad de una toma al volver a conectar.
  if(actors?.base!==base){
   hide()
   actors=company(scene,base,driverModel)
  }
  if(base===SHOP)return loading(actors,t,speech)
  if(base===HOME)return delivery(actors,t,speech)
  actors.player.rotation.set(0,0,0)
  actors.friend.rotation.set(0,0,0)
  const camera=patio(actors,phase,t,speech,row,index)
  actors.player.quaternion.premultiply(actors.upright)
  actors.friend.quaternion.premultiply(actors.upright)
  camera.fov=64+21*narrow()
  return camera
 }
 return {update,hide,dispose:hide}
}

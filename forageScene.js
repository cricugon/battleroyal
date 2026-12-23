import {MathUtils,Mesh,MeshBasicMaterial,CircleGeometry,Float32BufferAttribute} from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {START,INTRO_MS,OUTRO_MS} from './shared/forage.js'
import {ground} from './world.js'

const pause=[11,13.4,'']
export const forageDialogue={
 intro:[
  [0,9,'Nene, están los caballos sin forraje\ny tengo que irme para Sevilla.'],
  [9,20,'Acércate a la era del Calvario, que mi amigo\nJoaquín tiene una mini que me presta,'],
  [20,29,'y bajas a la era enfrente del bar,\nque allí siempre hay forraje.'],
  [29,INTRO_MS/1000,'Cárgalo y lo subes para las cuadras.']
 ],
 outro:[
  [0,11,'Buen trabajo, nene. Ya te conseguiré unos pases\npara el callejón de los toros de Albacete.'],
  pause,
  [pause[1],OUTRO_MS/1000,'¿Qué quieres, dinero? Tira, anda, y toma,\nque no quiero jurar por cuatro alpacas.']
 ]
}

const {sin,cos,hypot,atan2}=Math
const {smoothstep:step,clamp}=MathUtils
const action=(t,a,b,c,d)=>step(t,a,b)-step(t,c,d)
const x=START.x+1.05,z=START.z-1.8,a=START.yaw

// Plano de los boxes, conversación y, al final, primer plano de la espera.
// La distancia adicional en vertical deja sitio para las dos manos.
function camera(intro,t,y){
 const portrait=clamp(.93/Math.max(.4,innerWidth/innerHeight)-1,0,1)
 let distance,angle,offset
 if(intro&&t<9){
  distance=2.14-.82*step(t,0,8.7)
  angle=-.29+.031*t
  offset=.08-.23*step(t,1.3,3.8)
 }else if(intro&&t<20){
  distance=1.44-.52*step(t,9,20)
  angle=-.34+.041*(t-9)
  offset=.16-.21*step(t,13,19)
 }else if(intro){
  distance=1.17+.54*step(t,27,34)
  angle=.29-.035*(t-20)
  offset=.15-.28*step(t,26,32)
 }else if(t<10){
  distance=1.7-.64*step(t,0,10)
  angle=-.22+.047*t
  offset=.15-.11*step(t,4,10)
 }else if(t<15.5){
  distance=.78-.16*step(t,10,14)
  angle=-.14+.027*(t-10)
  offset=.01
 }else{
  distance=1.64-.32*step(t,15.5,19)+.06*step(t,19,23)
  angle=-.31+.054*(t-15.5)
  offset=-.14+.19*step(t,18,22)
 }
 const height=1.67-.19*distance-.058*portrait
 if(intro){
  // En móvil, abrir el plano cuando señala el bar y extiende los dos brazos.
  distance+=portrait*(1.06*action(t,19,21,26.7,29)+.67*action(t,29,31.5,33.2,35))
  offset*=1-.36*portrait
 }else offset*=1-portrait
 distance+=.6*portrait
 const yaw=a+angle,dx=distance*sin(yaw),dz=distance*cos(yaw)
 const u=dx-offset*cos(yaw),v=dz+offset*sin(yaw)
 const eye=1.55+.021*sin(t*1.35)
 return {x:x+dx,y:y+eye,z:z+dz,yaw:atan2(u,v),pitch:atan2(height-eye,hypot(u,v))}
}

// Todos los gestos se calculan a partir del mismo reloj que los subtítulos.
// Así, tras reconectar, el actor entra directamente en mitad de su frase.
function animate(body,intro,t,voice){
 const {joints:b,pose}=body.userData
 const g=(...times)=>action(t,...times)
 const pace=intro?clamp((1.7-t)*2,0,1):0
 const walk=intro?Math.max(0,1.2-t)+.25*pace*pace:0
 const greet=intro?g(.08,.55,1.12,1.66):g(.12,.6,1.14,1.66)
 const horses=intro?g(1.35,2.4,3.8,4.87)+g(30.58,31.9,32.8,34.13):0
 const hurry=intro?g(4.82,5.89,6.65,7.77):0
 const point=intro?g(9.2,10.44,12.08,13.38)+g(20.1,21.08,22.64,23.61):0
 const mini=intro?g(14.98,16.3,17.46,18.79):0
 const carry=intro?g(28.75,29.52,30.19,31.16):0
 const passes=intro?0:g(2.84,4.12,5.58,6.74)
 const leave=intro?0:g(8.82,10.12,11,12.1)
 const doubt=intro?0:g(11.5,12.94,14.55,15.65)
 const shrug=intro?g(23.95,25.25,26.57,27.75):g(13.71,14.82,15.67,16.62)
 const pocket=intro?0:g(15.86,16.67,17.08,17.81)
 const offer=intro?0:g(17.02,17.92,19.65,20.45)
 const dismiss=intro?0:g(19.81,20.65,21.37,22.22)
 const turn=point-horses-.72*leave
 const nod=intro?g(.2,.48,.53,.9)+g(13.7,14.02,14.22,14.56)+g(28.9,29.4,29.46,29.85):
  g(.31,.67,.91,1.3)+g(6.39,6.8,6.98,7.4)+g(17.49,17.82,17.96,18.37)
 const px=x-sin(a)*walk,pz=z-cos(a)*walk
 body.position.set(px,ground(px,pz)+.035,pz)
 body.rotation.y=a+.49*turn-.1*offer
 pose(0,0,0,{player:true,time:t,speed:pace})
 b.Spine.rotateX(.1*carry+.115*doubt+.14*offer-.05*shrug)
 b.Spine2.rotateY(.31*turn+.07*sin(1.8*t)+.18*pocket)
 b.Neck.rotateX(.12*nod-.077*shrug+.12*pocket)
 b.Head.rotateY(.49*turn+.1*sin(1.63*t)-.19*pocket+.08*dismiss-.17*doubt)
 b.Head.rotateX(.118+.066*nod+.03*sin(3.2*t)-.057*doubt+.15*pocket-.08*point)
 b.Head.rotateZ(.18*doubt-.087*dismiss-.09*mini+.025*sin(2*t))
 for(const side of ['L','R']){
  const left=side==='L',s=left?1:-1
  const wave=left?dismiss:greet
  const show=left?point:horses
  const stress=left?hurry:passes
  const reach=left?0:offer
  const hip=left?0:pocket
  const arm=b[side+'_UpperArm'],fore=b[side+'_Forearm'],hand=b[side+'_Hand']
  b[side+'_Clavicle'].rotateZ(s*(.19*shrug+.08*show+.09*doubt))
  arm.rotateZ(s*(.095+1.24*show+.58*wave+.24*shrug-.09*stress-.24*hip-.15*reach))
  arm.rotateX(-.76*wave-.24*show-.32*shrug-.62*stress-.29*mini-.25*carry-1.11*reach+.18*hip)
  fore.rotateX(-1.58*wave-.21*show-(1.14+.16*s)*shrug-(1.36+.2*sin(t*5))*stress
   -1.32*mini-(1.04+.56*step(t,29.3,30.24))*carry-.66*reach-.5*hip)
  fore.rotateZ(s*(.15*show+.14*stress+.08*shrug-.35*mini))
  fore.rotateY(s*(.85*shrug+.7*carry+.79*reach))
  hand.rotateY(s*(.71*shrug+.69*carry+.73*reach))
  hand.rotateZ(.28*wave*sin(t*11)+s*(.23*shrug+.1*carry))
  hand.rotateX(-.26*stress-.29*show+.19*reach)
  b[side+'MouthCorner'].position.y+=.009-.003*doubt+.004*voice*sin(24*t+1.4*sin(t*8))
  b[side+'InnerEyebrow'].position.y+=.0025*(shrug+greet-point)+.002*s*doubt+.001*voice*sin(t*7.9)
  b[side+'EyeBlinkTop'].position.y-=.0013
  b[side+'EyeBlinkBottom'].position.y+=.0006
 }
}

export function createForageScene(scene){
 let body,shadow
 function update(phase,elapsedSeconds,lineTime,remaining){
  if(!body){
   body=makeAvatar({body:0,skin:2,hair:0,hairColor:0,hat:'caballista',outfit:'caballista'})
   body.userData.joints.Head.scale.set(1.09,1,1.04)
   const base=new CircleGeometry(.48,24).rotateX(-Math.PI/2)
   const colors=new Float32Array(base.attributes.position.count*4)
   colors[3]=.56
   base.setAttribute('color',new Float32BufferAttribute(colors,4))
   shadow=new Mesh(base,new MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
   shadow.position.y=.019
   body.add(shadow)
   scene.add(body)
  }
  const intro=phase==='intro'
  body.visible=true
  const silent=!intro&&elapsedSeconds>=pause[0]&&elapsedSeconds<pause[1]
  animate(body,intro,elapsedSeconds,silent?0:step(lineTime,0,.16)*step(remaining,0,.22))
  return camera(intro,elapsedSeconds,body.position.y)
 }
 function hide(){if(body)body.visible=false}
 function dispose(){
  shadow?.geometry.dispose()
  shadow?.material.dispose()
  body?.removeFromParent()
  body?.userData.dispose()
  body=shadow=null
 }
 return {update,hide,dispose}
}

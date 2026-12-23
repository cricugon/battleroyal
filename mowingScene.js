import {MathUtils,Mesh,MeshBasicMaterial,CircleGeometry,Float32BufferAttribute} from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {fieldPoint,START} from './shared/mowing.js'

const {sin,cos,atan2,hypot}=Math
const step=MathUtils.smoothstep
const gesture=(t,a,b,c,d)=>step(t,a,b)-step(t,c,d)
const u=-17.55,v=9.4

// Las coordenadas de cámara y los gestos siguen el reloj de la misión.
// En una reconexión se puede entrar directamente en mitad de cualquier plano.
function shot(x,y,z,lookU,height,lookV){
 const eye=fieldPoint(x,z),target=fieldPoint(lookU,lookV)
 const dx=eye.x-target.x,dz=eye.z-target.z
 return {...eye,y:eye.y+y,yaw:atan2(dx,dz),pitch:atan2(height-y,hypot(dx,dz))}
}

function camera(intro,t){
 // Del círculo central al área. Las dos manchas grandes de sports.js están
 // en (20.7,-1.7) y (24.8,3.8), justo delante de la portería nordeste.
 if(intro&&t>=3.6&&t<10){
  const f=(t-3.6)/6.4,k=.55*f+.45*step(f,0,1)
  return shot(-3+22*k,10.8-7.5*k,-9+9*k,8+16.8*k,0,4.2-.4*k)
 }
 const portrait=MathUtils.clamp(.84/Math.max(.4,innerWidth/innerHeight)-1,0,1)
 let distance,angle,offset
 if(intro&&t<3.6){
  distance=1.86-.43*step(t,0,3.6)
  angle=.51-.105*t
  offset=-.12
 }else if(intro&&t<19){
  distance=1.25-.36*step(t,10,19)
  angle=-.31+.028*(t-10)
  offset=-.09
 }else if(intro){
  distance=1.28+.47*step(t,27,32)
  angle=.57-.025*(t-19)
  offset=.12+.21*step(t,27,32)
 }else if(t<8){
  distance=1.76-.42*step(t,0,8)
  angle=.52-.084*t
  offset=-.18
 }else{
  distance=1.02-.21*step(t,8,14)
  angle=.23-.029*(t-8)
  offset=.025
 }
 const height=1.65-.19*distance-.09*portrait
 distance+=.65*portrait
 return shot(u-distance*cos(angle),1.58+.014*sin(1.7*t),v+distance*sin(angle),
  u,height,v+offset*(1-portrait))
}

function animate(body,intro,t,voice){
 const {joints:b,pose}=body.userData
 const pace=intro?MathUtils.clamp((1.5-t)*2,0,1):0
 const remaining=intro?Math.max(0,1-t)+.25*pace*pace:0
 const p=fieldPoint(u+.984*remaining,v-.178*remaining)
 const greet=intro?gesture(t,0,.49,1.02,1.59):0
 const sweep=intro?gesture(t,2.35,3.67,8.1,9.7):gesture(t,2.2,3.47,5.35,6.55)
 const point=intro?gesture(t,13.32,14.68,16.39,17.32):0
 const shrug=intro?gesture(t,19.65,21.13,22.64,23.72):gesture(t,8.1,9.2,10.1,11.12)
 const mower=intro?gesture(t,27.93,29.03,30.23,31.14):0
 const dismiss=intro?gesture(t,30.83,31.55,32,32.72):gesture(t,10.94,11.62,12.19,12.96)
 const turn=mower-sweep
 const nod=intro?gesture(t,.18,.45,.53,.9)+gesture(t,11,11.39,11.47,11.89)+gesture(t,24.88,25.27,25.35,25.77):
  gesture(t,.35,.76,.98,1.33)+gesture(t,11.34,11.68,11.87,12.36)
 // El ciclo de marcha recorre 1,25 m y se funde con el reposo del mismo
 // esqueleto. La fase depende del trayecto, incluso si se omiten fotogramas.
 body.position.set(p.x,p.y+.045,p.z)
 body.rotation.y=START.yaw+.19+.61*turn-.25*point
 pose(0,0,0,{player:true,time:t,speed:pace})
 b.Spine.rotateX(.14*point+.065*shrug)
 b.Spine2.rotateY(.39*turn-.16*point+.048*sin(t*2.7))
 b.Neck.rotateX(.12*nod+.071*sweep-.09*shrug)
 b.Head.rotateY(.51*turn+.02*point+.08*shrug+.044*sin(t*3))
 b.Head.rotateX(.064*nod+.033*sin(t*4.29)+.12*mower-.09*point)
 b.Head.rotateZ(.11*shrug-.088*dismiss+.028*sin(2*t))
 // Saludo, gesto hacia el área, advertencia y encogimiento de hombros.
 for(const side of ['L','R']){
  const left=side==='L',s=left?1:-1
  const wave=left?0:greet
  const show=left?mower:sweep
  const stress=left?dismiss:point
  const arm=b[side+'_UpperArm'],fore=b[side+'_Forearm'],hand=b[side+'_Hand']
  b[side+'_Clavicle'].rotateZ(s*(.19*shrug+.08*show))
  arm.rotateZ(s*(1.34*show+.55*wave+.24*shrug-.11*stress))
  arm.rotateX(-.83*wave-.32*shrug-.63*stress-.24*show)
  fore.rotateX(-1.65*wave-(1.26+.2*s)*shrug-(1.37+.24*sin(t*5))*stress-.2*show)
  fore.rotateZ(s*(.22*show+.13*stress+.12*shrug))
  fore.rotateY(s*.82*shrug)
  hand.rotateY(s*.71*shrug)
  hand.rotateZ(.38*wave*sin(t*13)+s*.23*shrug)
  hand.rotateX(-.26*stress-.23*show)
  // El propio rig ya anima los ojos y el parpadeo. Las comisuras
  // acompañan el ritmo de las frases, con una pausa entre subtítulos.
  const mouth=b[side+'MouthCorner']
  mouth.position.y+=.009*(1-point)+.004*voice*sin(24*t+1.42*sin(t*8))
  b[side+'InnerEyebrow'].position.y+=.004*(shrug+greet-point)+.001*voice*sin(t*7.9)
 }
}

export function createMowingScene(scene){
 let body,shadow
 function update(phase,elapsedSeconds,lineTime,remaining){
  if(!body){
   body=makeAvatar({body:0,skin:2,hair:'alguacil',hairColor:5,outfit:'alguacil'})
   body.userData.joints.Head.scale.set(1.07,1,1.04)
   // También hay contacto con la hierba cuando no se dibujan sombras dinámicas.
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
  // El paseo y el parpadeo mantienen su ritmo. El gesto de hablar se
  // detiene durante la pausa que permite leer la frase completa.
  const voice=step(lineTime,0,.16)*step(remaining,0,.22)
  animate(body,intro,elapsedSeconds,voice)
  return camera(intro,elapsedSeconds)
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

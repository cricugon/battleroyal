import {MathUtils} from 'three'
import {attach,piece,shadow,hold,baseGroup} from './corderoModel.js'
import {stand,setAt,talk,pulse} from './fiestaMotion.js'
import {createJules} from './julesActors.js'
import {navaHeight} from './shared/nava.js'

const {sin,cos,PI}=Math
const {smoothstep:step}=MathUtils

function grainSack(){
 return piece('Saco de cereal',({box,rod,oval,ring})=>{
  const jute=0xd7ae72,ink=0x8c4c28
  box(jute,0,.26,0,.448,.516,.374,.134)
  oval(jute,0,.424,0,.209,.191,.17)
  rod(jute,0,.51,0,0,.689,0,.073)
  for(let i=0;i<8;i++){
   const a=i*PI/4
   rod(jute,0,.583,0,.085*cos(a),.713+.017*sin(3*a),.085*sin(a),.034)
  }
  for(let i=0;i<3;i++)ring(ink,0,.58+.017*i,0,.095,.012,PI/2)
  for(const s of [-1,1]){
   for(let j=0;j<14;j++)box(ink,.16*s,.091+.022*j,.179,.01,.014,.006)
   for(let i=0;i<4;i++)oval(ink,s*.036,.199+i*.055,.188,.021,.047,.006,0,-s*.77)
  }
  rod(ink,0,.11,.187,0,.392,.187,.008)
 })
}

function payment(){
 return piece('Pago de Jules',({rod,ring})=>{
  for(let i=0;i<5;i++){
   const x=sin(i*2)*.01,y=i*.022
   rod(0xe59a15,x,y,0,x,y+.022,0,.073,20)
   ring(0xffda49,x,y+.019,0,.069,.006,PI/2)
  }
 })
}

// La venta se reproduce en el mismo sitio para todos, incluso al entrar
// a mitad del trato. La cámara y el movimiento del jugador siguen libres.
export function createJulesSale(scene){
 const root=baseGroup('La Nava · venta a Jules')
 const farmer=attach(root,createJules())
 const load=attach(root,baseGroup('Recogida del grano'))
 const bag=attach(load,grainSack()),coins=attach(root,payment())
 const shade=shadow(load,.354,.31)
 shadow(farmer,.53,.42)
 scene.add(root)
 function update({x,z,yaw=0},t){
  const y=navaHeight(x,z),c=cos(yaw),s=sin(yaw)
  const ground=(u,v)=>navaHeight(x+c*u+s*v,z+c*v-s*u)-y+.023
  setAt(root,x,y,z,yaw)
  const arrival=1-step(t,0,2.1),leave=step(t,7.36,10)
  const turn=step(t,7.07,8.19)
  const u=-.092+.69*leave,v=-2.99-3.85*leave
  const fx=u-.59*arrival,fz=v-3.15*arrival,heading=.185*arrival+(PI-.18)*turn
  setAt(farmer,fx,ground(fx,fz),fz,heading)
  setAt(load,u,ground(u,v),v,heading)
  const inspect=pulse(t,2.08,2.76,3.14,3.86)
  const bend=pulse(t,5.91,6.51,6.64,7.27),lift=step(t,6.62,7.3)
  const walk=pulse(t,0,.4,1.66,2.15)+pulse(t,7.13,7.93,9.52,10)
  const b=stand(farmer,t,1.94*walk,.74*(inspect+bend))
  talk(b,t,0,{wave:pulse(t,.32,.78,1.38,1.83),smile:.87})
  b.Spine.rotateX(.21*(inspect+bend))
  b.Head.rotateX(.41*(inspect+bend)+.144*pulse(t,3.86,4.12,4.19,4.42))

  // Primero palpa el saco. Tras el pago lo recoge por el nudo y se lo lleva.
  const floor=ground(u+.333,v+.36)-load.position.y
  bag.position.set(.333-.022*lift,floor*(1-lift)+lift*(.449+.023*sin(t*9)*walk),.36-.106*lift)
  bag.rotation.z=-.194*lift
  shade.position.set(.333,floor+.015,.36)
  shade.visible=lift<.43
  hold(b,1,bag,0,.599,0,inspect+step(t,6.02,6.52))

  const offer=step(t,4.12,4.94),take=step(t,5.33,5.96)
  coins.visible=t>=4.12&&take<1
  coins.position.set((u-.237+.117*offer)*(1-take),
   load.position.y+1.013+.267*offer+.204*sin(PI*take),v+.12+.381*offer+2.32*take)
  coins.rotation.x=.283*offer+1.12*take
  hold(b,-1,coins,0,-.013,0,pulse(t,3.71,4.12,5.33,5.56))
 }
 function hide(){
  farmer.userData.dispose()
  root.removeFromParent()
 }
 return {update,hide}
}

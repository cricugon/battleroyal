import * as T from 'three'
import {piece} from './corderoModel.js'
import {makeSongbird} from './birdModels.js'
import {AVIARY,AVIARY_CAPACITY} from './shared/aviary.js'

const {PI,sin,cos}=Math
const {roofX:X,roofZ:Z,peak,rise}=AVIARY
const pine=0xb36a35,honey=0xd59652,oak=0x744126,dark=0x432d24,cream=0xffdb94
const brass=0xe9aa45,bronze=0xad702d,teal=0x266e68,iron=0x30423c
const sides=[-1,1],shelf=1.14,perch=shelf+.147,radius=.307
const center=i=>(i-(AVIARY_CAPACITY-1)/2)*.658

// Jaulas de latón con pie esmaltado, palillo y anilla de suspensión.
// Las varillas curvadas se unen en la corona dejando libre la vista al ave.
function cage({part,box,rod,ring},x){
 const top=shelf+.529
 rod(iron,x,shelf,0,x,shelf+.033,0,.316,24)
 rod(teal,x,shelf+.033,0,x,shelf+.066,0,.312,24)
 for(const y of [shelf+.025,shelf+.068,top]){
  part(new T.TorusGeometry(radius,y===top?.007:.01,4,24).rotateX(PI/2),brass,x,y,0)
 }
 const curve=new T.QuadraticBezierCurve3(new T.Vector3(radius,0,0),
  new T.Vector3(radius,.124,0),new T.Vector3(.05,.13,0))
 const cap=new T.TubeGeometry(curve,4,.0045,4,false)
 const wire=new T.CylinderGeometry(.0045,.0045,.465,4,1,true)
 for(let i=0;i<20;i++){
  const a=PI*(i+.5)/10
  part(wire,bronze,x+radius*sin(a),top-.232,radius*cos(a))
  part(cap.clone().rotateY(a-PI/2),bronze,x,top,0)
 }
 rod(teal,x,top+.121,0,x,top+.143,0,.068,12)
 ring(brass,x,top+.197,0,.058,.009)
 box(brass,x,shelf+.091,radius,.038,.061,.014)
 rod(honey,x-radius,perch-.013,0,x+radius,perch-.013,0,.014)
 for(const s of sides)rod(iron,x+s*.292,shelf+.059,0,x+s*.292,perch-.012,0,.016)
}

// Jardineras bajas de barro con flores y hojas de geranio.
function planter({part,rod,oval},x){
 part(new T.CylinderGeometry(.161,.105,.224,12),0xb35434,x,.372,0)
 rod(0xe18250,x,.46,0,x,.499,0,.18,12)
 rod(dark,x,.499,0,x,.501,0,.151,12)
 for(let i=0;i<13;i++){
  const a=i*2.4,r=i%3?.138:.079
  oval(i%2?0x608530:0x366537,x+r*sin(a),.542+.045*sin(i),r*cos(a),.089,.031,.067,a,.31,0)
 }
 for(let i=0;i<5;i++){
  const a=i*3.79,u=x+.084*sin(a),v=.113*cos(a),y=.647+.057*sin(i*7.7)
  rod(0x567839,x,.502,0,u,y,v,.008,4)
  oval(i%2?0xff6343:0xdc3034,u,y,v,.048,.045,.054,0,0,0)
  oval(0xff8167,u+.033,y+.019,v+.014,.032,.029,.028,0,0,0)
 }
}

function shelter(kit){
 const {box,rod}=kit
 // Banco calado en los cuatro costados. Las riostras sostienen los aleros.
 for(const s of sides){
  const x=s*1.045
  for(const z of [-.3,.3]){
   box(iron,x,.064,z,.14,.128,.14)
   box(pine,x,1.159,z,.101,2.1,.101)
   box(honey,x,.163,z,.119,.078,.117)
   box(oak,x,2.177,z,.131,.138,.14)
   rod(oak,x,1.756,z,s*.73,2.094,z,.039,6)
   rod(honey,x,1.842,z,x,2.092,z*1.93,.035,6)
  }
  box(oak,x,1.003,0,.153,.104,.75)
  box(oak,x,2.103,0,.116,.111,1.268)
  box(pine,0,2.118,s*.3,2.217,.118,.123)
  box(honey,0,2.171,s*.301,2.225,.032,.139)
  box(oak,0,1.018,s*.291,2.024,.12,.099)
  box(teal,0,1.043,s*.346,2.016,.031,.025)
  for(const x of [-1.045,1.045]){
   for(const y of [1.01,2.094])rod(brass,x,y,s*.349,x,y,s*.373,.018)
  }
 }
 for(let i=-2;i<=2;i++){
  box(i%2?pine:honey,0,shelf-.035,i*.15,2.018,.07,.147)
  box(i%2?pine:oak,0,.226,i*.102,2.031,.066,.098)
 }
 for(const s of sides){
  box(oak,1.03*s,.189,0,.122,.082,.64)
  planter(kit,s*.606)
 }
 // Techado de teja con listones de remate, cobijas y cumbrera redondeada.
 const ridge=peak-.054,edge=ridge-rise
 for(const s of sides){
  const angle=s*Math.atan2(rise,Z),length=Math.hypot(Z,rise)
  box(0xa84628,0,ridge-rise*.5-.044,s*Z/2,X*2,.084,length,0,angle)
  box(oak,0,edge-.09,s*(Z-.035),2*X,.104,.068)
  box(cream,0,edge-.119,s*(Z-.004),2*X,.025,.023)
  for(let i=-8;i<=8;i++){
   const x=i*.141,c=[0xc75c33,0xe27a48,0xb9502d][(i+8)%3]
   rod(c,x,ridge,0,x,edge,s*Z,.044,8)
  }
 }
 rod(0xd76b40,-X,ridge,0,X,ridge,0,.065,10)
 for(let i=0;i<AVIARY_CAPACITY;i++)cage(kit,center(i))
}

export function aviaryShell(){
 return piece('Expositor · Tejadillo y jaulas',shelter)
}

// Solo se crean las aves de los expositores cercanos. Comparten mallas
// con los pájaros de la liga y conservan el plumaje y tamaño de la captura.
export function aviaryBirds({birds,cell,rot}){
 const root=new T.Group()
 root.name='Expositor · Pájaros'
 root.rotation.y=(rot??0)*PI/2
 for(const bird of birds){
  const node=makeSongbird(bird)
  node.scale.multiplyScalar(1.28)
  root.add(node)
 }
 let previous=-Infinity
 root.userData.update=now=>{
  if(now>=previous&&now-previous<40)return
  previous=now
  root.children.forEach((node,i)=>{
   const t=now*.001+cell*3.74+1.91*i
   const step=sin(t*.842),hop=Math.max(0,1-12*Math.abs(step))
   node.position.set(center(i)+.026*Math.tanh(14*step),perch+.019*hop,0)
   node.rotation.y=.72*Math.tanh(10*step)+.17*sin(2.07*t)
   node.userData.pose(t)
  })
 }
 root.userData.dispose=()=>root.removeFromParent()
 root.userData.update(0)
 return root
}

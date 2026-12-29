import * as T from 'three'
import {canvas,texture,grain} from './geometry.js'
import {prng} from './world.js'
import {machineParts} from './machineParts.js'
import {towerParts} from './shared/huntTowers.js'

const colors={post:0x815134,metal:0x464d48,step:0xdb9d5a,floor:0xad7445,rail:0xe9aa60,wall:0xba7841,roof:0x31564f}

// Vetas largas sobre pino tratado. Cada tablón toma una franja distinta
// del mismo mapa, orientada según la fibra, incluso en los tornapuntas.
export function towerMaterial(){
 const map=texture(canvas(512,128,(g,w,h)=>{
  const random=prng(74918)
  grain(g,w,h,34,237)
  for(let i=0;i<430;i++){
   const x=random()*w-80,y=random()*h,a=random()*210
   g.strokeStyle=i%3?'#65250c39':'#fff9c833'
   g.lineWidth=.2+random()*1.7
   g.beginPath()
   g.moveTo(x,y)
   g.quadraticCurveTo(x+a*.35,y+7*random()-3.5,x+a,y+1)
   g.stroke()
  }
  for(let i=0;i<5;i++){
   const x=35+random()*(w-70),y=8+random()*(h-16)
   for(let j=0;j<4;j++){
    g.beginPath();g.ellipse(x,y,4+6*j,2+j*1.6,.02,0,Math.PI*2)
    if(!j){g.fillStyle='#6229158c';g.fill()}
    else{g.strokeStyle='#56240e51';g.stroke()}
   }
  }
 }))
 return new T.MeshLambertMaterial({map,vertexColors:true})
}

function badge(id){
 const map=texture(canvas(256,96,g=>{
  g.fillStyle='#143d34';g.fillRect(0,0,256,96)
  g.strokeStyle='#f3cd81';g.lineWidth=4
  g.beginPath();g.roundRect(5,5,246,86,10);g.stroke()
  // Cuernas y número, iguales al símbolo de la vereda en el mapa.
  g.lineJoin=g.lineCap='round'
  g.lineWidth=5
  for(const s of [-1,1]){
   g.beginPath()
   g.moveTo(60,77)
   g.bezierCurveTo(60,42,60+35*s,58,60+34*s,19)
   g.moveTo(60+23*s,47);g.lineTo(60+17*s,25)
   g.moveTo(60+9*s,57);g.lineTo(60+6*s,43)
   g.stroke()
  }
  g.fillStyle='#fff4d2';g.font='bold 64px Arial';g.textAlign='center'
  g.fillText('T'+id,173,71)
 }),false)
 const plate=new T.Mesh(new T.PlaneGeometry(1.25,.47),new T.MeshLambertMaterial({map}))
 plate.position.set(-1.658,.31,0)
 plate.rotation.y=-Math.PI/2
 return plate
}

export function addHuntTower(root,t,material){
 const {part,rod,box,join}=machineParts(),random=prng(324+t.id)
 for(const b of towerParts(t)){
  const {kind,x,y,z,w,h,d,rx,rz}=b
  const g=new T.BoxGeometry(w,h,d)
  const {uv,position:p,normal:n}=g.attributes
  const u=random(),v=random()
  for(let i=0;i<p.count;i++){
   const side=n.getX(i)!==0,top=n.getY(i)!==0
   const a=side?p.getZ(i):p.getX(i),m=top?p.getZ(i):p.getY(i)
   const along=(side?d:w)>=(top?d:h)
   uv.setXY(i,u+(along?a:m)*.46,v+(along?m:a)*1.84)
  }
  const color=new T.Color(colors[kind]).multiplyScalar(.86+random()*.23)
  part(g.rotateX(rx).rotateZ(rz),color,x,y,z)
  if(kind==='roof'&&rz){
   for(let i=-6;i<=6;i++)part(new T.BoxGeometry(w,.043,.039).rotateZ(rz),0x46685b,x,y+.066,i*.297)
  }
  if(kind==='step'){
   box(0xb9773b,0,y+.045,z+d*.36,w-.12,.006,.02)
   for(const a of [-.78,.78])rod(0x584e42,a,y+.04,z,a,y+.048,z,.018,6)
  }
 }
 for(const s of [-1,1])for(const a of [-1,1]){
  for(const h of [-.205,.39,2.64]){
   box(0x48534c,s*1.71,h,a*1.45,.025,.113,.145)
   rod(0xe4c087,s*1.71,h,a*1.45,s*1.74,h,a*1.45,.034,6)
  }
 }
 const hut=new T.Mesh(join(),material)
 hut.name='Torreta de caza T'+t.id
 hut.castShadow=hut.receiveShadow=true
 hut.position.set(t.x,t.y,t.z)
 const sign=badge(t.id),overDoor=sign.clone()
 overDoor.position.set(0,2.82,1.572)
 overDoor.rotation.y=0
 hut.add(sign,overDoor)
 root.add(hut)
 return hut
}

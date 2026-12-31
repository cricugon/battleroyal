import * as T from 'three'
import {canvas,texture} from './geometry.js'

// Dos caras para poder leer el panel tanto al entrar como al salir.
// Las tablas, postes y cubiertas se agrupan en un solo lote.
export function addFieldPost(parent,post,y=0){
 const nava=post.guide==='nava',name=nava?'La Nava':'La Vega'
 const group=new T.Group()
 group.name=nava?'Guía de la Nava':'Guía de la Vega'
 group.position.set(post.x,y,post.z)
 group.rotation.y=post.heading
 parent.add(group)
 const planks=[
  [0,1.89,0,4.35,2.22,.16,0x673c21],
  [0,3.05,0,4.63,.18,.62,0x87482c],
  [0,2.91,0,4.5,.1,.38,0xc58b50]
 ]
 for(const x of [-1.76,1.76]){
  planks.push([x,.3,0,.24,1.04,.22,0x875531],[x,.13,0,.36,.53,.36,0xb6a988])
 }
 const wood=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),planks.length)
 planks.forEach(([x,y,z,w,h,d,c],i)=>{
  wood.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
  wood.setColorAt(i,new T.Color(c))
 })
 wood.castShadow=wood.receiveShadow=true
 group.add(wood)
 const image=canvas(1024,512,(g,w,h)=>{
  const forest=nava?'#613817':'#11443e',cream='#fff4d8',gold='#ffd46c'
  g.fillStyle=forest;g.fillRect(0,0,w,h)
  g.strokeStyle=cream;g.lineWidth=6
  g.beginPath();g.roundRect(16,16,w-32,h-32,14);g.stroke()
  g.fillStyle=gold
  g.beginPath();g.arc(151,162,94,0,2*Math.PI);g.fill()
  g.textAlign='center';g.fillStyle=forest;g.font='bold italic 180px Georgia'
  g.fillText('i',146,220)
  g.fillStyle=cream;g.font='bold 142px Georgia'
  g.fillText(name,625,192,669)
  g.font='bold 54px Arial';g.fillStyle=gold
  g.fillText(nava?'Secano   ·   N01 – N20':'Huertas   ·   V01 – V20',625,266)
  const trail=post.text==='La Vega →'?'Enlace a la Vega':'Cultivos y rento'
  g.fillStyle=nava?'#b27426':'#247763'
  g.beginPath();g.moveTo(20,318);g.bezierCurveTo(263,246,735,402,1004,289)
  g.lineTo(1004,348);g.lineTo(20,348);g.fill()
  g.fillStyle=cream;g.fillRect(20,345,984,146)
  g.fillStyle=forest;g.font='bold 59px Cond, Arial'
  g.fillText('Leer guía   ·   '+trail,512,439,927)
 })
 const label=new T.MeshBasicMaterial({map:texture(image,false),toneMapped:false})
 const plane=new T.PlaneGeometry(4.14,2.07)
 for(const side of [-1,1]){
  const face=new T.Mesh(plane,label)
  face.position.set(0,1.89,side*.084)
  face.rotation.y=side===1?0:Math.PI
  group.add(face)
 }
 return group
}

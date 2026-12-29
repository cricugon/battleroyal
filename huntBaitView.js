import {Group,Mesh,MeshBasicMaterial,MeshStandardMaterial,InstancedMesh,Object3D,
 Color,Vector3,RingGeometry,CircleGeometry,SphereGeometry} from 'three'
import {inVega,vegaHeight,vegaNormal} from './shared/vega.js'
import {speciesName} from './shared/hunting.js'

const up=new Vector3(0,1,0),food=new SphereGeometry(1,8,6)
const skin=new MeshStandardMaterial({roughness:.83,flatShading:true})
const shadow=new CircleGeometry(.4,22)
const shade=new MeshBasicMaterial({color:0x251710,transparent:true,opacity:.38,depthWrite:false})
const rim=new RingGeometry(.64,.77,48)

export function baitRing(){
 const ring=new Mesh(rim,new MeshBasicMaterial({color:0xffda73,transparent:true,depthWrite:false}))
 ring.rotation.x=-Math.PI/2
 ring.position.y=.065
 return ring
}

export function baitPile(b){
 const root=new Group(),o=new Object3D(),color=new Color()
 root.position.set(b.x,vegaHeight(b.x,b.z)+.018,b.z)
 root.quaternion.setFromUnitVectors(up,vegaNormal(b.x,b.z))
 const base=new Mesh(shadow,shade)
 base.rotation.x=-Math.PI/2
 root.add(base)
 // Varias manzanas con hoja, un montón de maíz o un haz de plumas.
 const apples=b.species==='deer',corn=b.species==='boar'
 const n=apples?24:corn?94:16
 const meal=new InstancedMesh(food,skin,n)
 for(let i=0;i<n;i++){
  const j=corn?i:i>>1,t=j*2.4,r=Math.sqrt(j/(corn?n:n/2))
  const detail=!corn&&i%2
  let tint
  if(apples){
   o.position.set(.32*r*Math.sin(t),.075+.13*(1-r*r)+(detail?.08:0),.32*r*Math.cos(t))
   o.scale.set(...(detail?[.045,.013,.022]:[.078,.081,.078]))
   o.rotation.set(0,t,detail?.6:.15)
   tint=detail?0x87a136:[0xd33618,0xe6882e,0xbcc235][j%3]
  }else if(corn){
   o.position.set(.37*r*Math.sin(t),.025+.15*(1-r*r),.37*r*Math.cos(t))
   o.scale.set(.047,.031,.042)
   o.rotation.set(t,t*.5,t)
   tint=[0xffca36,0xe48617,0xf5ae13,0xffdf77][i%4]
  }else{
   o.position.set(.18*Math.sin(t),.05+.01*j+(detail?.012:0),.18*Math.cos(t))
   o.rotation.set(-.19,t,0,'YXZ')
   o.scale.set(detail?.006:.045,.009,.21)
   tint=detail?0xffebc3:j%2?0xa6693b:0x594033
  }
  o.updateMatrix()
  meal.setMatrixAt(i,o.matrix)
  meal.setColorAt(i,color.setHex(tint))
 }
 root.add(meal)
 return {root,meal}
}

export function createBaitView(scene,p){
 const group=new Group(),piles=new Map()
 const ring=baitRing()
 scene.add(group)
 const wait=document.createElement('div')
 wait.id='huntWait'
 wait.hidden=true
 wait.innerHTML='<span></span><b></b><small></small><strong></strong>'
 document.getElementById('north').append(wait)
 const [arrow,name,distance,timer]=wait.children
 let own
 function sync(points){
  own=null
  ring.removeFromParent()
  wait.hidden=true
  const keep=new Set()
  for(const b of points){
   const key=b.at+'@'+b.x+','+b.z
   keep.add(key)
   if(!piles.has(key)){
    const model=baitPile(b)
    piles.set(key,model)
    group.add(model.root)
   }
   if(b.arrival){
    own=b
    name.textContent=speciesName(b)
    piles.get(key).root.add(ring)
   }
  }
  for(const [key,{root,meal}] of piles)if(!keep.has(key)){
   group.remove(root)
   meal.dispose()
   piles.delete(key)
  }
 }
 function hide(){group.visible=false;wait.hidden=true}
 function paint(now,enabled){
  if(!piles.size)return
  if(!inVega(p.x,p.z))return hide()
  group.visible=true
  wait.hidden=!own||!enabled
  if(!own||!enabled)return
  const dx=own.x-p.x,dz=own.z-p.z,seconds=Math.max(0,Math.ceil((own.arrival-now)/1000))
  const left=seconds?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'En el cebo'
  const metres=Math.round(Math.hypot(dx,dz))+' m'
  if(timer.textContent!==left)timer.textContent=left
  if(distance.textContent!==metres)distance.textContent=metres
  arrow.style.transform='rotate('+(Math.atan2(dx,-dz)+p.yaw)+'rad)'
  ring.material.opacity=.66+.24*Math.sin(now*.004)
 }
 return {sync,paint,hide}
}

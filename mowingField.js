import * as T from 'three'
import {football as field} from './sportsGround.js'
import {prng} from './world.js'
import {cells,isCut,CELL,TOTAL,START_RADIUS,DUMP_RADIUS} from './shared/mowing.js'

// La textura original del terreno conserva las líneas y las calvas. Sobre
// ella, cada sector sin cortar comparte la misma geometría de hierba.
function tallGrass(){
 const pos=[],colors=[]
 const random=prng(8102)
 for(let i=0;i<128;i++){
  const x=(random()-.5)*CELL,z=(random()-.5)*CELL
  const h=.12+random()*.14,w=.035+random()*.045
  const a=random()*Math.PI,dx=w*Math.cos(a),dz=w*Math.sin(a)
  pos.push(x-dx,0,z-dz,x+dx,0,z+dz,x+.035,h,z-.04)
  const k=.48+random()*.46
  colors.push(.06*k,.18*k,.024*k,.06*k,.18*k,.024*k,.39*k,.6*k,.12*k)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const grass=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),TOTAL)
 grass.frustumCulled=false
 grass.instanceMatrix.setUsage(T.DynamicDrawUsage)
 return grass
}

export function beacon(){
 const group=new T.Group()
 const light=new T.CylinderGeometry(1,1,1,64,1,true)
 const colors=[]
 for(let i=0;i<light.attributes.position.count;i++)colors.push(1,1,1,.5-light.attributes.position.getY(i))
 light.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 const glow={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}
 const wall=new T.Mesh(light,new T.MeshBasicMaterial({...glow,vertexColors:true}))
 wall.position.y=.5
 const rim=new T.Mesh(new T.RingGeometry(.95,1,64),new T.MeshBasicMaterial({...glow,opacity:.9}))
 rim.rotation.x=-Math.PI/2
 const core=new T.Mesh(new T.CircleGeometry(1,64),new T.MeshBasicMaterial({...glow,opacity:.15}))
 core.rotation.x=-Math.PI/2
 const diamond=new T.Mesh(new T.OctahedronGeometry(.27),new T.MeshStandardMaterial({roughness:.5,emissiveIntensity:.65}))
 diamond.scale.y=1.5
 group.add(rim,wall,core)
 return {group,diamond,update(point,kind,now,radius){
  const pulse=Math.sin(now*.0038)
  const color=kind==='dump'||kind==='load'?0x62ffdb:kind==='busy'?0xaab5ba:0xffb722
  const r=radius??(kind==='dump'?DUMP_RADIUS:kind==='start'||kind==='busy'?START_RADIUS:1.04)
  group.position.set(point.x,point.y+.074,point.z)
  group.scale.set(r,kind==='mower'||kind==='mini'?.55:1.66+.21*pulse,r)
  for(const item of group.children)item.material.color.setHex(color)
  wall.material.opacity=.35+.095*pulse
  rim.scale.setScalar(.97+.03*pulse)
  diamond.position.set(point.x,point.y+(kind==='mini'?3.26:kind==='mower'?2.55:kind==='grass'?.85:2.35)+.12*pulse,point.z)
  diamond.rotation.y=now*.00155
  diamond.material.color.setHex(color)
  diamond.material.emissive.setHex(color)
 }}
}

export function createMowingField(scene){
 const marker=beacon(),stage=new T.Group()
 stage.add(marker.group,marker.diamond)
 scene.add(stage)
 let grass,previous
 const transform=new T.Matrix4(),rotation=-Math.atan2(field.dz,field.dx)
 function paint(cut,point,kind,now){
  stage.visible=!!(point||cut)
  marker.group.visible=marker.diamond.visible=!!point
  if(point)marker.update(point,kind,now)
  if(!cut){if(grass)grass.visible=false;return}
  if(!grass){grass=tallGrass();stage.add(grass)}
  grass.visible=true
  if(previous===cut)return
  previous=cut
  let count=0
  for(const [i,p] of cells.entries()){
   if(isCut(cut,i))continue
   transform.makeRotationY(rotation+(i%4)*Math.PI/2).setPosition(p.x,p.y+.047,p.z)
   grass.setMatrixAt(count++,transform)
  }
  grass.count=count
  grass.instanceMatrix.needsUpdate=true
 }
 return {paint,hide(){stage.visible=false}}
}

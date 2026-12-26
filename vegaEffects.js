import * as T from 'three'
import {canvas,texture} from './geometry.js'
import {cellSize,validCell} from './shared/vega.js'

const center=(p,i)=>[p.x+cellSize*(i%p.cols+.5),p.z+cellSize*(Math.floor(i/p.cols)+.5)]
const pass={side:T.DoubleSide,toneMapped:false,depthWrite:false,transparent:true}

function frame(g){
 g.fillStyle='#ffcb3511'
 g.fillRect(0,0,512,512)
 g.lineJoin=g.lineCap='round'
 for(const [w,c] of [[37,'#ffb70624'],[21,'#54300577'],[10,'#ffc72d']]){
  g.beginPath();g.roundRect(15,15,482,482,21)
  g.strokeStyle=c;g.lineWidth=w;g.stroke()
 }
 g.translate(256,256)
 for(let i=0;i<4;i++){
  g.rotate(Math.PI/2)
  g.beginPath();g.moveTo(-241,-167);g.lineTo(-241,-219)
  g.quadraticCurveTo(-241,-241,-219,-241);g.lineTo(-167,-241)
  g.strokeStyle='#fff3cb';g.lineWidth=15;g.stroke()
  g.beginPath();g.moveTo(-22,-237);g.lineTo(22,-237);g.lineTo(0,-217)
  g.fillStyle='#ffd755';g.fill()
 }
}

// Las líneas tienen ancho en metros. Se desvanecen en las casillas
// lejanas y se recortan en cada linde, incluidos los bancales en L.
function nearbyGrid(){
 const grid=new T.BufferGeometry(),radius=3,n=(2*radius+1)**2*4*6
 const pos=new T.BufferAttribute(new Float32Array(n*3),3)
 const col=new T.BufferAttribute(new Float32Array(n*4),4)
 grid.setAttribute('position',pos)
 grid.setAttribute('color',col)
 const mesh=new T.Mesh(grid,new T.MeshBasicMaterial({...pass,vertexColors:true}))
 mesh.frustumCulled=false
 function paint(plot,i){
  const c=i%plot.cols,r=Math.floor(i/plot.cols)
  function has(u,v){
   return c+u>=0&&c+u<plot.cols&&validCell(plot,i+u+plot.cols*v)
  }
  let k=0
  function vertex(x,z){
   const alpha=Math.max(0,1-Math.hypot(x,z)/(radius+.5))
   pos.setXYZ(k,x*cellSize,0,z*cellSize)
   col.setXYZW(k++,1,.91,.66,.54*alpha**1.5)
  }
  function line(x,z,dx,dz){
   const a=.006*dz,b=.006*dx
   vertex(x-a,z-b);vertex(x+a,z+b);vertex(x+dx+a,z+dz+b)
   vertex(x-a,z-b);vertex(x+dx+a,z+dz+b);vertex(x+dx-a,z+dz-b)
  }
  for(let u=-radius;u<=radius;u++)for(let v=-radius;v<=radius;v++){
   if(!has(u,v))continue
   line(u-.5,v-.5,1,0);line(u-.5,v-.5,0,1)
   if(!has(u+1,v))line(u+.5,v-.5,0,1)
   if(!has(u,v+1))line(u-.5,v+.5,1,0)
  }
  grid.setDrawRange(0,k)
  pos.needsUpdate=col.needsUpdate=true
 }
 return {mesh,paint}
}

const soil=[0xa5683f,0x704128,0x986039,0xbc8856]
const chaff=[0x92b73a,0xd3c961,0x75a33b,0x446e27]
const drops=[0xc9f9ff,0x51bfe5,0xbce7ff,0x55d1f6]
const seeds=[0xffd070,0xf5b84a,0xe29b3b,0xf1e8a9]
const count=38
export function createFieldEffects(root){
 const grid=nearbyGrid(),focus=new T.Mesh(new T.PlaneGeometry(cellSize,cellSize),
  new T.MeshBasicMaterial({...pass,map:texture(canvas(512,512,frame),false)}))
 focus.rotation.x=-Math.PI/2
 grid.mesh.renderOrder=1
 focus.renderOrder=2
 const spray=new T.InstancedMesh(new T.IcosahedronGeometry(.5),new T.MeshLambertMaterial(),count)
 spray.frustumCulled=false
 const rings=new T.InstancedMesh(new T.RingGeometry(.94,1,24).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({...pass,color:0xa8efff}),3)
 rings.frustumCulled=false
 root.add(grid.mesh,focus,spray,rings)
 const part=new T.Object3D(),color=new T.Color()
 let target,cell,elapsed,action
 function aim(plot,i){
  if(!plot||!validCell(plot,i)){
   focus.visible=grid.mesh.visible=false
   target=null
   return
  }
  if(plot===target&&i===cell)return
  target=plot;cell=i
  const [x,z]=center(plot,i)
  grid.mesh.position.set(x,.04,z)
  focus.position.set(x,.073,z)
  focus.visible=grid.mesh.visible=true
  grid.paint(plot,i)
 }
 function impact(plot,i,id){
  if(!plot||!validCell(plot,i))return
  const [x,z]=center(plot,i)
  const wet=id==='water'||id==='open'||id==='close'
  const palette=wet?drops:id==='harvest'?chaff:id==='sow'?seeds:soil
  spray.position.set(x,.081,z)
  rings.position.set(x,.105,z)
  spray.visible=true
  rings.visible=wet
  spray.count=id==='sow'?11:count
  for(let j=0;j<spray.count;j++)spray.setColorAt(j,color.set(palette[j%4]))
  spray.instanceColor.needsUpdate=true
  action=id;elapsed=0
  animate(0)
 }
 function animate(dt){
  if(!spray.visible)return
  elapsed+=dt
  if(elapsed>=.85){
   spray.visible=rings.visible=false
   return
  }
  const wet=rings.visible,leaf=action==='harvest',seed=action==='sow'
  const fill=action==='fill',dig=action==='dig'
  for(let j=0;j<spray.count;j++){
   const a=2.4*j,b=(j*17%37)/37
   const t=Math.max(0,elapsed-(j%8)*(wet?.039:.014))
   const span=(leaf?.66:wet?.43:seed?.37:.56)*(.7+.4*b),f=Math.min(1,t/span)
   const reach=(.25+.75*b)*(dig?1.12:.9)
   const d=reach*(seed?.38:fill?1-f:.25+f*.75)
   const y=seed?.83*(1-f*f):(leaf?.28*(1-f):0)+4.8*span*span*f*(1-f)
   const size=(wet?.058:seed?.078:leaf?.095:dig?.13:.098)*(.54+b)*Math.min(1,6*f,4-4*f)
   part.position.set(Math.cos(a)*d,y,Math.sin(a)*d)
   part.rotation.set(a+t*7,a*3,t*4)
   part.scale.set(size,leaf?size*.15:size,wet||leaf?size*1.65:size)
   part.updateMatrix()
   spray.setMatrixAt(j,part.matrix)
  }
  spray.instanceMatrix.needsUpdate=true
  if(wet){
   rings.material.opacity=.83*Math.max(0,1-elapsed/.8)
   part.rotation.set(0,0,0)
   for(let j=0;j<3;j++){
    const r=Math.max(0,elapsed-j*.145)
    part.position.set(Math.cos(4*j)*.22,0,Math.sin(4*j)*.22)
    part.scale.setScalar(r)
    part.updateMatrix()
    rings.setMatrixAt(j,part.matrix)
   }
   rings.instanceMatrix.needsUpdate=true
  }
 }
 function hide(){
  aim(null)
  spray.visible=rings.visible=false
 }
 hide()
 return {aim,impact,animate,hide}
}

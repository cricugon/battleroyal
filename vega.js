import * as T from 'three'
import {canvas,texture} from './geometry.js'
import {grassMap,gravelMap,cracked} from './surfaces.js'
import {ground,prng} from './world.js'
import {ruralGrove} from './foliage.js'
import {detailed} from './quality.js'
import {vegaTurn} from './shared/vegaTravel.js'
import {bikeParks,onBikePavement,pavementDepth,pavementHeight} from './shared/bikeParks.js'
import {plots,groves,cellSize,frontage,gateWidth,groveFenceLength,roadEdge,mountainEdge,vegaHeight,wildlifePassages,
 trailHeads,trailDistance,trailZ,ridgeX,vegaEntry,vegaEnd} from './shared/vega.js'
import {needed,ready,flowMs} from './shared/farming.js'
import {createFieldEffects} from './vegaEffects.js'
import {createPoplarStand,createTrailStand,woodEffects} from './poplarGrove.js'
import {trailTrees} from './shared/poplar.js'
import {addWoodFurniture} from './woodFurniture.js'
import {DEMO as henDemo} from './shared/henLesson.js'
import {makeCoop} from './coopModel.js'
import {aviaryBirds} from './aviaryModel.js'
import {cabinInterior} from './cabinInterior.js'
import {huntTowers,towerClearance} from './shared/huntTowers.js'
import {towerMaterial,addHuntTower} from './huntTowerModel.js'
import {vegaPosts} from './fieldPosts.js'
import {addFieldPost} from './fieldPostModel.js'

const start=vegaEntry.z,mid=vegaEntry.x,half=gateWidth/2
const red=0x9f4f31,wood=0x915e38,dark=0x593e28,brass=0xc4a36a
const white=()=>new T.MeshLambertMaterial()
function group(parent){
 const o=new T.Group()
 parent.add(o)
 return o
}
function mesh(parent,geo,mat){
 const o=new T.Mesh(geo,mat)
 o.castShadow=o.receiveShadow=true
 parent.add(o)
 return o
}

// Las vallas, matas, piedras, etc., comparten geometrías. Cada lote
// envía una llamada de dibujo por forma, aunque haya cientos de plantas.
function batch(parent,kit){
 const objects=new Map(),tmp=new T.Object3D(),color=new T.Color()
 function put(shape,x,y,z,w,h,d,c,ry=0,rx=0,rz=0){
  if(!objects.has(shape))objects.set(shape,[])
  objects.get(shape).push([x,y,z,w,h,d,c,ry,rx,rz])
 }
 function finish(){
  for(const [shape,items] of objects){
   const [geo,mat]=kit[shape]
   const m=new T.InstancedMesh(geo,mat,items.length)
   for(const [i,[x,y,z,w,h,d,c,ry,rx,rz]] of items.entries()){
    tmp.position.set(x,y,z)
    tmp.rotation.set(rx,ry,rz,'YXZ')
    tmp.scale.set(w,h,d)
    tmp.updateMatrix()
    m.setMatrixAt(i,tmp.matrix)
    m.setColorAt(i,color.set(c))
   }
   m.castShadow=!['bed','soil','ditch','water','shadow'].includes(shape)
   m.receiveShadow=true
   parent.add(m)
  }
 }
 return {put,finish}
}

// Rótulos de esmalte sobre dos pies de madera. La cara se vuelve a
// pintar solo si cambia el propietario de esa huerta.
function sign(parent,x,y,z,angle,w,title,caption,small=false){
 const panel=group(parent),h=w*(small?.4:.37)
 panel.position.set(x,y,z)
 panel.rotation.y=angle
 const board=new T.BoxGeometry(),frame=new T.MeshLambertMaterial({color:wood})
 for(const side of [-1,1]){
  const post=mesh(panel,board,frame)
  post.position.set(side*w*.39,-.73,-.105)
  post.scale.set(.09,1.96,.092)
 }
 const backing=mesh(panel,board,frame)
 backing.scale.set(w+.07,h+.07,.096)
 const face=texture(canvas(512,192,()=>{}),false)
 const label=mesh(panel,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:face}))
 label.position.z=.051
 label.castShadow=false
 function paint(main,sub,owner){
  const g=face.image.getContext('2d')
  g.fillStyle=owner?'#3d4535':'#184e47'
  g.fillRect(0,0,512,192)
  g.strokeStyle='#e3ddbd';g.lineWidth=4
  g.beginPath();g.roundRect(10,10,492,172,10);g.stroke()
  g.fillStyle='#fffbeb';g.textAlign='center'
  g.font='bold 59px Georgia'
  g.fillText(main,256,86,456)
  g.fillStyle='#f9d782';g.font='bold 43px Arial'
  g.fillText(sub,256,151,444)
  for(const X of [26,486])for(const Y of [26,166]){
   g.beginPath();g.arc(X,Y,4,0,7);g.fill()
  }
  face.needsUpdate=true
 }
 paint(title,caption)
 return {panel,paint}
}
// Las explanadas comparten la señal y las marcas de las plazas.
function addBikeParks(scene){
 const n=bikeParks[0].spaces.length
 const asphalt=texture(canvas(n*160+24,352,(g,w,h)=>{
  const random=prng(1973)
  g.fillStyle='#696965'
  g.fillRect(0,0,w,h)
  g.fillStyle='#25557a'
  g.fillRect(4,4,w-8,43)
  g.fillStyle='#fff5d5'
  g.font='bold 30px sans-serif';g.textAlign='center'
  g.fillText('C I C L O M O T O R E S',w/2,36)
  for(let i=0;i<=n;i++){
   g.fillRect(i*160+8,50,8,h-58)
   if(i<n){
    g.fillRect(i*160+12,50,160,8)
    g.font='bold 42px sans-serif'
    g.fillText('0'+(i+1),i*160+92,h-25)
   }
  }
  for(let i=0;i<47000;i++){
   g.fillStyle=i%2?'#15181430':'#eeeeed24'
   g.fillRect(w*random(),h*random(),1+random()*3,1+random()*2)
  }
 }),false)
 const surface=new T.MeshLambertMaterial({map:asphalt})
 const pole=new T.Group()
 const metal=new T.MeshStandardMaterial({color:0x94999f,metalness:.35})
 mesh(pole,new T.CylinderGeometry(.047,.06,1.66,8),metal).position.y=.83
 const plate=texture(canvas(384,448,(g,w,h)=>{
  g.fillStyle='#f9f7e9';g.fillRect(0,0,w,h)
  g.fillStyle='#104993';g.beginPath();g.roundRect(10,10,w-20,312,17);g.fill()
  g.textAlign='center';g.fillStyle='white';g.font='bold 326px Arial'
  g.fillText('P',192,278)
  g.fillStyle='#13243b';g.font='bold 66px Arial';g.fillText('VESPINO',192,399)
 }),false)
 mesh(pole,new T.BoxGeometry(1.04,1.22,.052),metal).position.set(0,2.16,0)
 const face=new T.PlaneGeometry(1.02,1.2),mat=new T.MeshBasicMaterial({map:plate})
 for(const d of [1,-1]){
  const panel=mesh(pole,face,mat)
  panel.position.set(0,2.16,d*.028)
  panel.rotation.y=d===1?0:Math.PI
  panel.castShadow=false
 }
 for(const {x,z,yaw,width} of bikeParks){
  const plane=new T.PlaneGeometry(width,pavementDepth,14,6).rotateX(-Math.PI/2).rotateY(yaw)
  const v=plane.attributes.position
  for(let i=0;i<v.count;i++)v.setY(i,ground(x+v.getX(i),z+v.getZ(i))+pavementHeight)
  plane.computeVertexNormals()
  const pavement=mesh(scene,plane,surface)
  pavement.position.set(x,0,z)
  pavement.castShadow=false
  const side=width/2+.515,sx=x+side*Math.cos(yaw),sz=z-side*Math.sin(yaw)
  const post=pole.clone()
  post.position.set(sx,ground(sx,sz),sz)
  post.rotation.y=yaw+.5
  scene.add(post)
 }
}
export function addVegaSign(scene){
 addBikeParks(scene)
 const {x,z,yaw}=vegaTurn
 const u=x+2.6*Math.cos(yaw),v=z-2.6*Math.sin(yaw)
 return sign(scene,u,ground(u,v)+1.15,v,yaw-.4,2.25,'Vega del Cubillo','2 km   ↑').panel
}

// El río acompaña todas las lindes del oeste. En los huecos entre
// parcelas se desplaza para encontrar la siguiente orilla.
const estates=[...plots,...groves].sort((a,b)=>a.z-b.z)
const groveAccess=z=>groves.some(g=>Math.abs(z-g.gateZ)<g.depth/2-groveFenceLength)
function bank(z){
 let prev
 for(const p of estates){
  if(z<p.z){
   if(!prev)return p.x
   const edge=prev.z+(prev.depth??prev.rows*cellSize)
   return prev.x+(p.x-prev.x)*(z-edge)/(p.z-edge)
  }
  if(z<=p.z+(p.depth??p.rows*cellSize))return p.x
  prev=p
 }
 return prev.x
}
function slope(d,z){
 const lift=Math.max(0,d)
 return Math.min(lift,10)*.84+Math.min(lift,120)*(.24+.09*Math.sin(z*.054)+.07*Math.sin(z*.12+d*.14))+
  Math.min(lift,240)*.17*(1+.6*Math.sin(z*.022-d*.05))
}
const west=[0,2,8,18,30,54,90,150,260,390,640]
const farSlope=(d,z)=>d<18?d*.026:slope(d*.62,-z)*.8
// Colocar raíces en la misma interpolación que la falda de la sierra.
function farRoot(d,z){
 const i=west.findIndex(n=>n>d),lo=west[i-1],hi=west[i]
 return farSlope(lo,z)+(farSlope(hi,z)-farSlope(lo,z))*(d-lo)/(hi-lo)-.24
}
const onTrail=(x,z,r)=>trailDistance(x,z)<r&&z<start-8&&z>vegaEnd+12
// Tras cada cancela el sendero dobla entre las encinas, mientras el
// cauce del Cubillo se mantiene a nivel y se pierde bajo los chopos.
const beyond=z=>Math.max(0,z-start-7,vegaEnd-z-5)
const bend=z=>Math.min(18,beyond(z)*.54)
function shoulder(x,z,left){
 const distance=Math.abs(x-left+4)
 if(distance<8)return 0
 return Math.min(42,.42*(distance-8),beyond(z)*.25)*(1+.12*Math.sin(z*.069+x*.062))
}
function current(){
 const R=prng(901)
 const map=texture(canvas(256,512,(g,w,h)=>{
  g.fillStyle='#478f91';g.fillRect(0,0,w,h)
  for(let i=0;i<650;i++){
   g.fillStyle=i%4?'#16475732':'#c4f4e849'
   g.beginPath();g.ellipse(R()*w,R()*h,.5+R()*2,1+R()*10,R()*.34,0,7);g.fill()
  }
 }))
 return new T.MeshPhongMaterial({map,vertexColors:true,shininess:44,specular:0x96a799})
}
function valley(parent,river){
 const grass=new T.MeshLambertMaterial({map:grassMap,vertexColors:true})
 const gravel=new T.MeshLambertMaterial({map:gravelMap,vertexColors:true})
 const batches=new Map(),cuts=new Set()
 for(let z=vegaEnd-320;z<=start+320;z+=z<vegaEnd-15||z>start+15?8:2)cuts.add(z)
 for(const head of trailHeads)for(let i=-21;i<=21;i++)cuts.add(head+i)
 for(const p of estates){cuts.add(p.z);cuts.add(p.z+(p.depth??p.rows*cellSize))}
 // Perfiles compartidos. Ninguna cara horizontal se superpone a otra.
 const colors=new T.Color(),pathColor=new T.Color(0xe4c18a),R=prng(561)
 let last
 for(const z of [...cuts].sort((a,b)=>a-b)){
  const x=bank(z),edge=roadEdge(z)-bend(z),far=x-8-1.6*Math.sin(z*.16)
  const road=mid+.65*Math.sin(z*.065)+.18*Math.sin(z*.53)-bend(z)
  const row=[]
  function point(u,h,c,mat=grass){
   const v=colors.set(c).multiplyScalar(.91+.17*R()).toArray()
   row.push({p:[u,h+shoulder(u,z,x),z],v,mat})
  }
  for(let i=west.length-1;i>0;i--){
   const d=west[i]
   point(far-d,farSlope(d,z),d<30?0x90b556:0xa1ad70)
  }
  point(far-.48,.08,0x829c4b)
  point(far,-.29,0x6a8850,river)
  point(far+1.6,-.29,0xe9efcb,river)
  point(x-1.8,-.29,0xfffcfb,river)
  point(x-.48,-.29,0xa4c892)
  point(x,0,0x90b14d)
  point(x+4,0,0x86a947)
  point(x+14,0,0x9db763)
  point(x+29,0,0x9db763)
  // La zahorra se prolonga hasta el claro anterior a la primera fila de chopos.
  const access=groveAccess(z),apron=access?gravel:grass
  point(frontage-5-bend(z),0,0x9db763,apron)
  point(frontage-bend(z),0,access?0xd4b478:0xa5ad55,apron)
  point(road-2.7,0,access?0xe1bb90:0xbfb877,apron)
  point(road-2.12-.2*R(),0,0xc1b07c,gravel)
  for(const [d,c] of [[-1.46,0xe5ca9e],[-1.16,0xcfac80],[-.65,0xe1bb90],[0,0xd1b47e],[.65,0xe0bd92],[1.16,0xd2ab81],[1.5,0xe4c89e]])point(road+d,0,c,gravel)
  point(road+1.98+.33*R(),0,0xdabe8a)
  // La vereda serpentea entre los taludes y el escarpe. El color de tierra
  // se mezcla sobre la propia ladera, sin planos que floten en las curvas.
  const ridge=ridgeX(z),rim=mountainEdge(z)
  function hill(u,mat=grass){
   const gap=trailDistance(u,z)
   const color=u>rim?(Math.sin(z*.18+u*.44)>.08?0x9b9b61:0xb39c77):u<edge+6?0xb3a074:0x9aaa5c
   const path=gap<2.4&&z<start-8&&z>vegaEnd+12
   const tint=path?colors.set(color).lerp(pathColor,Math.min(1,(2.4-gap)*.73)):color
   point(u,vegaHeight(u,z),tint,path?mat:grass)
  }
  for(const d of [0,1.5,3,4.5,6,8,10,12,14,16,18])hill(edge+d)
  hill((edge+18+ridge-2.2)*.5)
  const width=1.08+.12*Math.sin(z*.62)+.08*Math.sin(z*.3)
  hill(ridge-2.2);hill(ridge-width,gravel);hill(ridge,gravel);hill(ridge+width);hill(ridge+2.2)
  for(let i=1;i<5;i++)hill(ridge+2.2+(rim-ridge-2.2)*i/5)
  for(const d of [0,2,5,9,15,28,51,88,135,205,340])hill(rim+d)
  if(last)for(let i=0;i<row.length-1;i++){
   const mat=row[i].mat
   if(!batches.has(mat))batches.set(mat,{pos:[],uv:[],col:[],tri:[]})
   const {pos,uv,col,tri}=batches.get(mat),k=pos.length/3
   for(const {p,v} of [last[i],row[i],row[i+1],last[i+1]]){
    pos.push(...p);col.push(...v)
    uv.push((p[0]-mid)*.25,(p[2]-start)*.25)
   }
   tri.push(k,k+1,k+2,k,k+2,k+3)
  }
  last=row
 }
 for(const [mat,{pos,uv,col,tri}] of batches){
  const geo=new T.BufferGeometry()
  for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['color',col,3]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
  geo.setIndex(tri)
  geo.computeVertexNormals()
  mesh(parent,geo,mat).castShadow=false
 }
}

function kitForValley(){
 const box=new T.BoxGeometry(),stone=new T.IcosahedronGeometry(.5),paint=white()
 const bed=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 const strip=bed.clone(),uv=strip.getAttribute('uv')
 for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*25)
 // Cinco surcos en relieve por casilla, todos en una sola malla.
 const ridges=new T.PlaneGeometry(1,1,20,2).rotateX(-Math.PI/2)
 const groundPoints=ridges.getAttribute('position'),light=[]
 for(let i=0;i<groundPoints.count;i++){
  const hill=.5+.5*Math.cos(groundPoints.getX(i)*Math.PI*10)
  const shade=.64+.36*hill
  groundPoints.setY(i,.043*hill*(1-Math.abs(groundPoints.getZ(i))))
  light.push(shade,shade,shade)
 }
 ridges.setAttribute('color',new T.Float32BufferAttribute(light,3))
 ridges.computeVertexNormals()
 // Cada hoja se pliega sobre su nervio y se arquea en la punta.
 const leaf=new T.BufferGeometry()
 leaf.setAttribute('position',new T.Float32BufferAttribute([
  0,0,-.5,-.5,.075,-.12,-.36,.017,.23,0,-.22,.5,.36,.017,.23,.5,.075,-.12,0,.24,-.04,0,.12,.21
 ],3))
 leaf.setIndex([0,1,6,6,1,2,2,7,6,2,3,7,7,3,4,4,6,7,4,5,6,6,5,0])
 leaf.computeVertexNormals()
 const points=leaf.getAttribute('position'),leafUV=[]
 for(let i=0;i<points.count;i++)leafUV.push(points.getX(i)+.5,points.getZ(i)+.5)
 leaf.setAttribute('uv',new T.Float32BufferAttribute(leafUV,2))
 const veins=texture(canvas(128,128,g=>{
  g.fillStyle='#e3edcc';g.fillRect(0,0,128,128)
  g.strokeStyle='#ffffdb';g.lineWidth=4
  g.beginPath();g.moveTo(64,126);g.lineTo(64,5);g.stroke()
  g.lineWidth=1.6
  for(let y=116;y>18;y-=17)for(const d of [-1,1]){
   g.beginPath();g.moveTo(64,y)
   g.quadraticCurveTo(64+d*37,y-6,64+d*54,y-33);g.stroke()
  }
 }),false)
 const herbs=texture(canvas(256,128,g=>{
  const R=prng(293)
  for(let i=0;i<122;i++){
   const x=127+(R()-.5)*156,d=(x-127)*.58+R()*50-25,h=4+Math.abs(d)*.48+65*R()
   g.strokeStyle=i%4?'#b8c273':'#eee1a2'
   g.lineWidth=1+3*R()
   g.beginPath();g.moveTo(x,130)
   g.quadraticCurveTo(x+d*.25,76,x+d,h);g.stroke()
   if(i%8===0){g.fillStyle='#ffefa1';g.beginPath();g.arc(x+d,h,4,0,7);g.fill()}
  }
 }),false)
 const shadow=texture(canvas(64,64,g=>{
  const stop=g.createRadialGradient(32,32,1,32,32,32)
  stop.addColorStop(0,'#0009');stop.addColorStop(1,'#0000')
  g.fillStyle=stop;g.fillRect(0,0,64,64)
 }),false)
 const ripples=texture(canvas(64,128,g=>{
  const R=prng(446)
  g.fillStyle='#57a5a9';g.fillRect(0,0,64,128)
  for(let n=0;n<99;n++){
   g.fillStyle=n%3?'#1f626226':'#cffaff88'
   g.fillRect(64*R(),128*R(),1+R()*2,1+R()*10)
  }
 }))
 return {
  box:[box,paint],rock:[stone,paint],tower:[box,towerMaterial()],
  fruit:[new T.SphereGeometry(.5,6,4),paint],
  leaf:[leaf,new T.MeshLambertMaterial({map:veins,side:T.DoubleSide})],
  bed:[strip,new T.MeshLambertMaterial({map:cracked,polygonOffset:true,polygonOffsetUnits:-1})],
  soil:[ridges,new T.MeshLambertMaterial({map:cracked,vertexColors:true})],
  ditch:[bed,new T.MeshLambertMaterial({map:cracked,polygonOffset:true,polygonOffsetUnits:-2})],
  water:[bed,new T.MeshPhongMaterial({map:ripples,shininess:48})],
  shadow:[bed,new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-3})],
  grass:[new T.PlaneGeometry(1,1),new T.MeshLambertMaterial({map:herbs,alphaTest:.45,side:T.DoubleSide})]
 }
}

// Misma división que el paisaje. Abrir un tramo no recorre la ladera.
const sectionLength=78,trailBySection=new Map()
for(const tree of trailTrees){
 const z0=vegaEnd+Math.floor((tree.z-vegaEnd)/sectionLength)*sectionLength
 if(!trailBySection.has(z0))trailBySection.set(z0,[])
 trailBySection.get(z0).push({tree,r:tree.r,type:tree.type,detail:tree.detail})
}

function countryside(root,kit,z0,z1){
 const R=prng(815+Math.floor(-z0)),trees=[],set=group(root)
 const {put:place,finish}=batch(set,kit)
 // Recortar el claro después del sorteo mantiene en su sitio la vegetación
 // y los afloramientos del resto de la ladera.
 // Dejar libre la vista desde el sur hasta la cancela de prácticas,
 // incluido el encuadre más alejado de las pantallas verticales.
 const byGate=(x,z)=>Math.abs(x-henDemo.x)<6.8&&z>start+5&&z<henDemo.z+15
 function put(shape,x,y,z,...args){
  if(shape==='rock'&&towerClearance(x,z))return
  if(x>=frontage&&x<frontage+1.5&&groveAccess(z))return
  if((z>start-23||z<vegaEnd+23)&&onBikePavement(x,z,.6))return
  place(shape,x,y,z,...args)
 }
 function tuft(x,y,z,h,c){
  const a=R()*3
  if(towerClearance(x,z)||byGate(x,z))h*=.25
  for(let i=0;i<2;i++)put('grass',x,y+h*.45,z,h*1.95,h,1,c,a+i*1.57)
 }
 for(let z=z0;z<z1;z+=.75){
  const edge=roadEdge(z)-bend(z),far=bank(z)-8-1.6*Math.sin(z*.16)
  if(z>start+5||z<vegaEnd){
   for(let i=0;i<4;i++){
    const x=far+2+R()*(edge-far-2)
    if(Math.abs(x-mid+bend(z))<2.8)continue
    const y=shoulder(x,z,bank(z))
    trees.push([x,y-.45,z,2.1+R()*3,x<far+18?4:0,false])
    tuft(x,y,z,1.56,0x8b9b41)
   }
   const d=R()*13
   trees.push([edge+d,vegaHeight(edge+d,z)-.24+shoulder(edge+d,z,bank(z)),z,3.8,0,false])
   continue
  }
  // La vegetación transitable está en el catálogo de tala. Conservar
  // el sorteo del arbolado lejano, la roca y las matas de esta ladera.
  function background(u,base,oak){
   const r=1.3+R()*2.9,type=R()<oak?0:3
   if(u>mountainEdge(z)+1.7)trees.push([u,vegaHeight(u,z)-base,z,r,type,false])
  }
  if(R()<.66){
   const d=1.6+R()**2*64
   const u=edge+d
   if(!onTrail(u,z,3.8))background(u,.24,.75)
  }
  if(R()<.45){
   const u=mountainEdge(z)+R()*14
   background(u,.35,.8)
  }
  if(R()<.65){
   const u=R()<.52?edge+.6+R()*4.6:mountainEdge(z)+R()*4,r=.72+R()*2.05
   if(!onTrail(u,z,5))put('rock',u,vegaHeight(u,z)-.3,z,r*.82,r*1.47,r*1.45,R()<.55?0x978275:0xad9580,R()*3,.2,-.34)
  }
  for(let j=0;j<4;j++){
   const u=edge-1+R()*(j<2?5:40),v=z+R()
   if(!onTrail(u,v,1.35))tuft(u,vegaHeight(u,v)-.06,v,.3+R()*.71,R()<.5?0x768132:0xb1b265)
   else put('rock',u,vegaHeight(u,v)+.01,v,.17,.08,.105,0xc0ad96,R()*3)
  }
  const x=frontage+.22+R()*.93
  if(!plots.some(p=>Math.abs(p.gate.z-z)<2.1)){
   tuft(x,0,z,.18+R()*.4,0xb7bf5e)
   if(R()<.6)put('rock',x,.04,z,.36,.15,.25,0xc0ad96,R()*3)
  }
  for(let i=0;i<5;i++){
   const side=R()<.5?1:-1,u=mid+.65*Math.sin(z*.065)+side*(1.9+R()*.95)
   if(R()<.25)tuft(u,0,z,.09+R()*.2,0xb4a858)
   else put('rock',u,.012,z+R(),.11,.05,.083,R()<.5?0xb7a385:0xd9c8ac,R()*3)
  }
  // En la otra orilla, grupos espontáneos y juncos junto al agua.
  if(R()<.34){
   const d=2+R()**2*35
   trees.push([far-d,farRoot(d,z),z,1.64+R()*2.15,R()<.38?4:0,false])
  }
  if(R()<.47){
   const d=32+R()*89
   trees.push([far-d,farRoot(d,z),z,3.8+R()*3.05,0,false])
  }
  tuft(far-.1,-.38,z,1.3+R(),0x83a03b)
  if(R()<.64)tuft(bank(z)-.26,-.22,z,.79+R()*.6,0x93aa4f)
  if(R()<.5)put('rock',far+.4,-.31,z,.88,.62,.94,0x8c8672,R()*3)
 }
 const rows=[]
 for(const grove of groves)for(const tree of grove.trees)if(tree.z>=z0&&tree.z<z1){
  rows.push({tree,r:2.4+R()*.95})
 }
 if(rows.length)set.userData.poplars=createPoplarStand(set,rows,Math.floor(-z0),kit.shadow)
 const trail=trailBySection.get(z0)
 if(trail)set.userData.trail=createTrailStand(set,trail,Math.floor(-z0),kit.shadow)
 for(const t of huntTowers)if(t.z>=z0&&t.z<z1)addHuntTower(set,t,kit.tower[1])
 finish()
 ruralGrove(set,trees.filter(([x,,z])=>!towerClearance(x,z)&&!byGate(x,z)),Math.floor(-z0))
 return set
}

function holding(root,kit,plot){
 const {x,z,gate,outline,widths,rows}=plot
 const yard=group(root),hinge=group(yard)
 const {put,finish}=batch(yard,kit)
 const R=prng(327+Math.floor(-z))
 for(let j=0;j<rows;j++){
  const width=widths[j]*cellSize
  put('bed',x+width/2,.006,z+(j+.5)*cellSize,width,1,cellSize,j%2?0xac815b:0xa97953)
  if(widths[j]!==plot.cols){
   for(let k=0;k<8;k++){
    const h=.55+R()*.75
    put('grass',frontage-1-R()*(frontage-x-width-1),h*.43,z+(j+R())*cellSize,2*h,h,1,0x939d4a,R()*3)
   }
  }
 }
 const passages=wildlifePassages.filter(p=>p.plot===plot)
 function rail(u,v,U,V,first=0,last=0){
  const d=Math.hypot(U-u,V-v),steps=Math.ceil(d/3.5),angle=Math.atan2(v-V,U-u)
  // El travesaño se eleva entre dos postes. El jabalí agacha el lomo
  // para colarse por debajo. La cancela sigue siendo el paso a pie.
  const gap=passages.find(p=>u===U?p.x===u&&(v-p.z)*(V-p.z)<0:p.z===v&&(u-p.x)*(U-p.x)<0)
  if(gap){
   const dx=(U-u)/d*.59,dz=(V-v)/d*.59
   for(const side of [-1,1]){
    const X=gap.x+side*dx,Z=gap.z+side*dz
    put('box',X,.59,Z,.14,1.18,.14,dark,angle)
   }
   put('box',gap.x,1.13,gap.z,1.29,.102,.069,wood,angle)
   rail(u,v,gap.x-dx,gap.z-dz,0,1)
   rail(gap.x+dx,gap.z+dz,U,V,1)
   return
  }
  for(let i=first;i<=steps-last;i++){
   const h=.95+R()*.11
   put('box',u+(U-u)*i/steps,h/2,v+(V-v)*i/steps,.12,h,.12,R()<.25?dark:wood,angle,.035*R())
  }
  for(const height of [.33,.74])put('box',(u+U)/2,height,(v+V)/2,d,.102,.069,wood,angle)
 }
 for(let j=0;j<outline.length;j++){
  const [a,b]=outline[j],[A,B]=outline[(j+1)%outline.length]
  const u=x+a*cellSize,v=z+b*cellSize,U=x+A*cellSize,V=z+B*cellSize
  if(u===frontage&&U===frontage){
   rail(u,v,U,gate.z-half)
   rail(u,gate.z+half,U,V)
  }else if(u!==x||U!==x)rail(u,v,U,V)
 }
 // La linde del río queda sin valla para que la reguera llegue al agua.
 for(const side of [-1,1]){
  const v=gate.z+half*side
  put('box',frontage,.63,v,.21,1.26,.21,dark)
  put('box',frontage,1.27,v,.232,.048,.232,brass)
 }
 finish()
 hinge.position.set(frontage,0,gate.z-half)
 const door=batch(hinge,kit)
 for(const side of [-1,1]){
  door.put('box',0,.6,half+side*(half-.19),.08,1.04,.138,wood)
  door.put('box',.014,.598,half,.068,.106,gateWidth-.27,red,0,side*.282)
 }
 for(const h of [.185,.587,1]){
  door.put('box',.046,h,half,.065,.132,gateWidth-.22,red)
  door.put('box',.088,h,.28,.022,.088,.39,dark)
 }
 door.put('box',.111,.94,gateWidth-.19,.041,.086,.36,brass)
 door.finish()
 const plate=sign(yard,frontage+.08,1.16,gate.z+half+1.09,1.32,1.85,plot.id,'',true)
 return {yard,hinge,plate,plot}
}

const greens={lettuce:0x9aca41,tomato:0x42913e,beans:0x80b734,potato:0x70a346,
 cucumber:0x448934,zucchini:0x559552,watermelon:0x70ad56,melon:0x64a539}
function plant(put,x,z,cell,i){
 const {crop}=cell,ripe=ready(cell)
 const size=cell.harvests?1:.28+.72*Math.min(1,cell.growth/needed(cell))
 const tall=crop==='beans'||crop==='tomato',low=crop==='melon'||crop==='watermelon'
 const height=(tall?1.34:low?.39:.57)*size
 const green=greens[crop],phase=(i*2.39)%6.28
 put('shadow',x,.064,z,1.84*size,1,1.84*size,0x443222)
 if(tall&&size>.4)put('box',x+.046,.82,z,.046,1.64,.046,0xac8c58,0,.026)
 put('box',x,.045+height*.5,z,.042*size,height,.042*size,0x337233)
 const leaves=Math.round(10*size)
 for(let j=0;j<leaves;j++){
  const a=phase+j*2.4,r=(low?.44:tall?.22:.24)*size
  const u=x+Math.sin(a)*r,v=z+Math.cos(a)*r,y=.066+height*(.29+.66*j/leaves)
  put('leaf',u,y,v,r*1.38,r*.84,r*2.56,j%3?green:0x498834,a,(tall?.32:-.43)-.03*j)
  if(ripe){
   if(crop==='tomato'&&j%3===0)put('fruit',u,y-.09,v,.19,.175,.19,0xe54420)
   if(crop==='beans'&&j%2)put('rock',u,y-.095,v,.075,.36,.069,0xb4da4e,a,.21)
   if(crop==='potato'&&j>5)put('rock',u,y+.063,v,.11,.08,.11,0xf5ebff)
   if((crop==='zucchini'||crop==='cucumber')&&j%3===0)put('fruit',u,.138,v,.185,.16,.51,crop==='zucchini'?0x1d6036:0x27562a,a)
  }
 }
 if(ripe&&crop==='lettuce')put('fruit',x,.41,z,.52,.5,.5,0xaedc5e)
 if(ripe&&low){
  const melon=crop==='melon'
  put('fruit',x,.36,z,.54,.52,.73,melon?0xceb850:0x176236,phase)
  if(!melon)for(const d of [-.14,0,.14]){
   put('fruit',x+d*Math.cos(phase),.36,z-d*Math.sin(phase),.066,d?.46:.54,d?.64:.75,0x7bb847,phase)
  }
 }
}
function earthworks(parent,kit,plot,farm,now){
 const {put,finish}=batch(parent,kit),{water,cells}=farm
 const depth=water?Math.floor((now-water.start)/flowMs):-1
 const wet=new Map()
 if(water&&depth<water.path.length)for(let k=0;k<=depth;k++)wet.set(water.path[k],k)
 for(const [key,cell] of Object.entries(cells)){
  const i=Number(key),col=i%plot.cols
  const x=plot.x+(col+.5)*cellSize,z=plot.z+(Math.floor(i/plot.cols)+.5)*cellSize
  put(cell.type==='ditch'?'ditch':'soil',x,.018,z,2.44,1,2.44,cell.watered===farm.day?0x52321f:0x8c5e40)
  if(cell.type==='ditch'){
   const flowing=wet.has(i)
   put('box',x,.084,z,.66,.013,.66,0x43291a)
   if(flowing)put('water',x,.098,z,.66,1,.66,0xffffff)
   for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1]]){
    const mouth=col===0&&a===-1
    const link=col+a>=0&&col+a<plot.cols&&cells[i+a+b*plot.cols]?.type==='ditch'
    if(!mouth&&!link)continue
    put('box',x+a*.625,.083,z+b*.625,a?1.26:.65,.01,b?1.26:.65,0x43291a)
    if(flowing){
     const fromRiver=mouth||water.path[wet.get(i)-1]===i+a+b*plot.cols
     const angle=Math.atan2(a,b)+(fromRiver?Math.PI:0)
     put('water',x+a*.78,.097,z+b*.78,.65,1,.95,0xffffff,angle)
    }
    for(const d of [-.41,.41]){
     put('box',x+a*.625+d*b,.098,z+b*.625+d*a,a?1.26:.185,.172,b?1.26:.185,0x98603f)
    }
    if(mouth){
     put('box',x-1.54,-.104,z,.73,.038,.65,flowing?0x57a5a9:0x43291a,0,0,.61)
     for(const d of [-.38,.38])put('box',x-.98,.32,z+d,.13,.64,.13,dark)
     put('box',x-.98,flowing?.47:.19,z,.077,.29,.69,wood)
    }
   }
  }else if(cell.type==='crop')plant(put,x,z,cell,i)
  else if(cell.type==='dry')put('grass',x,.21,z,.91,.49,1,0xa46e35)
 }
 finish()
 addWoodFurniture(parent,plot,farm)
 return depth
}
function clearCrops(yard){
 if(!yard.crops)return
 for(const {model} of yard.details??[])model?.userData.dispose()
 yard.details=null
 for(const inst of yard.crops.children)inst.dispose()
 yard.crops.removeFromParent()
 yard.crops=yard.farm=null
}
function animateDetails(record,p,now){
 if(!record.details)return
 for(const entry of record.details){
  const {b}=entry
  const aviary=b.kind==='aviary'
  const range=b.room?(detailed?24:16):aviary?(detailed?16:10):(detailed?44:30)
  const visible=(b.x-p.x)**2+(b.z-p.z)**2<range**2
  if(visible&&!entry.model){
   entry.model=b.room?cabinInterior(b.room):aviary?aviaryBirds(b):makeCoop({dynamicOnly:true})
   entry.model.position.set(b.x,.02,b.z)
   if(!aviary)entry.model.rotation.y=(b.rot??0)*Math.PI/2
   record.crops.add(entry.model)
  }
  if(entry.model)entry.model.visible=visible
  if(visible)entry.model.userData.update?.(now,b)
 }
}
function animate(record,p,kit,visitors,farm,owner,now,dt){
 const {plot,hinge,plate,yard}=record
 const d=Math.hypot(p.x-plot.gate.x,p.z-plot.gate.z)
 const title=p.vegaRented?.includes(plot.id)?'Tu rento':p.vegaLeased?.includes(plot.id)?'Tu huerta · A rento':owner
 if(record.owner!==title||!record.labelled){
  plate.paint(plot.id+'  ·  '+(plot.area/10000).toFixed(3).replace('.',',')+' ha',title||plot.price+' monedas',title)
  record.owner=title
  record.labelled=true
 }
 plate.panel.visible=d<72
 const open=d<5||visitors.some(v=>Math.abs(v.z-plot.gate.z)<4&&Math.abs(v.x-frontage)<4)
 hinge.rotation.y+=((open?-1.56:0)-hinge.rotation.y)*(1-Math.exp(-11*dt))
 const cabins=p.cabins?.[plot.id]
 if(d>126||!farm?.cells&&!cabins?.length)return clearCrops(record)
 const step=farm?.water?Math.floor((now-farm.water.start)/flowMs):-1
 if(record.crops&&farm===record.farm&&step===record.step&&cabins===record.cabins)return animateDetails(record,p,now)
 clearCrops(record)
 record.crops=group(yard)
 // Los muros se actualizan con la colisión, incluso antes de recibir las
 // hortalizas o si un vecino está mirando la parcela mientras la mueves.
 const pieces=farm?.furniture?.filter(f=>f.kind!=='cabin'&&f.kind!=='coop'&&f.kind!=='aviary')??[]
 if(cabins)for(const b of cabins){
  pieces.push({kind:b.kind??'cabin',cell:b.cell,rot:b.rot})
  if(b.room||b.kind==='coop'&&(b.count||b.mask||b.eggs)||b.kind==='aviary'&&b.birds.length)(record.details??=[]).push({b})
 }
 record.step=earthworks(record.crops,kit,plot,{cells:{},...farm,furniture:pieces},now)
 record.farm=farm
 record.cabins=cabins
 animateDetails(record,p,now)
}

export function createVega(scene){
 const root=group(scene),kit=kitForValley(),river=current(),parts=[]
 const effects=createFieldEffects(root),woodcut=woodEffects(root)
 root.name='Vega del Cubillo'
 valley(root,river)
 const yards=plots.map(p=>holding(root,kit,p))
 for(let z=vegaEnd-sectionLength;z<start+83;z+=sectionLength)parts.push({z0:z,z1:Math.min(start+83,z+sectionLength)})
 const ends=batch(root,kit)
 for(const head of trailHeads){
  const x=roadEdge(head)-.19,z=trailZ(head,x)+3.6
  sign(root,x,1.25,z,-1.1,1.6,'Senda alta','Subida  ↑',true)
  for(let d=5;d<=23;d+=9){
   const u=mid+d,v=trailZ(head,u)-2.4,y=vegaHeight(u,v)
   ends.put('box',u,y+.39,v,.135,.94,.13,wood)
   ends.put('box',u,y+.76,v,.145,.09,.14,0xfffaeb)
   ends.put('box',u,y+.64,v,.145,.09,.14,0xffbf21)
  }
 }
 for(const {depth,gateZ} of groves){
  const length=groveFenceLength,offset=(depth-length)/2
  for(const side of [-1,1]){
   const z=gateZ+side*offset
   for(const end of [-1,1])ends.put('box',frontage,.5,z+end*length/2,.13,1,.13,wood)
   for(const y of [.35,.74])ends.put('box',frontage,y,z,.069,.102,length,wood)
  }
  sign(root,frontage+.06,1.28,gateZ+offset,1.28,1.89,'Chopera','Peatones y vehículos',true)
 }
 for(const z of [vegaEnd-.6,start+5.6]){
  for(let i=0;i<5;i++)ends.put('box',frontage+2.5*i,.68,z,.183,1.36,.183,wood)
  for(const h of [.46,.91])ends.put('box',mid,h,z,10,.126,.092,dark)
 }
 ends.finish()
 sign(root,mid,1.42,start+5.44,Math.PI,2.7,'Robledo','2 km  ·  Regreso')
 const guides=vegaPosts.map(post=>addFieldPost(root,post))
 sign(root,mid,1.42,vegaEnd-.46,0,2.8,'El Cubillo','N-322  ·  Taller GG')
 let previous=0
 function update(p,visitors=[],farms={},now=Date.now(),owners={}){
  root.visible=true
  for(const guide of guides)guide.visible=Math.abs(guide.position.z-p.z)<145
  const dt=Math.max(.001,Math.min(.33,(now-previous)/1000))
  previous=now
  effects.animate(dt)
  river.map.offset.y=now%60000/60000
  kit.water[1].map.offset.y=now%3500/3500
  for(const record of yards){
   const {plot,yard}=record
   yard.visible=Math.abs(plot.gate.z-p.z)<(detailed?320:230)
   if(yard.visible)animate(record,p,kit,visitors,farms[plot.id],farms[plot.id]?.owner??owners[plot.id],now,dt)
   else clearCrops(record)
  }
  // Cargar el arbolado por tramos. No pagar su coste en Robledo ni
  // al viajar directamente a la puerta de una huerta lejana.
  woodcut.begin()
  for(const part of parts){
   const range=detailed?330:235
   const visible=p.z>part.z0-range&&p.z<part.z1+range
   if(visible&&!part.set)part.set=countryside(root,kit,part.z0,part.z1)
   if(part.set)part.set.visible=visible
   if(visible)part.set.userData.poplars?.(p.poplars,now,woodcut.scatter)
   if(visible)part.set.userData.trail?.(p.poplars,now,woodcut.scatter,p.trailRevision)
  }
  woodcut.finish(p,now)
 }
 function dispose(){
  const geometries=new Set(),materials=new Set()
  for(const [geo,mat] of Object.values(kit)){geometries.add(geo);materials.add(mat)}
  root.traverse(o=>{
   if(o.isInstancedMesh)o.dispose()
   if(o.geometry)geometries.add(o.geometry)
   // Corteza y copas con viento pertenecen al pueblo.
   if(o.material&&!o.geometry.hasAttribute('branchFlex'))materials.add(o.material)
  })
  for(const geo of geometries)geo.dispose()
  for(const mat of materials){
   if(mat.map?.isCanvasTexture)mat.map.dispose()
   mat.dispose()
  }
  root.removeFromParent()
 }
 return {update,aim:effects.aim,impact:effects.impact,hide(){root.visible=false;effects.hide()},dispose}
}

import * as T from 'three'
import {canvas,texture,materials} from './geometry.js'
import {grassMap,sandMap} from './surfaces.js'
import {detailed} from './quality.js'
import {prng} from './world.js'
import {ruralGrove} from './foliage.js'
import {lakeCenter,shore,track,jetties,waterDepth} from './shared/arquillo.js'
import {lakeWater} from './arquilloWater.js'

const {sin,cos,hypot,abs,min,max}=Math
const turn=2*Math.PI
const sat=v=>min(1,max(0,v))
function smooth(x,a,b){
 const t=sat((x-a)/(b-a))
 return t*t*(3-2*t)
}
// Pequeño marjal junto a la curva de la laguna y pista que lo bordea.
function depth(x,z){
 const ox=x+46+.31*(z-50),oz=z-51
 return max(waterDepth(x,z),15-hypot(ox,oz*.9)+.7*sin(z*.49))
}
function trail(x,z){
 let d=1e6
 for(let i=1;i<track.length;i++){
  const [a,b]=track[i-1],[u,v]=track[i],dx=u-a,dz=v-b
  const t=sat(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz))
  d=min(d,(a+dx*t-x)**2+(b+dz*t-z)**2)
 }
 return Math.sqrt(d)
}
function landing(x,z){
 return max(abs(x+32)-15,abs(z+103)-8)
}
function shelf(x,z){
 return smooth(x,12,24)*smooth(z,-36,-13)*smooth(z,65,41)
}
function elevation(x,z,d,road){
 if(d>=0)return -.015-min(5,d*.48)
 const t=-d
 const hills=.48+.19*cos(x*.021-z*.033)+.11*sin(z*.063+x*.039)+.035*sin(z*.164+x*.081)
 const marsh=smooth(x,-90,-66)*smooth(x,3,-12)*smooth(z,6,30)*smooth(z,108,72)
 const cliff=shelf(x,z)
 const slope=(1-.91*marsh)*(1-.54*cliff)
 const rugged=.17*sin(x*.59-z*.4)+.19*sin(z*.41)+.09*cos(x*2+z)
 const hill=(smooth(t,0,146)*51*hills+min(t*.148,5)+rugged)*slope
 const channel=cliff*(9*smooth(t,8,16)+1.2*smooth(t,0,4))
 const path=1-.06*smooth(road,6,1)
 return .026+max(.015,hill+channel)*smooth(t,0,2.4)*smooth(landing(x,z),0,17)*path
}

function mesh(parent,geometry,mat,reflect=false){
 const m=new T.Mesh(geometry,mat)
 m.receiveShadow=true
 m.userData.reflect=reflect
 parent.add(m)
 return m
}
function gridGeometry(positions,colors,indices,uv){
 const g=new T.BufferGeometry()
 for(const [key,values,k] of [['position',positions,3],['color',colors,3],['uv',uv,2]]){
  if(values)g.setAttribute(key,new T.Float32BufferAttribute(values,k))
 }
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}
// El agua corta la malla de terreno. Se concentra la resolución en las
// orillas, con anillos mucho más espaciados hacia las cumbres exteriores.
function terrain(parent,R){
 const axis=(span)=>{
  const a=[]
  const outer=detailed?5:9,far=detailed?12:24
  for(let n=0;n<=400;n+=n<span?2:n<span+80?outer:far)a.push(n)
  return [...a.slice(1).reverse().map(v=>-v),...a]
 }
 const xs=axis(84),zs=axis(122)
 zs.push(-95,-94.5)
 zs.sort((a,b)=>a-b)
 const soil=[],color=[],bed=[],water=[],uv=[],landIndex=[],waterIndex=[],sand=[]
 const c=new T.Color(),cols=xs.length
 const heath=new T.Color(0x677540),lush=new T.Color(0x6a8141),calcite=new T.Color(0xba9d7e),sandstone=new T.Color(0xc3b390)
 const dark=new T.Color(0x107583),pale=new T.Color(0x439b9a),shallow=new T.Color(0x637b62),marsh=new T.Color(0x226353)
 for(let j=0;j<zs.length;j++)for(let i=0;i<cols;i++){
  const x=xs[i],z=zs[j],d=depth(x,z),road=trail(x,z)
  const h=elevation(x,z,d,road)
  const dry=sin(x*.073+.85*sin(z*.2))*sin(z*.093)+.48*cos(x*.15-z*.24)+.34*sin(x*.7-z*.41)
  const grass=sat(.68+dry*.33+max(-.25,d*.003)+.31*sin(x*.02-z*.046))
  const dust=max(smooth(road,3.8,1.1),smooth(landing(x,z),4,.1))
  const cliff=shelf(x,z)*smooth(-d,3,7)*smooth(-d,19,14)
  c.set(0xb9a881).lerp(heath,grass)
  c.lerp(lush,smooth(d,-6,-2)).lerp(calcite,cliff)
  c.lerp(sandstone,dust).multiplyScalar((.83+R()*.23)*(1-cliff*.24))
  soil.push(x,h,z)
  color.push(c.r,c.g,c.b)
  uv.push(x/5.5,z/5.5)
  sand.push(max(dust,cliff))
  bed.push(x,0,z)
  c.set(0x105e67).lerp(dark,sat(.42+dry*.22))
  c.lerp(pale,smooth(d,15,2))
  c.lerp(shallow,smooth(d,4,0))
  c.lerp(marsh,smooth(x,-23,-29)*smooth(z,22,32))
  if(landing(x,z)<4)c.lerp(sandstone,smooth(d,4,0))
  water.push(c.r,c.g,c.b)
  if(i&&j){
   const b=i+j*cols,a=b-1,k=a-cols,l=b-cols
   if(d<5)landIndex.push(k,a,l,a,b,l)
   if(d>-5)waterIndex.push(k,a,l,a,b,l)
  }
 }
 const land=gridGeometry(soil,color,landIndex,uv)
 land.setAttribute('sand',new T.Float32BufferAttribute(sand,1))
 const ground=new T.MeshLambertMaterial({vertexColors:true,map:grassMap})
 ground.onBeforeCompile=shader=>{
  shader.uniforms.dustMap={value:sandMap}
  shader.vertexShader='attribute float sand; varying float dusty;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n dusty=sand;')
  shader.fragmentShader='uniform sampler2D dustMap; varying float dusty;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`
   vec3 grass=texture2D(map,vMapUv).rgb;
   vec3 grit=texture2D(dustMap,vMapUv*.85).rgb;
   float fade=smoothstep(.18,.83,dusty+.22*(grass.g-.3));
   diffuseColor.rgb*=mix(grass*vec3(1.81,2.1,2.35)+.09,grit*2.12+.09,fade);`)
 }
 mesh(parent,land,ground,true)
 return {land,water:gridGeometry(bed,water,waterIndex)}
}

// Cada material y forma se envía de una vez, incluidas las miles de
// manchas de hierba, los estratos de piedra y los tablones de atraque.
function batches(parent){
 const sets=[],tmp=new T.Object3D(),color=new T.Color()
 function shape(geo,mat,reflect=false,shadow=false){
  const entries=[]
  sets.push({geo,mat,entries,reflect,shadow})
  return (x,y,z,sx,sy,sz,tint,yaw=0,rx=0,rz=0)=>entries.push([x,y,z,sx,sy,sz,tint,yaw,rx,rz])
 }
 function finish(){
  for(const {geo,mat,entries,reflect,shadow} of sets){
   const m=new T.InstancedMesh(geo,mat,entries.length)
   entries.forEach(([x,y,z,w,h,d,c,ry,rx,rz],i)=>{
    tmp.position.set(x,y,z)
    tmp.scale.set(w,h,d)
    tmp.rotation.set(rx,ry,rz,'YXZ')
    tmp.updateMatrix()
    m.setMatrixAt(i,tmp.matrix)
    m.setColorAt(i,color.set(c))
   })
   m.userData.reflect=reflect
   m.castShadow=shadow
   m.receiveShadow=true
   parent.add(m)
  }
 }
 return {shape,finish}
}
function cliffs(batch,R){
 const mat=new T.MeshLambertMaterial({map:materials.rock.map})
 function erode(geo){
  const p=geo.getAttribute('position')
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const r=.96+.14*sin(x*9-y*17+z*9)+.09*sin(x*13+y*3+z*7)
   p.setXYZ(i,x*r,y*r,z*r)
  }
  geo.computeVertexNormals()
  return geo
 }
 const rock=batch.shape(erode(detailed?new T.DodecahedronGeometry(1):new T.IcosahedronGeometry(1)),mat,true)
 const ledge=batch.shape(erode(new T.IcosahedronGeometry(1,detailed?1:0)),mat,true)
 const slab=[0xe8e6d9,0xc3b9ab,0xffefe0,0xe5d6c3,0xbaac9e]
 const limestone=()=>slab[Math.floor(R()*slab.length)]
 for(let i=0;i<(detailed?1200:440);i++){
  const x=R()*380-190,z=R()*355-175,d=depth(x,z),road=trail(x,z)
  if(d>-.7||landing(x,z)<1.9||road<3)continue
  const size=.18+R()**3*2.7
  const y=elevation(x,z,d,road)
  rock(x,y-.07,z,size,.31*size+.18,size*(.58+.6*R()),limestone(),R()*turn,.23*R())
 }
 // Abrigos que asoman por debajo de la cornisa travertínica de levante.
 for(let z=-6;z<48;z+=1.67){
  let x=0
  while(x<90&&waterDepth(x,z)>0)x+=.5
  const t=(z+6)*Math.PI/54,h=1.6+sin(t)*4.4+.49*sin(z*.53)+.25*cos(z)
  const recess=z>8&&z<19||z>27&&z<37
  ledge(x+9,h*.44,z,5,h*.62,3.3,recess?0x312922:0x9c7960,0,.2*R())
  if(!recess)rock(x+4.6,h*.41,z,2.2+R(),h*.66,2.36,limestone(),R()*turn,.24*R())
  for(let k=0;k<4;k++){
   const y=h+k*.65+.31*R()
   ledge(x+7.8,y,z,6.6-k*.28+R(),.75+.28*R(),2.55+R(),k===0?0xb8947f:limestone(),R()*.46-.23,.16*R(),.055)
   rock(x+2+R(),y+.12,z,1.88+R()*.78,.33+R()*.59,1.83,k===0?0xa88876:limestone(),R()*turn,.1*R(),.15*R())
  }
  for(let j=0;j<5;j++){
   const size=.3+R()**2*1.83
   rock(x+R()*3,.25,z+2*R(),size,size*.72,size*(.5+.45*R()),limestone(),R()*turn,R()*.54)
  }
 }
}

// Encina seca semisumergida al pie del abrigo. El tronco nace en el
// borde, fuera del calado del hidropedal, y se bifurca hacia la laguna.
function drownedOak(batch){
 const log=batch.shape(new T.CylinderGeometry(.31,.53,1,6),new T.MeshLambertMaterial(),true)
 function limb([x,y,z],[u,v,w],diameter){
  const dx=u-x,dy=v-y,dz=w-z
  log(50.5+(x+u)/2,(y+v)/2,17+(z+w)/2,diameter,hypot(dx,dy,dz)+.065,diameter,
   diameter>.16?0xa9a294:0xd9d3c4,Math.atan2(dx,dz),Math.atan2(hypot(dx,dz),dy))
 }
 const fork=[-.2,1.08,-.14],main=[-.27,2.1,.15],top=[-.51,3.38,.05]
 const left=[-.54,1.93,-1.23],right=[-.95,2.12,1.36]
 limb([0,-1.6,0],fork,.39)
 limb(fork,main,.25);limb(main,top,.16);limb(top,[-.42,3.72,-.42],.078)
 limb(main,[-1.28,3.23,.54],.095);limb(top,[-.62,3.48,.61],.043)
 limb(fork,left,.22);limb(left,[-.46,2.91,-1.65],.125);limb(left,[-.58,2.35,-2.14],.081)
 limb(fork,right,.15);limb(right,[-1.11,2.95,1.9],.085);limb(right,[-1.41,2.28,2.06],.069)
}

function tufts(seed,reeds){
 const R=prng(seed)
 return texture(canvas(192,192,(g,w,h)=>{
  g.lineCap='round'
  for(let i=0;i<78;i++){
   const x=w*(.21+.58*R()),dx=(x-w*.5)*.51+27*(R()-.5)
   const top=h*(.12+R()*.53+.17*Math.abs(dx)/43)
   const bend=dx+.12*(h-top),stalk=i%6===0&&reeds
   const c=g.createLinearGradient(0,h,0,top)
   c.addColorStop(0,'#38321a')
   c.addColorStop(.63,R()<.5?'#b69840':'#83873c')
   c.addColorStop(1,R()<.6?'#ebd895':'#b9bd5f')
   g.fillStyle=g.strokeStyle=c
   g.beginPath()
   g.moveTo(x,h+1)
   g.quadraticCurveTo(x-3,(top+h)/2,x+bend,top)
   g.quadraticCurveTo(x+7,(top+h)/2,x+1,h+1)
   g.fill()
   if(stalk){
    g.beginPath()
    g.moveTo(x,h)
    g.lineTo(x+dx*.5,top-5)
    g.lineWidth=1.6
    g.stroke()
    for(let n=0;n<26;n++){
     const a=R()*13-7
     g.strokeStyle=R()<.32?'#e4d3a8':'#c3a064'
     g.beginPath()
     g.moveTo(x+dx*.5,top+a-3)
     g.lineTo(x+dx*.5+R()*11-5,top+a-10)
     g.stroke()
    }
   }
  }
 }),false)
}
function vegetation(parent,land,batch,R,localTextures){
 const leaves=(reeds)=>{
  const map=tufts(reeds?83:1,reeds)
  localTextures.push(map)
  const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.43})
  const plane=new T.PlaneGeometry(1,1)
  // Las briznas miran a la luz igual a los dos lados de cada macolla.
  const normal=plane.getAttribute('normal')
  for(let i=0;i<4;i++)normal.setXYZ(i,0,.98,.2)
  mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
    '#include <normal_fragment_begin>\nnormal*=faceDirection;')
  }
  return batch.shape(plane,mat,reeds)
 }
 const grass=leaves(false),reed=leaves(true)
 const pad=batch.shape(new T.CircleGeometry(1,10,.23,5.84),new T.MeshLambertMaterial({side:T.DoubleSide}))
 const bud=batch.shape(new T.IcosahedronGeometry(1),new T.MeshLambertMaterial())
 // Marjal de masiega y pequeñas colonias de nenúfar amarillo.
 for(let i=1;i<shore.length+1;i++){
  const [x,z]=shore[i-1],[u,v]=shore[i%shore.length]
  if(z===-95&&v===-95)continue
  const gap=hypot(u-x,v-z)
  for(let j=0;j<gap;j+=.55){
   const X=x+(u-x)*j/gap,Z=z+(v-z)*j/gap
   if(landing(X,Z)<2||shelf(X,Z)>.65)continue
   const high=.54+.53*cos(.18*Z+.34*X)
   if(R()<.37-high*.3)continue
   for(let k=0;k<2;k++){
    const a=R()*turn,dx=X+R()*1.7-.85,dz=Z+R()*1.7-.85
    const h=(.69+high*1.35)*(.89+R()*.44)
    const color=R()<.31?0x9ca768:0xfff3d9
    for(let n=0;n<2;n++)reed(dx,h*.42-.06,dz,1.56,h,1,color,a+n*1.57)
   }
   if(R()>.038)continue
   for(let n=0;n<11;n++){
    const size=.08+R()*.18,dx=X+R()*6-3,dz=Z+R()*6-3
    if(depth(dx,dz)<.55)continue
    pad(dx,.014+R()*.014,dz,size,size,1,R()<.4?0x79903a:0x477648,R()*turn,-Math.PI/2)
    if(R()<.32)bud(dx,.072,dz,.056,.06,.056,0xffd350)
   }
  }
 }
 const shade=[],trees=[]
 for(let i=0;i<(detailed?7200:4300);i++){
  const x=R()*480-240,z=R()*440-220,d=depth(x,z),road=trail(x,z)
  if(d>-.8||road<3.6||landing(x,z)<2||shelf(x,z)>.5&&d>-17)continue
  const y=elevation(x,z,d,road),h=.23+R()**2*.99
  const tree=i%3===0&&d<-3&&R()<.57+.26*cos(z*.031+x*.109)
  if(tree){
   const r=1.9+R()**2*3.6
   trees.push([x,y-.45,z,r,R()<.56?0:3,d>-22])
   shade.push([x,z,r])
  }else if(d>-89){
   grass(x,y+h*.19,z,.7+h*1.24,h,1,R()<.53?0xa9b859:0xfee8bb,R()*turn)
  }
 }
 for(const [x,z,r] of [[-49,-100,4.9],[-52,-96,3.8],[-15,-104,4.4],[-14,-95,3.4],[-27,36,3.6],[36,109,4],
  [42,-5,4.8],[43.5,-8,3.9],[45,-4,4.2],[61,37,3.3],[65,39,4.1]]){
  trees.push([x,elevation(x,z,depth(x,z),trail(x,z))-.3,z,r,0,true])
  shade.push([x,z,r])
 }
 // Sombras de contacto de las copas, también en gráficos económicos.
 const pos=land.getAttribute('position'),colors=land.getAttribute('color')
 const density=new Map()
 for(const [x,z,r] of shade){
  const key=Math.floor((x+1.6)/10)*100+Math.floor((z-2)/10)
  if(!density.has(key))density.set(key,[])
  density.get(key).push([x+1.6,z-2,r*1.5])
 }
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),k=Math.floor(x/10)*100+Math.floor(z/10)
  let dark=0
  for(const off of [-101,-100,-99,-1,0,1,99,100,101]){
   const group=density.get(k+off)
   if(!group)continue
   for(const [tx,tz,r] of group)dark=max(dark,1-((tx-x)**2+(tz-z)**2)/(r*r))
  }
  const shade=1-.5*dark
  colors.setXYZ(i,colors.getX(i)*shade,colors.getY(i)*shade,colors.getZ(i)*shade)
 }
 const grove=new T.Group()
 parent.add(grove)
 ruralGrove(grove,trees,98537)
 for(const m of grove.children){
  m.userData.reflect=true
  m.userData.sharedMaterial=true
  m.castShadow=false
 }
}

function landingStage(parent,batch,R,localTextures){
 const wood=new T.MeshLambertMaterial({map:materials.wood.map})
 const pine=batch.shape(new T.BoxGeometry(),wood,true,true)
 const post=batch.shape(new T.CylinderGeometry(.5,.53,1,9),wood,true,true)
 const bolt=batch.shape(new T.CylinderGeometry(.5,.5,1,6),new T.MeshLambertMaterial({color:0x594731}))
 const oak=0xf6d8a6
 for(const x of jetties){
  for(const side of [-1,1]){
   pine(x+.23*side,.039,-94.5,.1,.11,2.58,oak)
   post(x+.276*side,.19,-93.45,.115,.96,.115,oak)
   bolt(x+.276*side,.65,-93.45,.127,.084,.127,0xffffff)
  }
  for(let i=0;i<11;i++){
   const z=-95.65+.225*i
   pine(x,.126,z,.78,.077,.212,R()<.4?0xf8e4ba:0xfff1de)
   for(const side of [-1,1])bolt(x+.23*side,.164,z,.022,.01,.022,0xffffff)
  }
 }
 for(const x of [-47.25,-16.75]){
  for(let z=-111;z<-95;z+=2.5)post(x,.51,z,.144,1.12,.144,oak)
  for(const h of [.48,.91])pine(x,h,-103.5,.09,.11,15,oak)
 }
 for(const x of [-46,-43,-40,-37,-27,-24,-21,-18])post(x,.32,-111.15,.22,.71,.22,oak)

 const map=texture(canvas(1024,348,(g,w,h)=>{
  g.fillStyle='#153e39';g.fillRect(0,0,w,h)
  g.strokeStyle='#e7e2bb';g.lineWidth=5;g.strokeRect(12,12,w-24,h-24)
  g.fillStyle='#e7e2bb';g.textAlign='center'
  g.font='bold 34px sans-serif';g.fillText('M O N U M E N T O   N A T U R A L',w/2,75)
  g.font='bold 87px Georgia, serif';g.fillText('Laguna del Arquillo',w/2,180)
  g.fillRect(70,219,w-140,3)
  g.font='bold 45px sans-serif';g.fillText('PLAYETA  ·  HIDROPEDALES',w/2,292)
 }),false)
 localTextures.push(map)
 for(const x of [-45,-42.8])post(x,1.02,-95.12,.19,2.28,.19,oak)
 pine(-43.9,1.57,-95.12,3,1.04,.22,0xc79867)
 pine(-43.9,2.125,-95.12,3.2,.116,.43,oak)
 for(const side of [-1,1]){
  const sign=mesh(parent,new T.PlaneGeometry(2.94,.985),new T.MeshLambertMaterial({map}))
  sign.position.set(-43.9,1.57,-95.12+side*.117)
  sign.rotation.y=side<0?Math.PI:0
 }
 const buoy=new T.Group()
 buoy.position.set(-20.2,1.13,-95.19)
 parent.add(buoy)
 post(-20.2,.89,-95.1,.175,1.85,.175,oak)
 const red=new T.MeshLambertMaterial({color:0xea4719}),white=new T.MeshLambertMaterial({color:0xfff7dc})
 mesh(buoy,new T.TorusGeometry(.354,.082,9,36),red)
 for(let i=0;i<4;i++){
  const band=mesh(buoy,new T.TorusGeometry(.354,.0835,10,7,.38),white)
  band.rotation.z=i*Math.PI*.5-.19
 }
}
export function createArquillo(scene){
 const R=prng(10971),parent=new T.Group()
 parent.position.set(lakeCenter.x,0,lakeCenter.z)
 parent.name='Laguna del Arquillo'
 const localTextures=[]
 const batch=batches(parent)
 const {land,water}=terrain(parent,R)
 cliffs(batch,R)
 drownedOak(batch)
 vegetation(parent,land,batch,R,localTextures)
 landingStage(parent,batch,R,localTextures)
 batch.finish()
 const lake=lakeWater(scene,parent,water)
 parent.add(lake.mesh)
 scene.add(parent)
 return {
  update:lake.update,
  dispose(){
   parent.removeFromParent()
   lake.dispose()
   const mats=new Set()
   parent.traverse(node=>{
    if(!node.isMesh)return
    node.geometry.dispose()
    if(node.isInstancedMesh)node.dispose()
    if(!node.userData.sharedMaterial)mats.add(node.material)
   })
   for(const mat of mats)mat.dispose()
   for(const map of localTextures)map.dispose()
  }
 }
}

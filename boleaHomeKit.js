import * as T from 'three'
import {cabinMaterial} from './cabinModel.js'
import {storey} from './boleaHomeRoof.js'

// Caliza de hiladas desiguales. Se genera una vez, también en el visor
// sin cargar el terreno, los lienzos ni las texturas del resto del pueblo.
function limestone(){
 const size=256,data=new Uint8Array(size*size*4)
 const hash=(i,j)=>(Math.imul(i*743+j*4391,2654435761)>>>0)/4294967296
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const noise=hash(x,y)-.5
  const b=y+1.6*Math.sin(x*Math.PI/64)+.7*Math.sin(x*Math.PI/16)+noise
  const row=Math.floor(b/32),v=b-32*row,j=row&7
  const count=4+(j%3),width=size/count
  const a=x+hash(0,j)*size+1.2*Math.sin(v*.41)+noise
  const i=Math.floor(a/width),u=a-width*i
  const start=n=>width*(hash((n+count)%count,j)-.5)*.51
  const lo=start(i),hi=width+start(i+1)
  const k=u<lo?i-1:u>hi?i+1:i
  const dx=Math.min(Math.abs(u-lo),Math.abs(u-hi)),dy=Math.min(v,32-v)
  const gap=Math.min(dx,dy,(dx+dy)*.76-1.6)
  const index=(y*size+x)*4,t=hash((k+count)%count,j+13)
  const shade=(gap<.98?113:gap<2.5?(v>14?245:148):178+t*61)+noise*24
  data[index]=Math.min(255,shade+9)
  data[index+1]=shade
  data[index+2]=shade-18*t
  data[index+3]=255
 }
 const map=new T.DataTexture(data,size,size)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=true
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.anisotropy=4
 map.needsUpdate=true
 return map
}

const plain=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
let stone
function finish(key){
 if(key==='stone')return stone??=new T.MeshLambertMaterial({vertexColors:true,map:limestone(),side:T.DoubleSide})
 if(key==='wood')return cabinMaterial()
 return plain
}

// Los paños, las vigas y la carpintería se escriben directamente en lotes
// indexados. Sólo el detalle menudo se oculta al alejarse de la parcela.
export function homeKit(slope){
 const batches=new Map(),tint=new T.Color()
 function face(pts,color,key='frame',uv){
  if(!batches.has(key))batches.set(key,{positions:[],colors:[],uvs:[],indexes:[]})
  const {positions,colors,uvs,indexes}=batches.get(key),i=positions.length/3
  tint.set(color)
  for(const [x,y,z] of pts){
   positions.push(x,y,z)
   colors.push(tint.r,tint.g,tint.b)
  }
  if(uv)uvs.push(...uv)
  indexes.push(i,i+1,i+2)
  if(pts.length===4)indexes.push(i,i+2,i+3)
 }
 function frame(x=0,z=0,turn=0,base=0){
  const c=[1,0,-1,0][turn],s=[0,1,0,-1][turn]
  function pt(u,v,d){
   const a=x+c*u+s*d,b=z+c*d-s*u,y=base+v
   return [a,y+(y<storey?slope(a,b)*Math.min(1,1-y/storey):0),b]
  }
  function panel(x,y,z,w,h,color,key='frame'){
   const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2
   const uv=key==='stone'?[a,l,b,l,b,t,a,t].map(v=>v/2.63):undefined
   face([pt(a,l,z),pt(b,l,z),pt(b,t,z),pt(a,t,z)],color,key,uv)
  }
  function box(x,y,z,w,h,d,color,angle=0,key='frame'){
   const a=Math.cos(angle),b=Math.sin(angle)
   const corner=(u,v,q)=>pt(x+(a*u*w-b*v*h)/2,y+(b*u*w+a*v*h)/2,z+q*d/2)
   const A=corner(-1,-1,1),B=corner(1,-1,1),C=corner(1,1,1),D=corner(-1,1,1)
   const E=corner(-1,-1,-1),F=corner(1,-1,-1),G=corner(1,1,-1),H=corner(-1,1,-1)
   for(const side of [[A,B,C,D],[F,E,H,G],[E,A,D,H],[B,F,G,C],[D,C,G,H],[E,F,B,A]])face(side,color,key)
  }
  function beam(x,y,X,Y,z,h,d,color,key){
   box((x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),h,d,color,Math.atan2(Y-y,X-x),key)
  }
  function disk(x,y,z,r,color,n=16){
   const rim=i=>pt(x+r*Math.cos(i*Math.PI*2/n),y+r*Math.sin(i*Math.PI*2/n),z)
   const center=pt(x,y,z)
   for(let i=0;i<n;i++)face([center,rim(i),rim(i+1)],color,'detail')
  }
  return {pt,box,panel,beam,disk,face}
 }
 function build(root){
  const owned=[]
  for(const [key,{positions,colors,uvs,indexes}] of batches){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   if(uvs.length)g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
   g.setIndex(indexes)
   g.computeVertexNormals()
   const mesh=new T.Mesh(g,finish(key))
   mesh.name=key
   mesh.castShadow=key!=='detail'
   mesh.receiveShadow=true
   root.add(mesh)
   owned.push(g)
  }
  batches.clear()
  // El mobiliario y los materiales son comunes a las veinte viviendas.
  root.userData.dispose=()=>{
   root.removeFromParent()
   for(const g of owned)g.dispose()
  }
 }
 return {frame,build}
}

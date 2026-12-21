import * as T from 'three'
import {meshes} from './geometry.js'
import {mapTrees,ground} from './world.js'

// Puddles need silhouettes and colour, not a second copy of the full scene
// with animated actors, shadow receivers and high resolution PBR materials.
export function townReflection(sky){
 const scene=new T.Scene(),tiles=new Map()
 scene.name='mirror'
 scene.background=sky
 scene.fog=new T.Fog(sky,39,85)
 const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 function tile(x,z){
  const key=Math.floor(x/48)+':'+Math.floor(z/48)
  let data=tiles.get(key)
  if(!data){data={xyz:[],rgb:[]};tiles.set(key,data)}
  return data
 }
 for(const mesh of meshes){
  const {detail,k,center}=mesh.userData
  if(detail===1||detail===2||detail===3)continue
  const {attributes,index}=mesh.geometry
  const p=attributes.position.array,col=attributes.color.array,idx=index.array
  const {xyz,rgb}=tile(center.x,center.z)
  const tint=k==='tile'?.68:k==='wood'||k==='stone'?.52:.94
  for(let n=0;n<idx.length;n+=3){
   const a=3*idx[n],b=3*idx[n+1],c=3*idx[n+2]
   const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
   const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2]
   const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u
   const area=nx*nx+ny*ny+nz*nz
   // The squared cross product is four times the squared triangle area.
   if(area<.16)continue
   const shade=255*tint*(.48+(.34*Math.abs(ny)+.15*Math.abs(nz))/Math.sqrt(area))
   for(let j=n;j<n+3;j++){
    const i=idx[j]*3
    xyz.push(p[i],p[i+1],p[i+2])
    rgb.push(Math.min(255,shade*col[i]),Math.min(255,shade*col[i+1]),Math.min(255,shade*col[i+2]))
   }
  }
 }
 // Crossed silhouettes keep the trees anchored to the same street positions.
 for(const [x,z,r] of mapTrees){
  const {xyz,rgb}=tile(x,z)
  const y=ground(x,z),h=y+2+r*.8
  for(const [dx,dz] of [[1,0],[0,1]]){
   xyz.push(x-.14*dx,y,z-.14*dz,x+.14*dx,y,z+.14*dz,x,h,z)
   rgb.push(19,12,8,19,12,8,12,9,6)
   for(const tip of [h-r,h+r]){
    xyz.push(x-r*dx,h,z-r*dz,x+r*dx,h,z+r*dz,x,tip,z)
    rgb.push(12,21,6,12,21,6,20,29,8)
   }
  }
 }
 for(const {xyz,rgb} of tiles.values()){
  if(!xyz.length)continue
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Uint8BufferAttribute(rgb,3,true))
  g.computeBoundingSphere()
  const mesh=new T.Mesh(g,material)
  mesh.matrixAutoUpdate=false
  scene.add(mesh)
 }
 return (x,z,direct)=>{
  scene.fog.color.copy(sky)
  material.color.setScalar(.51+.57*direct)
  for(const mesh of scene.children){
   const {center,radius}=mesh.geometry.boundingSphere
   mesh.visible=(x-center.x)**2+(z-center.z)**2<(85+radius)**2
  }
  return scene
 }
}

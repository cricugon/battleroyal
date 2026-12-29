import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {meshes,solids,materials} from './geometry.js'
import {meshHeight,solid} from './world.js'
import {yardMachinePosts,yardMachines} from './shared/julesYard.js'
import {tractorModel} from './julesMachinery.js'
import {implement} from './julesTools.js'

// Dos lotes fijos de una sola pasada cada uno, sin esqueletos ni lógica
// de tráfico. Conservan exactamente la silueta de los modelos en marcha.
export function julesWorkshop(scene){
 for(const [x,z,r] of yardMachinePosts)solid(x,z,r)
 const rows=[[],[]]
 for(const {x,z,type,yaw} of yardMachines){
  const node=type==='green'?tractorModel(0x397b39,0xe6b525):
   type==='blue'?tractorModel(0x295a91,0xdfd5c1):implement(type)
  node.userData.pose?.(0)
  node.position.set(x,meshHeight(x,z)+.008,z)
  node.rotation.y=yaw
  node.updateMatrixWorld(true)
  node.traverse(o=>{
   if(o.isMesh)rows[Number(z<-870)].push(o.geometry.clone().applyMatrix4(o.matrixWorld))
  })
 }
 for(const row of rows){
  const geometry=mergeGeometries(row)
  // Los modelos móviles traen triángulos consecutivos. La lluvia y los
  // reflejos recorren por índice todas las mallas fijas del pueblo.
  if(!geometry.index)geometry.setIndex(Array.from({length:geometry.attributes.position.count},(_,i)=>i))
  geometry.computeBoundingSphere()
  const mesh=new T.Mesh(geometry,materials.std)
  const {center,radius}=geometry.boundingSphere
  const tris=geometry.index.count/3
  mesh.name='Cubillico · maquinaria agrícola'
  mesh.castShadow=mesh.receiveShadow=true
  mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false
  Object.assign(mesh.userData,{center,radius,range:137,detail:4,k:'std',tris})
  meshes.push(mesh);solids.push(mesh);scene.add(mesh)
 }
}

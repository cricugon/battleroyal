import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Cada conjunto móvil de la máquina usa una única malla con colores por vértice.
export function machineParts(){
 const batch=[],up=new T.Vector3(0,1,0)
 function part(g,color,x,y,z){
  if(g.index)g=g.toNonIndexed()
  g.translate(x,y,z)
  const c=new T.Color(color),n=g.attributes.position.count,colors=new Float32Array(3*n)
  for(let i=0;i<n;i++)c.toArray(colors,3*i)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  batch.push(g)
 }
 function box(col,x,y,z,w,h,d,r=0,tilt=0){
  const g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
  part(g.rotateX(tilt),col,x,y,z)
 }
 function rod(col,x,y,z,u,v,w,r,segments=8){
  const axis=new T.Vector3(u-x,v-y,w-z)
  const g=new T.CylinderGeometry(r,r,axis.length(),segments)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis.normalize()))
  part(g,col,(x+u)/2,(y+v)/2,(z+w)/2)
 }
 function join(){return mergeGeometries(batch.splice(0))}
 return {part,box,rod,join}
}

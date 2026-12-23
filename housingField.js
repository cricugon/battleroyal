import {Vector3} from 'three'
import {ground} from './world.js'
import {beacon} from './mowingField.js'
import {START,START_RADIUS,ROOF_RADIUS} from './shared/housing.js'

export function createHousingField(scene){
 const marker=beacon()
 scene.add(marker.group,marker.diamond)
 // El patio sube hacia Cubillico. Ajustar el aro a la pendiente para
 // que no quede enterrada media circunferencia. La azotea es horizontal.
 const {x,z}=START
 const up=new Vector3(0,1,0)
 const normal=new Vector3(ground(x-1,z)-ground(x+1,z),2,ground(x,z-1)-ground(x,z+1)).normalize()
 function hide(){marker.group.visible=marker.diamond.visible=false}
 function paint(point,kind,now){
  if(!point)return hide()
  const roof=kind==='roof'
  marker.group.visible=marker.diamond.visible=true
  marker.update(point,roof||kind==='return'?'load':kind,now,roof?ROOF_RADIUS:START_RADIUS)
  marker.group.quaternion.setFromUnitVectors(up,roof?up:normal)
 }
 hide()
 return {paint,hide}
}

import * as T from 'three'
import {strawStack} from './strawModel.js'
import {beacon} from './mowingField.js'
import {LOAD,LOAD_RADIUS,DROP_RADIUS,START_RADIUS} from './shared/forage.js'

export function createForageField(scene){
 const marker=beacon(),stage=new T.Group()
 stage.add(marker.group,marker.diamond)
 scene.add(stage)
 let straw
 function paint(point,kind,now,showStraw,inside=false){
  stage.visible=!!point||showStraw
  marker.group.visible=!!point
  marker.diamond.visible=!!point&&!inside
  const radius=kind==='load'?LOAD_RADIUS:kind==='dump'?DROP_RADIUS:kind==='mini'?1.72:START_RADIUS
  if(point)marker.update(point,kind,now,radius)
  if(showStraw&&!straw){
   straw=strawStack()
   // A un lado del círculo, fuera de los avisos al llegar de la N-322.
   straw.position.set(LOAD.x+1.77,LOAD.y,LOAD.z-5)
   straw.rotation.y=.78
   stage.add(straw)
  }
  if(straw)straw.visible=showStraw
 }
 return {paint,hide(){stage.visible=false}}
}

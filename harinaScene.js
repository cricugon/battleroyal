import {makeCast} from './fiestaScene.js'
import {pulse} from './fiestaMotion.js'
import {churchPoint} from './shared/church.js'
import {PARK,START} from './shared/harina.js'
import {ALCARAZ,POVEDILLA} from './shared/povedilla.js'
import {sceneLines} from './shared/harinaStory.js'
import {altar,cooking} from './harinaChurch.js'
import {checkpoint,loading,showCar,unload} from './harinaTraffic.js'

const sacristy={...churchPoint(17.82,-10.841),yaw:START.yaw}

export function createHarinaScene(scene,driverModel){
 let cast,location
 function hide(){
  cast?.dispose()
  cast=location=null
 }
 function use(base){
  if(location!==base){
   hide()
   location=base
   cast=makeCast(scene,base,driverModel)
   cast.root.name='Harina · '+(base===POVEDILLA?'Povedilla':base===ALCARAZ?'Alcaraz':'Robledo')
  }
  return cast
 }
 function paint(m,p,car,now){
  if(m?.phase==='return'&&Math.hypot(p.x-ALCARAZ.x,p.z-ALCARAZ.z)<175){
   checkpoint(use(ALCARAZ),ALCARAZ,'approach',(now-m.since)/1000,()=>0,driverModel)
  }else hide()
 }
 function update(m,t,row){
  const cue=Array.isArray(row)?row:sceneLines(m)?.find(([a,b])=>t>=a&&t<b)
  const say=who=>cue?.[2]===who?pulse(t-cue[0],0,.22,cue[3].length/10,cue[3].length/10+.55):0
  if(m.phase==='intro'){
   if(t>=35.62&&t<39.17)return showCar(use(PARK),PARK,t)
   return altar(use(START),START,t,say)
  }
  if(m.phase==='load')return loading(use(POVEDILLA),POVEDILLA,t,say)
  if(m.phase==='finish'){
   if(t<12)return unload(use(PARK),PARK,t,say)
   if(t<29)return cooking(use(sacristy),sacristy,t,say)
   return altar(use(START),START,t,say,true)
  }
  if(['stop','choice','cortijo','inspect'].includes(m.phase)){
   return checkpoint(use(ALCARAZ),ALCARAZ,m.phase,t,say,driverModel)
  }
  hide()
 }
 return {update,paint,hide}
}

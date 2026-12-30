import {coopTask,inCoop} from './coop.js'

export const stationNames=['Echar pienso','Renovar el agua','Recoger huevos']
export function coopAt(buildings,p){
 return buildings?.find(b=>b.kind==='coop'&&inCoop(b,p))
}
export function stationAt(b,p){
 if(!inCoop(b,p))return -1
 return stationNames.findIndex((_,index)=>{
  const at=coopTask(b,index)
  return Math.hypot(p.x-at.x,p.z-at.z)<=1.12
 })
}

import {roomSizes} from './taxidermy.js'

// Placeta de Mayor 8. El frente de cada puesto apunta hacia +Z local.
// La posición del vendedor sirve de origen para la mesa, el toldo y la cámara.
export const vendorPoint={x:17.32,z:-937.25,yaw:-.32}
export const marketStalls=[
 {kind:'fruit',x:13.8,z:-935.86,yaw:.22,width:2.5},
 {kind:'furniture',...vendorPoint,width:3},
 {kind:'flowers',x:22.84,z:-934.39,yaw:-.74,width:2.8}
]
export function marketPoint({x,z,yaw},u,v){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 return {x:x+u*c+v*s,z:z-u*s+v*c,yaw}
}
export const furniturePoint=marketPoint(vendorPoint,0,2.4)
export const counter={z:.88,height:.84,depth:.79}

// No se atiende desde la calle, detrás del toldo o en el puesto vecino.
export function nearFurnitureStall(p){
 if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||p.dead||p.vehicle||p.deck!=null||p.jump||p.vy||p.vault||p.crossing)return false
 const x=p.x-vendorPoint.x,z=p.z-vendorPoint.z
 const c=Math.cos(vendorPoint.yaw),s=Math.sin(vendorPoint.yaw)
 return x*s+z*c>=counter.z+counter.depth/2+.24&&Math.abs(x*c-z*s)<=1.24&&x*x+z*z<=3.35**2
}

export const furnitureDisplay=[
 {kind:'shelf',x:19.57,z:-937.75,yaw:-.04},
 {kind:'showcase',x:21.53,z:-937.22,yaw:-.47},
 {kind:'table',x:19.22,z:-935.31,yaw:-.32}
].map(p=>({...p,...roomSizes[p.kind]}))

export const awning={back:-.39,front:1.55,edge:2.29,rise:.42}
export const counters=marketStalls.map(p=>({...marketPoint(p,0,counter.z),
 width:p.width-.18,height:counter.height,depth:counter.depth}))
export const uprights=[-.17,1.14]
export const poles=marketStalls.flatMap(p=>[-1,1].flatMap(s=>
 uprights.map(z=>marketPoint(p,s*(p.width/2-.07),z))))

export function marketFootprint(p){
 const w=p.width/2,d=p.depth/2
 return [[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>{
  const {x,z}=marketPoint(p,u,v)
  return [x,z]
 })
}

import {groves} from './vega.js'

// Identificadores estables por chopera, fila y columna desde la orilla.
export const poplars=groves.flatMap(g=>g.trees)
export const REGROW=24*60*60*1000
export const CHOP_MS=1200,HIT_MS=600
export const felled=(state,now)=>state?.hits>=5&&now-state.at<REGROW

// El frente de la cámara es -Z. Cerca de la corteza el tronco ocupa
// más pantalla y conviene permitir un pequeño margen extra al apuntar.
export function nearPoplar(p,trees,now){
 if(p.vehicle||p.team||p.dead||p.bot||Math.abs(p.y)>.6||
  !Number.isFinite(p.x)||!Number.isFinite(p.z)||!Number.isFinite(p.yaw))return
 const fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw)
 for(const {x,z,width,depth,trees:rows} of groves){
  if(p.z<z||p.z>z+depth||p.x<x||p.x>x+width)continue
  for(const tree of rows){
   const dx=tree.x-p.x,dz=tree.z-p.z,d2=dx*dx+dz*dz
   if(d2>1.7**2||d2<.2**2)continue
   const d=Math.sqrt(d2)
   if(dx*fx+dz*fz<d*(d<1?.69:.81))continue
   if(!felled(trees?.[tree.id],now))return tree
  }
 }
}

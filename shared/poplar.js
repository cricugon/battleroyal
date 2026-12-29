import {groves} from './vega.js'

// Identificadores estables por chopera, fila y columna desde la orilla.
export const poplars=groves.flatMap(g=>g.trees)
export const REGROW=24*60*60*1000
export const CHOP_MS=1200,HIT_MS=600
export const SAW_MS=2550,SAW_HIT_MS=1900
export const HITS_PER_TREE=10
// El reloj de crecimiento empieza con la caída. Un tajo parcial puede
// conservarse indefinidamente, aunque solo quede una unidad de leña.
export function treeHits(state,now){
 const hits=state?.hits??0
 return hits>=HITS_PER_TREE&&now-state.at>=REGROW?0:hits
}
export const felled=(state,now)=>treeHits(state,now)>=HITS_PER_TREE
const regrowth=['stump','sprout','young','growing']
export function poplarStage(state,now){
 if(!felled(state,now))return 'mature'
 const age=Math.max(0,now-(state.at??now))
 return regrowth[Math.floor(age*regrowth.length/REGROW)]
}

// Las dos copias de la lección ocultan solo esos troncos al alumno.
// Los eventos de otros jugadores siguen actualizando la chopera pública.
export function visiblePoplars(trees,run){
 return run?.practice?Object.assign(Object.create(trees??null),run.practice):trees
}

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

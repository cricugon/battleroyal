import {cubilloEntry,atCubilloExit} from './cubillo.js'
import {inNava,navaEntry,navaEnd} from './nava.js'
import {inVega,vegaEntry,vegaEnd,plots} from './vega.js'

// El camino 0 sigue por la derecha en la primera bifurcación de Huertas.
// El aviso se alcanza antes de la barrera de Todos contra todos.
export const vegaTurn={x:188.68,z:-1182.73,yaw:-.61}
export const townReturn={x:184.8,z:-1177.4,yaw:2.52}
const near=(p,q,r)=>Math.hypot(p.x-q.x,p.z-q.z)<=r
export const atTurn=p=>near(p,vegaTurn,5.6)
export const farEnd={x:vegaEntry.x,z:vegaEnd+4,yaw:Math.PI}
export const atFarEnd=p=>near(p,farEnd,6)
export const atEntry=p=>near(p,vegaEntry,6)
export const atNava=p=>near(p,navaEntry,7)
export const atNavaEnd=p=>near(p,navaEnd,7)
// El acceso del camino sigue disponible. El menú permite volver desde
// cualquier punto de la Nava libre, sin abandonar una labor en curso.
const canTravel=p=>!p.team&&!p.dead&&!p.jump&&!p.vault&&!p.smoke&&!p.cinematic&&p.deck==null
export function navaReturn(p){
 return !!p&&inNava(p.x,p.z)&&(p.navaUnlocked||atNava(p))&&canTravel(p)&&!p.copilot&&
  !p.navaRun&&!p.pigRun&&!p.mission&&!p.farmWork&&!p.farmPass
}
export const gateHere=p=>inVega(p.x,p.z)&&plots.find(plot=>near(p,plot.gate,4.2))
export function travelPoint(p,to,owned){
 if(!canTravel(p))return
 if(to==='vega'&&(atTurn(p)||p.navaUnlocked&&atNavaEnd(p)))return vegaEntry
 if(to==='nava'&&atTurn(p)&&(p.navaUnlocked||p.navaRun?.phase==='travel'))return navaEntry
 if(to==='navaEnd'&&atEntry(p)&&p.navaUnlocked)return {...navaEnd,yaw:navaEnd.yaw+Math.PI}
 if(to==='town'&&navaReturn(p))return townReturn
 if(to==='cubillo'&&atFarEnd(p))return cubilloEntry
 if(to==='vegaEnd'&&atCubilloExit(p))return farEnd
 const entrance=atEntry(p)
 if(to==='town'&&(entrance||owned.includes(gateHere(p)?.id)))return townReturn
 if(!entrance||!owned.includes(to))return
 const plot=plots.find(t=>t.id===to)
 if(plot)return p.vehicle?{x:vegaEntry.x,z:plot.gate.z,yaw:0}:{...plot.gate,yaw:Math.PI/2}
}

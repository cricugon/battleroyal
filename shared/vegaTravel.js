import {inVega,vegaEntry,plots} from './vega.js'

// El camino 0 sigue por la derecha en la primera bifurcación de Huertas.
// El aviso se alcanza antes de la barrera de Todos contra todos.
export const vegaTurn={x:188.68,z:-1182.73,yaw:-.61}
export const townReturn={x:184.8,z:-1177.4,yaw:2.52}
const near=(p,q,r)=>Math.hypot(p.x-q.x,p.z-q.z)<=r
export const atTurn=p=>near(p,vegaTurn,5.6)
export const atEntry=p=>near(p,vegaEntry,6)
export const gateHere=p=>inVega(p.x,p.z)&&plots.find(plot=>near(p,plot.gate,4.2))
export function travelPoint(p,to,owned){
 if(p.team||p.vehicle||p.dead||p.jump||p.vault||p.smoke||p.cinematic||p.deck!=null)return
 if(to==='vega'&&atTurn(p))return vegaEntry
 const entrance=atEntry(p)
 if(to==='town'&&(entrance||owned.includes(gateHere(p)?.id)))return townReturn
 if(!entrance||!owned.includes(to))return
 const plot=plots.find(t=>t.id===to)
 if(plot)return {...plot.gate,yaw:Math.PI/2}
}

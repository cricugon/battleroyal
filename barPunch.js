import {MathUtils} from 'three'
import {impactMs,knockMs} from './shared/boardKnocks.js'

// Coordenadas de la muñeca en metros desde la silla. El canto del puño
// toca el tapete a los 300 ms, entre la mano del jugador y la cadena.
export function boardPunch(p,seat){
 const start=p.board?.knocks?.hands[seat]
 if(start==null)return
 const t=p.boardNow-start
 if(t<0||t>=knockMs)return
 const step=(a,b)=>MathUtils.smoothstep(t,a,b)
 const pull=step(0,188)-step(188,impactMs)
 const reach=step(100,impactMs)-step(430,knockMs)
 const bounce=step(impactMs,363)-step(363,458)
 return {reach,pull,x:.258-.07*reach-.046*pull,
  y:.789+.027*(step(0,80)-step(605,710))+.322*pull+.049*bounce,z:.328+.161*reach+.028*pull,
  show:step(0,116)-step(490,knockMs)}
}

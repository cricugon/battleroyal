import {churchGarden,churchLocal,nearChurch} from '../churchGround.js'
import {ground} from '../world.js'
import {shaft,spindle,spiralHeight,stairFaces,top} from './spiral.js'
import {belfryPanels} from './belfryPanels.js'
export {churchLocal,nearChurch}

// U sigue la fachada hacia el altar. V es negativo dentro de la nave.
const {point}=churchGarden
export const churchBase=ground(...point(0,0))+.235
export const choirY=churchBase+3.12
export const belfryY=churchBase+top
export const churchLevel=y=>y>=choirY&&y<=belfryY
export function churchPoint(u,v,h=0){
 const [x,z]=point(u,v)
 return {x,y:churchBase+h,z}
}
// Cota mínima de cubierta, también mientras se genera la malla de lluvia.
export function churchCover(x,z){
 if(!nearChurch(x,z))return
 const {u,v}=churchLocal(x,z)
 if(u<0){
  if(u>=-3.754&&v<=-2.188&&v>=-5.322)return churchBase+13.16
 }else if(u<=23.578&&v<=0&&v>=-13.266){
  return churchBase+(v>=-8.536?5.935:3.788)
 }
}
export function insideChurch(p){
 const top=churchCover(p.x,p.z)
 return top!=null&&(p.y==null||p.y<top)
}
export const pewRows=[7,8.15,9.3,10.45,11.6,12.75,13.9,15.05,16.2]
export const pewSides=[[-3.20,-.35],[-8.18,-5.336]]
export const stairDepth=2.24/9,stairRise=1.56/9
const pillars=[-2.86,-5.68]
// Perfil del intradós en el eje horizontal del coro. El dibujo y el
// trazado de los disparos comparten los mismos segmentos.
export const choirArches=[[.155,2.86],[2.86,5.68],[5.68,8.381]].map(([a,b])=>
 Array.from({length:17},(_,i)=>{
  const t=i*Math.PI/16
  return [(a+b+(a-b)*Math.cos(t))/2,2.281+.454*Math.sin(t)]
 }))
// U mínimo y máximo, V mínimo y máximo, altura superior y, si
// corresponde, altura de la plataforma en que se apoya el mueble.
export const churchFurniture=[
 [4.04,4.23,-1.34,-.16,3],[6.65,6.84,-1.34,-.16,3],
 [3.03,4.15,-8.37,-7.42,2.25],[.44,2.75,-1.72,-.26,1.30],[.38,1.25,-8,-6.27,1.19],
 [15.10,15.65,-12.94,-9.21,2.27],[17.78,22.94,-13.1,-12.47,2.05],[19.25,20.86,-11.44,-10.51,1.02],
 [20.275,21.145,-5.343,-3.193,1.48,.45],[19.92,20.28,-4.73,-3.81,.94,.45],
 [19.66,20.52,-8.124,-6.884,3.12,.45],[19.725,20.275,-6.628,-5.968,1.68,.45],
 [20.77,22.37,-2.018,-.798,1.41,.45],[22.62,23.41,-5.97,-2.57,1.77,.45],
 [22.51,23.41,-7.788,-6.208,1.51,.45],[22.51,23.41,-2.328,-.748,1.51,.45]
]
const furniture=[...churchFurniture,...pewRows.flatMap(u=>pewSides.map(([v,V])=>[u-.25,u+.25,v,V,.94]))]

function stair(u,v){
 if(u<=-2.24)return 1.56
 const i=Math.floor(-u/stairDepth)
 return stairRise*(v> -3.77?i+1:18-i)
}
export function churchY(x,z){
 if(!nearChurch(x,z))return
 const {u,v}=churchLocal(x,z)
 if(u<0){
  if(u>=-3.52&&v>=-5.12&&v<=-2.42)return churchBase+stair(u,v)
 }else if(v>0){
  if(Math.abs(u-5.44)<1.55&&v<=.73)return churchBase-(v>.41?.03:0)
 }else if(u<=23.578){
  if(v>=-8.536)return churchBase+(u>=19.04?.45:u>=18.72?.30:u>=18.4?.15:0)
  if(u>=14.9&&v>=-13.1)return churchBase
 }
}

// La escalera inferior llega al coro por el tramo de retorno. En esa
// misma planta se puede volver a la torre por la puerta contigua.
function upper(p){
 if(churchLevel(p.deck))return true
 if(!nearChurch(p.x,p.z))return false
 const {u,v}=churchLocal(p.x,p.z)
 return u<0&&u>=-2.24&&v<=-3.84&&v>=-5.12
}
export function churchDeck(p,x,z){
 if(!upper(p))return null
 const {u,v}=churchLocal(x,z)
 if(u>=0)return choirY
 if(!churchLevel(p.deck)||p.deck===choirY&&v< -3.84)return null
 return churchBase+spiralHeight(u,v,p.deck-churchBase,0)
}

export function churchPassage(p,x,z,r){
 if(!nearChurch(x,z)||p.bot||p.car||p.vehicle||p.deck!=null&&!churchLevel(p.deck))return false
 const {u,v}=churchLocal(x,z)
 if(p.deck>choirY||p.deck===choirY&&u<0&&v>=-3.84){
  return u<0&&spiralHeight(u,v,p.deck-churchBase,r)!=null
 }
 if(u<.16+r){
  if(u< -3.52+r||v< -5.12+r||v> -2.42-r)return false
  if(u<=-2.24-r)return true
  // El muro entre tramos acaba en el rellano. Cada puerta de la torre
  // solo comunica con su piso, incluso al saltar bajo el coro.
  const high=v<=-3.84-r
  if(!high&&v< -3.70+r)return false
  return u<0||high===upper(p)||p.deck===choirY
 }
 if(upper(p))return u<=3.85-r&&v<=-.16-r&&v>=-8.376+r
 if(v>-.16-r)return v<=r&&Math.abs(u-5.44)<=1.05-r
 if(u>23.41-r)return u<=23.578+r&&Math.abs(v+9.805)<=.52-r
 if(v< -8.376+r){
  if(v< -13.1+r||u<14.9+r)return false
  if(v> -8.696-r&&Math.abs(u-17.2)>.70-r)return false
 }
 for(const a of pillars)if((u-3.68)**2+(v-a)**2<(.15+r)**2)return false
 for(const [a,b,c,d] of furniture){
  const du=Math.max(a-u,0,u-b),dv=Math.max(c-v,0,v-d)
  if(du*du+dv*dv<r*r)return false
 }
 return true
}

// Altura libre local, medida desde los pies del jugador.
export function churchCeiling(p){
 if(!nearChurch(p.x,p.z))return Infinity
 const {u,v}=churchLocal(p.x,p.z)
 if(p.deck>choirY&&churchLevel(p.deck)){
  const clear=p.deck===belfryY?2.73:2.22
  if(Math.hypot(u+.82,v+3.755)<.56)return Math.min(clear,Math.max(1.829,10.345-(p.deck-churchBase)))
  return clear
 }
 if(Math.abs(v)<.5&&Math.abs(u-5.44)<1.05)return 2.34
 if(Math.abs(u-23.578)<.5&&Math.abs(v+9.805)<.52)return 2.07
 if(Math.abs(v+8.536)<.5&&Math.abs(u-17.2)<.70)return 2.25
 if(Math.abs(u)<.49&&v>=-5.12&&v<=-2.42){
  if(u>=0||p.deck===choirY)return 2.25
  return 2.25+(v< -3.77?3.12:0)-stair(u,v)
 }
 if(u>=0&&u<3.85&&v<0&&v>=-8.536)return p.deck===choirY?2.81:2.94
 return Infinity
}

// Las balas deben atravesar los mismos portales que el jugador. Las cajas
// tienen caras superiores e inferiores para los disparos desde el coro.
export function churchInteriorPanels(face){
 const pt=(u,v,h)=>{
  const [x,z]=point(u,v)
  return [x,churchBase+h,z]
 }
 function box(u,U,v,V,h,b=0){
  const corners=[[u,v],[U,v],[U,V],[u,V]]
  const top=corners.map(([a,c])=>pt(a,c,h)),base=corners.map(([a,c])=>pt(a,c,b))
  face(top);face(base)
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   face([top[i],top[j],base[j],base[i]])
  }
 }
 // Nave, sacristía y pasos de la torre. Los faldones y las demás
 // fachadas exteriores se conservan en el índice general del pueblo.
 box(0,4.39,-.16,0,5.935,-2)
 box(6.49,23.578,-.16,0,5.935,-2)
 box(4.39,6.49,-.16,0,5.935,2.34)
 box(0,16.5,-8.696,-8.376,5.935,-2)
 box(17.9,23.578,-8.696,-8.376,5.935,-2)
 box(16.5,17.9,-8.696,-8.376,5.935,2.25)
 box(23.41,23.578,-13.266,-10.325,3.788,-2)
 box(23.41,23.578,-9.285,-8.536,3.788,-2)
 box(23.41,23.578,-10.325,-9.285,3.788,2.07)
 box(14.74,14.9,-13.266,-8.536,3.788,-2)
 box(0,.16,-8.536,-5.12,5.935,-2)
 box(0,.16,-2.42,0,5.935,-2)
 belfryPanels(face,pt,box)
 box(-2.24,.16,-3.84,-3.70,3.12,-2)
 box(spindle.u,.16,-3.84,-3.70,5.48,3.12)
 box(shaft.right,0,-3.70,-2.42,3.12,2.975)
 stairFaces(points=>face(points.map(q=>pt(...q))))
 box(spindle.u-.133,spindle.u+.133,spindle.v-.133,spindle.v+.133,top+.87,3.12)
 box(shaft.left,spindle.u,shaft.back,shaft.front,top,top-.134)
 box(spindle.u-.036,spindle.u+.036,shaft.back,spindle.v,top+.846,top)
 box(-3.52,-2.24,-5.12,-2.42,1.56,-2)
 for(let i=0;i<9;i++){
  const u=-(i+1)*stairDepth,U=-i*stairDepth
  box(u,U,-3.70,-2.42,(i+1)*stairRise,-2)
  box(u,U,-5.12,-3.84,(18-i)*stairRise,-2)
 }
 box(0,3.85,-8.536,0,3.12,2.94)
 box(3.77,3.85,-8.536,0,4.05,3.12)
 for(const v of pillars)box(3.53,3.83,v-.15,v+.15,2.94)
 for(const arch of choirArches)for(let i=1;i<arch.length;i++){
  const [v,h]=arch[i-1],[V,H]=arch[i]
  for(const u of [3.53,3.83])face([pt(u,-v,h),pt(u,-V,H),pt(u,-V,2.94),pt(u,-v,2.94)])
  face([pt(3.53,-v,h),pt(3.53,-V,H),pt(3.83,-V,H),pt(3.83,-v,h)])
 }
 for(let i=0;i<3;i++)box(18.4+i*.32,23.578,-8.536,0,(i+1)*.15)
 for(const f of furniture)box(...f)
}

import {doorPosition} from './superM.js'

// Mayor, 9. Origen en el centro de la puerta bajo la banderola.
// Visto desde la calle, X apunta a la derecha y el fondo queda en Z negativa.
export const estancoPlot=316,estancoOffset=3.73,estancoFloor=41.767
export const entranceHalf=.826,entranceTop=2.40,ceiling=2.65
const ax=109.31,az=-808.19,bx=112.5,bz=-796.39
const length=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/length,dz=(bz-az)/length
const x0=(ax+bx)/2+estancoOffset*dx,z0=(az+bz)/2+estancoOffset*dz
export const estancoYaw=Math.atan2(-dz,dx)
export function estancoPoint(x,z){
 return {x:x0+x*dx-z*dz,y:estancoFloor,z:z0+x*dz+z*dx,yaw:estancoYaw}
}
export function estancoLocal(p){
 const x=p.x-x0,z=p.z-z0
 return {x:x*dx+z*dz,z:z*dx-x*dz}
}
const arrival=estancoPoint(0,3.8)
export const estancoDestination=[arrival.x,arrival.z,'Estanco · Mayor 9',estancoYaw,'food']
export const nearEstanco=(x,z)=>Math.abs(x-x0)<9&&Math.abs(z-z0)<9
const within=(x,z)=>x>=-2.70&&x<=2.26&&z>=-3.78&&z<=0
export function insideEstanco(p){
 if(!p||!nearEstanco(p.x,p.z)||p.team||p.vehicle||p.deck!=null||p.y!=null&&(p.y<estancoFloor-.45||p.y>estancoFloor+ceiling))return false
 const {x,z}=estancoLocal(p)
 return within(x,z)
}
export function atEstancoCounter(p){
 if(!insideEstanco(p)||p.dead||p.jump||p.vault)return false
 const {x,z}=estancoLocal(p)
 return x>=-.84&&x<=.78&&z>=-2.64&&z<=-.86
}
function sensor(p){
 if(!p||p.dead||p.connected===false||p.bot||p.car||p.team||p.vehicle||p.deck!=null||!nearEstanco(p.x,p.z))return false
 const {x,z}=estancoLocal(p)
 return Math.abs(x)<1.50&&Math.abs(z)<2.78
}
export function estancoDoor(state,dt,player,others,duel){
 return doorPosition(state,dt,player,others,duel,sensor)
}

// El mostrador cierra en L y se remata con un tabique junto al cuarto privado.
// No liberar la parcela completa: ni el patio ni el almacén tienen acceso.
export const fixtures=[
 [.78,2.26,-3.78,-.13],[-.98,.78,-3.78,-2.64],
 [-2.7,-2.28,-1.62,-.13],[-2.7,-2.11,-3.68,-1.62],[-2.28,-.85,-.54,-.13]
]
export function estancoPassage(p,x,z,r){
 if(!nearEstanco(x,z)||p.team||p.bot||p.vehicle||p.car||p.deck!=null)return false
 const u=(x-x0)*dx+(z-z0)*dz,v=(z-z0)*dx-(x-x0)*dz
 if(v>r||v< -3.70+r||u< -2.70+r||u>2.26-r)return false
 if(v>-.13-r&&Math.abs(u)>entranceHalf-r)return false
 for(const [a,b,c,d] of fixtures){
  const across=Math.max(0,a-u,u-b),along=Math.max(0,c-v,v-d)
  if(across*across+along*along<r*r)return false
 }
 return true
}
export function estancoCeiling(p){
 if(!nearEstanco(p.x,p.z)||p.deck!=null)return Infinity
 const {x,z}=estancoLocal(p)
 if(Math.abs(x)<entranceHalf&&z>=-.46&&z<=.47)return entranceTop
 return within(x,z)?ceiling:Infinity
}
export function estancoY(x,z){
 if(!nearEstanco(x,z))return
 const u=(x-x0)*dx+(z-z0)*dz,v=(z-z0)*dx-(x-x0)*dz
 if(within(u,v)||Math.abs(u)<entranceHalf&&v>0&&v<.23)return estancoFloor
}

// El fondo se ensancha después de la medianera. Recortar las dos alas
// por separado para que el terreno no atraviese la solera ni deje huecos fuera.
export const estancoCut=`
 if (abs(p.y-(${z0}))<9. && abs(p.x-${x0})<10.){
  vec2 q=p-vec2(${x0},${z0});
  vec2 local=mat2(${dx},${-dz},${dz},${dx})*q;
  if(local.x>=-2.71 && local.x<=2.27 && local.y>=-7.86 && local.y<=-.045)discard;
  if(local.x>=2.26 && local.x<=5.31 && local.y>=-7.86 && local.y<=-4.92)discard;
 }`

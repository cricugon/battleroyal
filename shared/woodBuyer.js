// Casa 265 de la Bolea. El portal está detrás de la cancela del porche
// de ladrillo, frente al apartadero del coche rojo (car8).
export const woodPrice=2
export const woodValue=count=>count*woodPrice
export const woodGate={x:-97.73,y:46.4319,z:-755.35,yaw:-.3699}
// El jugador mira hacia -Z y el modelo del alguacil hacia +Z.
export const woodBuyer={x:-97.4033,y:46.6087,z:-753.2606,yaw:.3662}
export const woodBuyerNpc={x:-97.9686,y:46.4774,z:-754.7346,yaw:.3662}
export const woodSaleCamera={x:-102.2653,y:46.5267,z:-752.2285}

export function atWoodBuyer(p){
 const dx=p.x-woodGate.x,dz=p.z-woodGate.z
 return Math.hypot(p.x-woodBuyer.x,p.z-woodBuyer.z)<=2.15&&
  Math.abs(p.y-woodBuyer.y)<1.2&&dx*Math.sin(woodGate.yaw)+dz*Math.cos(woodGate.yaw)>0
}

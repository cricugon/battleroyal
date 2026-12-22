// En los ejes de la nave, el borde oeste sigue la avenida, el oblicuo
// da al colegio y el este termina junto al atrio en la calle Correos.
function turn(u,v,start,end){
 return Array.from({length:6},(_,i)=>{
  const a=start+(end-start)*i/5
  return [u+1.24*Math.cos(a),v+1.24*Math.sin(a)]
 })
}
export const kerb=[[-3.73,-5.24],...turn(-2.49,-30.77,-Math.PI,-1.803),
 ...turn(23.39,-36.9,-1.803,-.031),[25.32,-15.08],[23.87,0]]
export const yard=[...kerb,[23.55,0],[23.55,-13.02],[.03,-13.02],[.03,-5.24]]

// El paseo central se abre en dos alrededor de la jardinera pequeña.
export const beds=[
 [[-2.67,-30.99],[10.23,-34.04],[10.46,-26.44],[8.07,-23.92],[-2.67,-23.19]],
 [[12.72,-34.63],[23.63,-37.21],[24.07,-23.35],[14.5,-24.12],[12.68,-26.43]],
 Array.from({length:20},(_,i)=>[11.53+2.56*Math.cos(i*Math.PI/10),-20.63+2.23*Math.sin(i*Math.PI/10)])
]

// Centro, altura, radios y altura libre de tronco en metros.
export const conifers=[
 [-1.18,-29.85,3.98,1.14,1.05,.05],[-1.46,-24.57,3.71,1.13,1.08,.12],
 [9.07,-32.57,3.69,1.17,1.09,.06],[9.15,-28.02,3.46,1.12,1.07,.07],
 [6.41,-25.13,3.33,1.12,1.01,.14],[14.3,-33.95,3.68,1.39,1.04,.07],
 [14.04,-27.36,3.47,1.14,1.09,.12],[18.38,-25.09,3.52,1.12,1.04,.23],
 [22.67,-35.92,4.36,1.09,1.15,.88]
]
export const lights=[[-2.46,-30.05],[23.19,-34.17],[22.75,-19.95]]
export const direction=[-2.32,-31.08],pole=[-1.07,-31.36],tap=[-1.19,-16.46],bin=[-2.38,-22.1]
export const schoolPole=[107.74,-1078.79]
export const benches=[[3.06,-22.65,1],[19.89,-22.59,1],[5.08,-14.02,-1]]

// El recorrido solo necesita el contorno de la iglesia, sin cargar el
// fichero completo de edificios, cubiertas y terreno del juego.
export function gardenLayout([[x,z],[a,b]]){
 const length=Math.hypot(a-x,b-z),dx=(a-x)/length,dz=(b-z)/length
 const point=(u,v)=>[x+u*dx-v*dz,z+u*dz+v*dx]
 const gardenOutline=yard.map(p=>point(...p))
 const lawns=beds.map(line=>line.map(p=>point(...p)))
 const trees=conifers.map(([u,v,,r])=>[...point(u,v),r])
 const post=(pos,r,h,hit=r)=>[...point(...pos),r,h,hit]
 const lampPosts=lights.map(p=>post(p,.1,3.64,.054))
 const gardenPosts=[
  post(direction,.056,3.1),post(pole,.133,6.74),[...schoolPole,.092,6.71],
  post(tap,.31,1.29,.17),post(bin,.19,1.12),
  ...conifers.map(([u,v,h,r,,clear])=>post([u,v],clear>.5?.217:r*.72,h+.08,.148)),
  ...benches.flatMap(([u,v])=>[-.72,0,.72].map(t=>post([u+t,v],.33,.98,.306))),
  post([10.84,-20.47],.69,1.31,.16),post([12.29,-20.81],.77,1.59,.18)
 ]
 return {dx,dz,point,gardenOutline,lawns,trees,gardenPosts,lampPosts}
}

// The pull-off on the N-322 at Travesía Huertas, looking out towards the road.
export const stop=[-17.45,-1037.46,-.8494,.52775]
export function stopPoint(u,v){
 const [x,z,dx,dz]=stop
 return [x+dx*u-dz*v,z+dz*u+dx*v]
}
// A la izquierda de la marquesina, las sillas y los tiestos quedan
// sobre la acera. El cargador está entre las dos plazas de recarga.
export const cafe=[-24.76,-3.69],chairs=[[-25.96,-3.66,-.83],[-25.47,-3.8,-.34],[-24.03,-3.69,1.02]]
export const pots=[-23.4,-21.69,-20.3],benches=[-14.19,-8.01]
export const lamp=[-26.32,-3.02],bin=[-26.86,-3.66],sign=[-12.31,-2.99]
export const charger=[-9.43,-2.24]
export const stopWalls=[
 [-1.96,-.77,1.96,-.77,.066,2.39],[-1.96,-.77,-1.96,.79,.055,2.39],
 [1.96,-.77,1.96,.79,.055,2.39],[-1.15,-.34,1.15,-.34,.216,.52],
 ...benches.map(u=>[u-.64,-3.84,u+.64,-3.84,.234,.98])
].map(([u,v,a,b,r,h])=>[...stopPoint(u,v),...stopPoint(a,b),r,h])
export const stopPosts=[
 [...stopPoint(...charger),.39,1.88,.34],
 ...[-.8,.8].map(d=>[...stopPoint(charger[0]+d,charger[1]+.17),.092,.87,.08]),
 [...stopPoint(5.95,-.23),.24,7.44,.115],
 [...stopPoint(...lamp),.103,6.21,.074],[...stopPoint(...sign),.073,2.6,.044],
 [...stopPoint(...bin),.202,.94],[...stopPoint(...cafe),.382,.85],
 ...chairs.map(([u,v])=>[...stopPoint(u,v),.242,.91]),
 ...pots.map(u=>[...stopPoint(u,-3.89),.227,.47])
]
export function stopRoof(y){
 return [[-2.16,-.95],[2.16,-.95],[2.16,1.07],[-2.16,1.07]].map(([u,v])=>{
  const [x,z]=stopPoint(u,v)
  return [x,y+2.42+.062*v,z]
 })
}
// Cubiertas del anexo y de la obra que asoma por detrás de la celosía.
// Las coordenadas verticales son cotas del mundo. El patio queda cerrado.
export function stopBuildings(panel){
 const pt=(u,h,v)=>{
  const [x,z]=stopPoint(u,v)
  return [x,h,z]
 }
 const wall=(a,b,c,material,scale=2.86)=>{
  const w=Math.hypot(a[0]-b[0],a[2]-b[2])/scale,y=23.8
  panel([[a[0],y,a[2]],[b[0],y,b[2]],b,a],c,material,[0,0,w,0,w,(b[1]-y)/scale,0,(a[1]-y)/scale])
 }
 const a=pt(-27.55,27.23,-4.36),b=pt(-19.85,27.23,-4.36)
 const c=pt(-19.85,27.88,-8.11),d=pt(-28.45,27.88,-8.11)
 for(const [p,q] of [[b,c],[c,d],[d,a]])wall(p,q,0xefcfb6,'rock')
 panel([a,b,c,d],0xc48e67,'tile',[0,0,4.4,0,4.4,1.62,-.51,1.62])
 for(const [lo,hi,peak] of [[-12.44,-8.31,28.88],[-8.31,-3.6,29.24]]){
  const ridge=(lo+hi)/2
  for(const u of [lo,hi]){
   const p=pt(u,28.1,-8.9),q=pt(ridge,peak,-8.9),r=pt(ridge,peak,-15.9),s=pt(u,28.1,-15.9)
   wall(p,q,0xcb8059,'lightBrick',1.9)
   wall(r,s,0xd1ad87,'cinder',1.9)
   if(u!==-8.31)wall(p,s,0xbda991,'cinder',1.9)
   panel([p,q,r,s],0xb78663,'tile',[0,0,0,1.2,4,1.2,4,0])
  }
 }
}

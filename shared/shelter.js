// The pull-off on the N-322 at Travesía Huertas, looking out towards the road.
export const stop=[-17.45,-1037.46,-.8494,.52775]
export function stopPoint(u,v){
 const [x,z,dx,dz]=stop
 return [x+dx*u-dz*v,z+dz*u+dx*v]
}
export const stopWalls=[
 [-1.96,-.77,1.96,-.77,.066,2.39],[-1.96,-.77,-1.96,.79,.055,2.39],
 [1.96,-.77,1.96,.79,.055,2.39],[-1.15,-.34,1.15,-.34,.216,.52]
].map(([u,v,a,b,r,h])=>[...stopPoint(u,v),...stopPoint(a,b),r,h])
export const stopPosts=[
 [...stopPoint(-9.43,-.21),.39,1.81,.34],
 [...stopPoint(-10.23,.11),.092,1.02,.08],
 [...stopPoint(-8.63,.11),.092,1.02,.08],
 [...stopPoint(5.95,-.23),.24,7.44,.115]
]
export function stopRoof(y){
 return [[-2.16,-.95],[2.16,-.95],[2.16,1.07],[-2.16,1.07]].map(([u,v])=>{
  const [x,z]=stopPoint(u,v)
  return [x,y+2.42+.062*v,z]
 })
}

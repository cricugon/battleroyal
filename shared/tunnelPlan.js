// Both 2D maps can use the tunnel plan without loading the terrain mesh.
export const x0=-68.59,z0=-985.895,co=.83265,si=.5538;
export const uv=(x,z)=>[(x-x0)*co+(z-z0)*si,(z-z0)*co-(x-x0)*si]
export const pt=(u,y,v)=>[x0+co*u-si*v,y,z0+si*u+co*v]
export const side=2.69
// Tree trunks are inside the private plots. The crowns overhang the walls.
export const gardenTrees=[
 [-54.21,-986.02,2.22,true],[-49.36,-983.9,3.04,true],[-54.67,-990.57,1.56,true],
 [-66.13,-968.65,3.77,true],[-61.57,-968.01,2.46,true],[-87.15,-956.84,1.97,true],
 [-52.82,-983.91,2.57,true],[-60.41,-970.82,2.22,true]
]
// Beyond the two stair mouths Calle Mayor fans out towards the existing
// plot boundaries. Keep the cut in the terrain on the very same edges.
// La calzada encajada termina al pie de las aletas. Desde ahí se puede
// girar libremente hacia la piscina o el ferial sobre el terreno común.
export const poolEnd=-12
const orchard=.552,upper=.305,garage=.255,flare=.332
export function laneEdge(u,s){
 if(u< -6)return s*(side+flare*(-6-Math.max(poolEnd,u)))
 return s<0?-side-orchard*Math.min(6,Math.max(0,u-9))-upper*Math.max(0,u-15)
            :side-garage*Math.max(0,u-8)
}
export const laneCut=`
  float mouth=${side}+${flare}*max(0.,-6.-lane.x);
  float leftEdge=-mouth-${orchard}*clamp(lane.x-9.,0.,6.)-${upper}*max(0.,lane.x-15.);
  float rightEdge=mouth-${garage}*max(0.,lane.x-8.);
  // Extend the cut a few cm into the solid walls to hide the uphill terrain seam.
  leftEdge-=.035*step(9.,lane.x);
  rightEdge+=.035*step(8.,lane.x);
  if(lane.y>leftEdge&&lane.y<rightEdge&&abs(lane.x)>5.665&&lane.x> ${poolEnd+.05}&&lane.x<18.93)discard;`

// The plot walls turn at the feet of the stairs. Their street face starts
// on the lower road, several metres below the ground inside each garden.
// Heights of the coping, plinth and terrace are estimates from street views.
function frontage(a,b,[du,dv],top,plinth,gate=false){
 const project=([u,v])=>[x0+co*u-si*v,z0+si*u+co*v]
 const pts=[project(a),project(b)]
 const back=[a,b].map(([u,v])=>project([u+du,v+dv]))
 return {pts,back,top,plinth,type:gate?'gate':plinth?'wall':'stone'}
}
const edge=(u,s)=>[u,laneEdge(u,s)]
export const garageFront=frontage(edge(14,1),edge(18,1),[0,4.35],[26.72,26.72],null,true)
// d=0 en el portón, negativo en la calle y positivo dentro de la terraza.
export const garagePoint=(u,d,y)=>pt(u,y,laneEdge(u,1)+d)
export const counterOutline=[[14.68,-1.04],[17.32,-1.04],[17.32,-.13],[14.68,-.13]].map(([u,d])=>{
 const [x,,z]=garagePoint(u,d,0)
 return [x,z]
})
export function townWalls(roads){
 function landing(i){
  const [u,v]=uv(...roads[i].pts[0])
  return [u+1,v]
 }
 return [
  frontage(landing(62),edge(9,-1),[.28,0],[25.08,25.08]),
  frontage(edge(9,-1),edge(15,-1),[0,-.31],[25.08,25.77]),
  frontage(landing(63),edge(8,1),[.26,0],[26.95,26.95],[23.36,23.36]),
  frontage(edge(8,1),edge(14,1),[0,.26],[26.95,26.95],[23.36,24.38]),
  garageFront,
  frontage(edge(18,1),edge(19,1),[0,.26],[26.72,26.72],[24.82,24.92])
 ]
}

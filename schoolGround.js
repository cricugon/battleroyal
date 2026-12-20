// OSM 535698663, convex parcel bounded by the avenue, the library,
// Correos and Huertas. The unfiltered MDT05 has a 1024.00 m terrace here.
import data from './data.json'
const vertices=data.grounds[9].pts
export const schoolParcel=[vertices[0],...vertices.slice(2)]
export const yardLevel=24
const planes=schoolParcel.map(([x,z],i)=>{
  const [a,b]=schoolParcel[(i+1)%schoolParcel.length]
  const len=Math.hypot(a-x,b-z)
  return [x,z,(z-b)/len,(a-x)/len]
})

// The terrain mesh uses terrainY. Only update the walking surface on the
// inside of the retaining walls, leaving each road at its original grade.
export function schoolGround(x,z,y){
  if(x<71.28||x>108.08||z< -1105.49||z> -1058.19)return y
  for(const [a,b,nx,nz] of planes)if((x-a)*nx+(z-b)*nz<=.01)return y
  return yardLevel
}
// Cut out exactly the same polygon from the coarse terrain. The yard
// surface and its upright retaining walls are drawn in school.js.
export const schoolMask='if ('+planes.map(([a,b,nx,nz])=>
  'dot(p-vec2('+a.toFixed(3)+','+b.toFixed(3)+'),vec2('+nx.toFixed(9)+','+nz.toFixed(9)+')) > 0.0'
).join(' && ')+')discard;'

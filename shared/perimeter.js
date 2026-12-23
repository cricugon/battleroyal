// Convex hull of the built-up area, including outlying town houses, the
// sports fields and the ends of the residential streets. The southern tip
// leaves over 20 m around the bend from Bolea to Mayor behind the stables.
// These are world metres (east, south) in clockwise map order.
export const BOUNDS = [
  [109,-1242], [-214,-1194], [-235,-1181], [-274,-1124],
  [-321,-1001], [-337,-922], [-323,-811], [-264,-714],
  [-248,-702], [88,-546], [249,-617],
  [264,-630], [322,-719], [327,-739], [322,-802],
  [174,-1213], [154,-1233]
]
const planes = BOUNDS.map(([x,z],i)=>{
  const [u,v] = BOUNDS[(i+1)%BOUNDS.length]
  const len = Math.hypot(u-x,v-z)
  return [x,z,(v-z)/len,(x-u)/len]
})

export function inBounds(x,z,margin=0){
  if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(margin)) return false
  for(const [a,b,nx,nz] of planes){
    if((x-a)*nx+(z-b)*nz < margin-1e-8) return false
  }
  return true
}

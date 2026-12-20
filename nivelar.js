// The 5 m DEM smooths the cut into the hillside across the ring itself.
// Preserve the street grade outside the immediate perimeter.
export function nivelar(x,z,original){
  const u=x+164,v=z+965.08,d2=u*u+v*v
  if(d2>=32*32)return original
  if(d2<=19*19)return 19.96
  const t=(Math.sqrt(d2)-19)/13
  return 19.96+(original-19.96)*(t*t*(3-2*t))
}

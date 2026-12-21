// The 5 m grid misses the fill around the pitches and the cut around the
// bullring. Sample those slopes at 1 m only where the error exceeds 8 cm.
export function makeRelief(sample){
 const tiles=new Map()
 function interpolate(x,z,u,v,size,value){
  const a=(x-u)/size,b=(z-v)/size,lo=value(u,v),hi=value(u+size,v+size)
  return a<b?lo*(1-b)+value(u,v+size)*(b-a)+hi*a:lo*(1-a)+value(u+size,v)*(a-b)+hi*b
 }
 function fine(u,v){
  const lorca=u>=80&&u<115&&v>=-1195&&v< -1115
  if(!lorca&&(u< -260||u>=-95||v< -1180||v>=-920))return false
  const key=u*10000+v
  if(tiles.has(key))return tiles.get(key)
  for(let x=u;x<=u+5;x++)for(let z=v;z<=v+5;z++){
   if(Math.abs(interpolate(x,z,u,v,5,sample)-sample(x,z))>.08){
    tiles.set(key,true)
    return true
   }
  }
  tiles.set(key,false)
  return false
 }
 // Keep samples along an outer edge on the neighbouring 5 m triangle.
 function vertex(x,z){
  const u=Math.floor(x/5)*5,v=Math.floor(z/5)*5
  if(x===u&&z!==v&&(!fine(u-5,v)||!fine(u,v))||
     z===v&&x!==u&&(!fine(u,v-5)||!fine(u,v)))return interpolate(x,z,u,v,5,sample)
  return sample(x,z)
 }
 function meshHeight(x,z){
  const u=Math.floor(x/5)*5,v=Math.floor(z/5)*5
  return fine(u,v)?interpolate(x,z,Math.floor(x),Math.floor(z),1,vertex):
    interpolate(x,z,u,v,5,sample)
 }
 // Expand a refined tile or stitch its immediate neighbour. Connecting all
 // edge samples to the midpoint of the original diagonal preserves both
 // coarse triangles exactly, with no T junctions along the shared edge.
 function reliefCell(x,z,id,indices){
  const lorca=x>=75&&x<=115&&z>=-1200&&z<=-1115
  if(!lorca&&(x< -265||x> -95||z< -1185||z> -920))return false
  if(fine(x,z)){
   for(let i=x;i<x+5;i++)for(let j=z;j<z+5;j++){
    const a=id(i,j),b=id(i+1,j+1)
    indices.push(a,id(i,j+1),b,a,b,id(i+1,j))
   }
   return true
  }
  const steps=[fine(x-5,z),fine(x,z+5),fine(x+5,z),fine(x,z-5)]
  if(!steps.some(Boolean))return false
  const center=id(x+2.5,z+2.5)
  const corners=[[x,z],[x,z+5],[x+5,z+5],[x+5,z],[x,z]]
  for(let i=0;i<4;i++){
   const [u,v]=corners[i],[U,V]=corners[i+1],n=steps[i]?5:1
   let a=id(u,v)
   for(let j=1;j<=n;j++){
    const b=id(u+(U-u)*j/n,v+(V-v)*j/n)
    indices.push(a,b,center)
    a=b
   }
  }
  return true
 }
 return {meshHeight,reliefCell}
}

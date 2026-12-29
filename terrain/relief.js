// The 5 m grid misses the fill around the pitches and the cut around the
// bullring. Sample those slopes at 1 m only where the error exceeds 8 cm.
export function makeRelief(sample){
 const tiles=new Map()
 const fuente=(x,z)=>x>=90&&x<100&&z>=-850&&z< -835
 const spacing=(x,z)=>fuente(x,z)?.25:1
 function interpolate(x,z,u,v,size,value){
  const a=(x-u)/size,b=(z-v)/size,lo=value(u,v),hi=value(u+size,v+size)
  return a<b?lo*(1-b)+value(u,v+size)*(b-a)+hi*a:lo*(1-a)+value(u+size,v)*(a-b)+hi*b
 }
 function fine(u,v){
  // Seguir las aceras de Cubillico al metro. En el llano basta la malla
  // general, salvo en las celdas que cortan el talud del perímetro.
  if(u>=210&&u<240&&v>=-870&&v< -835)return true
  const cubillico=u>=210&&u<315&&v>=-900&&v< -810
  if(u>=-740&&u< -695&&v>=1720&&v<1860)return true
  const lorca=u>=80&&u<115&&v>=-1195&&v< -1115
  // El desnivel de la fuente se pierde al interpolar sobre la calle.
  if(fuente(u,v))return true
  const piscina=u>=-125&&u< -20&&v>=-1095&&v< -965
  if(!cubillico&&!lorca&&!piscina&&(u< -260||u>=-95||v< -1180||v>=-920))return false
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
  if(!fine(u,v))return interpolate(x,z,u,v,5,sample)
  const step=spacing(u,v)
  return interpolate(x,z,Math.floor(x/step)*step,Math.floor(z/step)*step,step,vertex)
 }
 // Expand a refined tile or stitch its immediate neighbour. Connecting all
 // edge samples to the midpoint of the original diagonal preserves both
 // coarse triangles exactly, with no T junctions along the shared edge.
 function reliefCell(x,z,id,indices){
  const lorca=x>=75&&x<=115&&z>=-1200&&z<=-1115
  const cruce=x>=85&&x<=100&&z>=-855&&z<=-835
  const piscina=x>=-130&&x<=-20&&z>=-1100&&z<=-965
  const river=x>=-745&&x<=-695&&z>=1715&&z<=1860
  const cubillico=x>=205&&x<=315&&z>=-905&&z<=-810
  if(!cubillico&&!river&&!lorca&&!cruce&&!piscina&&(x< -265||x> -95||z< -1185||z> -920))return false
  if(fine(x,z)){
   const step=spacing(x,z)
   for(let i=x;i<x+5;i+=step)for(let j=z;j<z+5;j+=step){
    const a=id(i,j),b=id(i+step,j+step)
    indices.push(a,id(i,j+step),b,a,b,id(i+step,j))
   }
   return true
  }
  const count=(a,b)=>fine(a,b)?5/spacing(a,b):1
  const steps=[count(x-5,z),count(x,z+5),count(x+5,z),count(x,z-5)]
  if(steps.every(n=>n===1))return false
  const center=id(x+2.5,z+2.5)
  const corners=[[x,z],[x,z+5],[x+5,z+5],[x+5,z],[x,z]]
  for(let i=0;i<4;i++){
   const [u,v]=corners[i],[U,V]=corners[i+1],n=steps[i]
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

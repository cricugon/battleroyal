import earcut from 'earcut'

// Alrededor del patio hay tres alturas distintas. La casa de la esquina
// tiene limatesas en los dos quiebros que dan a la carretera.
export const alero=29.99, cornisa=28.57, azotea=26.45
export const esquinaAnexo=[.93,-1069.93]
export function barShell(p){
  const k=esquinaAnexo,casa=[k,p[13],p[14],p[15],p[5],p[6]]
  const anexo=[k,...p.slice(6,13)],walls=[],tiles=[]
  const at=([x,z],h)=>[x,h,z]
  function wall(a,b,h){
    walls.push([at(a,20),at(b,20),at(b,h),at(a,h)])
  }
  const prev=i=>(i+casa.length-1)%casa.length
  const normals=casa.map(([x,z],i)=>{
    const [u,v]=casa[prev(i)],d=Math.hypot(x-u,z-v)
    wall([u,v],[x,z],alero)
    return [(v-z)/d,(x-u)/d]
  })
  const borde=casa.map(([x,z],i)=>{
    const [a,b]=normals[i],[c,d]=normals[(i+1)%casa.length]
    const t=.35/(1+a*c+b*d)
    return [x+t*(a+c),alero,z+t*(b+d)]
  })
  const a=[1.54,31.29,-1064.58],b=[6.02,31.29,-1061.81]
  const cumbrera=[a,a,a,b,b,a]
  for(let i=0;i<casa.length;i++){
    const j=prev(i),panel=[borde[j],borde[i],cumbrera[i]]
    if(cumbrera[i]!==cumbrera[j])panel.push(cumbrera[j])
    tiles.push(panel)
  }
  wall(p[15],p[16],cornisa)
  // El anexo comparte la medianera k → p[6] con la casa.
  for(let i=1;i<anexo.length;i++)wall(anexo[i],anexo[(i+1)%anexo.length],azotea)
  const d=Math.hypot(k[0]-p[12][0],k[1]-p[12][1])
  const inicio=p[12].map((x,i)=>x+(k[i]-x)*5.39/d)
  walls.push([at(inicio,azotea),at(k,azotea),at(k,azotea+.75),at(inicio,azotea+.75)])
  const idx=earcut(anexo.flat())
  for(let i=0;i<idx.length;i+=3)tiles.push(idx.slice(i,i+3).map(j=>at(anexo[j],azotea)))
  return {walls,tiles,cornerCount:casa.length}
}

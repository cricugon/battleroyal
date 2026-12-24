import {roads} from '../world.js'
import {pt} from './tunnelPlan.js'
import {roadX,northPosts} from './bonanza.js'

export const beamProfile=[[-.31,0],[-.26,.057],[-.17,0],[-.065,.057],[0,0]]

// N-322 towards Jaén. Distances along the mapped centreline are measured
// from the bridge over Calle Mayor. Positive offsets face the fields.
const axis=[...roads[29].pts.slice(5),...roads[59].pts.slice(1,13)]
const stations=[-300.2],normals=[]
for(let i=1;i<axis.length;i++){
 const [x,z]=axis[i-1],[a,b]=axis[i],length=Math.hypot(a-x,b-z)
 stations.push(stations[i-1]+length)
 normals.push([(z-b)/length,(a-x)/length])
}
// Miter the offsets so the paint and rails also join on the bends.
const offsets=axis.map((_,i)=>{
 const [x,z]=normals[i-1]??normals[0],[a,b]=normals[i]??normals.at(-1)
 const scale=1/(1+x*a+z*b)
 return [(x+a)*scale,(z+b)*scale]
})
export function highwayPoint(s,d){
 let i=1
 while(i<stations.length-1&&stations[i]<s)i++
 const t=(s-stations[i-1])/(stations[i]-stations[i-1])
 const coord=k=>(axis[i-1][k]+offsets[i-1][k]*d)*(1-t)+(axis[i][k]+offsets[i][k]*d)*t
 return [coord(0),coord(1)]
}

// Estimated limits from the aerial view and road views. Leave the field
// entrances, sports grounds, footpaths and the separate bridge rails open.
const runs=[
 [-300,-234,-4.94,0,.06], // El extremo baja hasta el arcén antes del vado.
 [-255,-153,4.96],
 [-76,-66,4.98,0,.08],[-66,-3.45,4.98,-1],[4.4,102,4.98,1],
 [-10.4,-3.75,-4.54,-1],[3.36,13.2,-4.54,1]
]
// Los paneles direccionales quedan detrás de la barrera. El acceso
// a la casa del balcón y el arcén de la biblioteca quedan despejados.
export const curveSigns=[-295,-262].map(s=>highwayPoint(s,-6.43))
export const speedLimit=highwayPoint(-37,5.92)
// A la entrada desde Jaén hay una señal en cada arcén, pasada la Bolea.
export const entradaBolea=[[-282.84,-823.76],[-278.83,-813.71]]
export const entradaRobledo=[-260.56,-821.27]
export const cartelBolea=[-295.74,-806.72]
export const hitosBolea=[[-306.17,-803.01],[-301.55,-805.18],[-285.15,-811.48],[-297.02,-817.71],[-312.45,-811.19]]
export const signPosts=curveSigns.flatMap(([x,z])=>[-.78,.78].map(t=>[x+t,z,.058,1.97,.047]))
signPosts.push([...speedLimit,.056,2.1,.04])
for(const p of entradaBolea)signPosts.push([...p,.056,2.1,.04])
for(const t of [-.728,.728])signPosts.push([entradaRobledo[0]+t*.371,entradaRobledo[1]+t*.929,.064,2.52,.042])
for(const p of hitosBolea)signPosts.push([...p,.069,.94])
for(const t of [-.39,.39])signPosts.push([cartelBolea[0]+t*.37,cartelBolea[1]+t*.929,.05,1.67])
signPosts.push(...northPosts)
export function* guardrailSegments(){
 // Taludes junto a los sembrados. Respetar los accesos a los caminos.
 for(const [a,b,d] of [[1528,1652,5.18],[1540,1614,-5.18],[1691,1789,-5.18],[1870,1932,5.18]]){
  const n=Math.ceil((b-a)/3.7)
  const point=i=>{
   const z=-a-i*(b-a)/n
   return [roadX(z)+d,z]
  }
  for(let i=0;i<n;i++){
   const h=i===0?[.06,.8]:i===n-1?[.8,.06]:.8
   yield d<0?[...point(i),...point(i+1),.091,h]:[...point(i+1),...point(i),.091,Array.isArray(h)?[h[1],h[0]]:h]
  }
 }
 for(const [a,b,d,bridge,endHeight] of runs){
  const count=Math.ceil((b-a)/3.8)
  let prev
  for(let i=0;i<=count;i++){
   let p=highwayPoint(a+(b-a)*i/count,d)
   if(bridge===-1&&i===count||bridge===1&&i===0){
    const [x,,z]=pt(-Math.sign(d)*5.7,0,bridge*3.6)
    p=[x,z]
   }
   // Orient the reflective face of the steel beam towards the traffic.
   if(prev){
    // Los tramos de la derecha se dibujan en sentido contrario, por lo
    // que el extremo que se hunde en el arcén es la primera estación.
    const height=endHeight&&i===(d>0?1:count)?[.8,endHeight]:.8
    yield d>0?[...p,...prev,.091,height]:[...prev,...p,.091,height]
   }
   prev=p
  }
 }
}

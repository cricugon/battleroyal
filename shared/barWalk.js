import {houses,roads,clamp,meshHeight,inside,lineDist,dist,mix} from '../world.js'

// Distancia por la N-322 desde la travesía hacia la avenida, y hacia las casas.
const [end,start]=roads[29].pts.slice(8,10)
const len=Math.hypot(end[0]-start[0],end[1]-start[1])
export const dx=(end[0]-start[0])/len,dz=(end[1]-start[1])/len
export const at=(u,v)=>[start[0]+u*dx-v*dz,start[1]+u*dz+v*dx]
export const local=(x,z)=>[(x-start[0])*dx+(z-start[1])*dz,(z-start[1])*dx-(x-start[0])*dz]
const p=houses[35].pts,q=houses[34].pts
export const garajeBar=3.09,garajeCasa=2.352
export const garages=[local(...p[12])[0]-garajeBar,local(...q[6])[0]-garajeCasa]
export const gateA=[39.5,-1124],gateB=[44.62,-1123.09]
export const barRails=[
 [at(3.54,8.52),at(3.36,6.03)],
 [at(3.36,6.03),at(32.56,6.03)]
]
export const curvePost=at(3.28,5.23)
export const bollards=[4.31,9.76,15.2,20.66,26.12,31.58].map(u=>at(u,4.91))
export const seat=[-2.85,-1061.87]
export const linePost=at(79.65,7.44)
export const barPosts=[
 [...curvePost,.075,2.38,.043],
 [...linePost,.114,6.52,.092],
 ...bollards.map(p=>[...p,.118,.72]),
 ...[-.65,0,.65].map(d=>[seat[0],seat[1]+d,.31,1.08,.264])
]
const edge=5.86
// Pares fachada-bordillo. El primer y último par casan con las aceras
// de Travesía Huertas y la avenida, incluidos los cambios de dirección.
export const sections=[
 [p[14],[-2.792,-1059.712]],
 [[-2.27,-1062.28],at(3.13,edge)],
 [p[13],at(local(...p[13])[0],edge)],
 [p[12],at(local(...p[12])[0],edge)],
 [q[6],at(local(...q[6])[0],edge)],
 [[32.11,-1113.86],at(67.9,edge)],
 [gateA,at(81.25,edge)],
 [gateB,[45.505,-1123.486]]
]
const outline=sections.map(p=>p[0]).concat(sections.map(p=>p[1]).reverse())

export function barWalkY(x,z){
 const [u,v]=local(x,z)
 const raised=.29*clamp((11.48-v)/2.86)*clamp((33-u)/22)
 const garage=Math.min(Math.abs(u-garages[0]),Math.abs(u-garages[1]))
 const drop=clamp((2.02-garage)/.51)*clamp((8.72-v)/2.86)
 return meshHeight(x,z)+.12+raised-.094*drop
}
export const between=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
export const floor=([x,z],h=0)=>[x,barWalkY(x,z)+h,z]

// Los tubos limitan el movimiento pero quedan huecos entre travesaños.
export function railTubes(rod){
 for(const [a,b] of barRails){
  const n=Math.ceil(dist(...a,...b)/2.75)
  for(let i=0;i<n;i++){
   const p=between(a,b,(i+.012)/n),q=between(a,b,(i+.988)/n)
   for(const [s,t] of [[p,q],[q,p]]){
    rod(floor(s),floor(s,.78),.026)
    rod(floor(s,.78),floor(between(s,t,.02),.872),.026)
    rod(floor(between(s,t,.02),.872),floor(between(s,t,.052),.91),.026)
   }
   rod(floor(between(p,q,.052),.91),floor(between(p,q,.948),.91),.026)
   rod(floor(p,.38),floor(q,.38),.017)
  }
 }
}
export function barPanels(panel){
 railTubes(([x,y,z],[X,Y,Z],r)=>{
  const len=dist(x,z,X,Z)
  if(len===0){
   panel([[x-r,y,z],[x+r,y,z],[x+r,Y,z],[x-r,Y,z]])
   panel([[x,y,z-r],[x,y,z+r],[x,Y,z+r],[x,Y,z-r]])
   return
  }
  const a=(Z-z)*r/len,b=(x-X)*r/len
  panel([[x,y-r,z],[X,Y-r,Z],[X,Y+r,Z],[x,y+r,z]])
  panel([[x+a,y,z+b],[X+a,Y,Z+b],[X-a,Y,Z-b],[x-a,y,z-b]])
 })
 // El muro de contención y las baldosas también detienen los disparos.
 for(let i=1;i<sections.length;i++){
  const [a,b]=sections[i-1],[c,d]=sections[i]
  const n=Math.ceil(Math.max(dist(...b,...d),dist(...a,...c))/.6)
  let A=floor(a),B=floor(b)
  for(let j=1;j<=n;j++){
   const C=floor(between(a,c,j/n)),D=floor(between(b,d,j/n))
   panel([A,B,D,C])
   panel([B,[B[0],B[1]-.46,B[2]],[D[0],D[1]-.46,D[2]],D])
   A=C;B=D
  }
 }
}
export function barFloor(x,z){
 if(x< -8.5||x>46||z< -1126||z> -1059)return
 if(inside(x,z,outline))return barWalkY(x,z)
 // Suavizar el paso por el bordillo y las entradas de garaje.
 for(let i=1;i<sections.length;i++){
  const d=lineDist(x,z,sections[i-1][1],sections[i][1])
  if(d<.19){
   const y=meshHeight(x,z)
   return y+(barWalkY(x,z)-y)*(1-d/.19)
  }
 }
}

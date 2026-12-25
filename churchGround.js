// Origen y ejes de la nave, compartidos por el plano de apoyo y el modelo.
import data from './data.json'
import {gardenLayout} from './shared/jardinIglesia.js'
const [[x0,z0]]=data.houses[12].pts
export const churchGarden=gardenLayout(data.houses[12].pts)
const {dx,dz,point}=churchGarden
export const {gardenOutline,lawns,trees:churchTrees,gardenPosts,lampPosts}=churchGarden
// La huella catastral se mete en la nave y deja libre parte de la
// sacristía. Tomamos el contorno construido, incluidos los pies de la torre.
export const churchOutline=[[0,0],[23.578,0],[23.578,-13.266],[0,-13.266],
 [0,-5.322],[-3.754,-5.322],[-3.754,-2.188],[0,-2.188]].map(p=>point(...p))
export const nearChurch=(x,z)=>x>95&&x<126&&z> -1047&&z< -1018
export function churchLocal(x,z){
 return {u:(x-x0)*dx+(z-z0)*dz,v:(z-z0)*dx-(x-x0)*dz}
}

// Las dos puertas de la sacristía salvan desniveles distintos. Las huellas
// y cotas son aproximaciones relativas a la esquina de la nave.
export const sacristy=[
 {wall:0,sign:-1,v:-11.66,steps:Array.from({length:6},(_,i)=>({
  depth:.59+i*.31,half:.758+i*.321,y:.149-i*.158
 }))},
 {wall:23.578,sign:1,v:-9.805,steps:[
  {depth:.465,half:.617,y:.072},{depth:.761,half:.715,y:-.09}
 ]}
]

export function churchGround(x,z,y,datum){
 if(z< -1045||z> -1027||x<94||x>122)return y
 const u=(x-x0)*dx+(z-z0)*dz,v=(z-z0)*dx-(x-x0)*dz
 for(const entry of sacristy){
  const d=(u-entry.wall)*entry.sign,s=Math.abs(v-entry.v)
  if(d<0||d>entry.steps.at(-1).depth)continue
  for(const step of entry.steps)if(d<=step.depth&&s<=step.half)return datum+step.y
 }
 return y
}

// Los huecos entre los tres lienzos son los accesos del atrio.
export const enclosure=[
 [[-3.54,-2.14],[1.007,2.966]],
 [[3.09,5.494],[8.89,12.075]],
 [[13.31,11.86],[22.425,.051]]
]

// Contrafuerte encalado inmediatamente a la izquierda de la ventana.
export const buttress=[point(17.382,0),point(17.382,1.96),.247]
function buttressFaces(panel,base){
 const side=u=>[[0,.203],[2.13,.203],[2.13,.502],[0,5.366]].map(([v,h])=>{
  const [x,z]=point(u,v)
  return [x,base+h,z]
 })
 const l=side(17.135),r=side(17.629)
 panel(l,true);panel(r,true)
 for(let i=1;i<=2;i++)panel([l[i],r[i],r[i+1],l[i+1]],true)
}

// Compartir sólo los barrotes y los pasamanos con el servidor deja abiertos
// los huecos de la reja. Los detalles de forja sólo se dibujan en el cliente.
export function churchPanels(panel,terrainY,ornament){
 buttressFaces(panel,terrainY(x0,z0))
 for(const [[a,b],[A,B]] of enclosure){
  const x=x0+a*dx-b*dz,z=z0+a*dz+b*dx
  const length=Math.hypot(A-a,B-b),ux=((A-a)*dx-(B-b)*dz)/length,uz=((A-a)*dz+(B-b)*dx)/length
  const count=Math.round(length/1.82),span=length/count
  for(let i=0;i<count;i++){
   const X=x+ux*i*span,Z=z+uz*i*span
   const base=terrainY(X,Z)+.846,rise=(terrainY(X+ux*span,Z+uz*span)+.846-base)/span
   const pt=(s,h,off=0)=>[X+s*ux-uz*off,base+h+s*rise,Z+s*uz+ux*off]
   const rect=(l,r,b,t)=>panel([pt(l,b),pt(r,b),pt(r,t),pt(l,t)])
   for(const h of [.041,.157,.61,.726])rect(0,span,h-.01,h+.01)
   panel([pt(0,.736,-.019),pt(span,.736,-.019),pt(span,.736,.019),pt(0,.736,.019)])
   for(let j=0;j<=12;j++){
    if(j===0&&i!==0)continue
    const s=span*j/12,post=j===0||j===12,w=post?.022:.009
    if(j===6)continue
    rect(s-w,s+w,post?-.026:.046,post?.79:.736)
   }
   if(ornament)ornament(pt,span)
  }
 }
}

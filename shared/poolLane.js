import fences from '../geo/fences.json'
import {uv,pt,poolEnd,laneEdge} from './tunnelPlan.js'

// Las dos hojas se apoyan a la misma cota, aunque el paseo interior baje.
const [[x1,z1],[x2,z2]]=fences.find(q=>q.poolGate).pts
const span=Math.hypot(x2-x1,z2-z1)
export const serviceGate={x:(x1+x2)/2,z:(z1+z2)/2,dx:(x2-x1)/span,dz:(z2-z1)/span,span}

// Desmonte entre la N-322 y el carril de acceso a la piscina. El MDT
// interpola de un eje al otro y acaba inclinando las dos calzadas.
const clamp=t=>Math.max(0,Math.min(1,t))
const blend=t=>{t=clamp(t);return t*t*(3-2*t)}
function descent(s,v,original){
 if(s<=5||s>=76||v<=-3||v>=25)return original
 const high=24.33-Math.max(0,s-28)*.009-.016*Math.abs(v-.5)
 const axis=s<49.52?18.54-.0748*s:14.84-.145*(s-49.52)
 const low=20.58+.004*s+.064*Math.max(0,s-31)-.021*(v-axis)
 const y=high+(low-high)*blend((v-5.64)/(axis-8.08))
 const weight=blend((s-5)/10)*blend((76-s)/11)*blend((v+3)/4)*blend((axis+6-v)/3)
 return original+(y-original)*weight
}

// La vía se bifurca junto al seto. Viveros sube a la derecha y el
// carril inferior gira al oeste al salir del paso de Calle Mayor.
export function poolLaneY(x,z,y){
 if(x<=-125||x>=-20||z<=-1095||z>=-968)return y
 const a=x+68.59,b=z+985.895
 const s=.574*a-.819*b,v=-.819*a-.574*b
 y=descent(s,v,y)
 if(v>15&&v<88){
  const axis=v<24?46.61+.354*(v-24):v<42.32?46.61+.228*(v-24):50.79+.015*(v-42.32)
  const level=v<24?20.94+.069*(24-v):v<42.32?20.94-.019*(v-24):20.592+.018*(v-42.32)
  const t=blend(Math.min((v-15)/5,(88-v)/16,(5.4-Math.abs(s-axis))/3))
  y+=(level+.018*(s-axis)-y)*t
 }
 if(x< -74&&x> -122&&z> -1020&&z< -970){
  const offset=x+85.34
  const across=Math.max(.6*(z+993.53+offset*1.326),.87*(z+993.53+offset*.567),.87*(z+979.8+(x+109.54)*.302))
  const level=20.57+.017*Math.abs(offset)-.077*Math.max(0,-109.54-x)
  const t=blend(Math.min((x+122)/7,(-74-x)/5,(5.26-Math.abs(across))/2.86))
  y+=(level+.018*across-y)*t
  const {x:X,z:Z,dx,dz}=serviceGate
  const u=(x-X)*dx+(z-Z)*dz,v=(z-Z)*dx-(x-X)*dz
  const apron=blend(Math.min((6-Math.abs(u))/2.6,(4.5-v)/3.7,(v+3.4)/2.1))
  y+=(20.43-.066*v-y)*apron
 }
 // Tablero sobre Mayor. El modelo de elevaciones suaviza el borde de
 // la carretera y levanta el pie de las dos aletas del puente.
 if(v>0&&v<16&&Math.abs(s)<16){
  const [u,w]=uv(x,z)
  const weight=blend(Math.min(-u/3,(15+u)/3,(15-Math.abs(w))/9))
  const high=24.28+.027*w
  const bank=high+(20.74-high)*clamp((-u-5.22)/5.94)
  y+=weight*(bank-y)
 }
 // Explanada al salir de la bóveda. Enrasar el cruce hasta las curvas de
 // las tapias para que el terraplén no invada la calle hacia el ferial.
 if(v>9&&v<19&&Math.abs(s)<10){
  const [u,w]=uv(x,z)
  const t=blend(Math.min((poolEnd+2-u)/1.4,(u+18)/2,(9-Math.abs(w))/2.7))
  y+=t*(20.62-.013*(u-poolEnd)-.002*w-y)
 }
 return y
}

// Los plátanos nacen en el talud, por encima de la cuneta blanca. Por
// detrás de la verja de la piscina se mezclan las coníferas y los chopos.
export const poolTrees=[
 [-48.93,-1033.15,3.54,true],[-53.54,-1027.79,4.16,true],
 [-58.55,-1016.75,4.77,true],[-64.38,-1009.73,4.86,true],
 [-69.1,-1007.46,3.39,true],[-70.73,-1000.09,4.47,true],[-75.01,-997.21,3.65,true],
 [-81.87,-985.87,4.08,true],[-86.1,-982.04,3.6,false],[-90.31,-979.79,4.34,true],
 [-95.16,-977.49,3.86,false],[-102.92,-979.11,4.56,true],
 [-71.12,-1025.07,4.81,false],[-74.84,-1020.97,4.36,true],
 [-83.18,-1011.01,4.34,false],[-94.5,-1000.4,4.23,true],[-102.2,-993.4,4.18,false]
]

// Bolsillo de hierba entre la bajada, el camino y el solar de piedra.
export const meadow=[
 [-84.9,-1063.55],[-76.13,-1056.68],[-64.4,-1044.4],[-57.48,-1039.61],
 [-55,-1038.68],[-53.32,-1038.74],[-51.81,-1039.58],[-46.1,-1045.29],
 [-39.36,-1054.82],[-80.9,-1077.11],[-86.31,-1065.13]
]
// La franja verde bajo el quitamiedos sustituye al asfalto continuo
// del polígono viario. La boca del paso inferior queda fuera de ella.
export const bank=[
 [-77.6,-999.1],[-69.1,-1009.5],[-58.16,-1022.87],[-48.8,-1036.09],
 [-41.96,-1043.35],[-38.74,-1042.95],[-37.07,-1040.56],
 [-51.72,-1018.62],[-70.83,-991.59]
]
// La hierba llega hasta las albardillas. El recorte de la calzada
// inferior separa ambos lados del terraplén.
function point(u,v){
 const [x,,z]=pt(u,0,v)
 return [x,z]
}
// Los dos retornos siguen la tangente de la piedra y giran hacia la calle.
// El centro del murete queda medio espesor detrás del borde de la calzada.
const foot=s=>point(poolEnd+.04,laneEdge(poolEnd,s)+s*.13)
const towardsPool=[foot(-1),[-77.38,-998.08],[-77.6,-998.32],
 [-77.71,-998.56],[-77.73,-998.77],[-77.69,-998.96],bank[0]]
const towardsFair=[foot(1),[-83.82,-989.18],[-84.4,-989.25],[-85.54,-989.26],
 [-86.87,-989.12],[-88.8,-988.7],[-93.5,-986],[-97.8,-983.62]]
export const abutmentGrass=[...towardsPool,point(-11.8,-10),point(-5.86,-9),
 point(-5.86,7),point(-8.75,11),point(-12.68,9),...towardsFair.slice(0,4).reverse()]
export const junction=[...towardsPool,[-81.9,-999.3],[-87.75,-992.1],...towardsFair.slice(0,5).reverse()]
export const poolPath=[[serviceGate.x,serviceGate.z],[-88.67,-1001],[-94.38,-1006.65],[-101.2,-1012.8],[-107.45,-1019.62]]

// El seto remata la esquina, dejando a la vista la malla que llega a la
// cancela. Al otro lado de Mayor la tapia blanca gira camino del ferial.
export const poolReturn={pts:towardsPool,type:'low',base:'white',height:.38,color:0xf8f7ed,curve:true}
export const fairReturn={pts:towardsFair,type:'low',base:'white',height:1.23,color:0xfcfaf4,curve:true}
export const poolFences=[
 {pts:[[-60.41,-1030.36],[-74.5,-1013.05]],type:'mesh',base:'white',baseHeight:.31,height:1.9,color:0x626959,hedge:5.7},
 poolReturn,
 {pts:[bank[3],bank[4]],type:'low',base:'white',height:.34,color:0xf8f7ed},
 fairReturn,
 {pts:[[-97.8,-983.62],[-99.2,-982.88]],type:'gate',height:1.81,color:0x435047,grille:true},
 {pts:[[-99.2,-982.88],[-105.55,-979.72]],type:'low',base:'white',height:1.58,color:0xfcfaf4},
 {pts:[[-105.55,-979.72],[-108.55,-978.21]],type:'rail',height:1.7,baseHeight:1.06,baseColor:0xefe9d7,color:0x74452d}
]

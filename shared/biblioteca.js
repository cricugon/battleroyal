import {along,gate,garden,gardenY,railings,roadside,tableOutline,tablePoint} from '../libraryGround.js'

// Paños escalonados. La altura sobre la acera cambia tanto en la cuesta
// del colegio como en el muro de contención frente a la carretera.
export function* stoneRuns(meshHeight){
 for(const [a,b,n] of railings){
  const {l,at}=along(a,b)
  for(let i=0;i<n;i++){
   const p=at(i*l/n),q=at((i+1)*l/n),center=at((i+.5)*l/n)
   const curb=a===garden[1] ? .46 : .62
   yield [p,q,Math.max(gardenY(...center)+.36,meshHeight(...center)+curb)]
  }
 }
}

export const board=roadside.at(20.64,.42)
export const powerPoles=[
 [...roadside.at(5.55,.47),.13,5.48],
 [...roadside.at(9.46,.51),.112,5.17],
 [66.39,-1094.86,.13,6.02]
]
export const curvedLamps=[
 [...roadside.at(14.03,3.54),.097,6.42],
 [70.35,-1165.34,.097,6.42],
 [83.72,-1191.56,.097,6.42],[96.44,-1216.79,.097,6.42]
]
export const avenueLamps=[[51.86,-1124.37],[55.76,-1115.69],[63.42,-1098.39],[66.72,-1090.77],[70.96,-1083.11]]
export const avenueTrees=[[49.447,-1130.177],[53.03,-1121.55],[56.26,-1114.04],[61.59,-1102.22],[65.13,-1094.61],[69.42,-1086.41]]
export const local=(u,v)=>[68+.946*u+.324*v,-1119-.324*u+.946*v]
export const entrySeat=[-5.64,12.41,0,1],entryLamp=[-2.95,10.55]
export const pollard=local(-8.57,12.73)
const tower=local(3.44,16.6),deckY=gardenY(...tower)
export const bridgePosts=[
 ...[17.9,18.55,19.2,19.7].map(v=>[...local(3.44,v),.43]),
 ...[2.78,2.13,1.48,1.04].map(u=>[...local(u,19.7),.43])
]
// La pasarela de madera se comba entre las dos torres. Su extremo
// desemboca en una rampa que baja hacia la entrada del parque.
export function* climbingDeck(){
 const point=(u,v,h)=>{
  const [x,z]=local(3.44-u,16.6+v)
  return [x,deckY+h,z]
 }
 const board=(u,v,h,U,V,H)=>[point(u,v,h),point(U,v,H),point(U,V,H),point(u,V,h)]
 for(let i=0;i<9;i++){
  const v=.72+i*.214,w=v+.202
  const h=t=>1.2-.22*Math.sin(Math.PI*(t-.72)/1.926)
  yield [point(-.43,v,h(v)),point(.43,v,h(v)),point(.43,w,h(w)),point(-.43,w,h(w))]
 }
 yield board(-.52,2.64,1.2,.52,3.56,1.2)
 for(let i=0;i<8;i++){
  const u=.52+i*.25
  yield board(u,2.71,1.2-.12*i,u+.24,3.49,1.2-.12*(i+.96))
 }
}
export const libraryPosts=[
 ...bridgePosts,
 [...local(...entryLamp),.1,3.45,.054],
 ...[-.689,0,.689].map(u=>[...local(entrySeat[0]+u,entrySeat[1]),.32,.484]),
 ...powerPoles,...curvedLamps,...avenueLamps.map(p=>[...p,.1,3.45,.054]),...avenueTrees.map(p=>[...p,.134,3,.1]),
 ...[-.89,.89].map(i=>[...roadside.at(20.64+i,.42),.074,2.52])
]

// Ala encalada al pie de la pista. Los faldones de teja bajan hasta la
// ventana de la mesa y se encuentran con la torre de dos plantas al fondo.
export const wingTop=25.58
export function lowWing(pts){
 const [a,b,c,d]=[pts[7],pts[8],pts[9],pts[10]]
 const [A,B,C,D]=[a,b,c,d].map(([x,z])=>[x,wingTop+.09,z])
 const u=[76.41,26.85,-1092.86],v=[85.22,26.85,-1098.86]
 return {walls:[[a,b],[b,c],[c,d]],tiles:[[B,C,u],[C,D,v],[C,v,u],[D,A,v],[A,B,u],[A,u,v]],u,v}
}

export function libraryObstacles({barrier,face,meshHeight},pts){
 const point=([x,z],h)=>[x,h,z]
 const panel=(a,b,h,base=16)=>face([point(a,base),point(b,base),point(b,h),point(a,h)])
 function block(a,b,r,h){
  const {l,at}=along(a,b)
  const p=at(0,r),q=at(l,r),s=at(l,-r),t=at(0,-r)
  barrier(a,b,r)
  panel(p,q,h);panel(q,s,h);panel(s,t,h);panel(t,p,h)
  face([p,q,s,t].map(v=>point(v,h)))
 }
 // Las balas pueden pasar entre las barras por encima del zócalo.
 for(const [a,b,h] of stoneRuns(meshHeight))block(a,b,.18,h+.02)
 panel(garden[2],garden[3],25.39)
 for(const plank of climbingDeck())face(plank)
 for(const v of gate){
  const {dx,dz}=along(...gate)
  const side=s=>[v[0]+s*dx,v[1]+s*dz]
  block(side(-.25),side(.25),.25,gardenY(...v)+1.98)
 }
 const h=gardenY(...tableOutline[0])+.76
 face(tableOutline.map(v=>point(v,h)))
 face(tableOutline.map(v=>point(v,h-.085)))
 for(let i=0;i<4;i++)panel(tableOutline[i],tableOutline[(i+1)%4],h,h-.085)
 for(const u of [-.85,.85])panel(tablePoint(u,-.58),tablePoint(u,.58),h-.085,h-.76)
 const base=meshHeight(...board)
 panel(roadside.at(19.73,.42),roadside.at(21.55,.42),base+2.42,base+1.23)
 const {walls,tiles}=lowWing(pts)
 for(const [a,b] of walls)panel(a,b,wingTop+.09)
 panel(pts[7],pts[10],27.47,wingTop)
 for(const t of tiles)face(t)
}

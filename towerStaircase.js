import {addTex,face,lod,materials,tint} from './geometry.js'
import {shaft,spindle,base,top,stairFaces,treads} from './shared/spiral.js'

const oak=0x734326,dark=0x402218,bronze=0xad7e45,iron=0x3c3028,stone=0xe6d4b8
const {left,right,front,back}=shaft
const {u,v}=spindle

// Indicaciones sobre las dos puertas vecinas, vistas desde el coro.
function plaques(w){
 if(!materials.towerSign)addTex('towerSign',512,192,(g,width,height)=>{
  g.fillStyle='#452517';g.fillRect(0,0,width,height)
  g.fillStyle=g.strokeStyle='#ffdc95'
  g.font='bold 54px Georgia, serif';g.textAlign='center';g.textBaseline='middle'
  g.lineWidth=3
  for(const [text,y] of [['↑  CAMPANARIO',48],['↓  NAVE',144]]){
   g.strokeRect(7,y-42,width-14,84)
   g.fillText(text,width/2,y+2,456)
  }
 })
 for(const [a,i] of [[3.06,1],[4.48,0]]){
  w.box(a,5.555,.266,1.025,.207,.04,dark)
  face([[a-.5,5.463],[a+.5,5.463],[a+.5,5.648],[a-.5,5.648]].map(([x,h])=>w.pt(x,h,.288)),
   0xffffff,'towerSign',[0,i*.5,1,i*.5,1,i*.5+.5,0,i*.5+.5])
 }
}

function wood(f,points,col,scale){
 face(points.map(([x,z,y])=>f.pt(x,y,z)),col,'churchTimber',points.flatMap(([x,z])=>[x/scale,z/scale]))
}

export function towerStaircase(f,w){
 const {box,rod}=f
 const depth=front-back,middle=(front+back)/2
 // El tabique entre los antiguos tramos termina en el eje del caracol.
 box((u+.16)/2,4.30,v,.16-u,2.36,.14,stone)
 box((right+.02)/2,base-.073,-3.06,.02-right,.146,1.28,oak)
 box(-1.928,6.531,front+.075,2.73,5.14,.15,stone)
 box(-1.928,6.531,back-.075,2.73,5.14,.15,stone)
 box(left-.116,6.531,middle,.232,5.14,depth,0xe3ceae)
 box(right+.092,7.29,middle,.184,3.62,depth,stone)
 // Los remates salvan el pequeño retranqueo entre el fuste y el cuerpo de campanas.
 for(const s of [-1,1]){
  const z=s===1?front:back
  box(-1.928,3.937,z+s*.092,2.729,.052,.194,oak)
  box(-1.928,5.56,z+s*.17,2.808,.16,.34,stone)
 }
 box(-3.419,3.94,middle,.26,.061,depth,oak)
 box(-.317,5.519,middle,.523,.088,depth,oak)
 box(-.314,5.457,-3.06,.518,.09,1.288,oak)
 rod(u,base-.081,v,u,top+.91,v,spindle.r,oak,14)
 for(const h of [base+.02,4.95,6.38,8.29,top+.039,top+.79])
  rod(u,h,v,u,h+.063,v,spindle.r+.009,iron,14)
 rod(u,top+.89,v,u,top+.931,v,.169,bronze,14,.111)
 rod(u,top+.931,v,u,top+.988,v,.111,oak,14,.025)
 stairFaces((points,side,n)=>{
  if(side==='top')wood(f,points,n%2?0xf9e0c3:0xf5cda9,1.73)
  else face(points.map(([a,b,y])=>f.pt(a,y,b)),side==='riser'?0x77412b:dark)
 })
 // Media planta de tablones en la salida. El lado libre mira a tres arcos.
 box((left+u)/2,top-.069,middle,u-left,.133,depth,dark)
 wood(f,[[left,front,top],[u,front,top],[u,back,top],[left,back,top]],0xffe6ce,1.974)
 for(const y of [top+.145,top+.83])box(u,y,(back+v)/2,.072,.077,v-back,oak)
 for(let i=0;i<6;i++)rod(u,top,back+.052+.171*i,u,top+.817,back+.052+.171*i,.019,iron,6)

 lod(1)
 plaques(w)
 for(const {n,h,rim} of treads){
  if(n===0)continue
  const [a,b]=rim[0]
  rod(u,h+.002,v,a,h+.002,b,.013,bronze,5)
  // Pasamanos curvo siguiendo los cambios de dirección del muro.
  if(n>3&&n<35)for(let k=1;k<rim.length;k++){
   const point=(p,i)=>[u+(p[0]-u)*.931,h+.77+.17*i/(rim.length-1),v+(p[1]-v)*.931]
   rod(...point(rim[k-1],k-1),...point(rim[k],k),.034,oak,7)
   if(n%3===0)rod(...point(rim[k-1],k-1),a,h+.687,b,.014,iron,5)
  }
 }
 for(const [x,h,z,sign] of [[-2.85,5.72,front,-1],[-2.85,7.26,back,1],[-1.03,8.27,back,1]]){
  const d=z+sign*.106
  box(x,h,z,.122,.292,.058,iron)
  box(x,h-.16,d,.146,.039,.219,bronze)
  rod(x,h+.125,d,x,h+.221,d,.128,dark,8,.029)
  f.plane(x,h,d,.132,.276,0xffedb5,'churchLight')
  f.plane(x,h,d+.013*sign,.948,.944,0xffffff,'churchGlow')
  for(const s of [-1,1])rod(x+s*.071,h-.141,d,x+s*.071,h+.154,d,.01,tint(iron,1.35),5)
 }
 lod(0)
}

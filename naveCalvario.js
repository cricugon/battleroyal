// Mayor y la Fragua. La fachada de los dos portones da a la era.
import {barrier,prng} from './world.js'
import {blob,chunk,face,frame,lod,materials,tint,tube} from './geometry.js'
import {grassMap,shade} from './surfaces.js'
import {front,rear,slopes,facades,shelf,edge,returns,crowns,grilleTop,naveObstacles} from './shared/naveCalvario.js'
import {gate,fence} from './shared/calvario.js'

const iron=0x37302a,white=0xf5f2e9
function span([x,z],[u,v]){
 const L=Math.hypot(u-x,v-z)
 return {...frame(x,0,z,(u-x)/L,(v-z)/L),L}
}
const flat=([x,,z])=>[x,z]
const length=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])

function shell(){
 lod(5)
 for(const [i,[a,b,c,d]] of facades.entries()){
  const clean=i<2,wall=clean?white:i===2?0xd4cab2:0xe6e1d6
  const L=length(a,b)/4.3
  const strip=([x,,z],y)=>[x,y,z]
  const heights=[[46,46,.31],[48.82,48.82,clean?.83:.51],[49.77,49.77,.91],
   [d[1]-.34,c[1]-.34,1],[d[1],c[1],clean?.91:.71]]
  for(let j=1;j<heights.length;j++){
   const [u,v,s]=heights[j-1],[U,V,S]=heights[j]
   face([strip(a,u),strip(b,v),strip(b,V),strip(a,U)],shade(wall,[s,s,S,S]),
    clean?'plaster':'old',[0,u/4.3,L,v/4.3,L,V/4.3,0,U/4.3])
  }
 }
 for(const [i,[a,b,c,d]] of slopes.entries()){
  const w=length(a,b)/2.54,h=length(d,a)/4
  if(i===2){face(slopes[i],white,'old',[0,.4,0,0,h,0,h,.4]);continue}
  const color=i===3?0xb7b4a9:i===0?0xc88054:0xa94e37
  face(slopes[i],color,'sheetMetal',[0,0,w,0,w,h,0,h])
  for(const [p,q] of [[a,b],[d,c],[a,d]])tube(p,q,.064,.064,tint(color,.85),6)
 }
 tube(front[4],rear[4],.067,.067,0x8e8676,6)
 lod(0)
}

function gateLeaf(f,x,y,w,h,color,entry){
 const {plane:p,box,rod}=f
 p(x,y+h/2,.016,w+.11,h+.16,0x3e382f)
 const W=w/2
 for(const s of [-1,1]){
  p(x+s*W*.5,y+h/2,.039,W-.044,h,color,'sheetMetal')
  box(x+s*.028,y+h/2,.067,.041,h,.06,tint(color,.61))
  box(x+s*(W+.063),y+h/2,.071,.122,h+.18,.155,entry?white:0xbdb7a5)
 }
 box(x,y+h+.152,.105,w+.29,.238,.33,entry?white:0xc9c1ad)
 box(x,y+h-.037,.115,w+.02,.08,.23,tint(color,.4))
 if(entry){
  const u=x-.614
  box(u,y+1.068,.067,1.08,2.1,.059,0x707b7f)
  p(u,y+1.068,.101,1.013,2.043,color,'sheetMetal')
  box(u+.412,y+1,.127,.072,.227,.072,iron)
  rod(u+.42,y+1.03,.187,u+.28,y+1.03,.187,.021,0xb0a496)
 }
 lod(1)
 for(const s of [-1,1]){
  for(const k of [.31,1.84,h-.27])box(x+s*(W-.11),y+k,.068,.179,.076,.065,0x6a6256)
  for(let i=1;i<16;i++)box(x+s*(i*W/16),y+h/2,.057,.024,h-.13,.041,tint(color,1.13))
 }
 if(!entry){
  box(x+.03,y+1.04,.105,.32,.066,.076,iron)
  box(x+.064,y+.99,.143,.078,.115,.077,0xa37e3c)
 }
 lod(0)
}

function bars(f,x,y,w,h){
 const {box,plane,rod}=f
 plane(x,y,.014,w+.194,h+.139,0x736b5b,'old',2.52)
 plane(x,y,.032,w,h,0x868787,'glass')
 box(x,y-h/2-.032,.068,w+.135,.074,.17,0xafa699)
 for(const s of [-1,1]){
  box(x+s*w/2,y,.083,.045,h+.032,.125,iron)
  box(x,y+s*h*.416,.123,w,.038,.049,iron)
 }
 lod(1)
 for(let i=1;i<8;i++)rod(x+w*(i/8-.5),y-h/2,.132,x+w*(i/8-.5),y+h/2,.132,.016,iron,5)
 lod(0)
}

function details(){
 const frontWall=span(flat(front[0]),flat(front[4]))
 const west=span(flat(rear[0]),flat(front[0]))
 const back=span(flat(rear[4]),flat(rear[0]))
 gateLeaf(frontWall,3.54,48.93,4.52,4.07,0xadbabe,true)
 gateLeaf(frontWall,12.42,49.18,4.79,3.49,0x82ab98,false)
 // Cajetín y tubo de acometida exterior sobre el dintel.
 frontWall.box(7.51,53.42,.156,1.05,1.31,.332,0xe2dfd5)
 frontWall.plane(7.51,53.42,.328,.92,1.18,0xf3efe4,'old',2.1)
 frontWall.rod(6.51,52.61,.111,6.51,53.48,.111,.032,0x756d61)
 frontWall.rod(6.51,53.48,.111,7.06,53.48,.111,.032,0x756d61)
 bars(west,4.87,50.43,.88,1.14)
 bars(west,4.87,53.16,.83,1.08)
 bars(west,16.32,50.57,.79,1.15)
 bars(back,10.03,50.49,.87,1.12)
 bars(back,14.18,50.32,.81,1.05)
 const {box,plane,rod,L}=west
 box(10.03,50.4,.046,1.48,2.67,.118,0x6d6a64)
 plane(10.03,50.4,.111,1.362,2.59,0x9ca6a8,'sheetMetal')
 box(10.03,49.067,.184,1.56,.156,.38,0xa59b85)
 rod(10.49,50.12,.154,10.49,50.36,.154,.023,iron)
 rod(.08,52.45,.107,L*.45,52.26,.107,.019,iron)
 rod(L*.45,52.26,.107,L*.85,52.48,.107,.019,iron)
 rod(L*.85,52.48,.107,L*.85,51.57,.107,.019,iron)
 rod(.1,52.45,.107,.1,48.66,.107,.037,0x756e61)
 rod(.04,54.79,.084,L-.02,54.79,.084,.093,0x898171)
}

function retainingWall(){
 const R=prng(6681)
 if(!materials.taludMayor){
  materials.taludMayor=materials.std.clone()
  materials.taludMayor.map=grassMap
 }
 for(const [i,panel] of shelf.entries()){
  const c=i<5?0xc2bdb2:i<7?0xb7ab91:0xd9ddb2
  const bank=i>=7
  face(panel,c,bank?'taludMayor':'plaster',panel.flatMap(([x,,z])=>[x/3.5,z/3.5]))
  if(!bank)continue
  // Briznas aisladas entre las rodadas en la transición a la era.
  lod(1)
  const [a,b,d]=panel
  for(let k=0;k<34;k++){
   const m=R(),n=R()*(1-m)
   const [x,y,z]=a.map((v,j)=>v+(b[j]-v)*m+(d[j]-v)*n)
   for(let j=0;j<4;j++){
    const lean=(R()-.5)*.24
    face([[x-.028,y-.018,z],[x+.027,y-.018,z+.021],[x+lean,y+.05+R()*.115,z+R()*.078]],
     shade(j%2?0x838436:0x9a8f4e,[.36,.62,1.2]))
   }
  }
  lod(0)
 }
 for(let i=1;i<edge.length;i++){
  const a=edge[i-1],b=edge[i]
  const [x,y,z]=a,[u,h,v]=b,L=length(a,b),n=Math.ceil(L/.425)
  const cut=([x,y,z])=>[x,y-2.27,z]
  face([cut(a),cut(b),b,a],shade(0xa89885,[.47,.47,1,1]),'rock',[0,0,L/2.35,0,L/2.35,.96,0,.96])
  if(i>=6)continue
  lod(1)
  for(let j=0;j<n;j++){
   const t=(j+.5)/n
   const size=i<3?.05:.11
   blob(x+(u-x)*t,y+(h-y)*t-.043,z+(v-z)*t,.15+R()*.133,
    size*(.68+R()),.149+R()*.108,tint(0xa58f74,.68+R()*.53),0,.22,R)
  }
  lod(0)
 }
}

function yard(){
 // El murete de bloque al fondo del rellano cierra el paso a la finca.
 function wall(a,b,top,texture,color){
  const f=span(a,b),l=f.L,y=top-2.05
  for(const s of [-1,1])f.plane(l/2,y,s*.132,l,4.1,color,texture,texture==='cinder'?1.66:2.5)
  for(const x of [0,l])f.box(x,y,0,.034,4.1,.264,color)
  f.box(l/2,top-.042,0,l,.092,.29,tint(color,.93))
 }
 wall(...returns.map(flat),51.14,'cinder',0xc2bdb2)
 const {L,box,rod,plane}=span(...gate)
 const green=0x427737
 for(const x of [0,L*.5,L])box(x,grilleTop-1.25,0,.098,2.53,.124,0x2d4435)
 for(const y of [grilleTop,grilleTop-.861])box(L/2,y,0,L,.069,.083,0x29442d)
 for(const s of [-1,1])plane(L/2,grilleTop-1.7,s*.035,L,1.681,green,'plaster',1.64)
 for(let i=1;i<39;i++)rod(L*i/39,grilleTop-.87,0,L*i/39,grilleTop,0,.018,0x324a33,5)
 for(let i=0;i<crowns.length;i++)wall(fence[i],fence[i+1],crowns[i],i>1?'rock':'old',i>1?0xc4b49d:0xc2b391)
}

export function naveCalvario(){
 chunk(137,-720)
 shell()
 details()
 retainingWall()
 chunk(151,-710)
 yard()
 naveObstacles({barrier})
}

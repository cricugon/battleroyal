import {chunk,face,frame,tube,tint,lod} from './geometry.js'
import {barrier,ground,solid,prng} from './world.js'
import {shopFront,room,rail,canopy,ceiling,roof,slab,deckFaces,deckEdges,roofFaces,
 front,posts,well,eye,eyeRadius,at,along,pairs,panel,flatFaces,laneWall,laneFacade,serviceFence,serviceItems,
 barrel,tower,towerRadius,sideTower,eastShed,shadePosts,shadePanels,shadePoint,fairObstacles} from './shared/fair.js'
import {fairWallObstacles} from './shared/fairWall.js'
import {fairWall} from './fairWall.js'
import {fairService} from './fairService.js'
import {fairFinishes,notice} from './fairFinishes.js'
import {cypress} from './cypress.js'

const blue=0x214391,edge=0x3559a1,navy=0x112651,yellow=0xffc42c,white=0xf6f2e8
const cream=0xf7deba,iron=0x5a5a55,metal=0xa7afb5
const {cos,sin,PI,hypot}=Math
function alongWall(a,b,y=0,reverse=false){
 const l=hypot(b[0]-a[0],b[1]-a[1]),s=reverse?-1/l:1/l
 const [x,z]=along(a,b,.5)
 return {...frame(x,y,z,(b[0]-a[0])*s,(b[1]-a[1])*s),l}
}
function sign(f,x,y,d,w,h,id){
 const [p,uv]=notice(f,x,y,d,w,h,id)
 face(p,0xffffff,'fairSigns',uv)
}
function paving(pts,color,k='fairStone',size=3.15){
 face(pts,color,k,pts.flatMap(([x,,z])=>[(x+.33*z)/size,(z-.33*x)/size]))
}
function wall(a,b,base,top,c){
 const u=hypot(b[0]-a[0],b[1]-a[1])/2.68,v=(top-base)/2.68
 face(panel(a,b,base,top),{corners:[.71,.71,1,1].map(s=>tint(c,s))},'fairRender',[0,0,u,0,u,v,0,v])
}
function pavingAndCanopy(){
 chunk(...eye,4)
 for(const tri of deckFaces)paving(tri,0xd7b681)
 for(const [a,b] of pairs(front))face(panel(a,b,19.37,slab),yellow)
 deckEdges((pts,tag)=>{
  if(tag==='yellow')face(pts,yellow)
  else paving(pts,tag==='ramp'?0xbeb9ad:0xd9c699)
 })
 for(const [a,b] of [[front.at(-1),[-133.28,-978.15]],[front[0],shopFront[0]]])
  face(panel(a,b,19.38,slab),yellow)
 for(const tri of roofFaces){
  paving(tri,0xfffcf8,'fairRender',4.4)
  paving(tri.map(([x,,z])=>[x,roof,z]),0xc3c7c9,'plaster',4)
 }
 for(const loop of [canopy,well])for(const [a,b] of pairs(loop,true)){
  face(panel(a,b,ceiling,roof),blue)
  face(panel(a,b,roof,roof+.047),edge)
 }
 // Edge flashing, handrails and protective collars on the dark blue posts.
 lod(0)
 for(const [a,b] of pairs(front)){
  const {box,l}=alongWall(a,b,ceiling)
  box(0,.026,-.008,l+.017,.052,.054,navy)
  box(0,.292,-.008,l+.018,.025,.048,edge)
 }
 for(const [x,z] of posts){
  tube([x,slab,z],[x,ceiling,z],.069,.069,blue,10)
  for(const h of [slab,ceiling-.058])tube([x,h,z],[x,h+.058,z],.094,.094,navy,9)
 }
 const p=(a,h)=>at(a,a[2]+h)
 for(const [a,b] of pairs(rail))for(const h of [.46,.98])tube(p(a,h),p(b,h),.024,.024,edge,7)
 for(let i=0;i<rail.length;i+=2){
  const a=rail[i]
  tube(p(a,-.045),p(a,.98),.029,.029,blue,7)
  tube(p(a,.002),p(a,.03),.078,.078,navy,6)
 }
}
function skylight(){
 // The built version has a circular opening crossed by turquoise translucent
 // roof panels. Clip each strip to the ring rather than covering the opening.
 const [x,z]=eye,r=eyeRadius
 const f=frame(x,roof,z,.952,.306)
 const pt=(u,v)=>f.pt(u,.33+.028*v,v)
 const w=u=>Math.sqrt(Math.max(0,r*r-u*u))
 lod(4)
 for(const [a,b] of pairs(well,true)){
  face(panel(a,b,roof+.047,roof+.242),0xa97855)
  const out=([X,Z])=>[x+(X-x)*1.046,z+(Z-z)*1.046]
  face([at(a,roof+.242),at(b,roof+.242),at(out(b),roof+.242),at(out(a),roof+.242)],0xb6b8b2)
 }
 for(let i=0;i<48;i++){
  const u=r*Math.sin(PI*(i/48-.5)),v=r*Math.sin(PI*((i+1)/48-.5))
  const a=w(u),b=w(v)
  const pts=[pt(u,-a),pt(v,-b),pt(v,b),pt(u,a)]
  const col=i<20?0x5ee3e4:i<30?0x9fecf4:0xdbeaf4
  face(pts,col,'fairGlass',[u,-a,v,-b,v,b,u,a])
 }
 lod(0)
 for(let i=-3;i<=3;i++){
  const u=i*.68,l=w(u)
  f.box(u,.257,0,.082,.14,l*2,0xeaf0ea)
  f.box(0,.31+.028*u,u,2*l,.064,.068,0x93bdcb)
 }
 for(let i=-2;i<=2;i++){
  const v=i*1.03
  f.box(0,.148,v,2*w(v),.121,.116,0xf4f5ee)
 }
}
function caseta(a,b,id){
 const f=alongWall(a,b,slab,true),{box,plane,l}=f
 const w=l-.82
 // Recessed burgundy shutters with a wicket door and a clerestory.
 box(0,1.52,.012,w+.2,3.04,.034,0x483a35)
 plane(0,1.145,.04,w,2.29,0xffffff,'fairDoor')
 box(0,2.54,.038,w,.49,.032,0x8e9b91)
 for(const s of [-1,1]){
  box(s*(w+.091)*.5,1.5,.075,.105,3.03,.168,cream)
  box(s*(w+.014)*.5,1.4,.061,.031,2.79,.037,iron)
 }
 box(0,2.89,.083,w+.19,.18,.186,cream)
 for(let i=0;i<=3;i++)box(0,2.295+i*.166,.067,w,.024,.044,0xb7b9ac)
 box(0,2.55,.072,.028,.51,.04,metal)
 box(0,2.552,.108,.395,.215,.04,0xe3dbc9)
 sign(f,0,2.552,.132,.386,.2,id)
 lod(1)
 for(const x of [-.54,.39]){
  box(x,1.04,.048,.016,2.08,.015,0x281618)
  box(x+.016,1.04,.052,.009,2.08,.012,0x966d63)
 }
 box(-.074,2.08,.05,.937,.017,.017,0x281618)
 box(-.484,1.04,.073,.052,.164,.038,0x998365)
 box(-.423,1.067,.106,.133,.027,.039,0xbdb9a4)
 plane(0,.058,.062,w,.08,0x39211b)
 for(let i=0;i<3;i++)box(.392,.284+i*.743,.063,.024,.085,.025,iron)
 lod(0)
 // Recessed luminaires in the white soffit.
 f.rod(0,3.156,1.58,0,3.19,1.58,.198,0xcac7b7,14)
 f.rod(0,3.15,1.58,0,3.157,1.58,.171,0xfffcdd,14)
}
function stalls(){
 chunk(-153,-982,4)
 for(const [a,b] of pairs(room,true))wall(a,b,18.75,ceiling,a===laneFacade[0]?white:cream)
 lod(0)
 for(let i=0;i<5;i++)caseta(shopFront[i],shopFront[i+1],i)
 const [a,b]=shopFront.slice(-2)
 for(let i=0;i<3;i++){
  const u=along(a,b,i/3),v=along(a,b,(i+1)/3),f=alongWall(u,v,slab,true)
  if(i===0){caseta(u,v,5);continue}
  f.box(0,1.63,.011,4.14,2.32,.08,0x373a35)
  f.plane(0,1.67,.068,4.05,2.12,0xffffff,'fairDoor')
  f.box(0,.625,.167,4.33,.102,.456,0xe4ddca)
  for(let j=0;j<5;j++)f.box(0,2.26+j*.108,.09,4.18,.082,.066,0xaaa79c)
  for(let j of [-2,2]){
   f.rod(j,.68,.175,j,2.83,.175,.038,iron,6)
   f.rod(j,1.71,.19,j,2.41,.84,.025,iron,5)
  }
  f.box(0,2.48,.46,4.17,.094,.92,0x929891)
 }
}
function bunting(){
 const colors=[0xf1cf35,0xdb4127,0x269453,0x14729a,0xd86082,0xeee7d7]
 const rand=prng(279)
 lod(0)
 function strand(a,b,h){
  const n=Math.ceil(hypot(a[0]-b[0],a[1]-b[1])/.62)
  const p=t=>at(along(a,b,t),h-.16*Math.sin(t*PI))
  for(let i=0;i<4;i++)tube(p(i/4),p((i+1)/4),.004,.004,0x8f8475,3)
  for(let i=0;i<n;i++){
   const t=(i+.5)/n,[x,y,z]=p(t)
   face([p(t-.169/n),p(t+.169/n),[x+.088*rand(),y-.203-.065*rand(),z+.037]],colors[Math.floor(rand()*6)])
  }
 }
 for(const [a,b] of pairs(posts))strand(a,b,ceiling-.118)
 for(const j of [1,4,6,9,12])strand(posts[j],shopFront[j<6?j:5],ceiling-.058)
}
function entranceLane(){
 chunk(-137,-972,4)
 const [x,z]=tower
 const R=towerRadius
 for(const [a,b] of pairs(barrel,true)){
  wall(a,b,19.28,25.89,0xfefdfa)
  face(panel(a,b,25.89,26.61),blue)
  face(panel(a,b,26.61,26.84),navy)
  face(panel(a,b,26.84,26.99),edge)
 }
 for(const tri of flatFaces(barrel,26.99))face(tri,0x243650)
 lod(0)
 for(let i=0;i<32;i++){
  const p=i*PI/16,dx=cos(p),dz=sin(p)
  const f=frame(x+dx*(R+.03),25.89,z+dz*(R+.03),dz,-dx)
  f.box(0,.745,-.014,.045,.58,.066,blue)
  f.box(0,1.065,.024,.469,.074,.178,navy)
  for(const h of [.014,.66])f.box(0,h,0,.467,.038,.073,edge)
 }
 // Printed notices on the rounded end of the building and on the alley.
 const mounted=(p,y,w,h,id)=>{
  const dx=cos(p),dz=sin(p)
  const f=frame(x+dx*(R+.024),y,z+dz*(R+.024),dz,-dx)
  f.box(0,0,.01,w+.021,h+.021,.056,0xbfb8ab)
  sign(f,0,0,.042,w,h,id)
 }
 mounted(.63,22.69,1.86,.64,7)
 mounted(.55,21.5,.718,1.43,9)
 mounted(.04,22.84,.433,.34,6)
 const [a,b]=laneFacade
 const f=alongWall(a,b,0,true)
 // The side wall follows the lane grade. A thin band of glass bricks lights
 // the enclosed service rooms beneath the edge of the canopy.
 const y=ceiling-.358
 f.box(0,y,.024,f.l,.277,.072,0x8c9391)
 f.box(0,y-.167,.039,f.l,.042,.122,0xa9a89f)
 f.box(0,y+.169,.038,f.l,.064,.125,navy)
 for(let u=-f.l*.5;u<f.l*.5;u+=.22)f.box(u,y,.069,.015,.27,.018,0xd1dad3)
 for(let i=0;i<3;i++)sign(f,f.l/2-3.23-1.11*i,21.36,.033,.79,1.53,8+i)
 // White rendered boundary and inset, vertically ribbed gate south of the lane.
 for(const [i,[p,q]] of pairs(laneWall).entries()){
  const y=ground(...p),Y=ground(...q),l=hypot(q[0]-p[0],q[1]-p[1])
  const pt=(t,h,d)=>{
   const [u,v]=along(p,q,t)
   return [u+(q[1]-p[1])*d/l,y+(Y-y)*t+h,v-(q[0]-p[0])*d/l]
  }
  for(const d of [-.1,.1]){
   face([pt(0,-.52,d),pt(1,-.52,d),pt(1,2.045,d),pt(0,2.045,d)],i===1?0xffffff:0xfffdf3,
    i===1?'fairDoor':'fairRender',[0,0,l/3.2,0,l/3.2,1,0,1])
  }
  face([pt(0,2.045,-.1),pt(1,2.045,-.1),pt(1,2.045,.1),pt(0,2.045,.1)],i===1?0x532c24:white)
  if(i===1)for(const t of [0,.5,1])tube(pt(t,-.12,.104),pt(t,2.07,.104),.037,.037,0x3a2421,5)
  if(i===0){
   const poster=alongWall(p,q,0,true)
   sign(poster,0,y+1.17,.111,1.84,.705,7)
  }
 }
 for(const [X,Z] of sideTower){
  const chimney=frame(X,roof,Z)
  chimney.rod(0,-.07,0,0,1.915,0,.66,0xfffcf8,22)
  chimney.rod(0,1.914,0,0,2.32,0,.654,navy,22)
  for(const h of [1.941,2.06,2.18,2.295])chimney.rod(0,h,0,0,h+.033,0,.70,blue,22)
  chimney.rod(0,2.322,0,0,2.389,0,.757,0x213968,22)
 }
}
function accessShade(){
 chunk(-125,-985,4)
 for(const [a,b] of pairs(eastShed,true))wall(a,b,18.75,22.63,white)
 for(const tri of flatFaces(eastShed,22.63))paving(tri,0xbd5032,'tile',3.3)
 const f=alongWall(eastShed[3],eastShed[0])
 for(const u of [-2.4,.15,2.7]){
  f.plane(u,21.2,-.017,2.12,2.54,0x6a3926,'sheetMetal',2.4)
 }
 // Tensioned sail above the path between the side entrance and the lawn.
 for(const post of shadePosts){
  tube(at(post,ground(...post)-.21),at(post,23.69),.047,.047,iron,7)
 }
 lod(0)
 shadePanels((pts,uv)=>face(pts,0xf2e5c4,'fairCanvas',uv))
 for(const v of [0,1])for(let i=0;i<8;i++)
  tube(shadePoint(i/8,v),shadePoint((i+1)/8,v),.018,.018,0xac8d61,4)
}
function serviceBoundary(){
 chunk(...serviceFence[0],4)
 const point=(p,h)=>at(p,ground(...p)+h)
 for(const [i,[a,b]] of pairs(serviceFence).entries()){
  const p=point(a,-.09),q=point(b,-.09),u=point(b,2.05),v=point(a,2.05)
  face([p,q,u,v],i===0?0xffffff:0x9ca49a,i===0?'fairDoor':'cyclone',
   i===0?[0,0,1,0,1,1,0,1]:[0,0,8,0,8,6,0,6])
  tube(p,v,.043,.043,0x6a483d,6)
  tube(u,v,.028,.028,0x764437,6)
 }
 // Uneven undergrowth along the far bank, clear of the service gate.
 const random=prng(1436),f=alongWall(serviceFence.at(-1),serviceFence[1])
 for(let i=0;i<11;i++){
  const u=(i-5)*1.1,v=1.28+random()*.72,[x,,z]=f.pt(u,0,v)
  cypress(f,u,ground(x,z),v,1.56+random()*1.97,.78+random()*.53,.84,random)
 }
 lod(0)
 const [bin,reel,crate]=serviceItems.map(({x,z})=>frame(x,ground(x,z),z,.462,-.887))
 bin.rod(0,-.05,0,0,.68,0,.153,0x128791,10,.219)
 bin.rod(0,.68,0,0,.85,0,.227,0x22b3be,10,.135)
 bin.plane(0,.623,.218,.221,.095,0x0d4047)
 reel.rod(0,.015,0,0,.66,0,.26,0x856347,12)
 for(const y of [-.04,.626])reel.rod(0,y,0,0,y+.064,0,.45,0xac835f,16)
 for(let k=0;k<12;k++){
  const angle=k*PI/6
  reel.rod(.26*cos(angle),0,.26*sin(angle),.26*cos(angle),.64,.26*sin(angle),.012,0x523c28,5)
 }
 crate.box(0,.22,0,.59,.51,.51,0xb83920)
 for(const y of [.04,.43])crate.box(0,y,0,.634,.062,.56,0xe05d32)
 crate.plane(0,.481,0,.46,.016,0x652512)
}
export function fairground(){
 fairFinishes()
 fairWall()
 pavingAndCanopy()
 skylight()
 stalls()
 bunting()
 entranceLane()
 accessShade()
 serviceBoundary()
 fairService()
 const collision={ground,barrier,solid}
 fairObstacles(collision)
 fairWallObstacles(collision)
 lod(0)
}

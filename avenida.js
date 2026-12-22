import walks from './geo/sidewalks.json'
import {sidewalkCorners} from './shared/sidewalkCorners.js'
import streetTrees from './geo/streetTrees.json'
import {estancoTree} from './shared/mayor.js'
import {containers,glassBins,containerSolids} from './shared/containers.js'
import {avenueLamps,avenueTrees} from './shared/biblioteca.js'
import {frame,face,tint,lod,chunk,addTex,grain,blob} from './geometry.js'
import {dist,meshHeight,solid,prng,ground,blocked} from './world.js'
import {shade} from './surfaces.js'
import {plant} from './foliage.js'
const iron=0x323535
function walk(x,z,X,Z,width,yellow,gate,finish){
 const len=dist(x,z,X,Z),dx=(X-x)/len,dz=(Z-z)/len,tx=2.383
 chunk((x+X)/2,(z+Z)/2,0)
 const n=Math.ceil(len/.637),step=len/n,edge=width-.136
 const P=(u,d,h)=>{
  const a=x+dx*u-dz*d,b=z+dz*u+dx*d
  return [a,meshHeight(a,b)+h*(gate?.463:1),b]
 }
 for(let j=0;j<n;j++){
  const a=j*step,b=a+step
  const curb=yellow?(j%3===1?0xbe924a:0xdfa639):j%2?0xa9a397:0xbab5a8
  face([P(a,-.048,.116),P(a,edge,.083),P(b,edge,.083),P(b,-.048,.116)],shade(gate?0xc99c89:0xf8f5ed,[.626,1,1,.626]),finish||(gate?'pattern':'curb'),[a/tx,-.027,a/tx,edge/tx,b/tx,edge/tx,b/tx,-.027])
  face([P(a,edge,.088),P(a,width,.084),P(b,width,.084),P(b,edge,.088)],curb)
  face([P(a,width,.084),P(a,width,-.121),P(b,width,-.121),P(b,width,.084)],shade(curb,[.82,.21,.21,.82]))
  if(j===0||j===n-1){
   const t=j?b:a
   face([P(t,-.03,.116),P(t,-.03,-.122),P(t,width,-.122),P(t,width,.084)],0xb1a896)
  }
  if(j>0)face([P(a,edge,.09),P(a,width,.087),P(a+.009,width,.087),P(a+.009,edge,.09)],0x655e54)
 }
}
function tiledCorner({x,z,start,turn,from,to}){
 chunk(x,z)
 const n=Math.ceil(Math.abs(turn)/.25),center=[x,meshHeight(x,z)+.116,z]
 const point=(i,d,h)=>{
  const t=i/n,a=start+t*turn,r=from+(to-from)*t-d
  const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r
  return [X,meshHeight(X,Z)+h,Z]
 }
 for(let i=0;i<n;i++){
  const a=point(i,.136,.083),b=point(i+1,.136,.083)
  const c=point(i,0,.084),d=point(i+1,0,.084)
  const uv=([X,,Z])=>[(X-x)/2.383,(Z-z)/2.383]
  face([center,a,b],shade(0xf8f5ed,[.626,1,1]),'curb',[0,0,...uv(a),...uv(b)])
  face([a,c,d,b],0xbab5a8)
  face([c,point(i,0,-.121),point(i+1,0,-.121),d],shade(0xbab5a8,[.82,.21,.21,.82]))
 }
}
function treeWells(){
 // Align each lip with the local kerb, including the slope along the street.
 for(const [x,z,,,angle] of [...streetTrees,estancoTree]){
  if(angle===undefined)continue
  chunk(x,z)
  const {pt}=frame(x,0,z,Math.cos(angle),Math.sin(angle))
  const ring=(r,h)=>[[-r,-r],[-r,r],[r,r],[r,-r]].map(([u,v])=>{
   const [X,,Z]=pt(u,0,v)
   return [X,meshHeight(X,Z)+h-.023*v,Z]
  })
  const soil=ring(.228,.116),lip=ring(.278,.132),edge=ring(.278,.064)
  face(soil,0x624a35,'old',[0,0,0,.32,.32,.32,.32,0])
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   face([soil[i],soil[j],lip[j],lip[i]],0xc3b7a3)
   face([lip[i],lip[j],edge[j],edge[i]],0x877970)
  }
 }
}
function recycling(){
 for(const [x,z,r] of containerSolids())solid(x,z,r)
 for(const [x,z] of glassBins){
  chunk(x,z)
  const {rod,plane}=frame(x,meshHeight(x,z),z,-.8494,.52775)
  const green=0x48835a
  rod(0,-.076,0,0,.91,0,.786,green,16,.763)
  for(let i=0;i<6;i++){
   const a=i*Math.PI/12,b=a+Math.PI/12
   rod(0,.91+.84*Math.sin(a),0,0,.91+.84*Math.sin(b),0,.763*Math.cos(a),green,16,.763*Math.cos(b))
  }
  for(const s of [-1,1]){
   rod(0,1.262,s*.676,0,1.295,s*.743,.153,0x2d3b31,14)
   rod(s*.692,1.262,0,s*.752,1.295,0,.146,0x27342b,14)
   plane(0,.713,s*.773,.292,.36,0xe0e1c4)
  }
  rod(0,1.74,0,0,1.86,0,.044,iron)
 }
 for(const [x,z,rot,c,w,h,mark,rounded] of containers){
  chunk(x,z)
  const {box,rod,plane}=frame(x,meshHeight(x,z),z,Math.cos(rot),Math.sin(rot))
  const d=w<1?.63:.9,trim=tint(c,.73)
  if(rounded){
   // Recogida de envases en Mayor. Boca doble y remate abovedado.
   box(0,.086,0,w+.12,.166,d+.095,trim)
   box(0,(h-.435)/2,0,w,h-.435,d,c)
   for(const s of [-1,1]){
    rod(s*.327,h-.439,-d*.49,s*.327,h-.439,d*.49,.427,c,14)
    rod(s*.327,h-.342,d/2,s*.327,h-.342,d/2+.033,.155,trim,12)
    rod(s*.327,h-.342,d/2+.032,s*.327,h-.342,d/2+.041,.132,0x513e2c,12)
    box(s*w*.339,.54,d/2,.047,.876,.041,trim)
   }
   continue
  }
  box(0,h/2+.033,0,w-.047,h-.226,d-.029,c)
  box(0,h-.056,0,w,.114,d,trim)
  box(0,h-.012,0,w-.055,.062,d-.062,c)
  for(const s of [-1,1]){
   for(const v of [-1,1])rod(s*w*.33,.092,v*d*.36,s*w*.42,.092,v*d*.36,.093,iron,7)
   box(s*w*.429,h/2+.05,d*.49,.04,h-.24,.031,trim)
   rod(s*w*.455,h-.23,-d*.39,s*w*.455,h+.063,-d*.39,.024,iron,5)
  }
  rod(-w*.455,h+.063,-d*.39,w*.455,h+.063,-d*.39,.024,iron,5)
  if(mark){
   lod(1)
   box(0,h-.119,0,w+.028,.056,d+.042,trim)
   for(const s of [-1,1]){
    box(0,h-.234,s*.468,.47,.063,.078,trim)
    for(let i=0;i<11;i++){
     const a=i*Math.PI*2/11,b=a+Math.PI*2/11
     rod(.13*Math.cos(a),.695+.13*Math.sin(a),s*.438,.13*Math.cos(b),.695+.13*Math.sin(b),s*.438,.012,0xf2eed9,4)
    }
    plane(0,.492,s*.439,.32,.046,0xe6e1d0)
   }
   lod(0)
  }
  if(h>1.3){
   box(0,h-.21,d*.5,w*.66,.14,.037,trim)
   box(0,h-.215,d*.527,w*.601,.074,.022,0x292925)
  }
 }
}
function hump(x,z,w){
 chunk(x,z)
 const dx=.913302,dz=-.40728,n=Math.ceil(w/.249),step=w/n
 function P(a,d,h){
  const u=x+dx*a-dz*d,v=z+dz*a+dx*d
  return [u,meshHeight(u,v)+h,v]
 }
 for(let i=0;i<n;i++){
  const a=-w/2+i*step,b=a+step-.006
  for(let s=0;s<8;s++){
   const point=(u,j)=>P(u,(j-4)*.053,.066*Math.sin(j*Math.PI/8))
   face([point(a,s),point(a,s+1),point(b,s+1),point(b,s)],i%2===0&&s!==4?0xdbb344:0x454240)
  }
  if(i%2===0)for(let t of [-1,1]){
   let m=(a+b)*.5
   face([P(m-.036,t*.094-.036,.063),P(m-.036,t*.094+.036,.063),P(m+.036,t*.094+.036,.063),P(m+.036,t*.094-.036,.063)],0x6a5939)
  }
 }
}
export function avenues(scene,bench,lamp){
 for(let q of walks)walk(...q)
 for(const corner of sidewalkCorners.values())tiledCorner(corner)
 treeWells()
 recycling()
 hump(75.16,-1062.21,4.782);hump(52.95,-1111.57,5.02)
 const lampAt=(x,z)=>{chunk(x,z);lamp(x,z,meshHeight(x,z)+.066,3.555)}
 for(let [x,z] of avenueLamps)lampAt(x,z)
 // Señal de estacionamiento en la farola de la esquina del colegio.
 const [sx,sz]=avenueLamps.at(-1)
 const sign=frame(sx,meshHeight(sx,sz)+2.35,sz,.54,.842)
 sign.rod(0,0,.041,0,0,.084,.269,0xc3362c,24)
 sign.rod(0,0,.084,0,0,.09,.211,0x1957a1,24)
 sign.rod(-.164,.164,.091,.164,-.164,.091,.026,0xc3362c,6)
 const dx=-.409,dz=-.9125
 const along=(x,z,a,d)=>[x+dx*a-dz*d,z+dz*a+dx*d]
 const f=(t,d)=>along(71.91,-1060.86,t,d)
 const [bx,bz]=f(6.411,.497)
 chunk(bx,bz);bench(bx,bz,dx,dz)
 for(let [i,[x,z]] of [[...f(1.47,1.04)],[...f(8.014,1.046)],[...f(14.029,1.018)],[...f(19.49,1.004)],...[
  [104.617,-820.543],[58.02,-1094.11],[55.13,-1100.57],[52.042,-1107.53],[49,-1114.62],[46.09,-1121.32],...avenueTrees
 ]].entries()){
  if(blocked(x,z,.183))continue
  let y=meshHeight(x,z),g=frame(x,y+.101,z,dx,dz)
  chunk(x,z)
  g.box(0,.01,0,.544,.037,.531,0x927c5d);g.box(0,.042,0,.494,.032,.488,0x594630)
  solid(x,z,.134)
  let t=plant(scene,x,y,z,1.77,i<5?i+61:i+62)
  t.scale.set(.735,.813,.731)
  let rgb=t.children[1].geometry.attributes.color
  for(let k=0;k<rgb.count;k++)rgb.setXYZ(k,rgb.getX(k)*.747,rgb.getY(k)*.776,rgb.getZ(k)*.601)
 }
 // Rectangular green street bins at the foot of the block walls.
 for(let [x,z,rot] of [[-134.62,-887.33,-.441],[34.6,-900.226,-.826]]){
  if(blocked(x,z,.45))continue
  chunk(x,z,0)
  const {box,rod}=frame(x,meshHeight(x,z),z,Math.cos(rot),Math.sin(rot))
  for(let u of [-.495,.495]){
   solid(x+u*Math.cos(rot),z+u*Math.sin(rot),.38)
   for(let v of [-.298,.298])rod(u-.053,.108,v,u+.053,.108,v,.094,iron,8)
   box(u,.987,0,.075,.094,.92,iron)
  }
  box(0,.64,0,1.224,.948,.767,0x4c6446)
  box(0,1.118,0,1.322,.112,.874,0x344c39)
  for(let j=-2;j<=2;j++)box(j*.239,1.181,0,.038,.033,.78,0x536953)
 }
}

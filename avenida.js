import walks from './geo/sidewalks.json'
import {frame,face,tint,lod,chunk,addTex,grain,blob} from './geometry.js'
import {dist,meshHeight,solid,prng,ground,blocked} from './world.js'
import {shade} from './surfaces.js'
import {plant} from './foliage.js'
const iron=0x323535
function walk(x,z,X,Z,width,yellow,gate){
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
  face([P(a,-.048,.116),P(a,edge,.083),P(b,edge,.083),P(b,-.048,.116)],shade(gate?0xc99c89:0xf8f5ed,[.626,1,1,.626]),gate?'pattern':'curb',[a/tx,-.027,a/tx,edge/tx,b/tx,edge/tx,b/tx,-.027])
  face([P(a,edge,.088),P(a,width,.084),P(b,width,.084),P(b,edge,.088)],curb)
  face([P(a,width,.084),P(a,width,-.121),P(b,width,-.121),P(b,width,.084)],shade(curb,[.82,.21,.21,.82]))
  if(j===0||j===n-1){
   const t=j?b:a
   face([P(t,-.03,.116),P(t,-.03,-.122),P(t,width,-.122),P(t,width,.084)],0xb1a896)
  }
  if(j>0)face([P(a,edge,.09),P(a,width,.087),P(a+.009,width,.087),P(a+.009,edge,.09)],0x655e54)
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
 hump(75.16,-1062.21,4.782);hump(52.95,-1111.57,5.02)
 const lampAt=(x,z)=>{chunk(x,z);lamp(x,z,meshHeight(x,z)+.066,3.555)}
 for(let [x,z] of [[51.86,-1124.37],[55.76,-1115.69],[58.97,-1108.35],[63.42,-1098.39]])lampAt(x,z)
 const dx=-.409,dz=-.9125
 const along=(x,z,a,d)=>[x+dx*a-dz*d,z+dz*a+dx*d]
 const f=(t,d)=>along(71.91,-1060.86,t,d)
 const [bx,bz]=f(6.411,.497)
 chunk(bx,bz);bench(bx,bz,dx,dz)
 chunk(105,-818)
 bench(105.41,-818.78,.2084,.9781)
 for(let [i,[x,z]] of [[...f(1.47,1.04)],[...f(8.014,1.046)],[...f(14.029,1.018)],[...f(19.49,1.004)],...[
  [104.617,-820.543],[109.323,-803.531],[58.02,-1094.11],[55.13,-1100.57],[52.042,-1107.53],[49,-1114.62],[46.09,-1121.32],[49.447,-1130.177],[53.03,-1121.55],[56.26,-1114.04],[60.12,-1105.52],[65.13,-1094.61]
 ]].entries()){
  if(blocked(x,z,.183))continue
  let y=meshHeight(x,z),g=frame(x,y+.101,z,dx,dz)
  chunk(x,z)
  g.box(0,.01,0,.544,.037,.531,0x927c5d);g.box(0,.042,0,.494,.032,.488,0x594630)
  solid(x,z,.134)
  let t=plant(scene,x,y,z,1.77,i+61)
  if(x===109.323)t.scale.set(.348,.595,.348);else t.scale.set(.735,.813,.731)
  let rgb=t.children[1].geometry.attributes.color
  for(let k=0;k<rgb.count;k++)rgb.setXYZ(k,rgb.getX(k)*.747,rgb.getY(k)*.776,rgb.getZ(k)*.601)
 }
 // Rectangular green street bins at the foot of the block walls.
 for(let [x,z,rot] of [[49.28,-1018.73,-.757],[-134.62,-887.33,-.441],[34.6,-900.226,-.826]]){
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

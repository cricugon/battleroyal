import {roads,ground,solid,dist,blocked} from './world.js'
import {addTex,frame,face,chunk} from './geometry.js'
// Sample the two triangles within the 5 m terrain grid for thin surface details.
function h(x,z){
 let u=Math.floor(x/5)*5,v=Math.floor(z/5)*5,tx=(x-u)/5,tz=(z-v)/5
 let A=ground(u,v),B=ground(u+5,v),C=ground(u,v+5),D=ground(u+5,v+5)
 return tx<tz?A*(1-tz)+C*(tz-tx)+D*tx:A*(1-tx)+B*(tx-tz)+D*tz
}
function sign(x,z,dx,dz){
 const u=x+dz*4.86,v=z-dx*4.86
 if(blocked(u,v,.6))return
 chunk(u,v)
 const {box,rod,plane}=frame(u,ground(u,v),v,-dz,dx)
 for(let t of [-1,1]){
 rod(t*.728,-.24,0,t*.728,2.52,0,.042,0x899190)
 solid(u-t*dz*.728,v+t*dx*.728,.064)
 }
 box(0,2.196,0,2.142,.759,.078,0xabb1ac)
 plane(0,2.196,.044,2.145,.761,0xfefdfa,'townSign')
}
export function highway(){
 addTex('townSign',512,180,(g,w,h)=>{
 g.fillStyle='#fffcf3';g.fillRect(0,0,w,h)
 g.beginPath();g.roundRect(11,11,w-22,h-22,17);g.strokeStyle='#c2201f';g.lineWidth=16;g.stroke()
 g.textAlign='center';g.fillStyle='#222124';g.font='800 95px Barlow, sans-serif';g.fillText('ROBLEDO',256,122,432)
 })
 sign(61,-1169,-.567,.824);sign(-284.5,-817.49,.929,-.371)
 let routes=roads.filter(r=>r.type==='trunk')
 let accum=0
 const mouth=roads.filter(q=>q.type==='residential').flatMap(q=>[q.pts[0],q.pts.at(-1)])
 for(let r of routes)for(let i=1;i<r.pts.length;i++){
 const [x,z]=r.pts[i-1],[X,Z]=r.pts[i],len=dist(x,z,X,Z),dx=(X-x)/len,dz=(Z-z)/len
 const pt=(s,d)=>{
 const a=x+s*dx-dz*d,b=z+s*dz+dx*d
 return [a,h(a,b)+.004,b]
 }
 for(let s=0;s<len;s+=.71){
 const t=Math.min(len,s+.71),a=x+s*dx,b=z+s*dz
 if(a>314||a< -315||b< -1235||b> -601)continue
 chunk(a,b,4)
 for(let side of [-1,0,1]){
 if(!side&&(accum+s)%7.1>3.52)continue
 let d=side*3.632,C=a-d*dz,D=b+d*dx
 if(mouth.some(([u,v])=>dist(u,v,C,D)<4.875))continue
 const w=.074
 face([pt(s,d-w),pt(s,d+w),pt(t,d+w),pt(t,d-w)],0xe5e1d3,'old',[0,0,0,.052,.48,.052,.48,0])
 }
 }
 accum+=len
 }
}

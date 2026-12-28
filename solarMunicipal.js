import {face,frame,blob,lod,tube,tint} from './geometry.js'
import {ground,meshHeight,prng,inside} from './world.js'
import {houseShell} from './shared/houseShell.js'
import {garagePlot,solarBarcelona} from './shared/barcelona.js'

function facade(f){
 const [x,,z]=f.pt(3.75,0,0),b=ground(x,z)
 f.box(3.75,b+1.18,.014,2.77,2.67,.08,0xb7a58f)
 f.plane(3.75,b+1.14,.058,2.55,2.58,0x51382b,'shutter',2.55)
 for(const [u,y,w,h] of [[1.14,b+1.58,.85,1.14],[3.75,b+3.89,.94,.86]]){
  f.box(u,y,.035,w+.22,h+.22,.13,0xe2d6c3)
  f.plane(u,y,.104,w,h,0x241d19)
  f.box(u,y-h/2-.078,.08,w+.32,.1,.23,0xbba890)
  for(let i=-3;i<=3;i++)f.rod(u+i*.124,y-h/2,.132,u+i*.124,y+h/2,.132,.016,0x282728)
  for(const a of [-1,1])f.rod(u-w/2,y+a*.28,.14,u+w/2,y+a*.28,.14,.017,0x282728)
 }
 f.rod(.18,b-.24,.08,.18,35.6,.08,.051,0x56493f)
}

// Restos de los muros medianeros, sin ocupar el paso ni la calzada.
function partyWall([x,z],[X,Z],brick,random){
 const w=Math.hypot(X-x,Z-z),f=frame(x,0,z,(X-x)/w,(Z-z)/w)
 const base=ground(x,z)-.85
 const y=u=>base+(brick?3.7-u*.26+.053*random():
  2.26+Math.sin(u*1.1)*.52+Math.cos(u*2.7)*.19+random()*.29)
 let h=y(0)
 const n=brick?15:43
 for(let i=0;i<n;i++){
  const l=w*i/n,r=w*(i+1)/n,k=y(r)
  face([f.pt(l,base,.027),f.pt(r,base,.027),f.pt(r,k,.027),f.pt(l,h,.027)],
   brick?0xc57960:0xbda991,brick?'lightBrick':'rock',[l/3,0,r/3,0,r/3,(k-base)/3,l/3,(h-base)/3])
  if(brick)f.rod(l,h,.03,r,k,.03,.044,0xb2a28d,5)
  else if(random()>.42){
   const [u,v,t]=f.pt(l,h-.064,.029)
   blob(u,v,t,.116,.14,.091,0xb09e85,0,.29,random)
  }
  h=k
 }
}

export function solarMunicipal(h,e){
 const {walls,tiles}=houseShell(garagePlot,h,e.eave,e.peak)
 lod(5)
 for(const tri of tiles)face(tri,0xb47752,'tile',tri.flatMap(([x,,z])=>[(x*.534+z*.846)*.358,(-x*.846+z*.534)*.36]))
 tube(tiles[0][2],tiles[1][2],.109,.109,0x985938,8)
 for(const [[x,z],[X,Z]] of walls.slice(0,3)){
  const w=Math.hypot(X-x,Z-z),f=frame(x,0,z,(X-x)/w,(Z-z)/w)
  f.plane(w/2,(e.eave+28)/2,0,w,e.eave-28,0xeee3d1,'old',3.3)
  f.plane(w/2,29.72,.008,w,3.44,0xb9a894,'old',2.1)
  f.box(w/2,e.eave-.112,0,w+.12,.19,.28,0xd3c2a6)
  f.box(w/2,e.eave,0,w+.23,.08,.34,0x91674e)
 }
 const [[x,z],[X,Z]]=h.pts,w=Math.hypot(X-x,Z-z)
 lod(0)
 facade(frame(x,0,z,(X-x)/w,(Z-z)/w))
 const random=prng(1101),joint=[-55.34,-916.54]
 partyWall(h.pts[2],h.pts[3],true,random)
 partyWall(h.pts[3],joint,false,random)
 partyWall(joint,[-58.49,-921.84],false,random)
 const stones=[0xc4ad91,0x984f35,0xc17a53,0xe0cdb0,0x9d8b7b]
 for(const [a,b,r,n] of [[-50.94,-911.68,1.33,46],[-54,-915.8,1.2,38],[-56.55,-920.85,1.38,46],[-52.9,-914.15,.85,19],[-49,-915,8.5,210]]){
  for(let i=0;i<n;i++){
   const angle=random()*Math.PI*2,t=Math.sqrt(random()),u=a+t*r*Math.cos(angle),v=b+t*r*Math.sin(angle)
   if(!inside(u,v,solarBarcelona))continue
   const size=(.27-.202*t)*(.52+random()*.72)*(r>2?.24:1)
   const color=stones[Math.floor(random()*stones.length)]
   blob(u,meshHeight(u,v)+size*.15,v,size,size*.74,size*.87,tint(color,.8+random()*.4),0,.23,random)
  }
 }
}

import {face,frame,blob,lod,tint} from './geometry.js'
import {ground,meshHeight,prng,inside} from './world.js'
import {partyLine,solarBarcelona} from './shared/barcelona.js'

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

export function solarMunicipal(){
 lod(0)
 const random=prng(1101)
 for(let i=1;i<partyLine.length;i++)partyWall(partyLine[i-1],partyLine[i],i===1,random)
 const stones=[0xc4ad91,0x984f35,0xc17a53,0xe0cdb0,0x9d8b7b]
 for(const [a,b,r,n] of [[-53.17,-909.49,.95,30],[-50.94,-911.68,1.33,46],[-54,-915.8,1.2,38],[-56.55,-920.85,1.38,46],[-52.9,-914.15,.85,19],[-49,-915,8.5,210]]){
  for(let i=0;i<n;i++){
   const angle=random()*Math.PI*2,t=Math.sqrt(random()),u=a+t*r*Math.cos(angle),v=b+t*r*Math.sin(angle)
   if(!inside(u,v,solarBarcelona))continue
   const size=(.27-.202*t)*(.52+random()*.72)*(r>2?.24:1)
   const color=stones[Math.floor(random()*stones.length)]
   blob(u,meshHeight(u,v)+size*.15,v,size,size*.74,size*.87,tint(color,.8+random()*.4),0,.23,random)
  }
 }
}

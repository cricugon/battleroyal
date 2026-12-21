import {frame,face,chunk,addTex,materials} from './geometry.js'
import {solid,barrier,meshHeight} from './world.js'
import {stop,stopPoint,stopPosts,stopWalls,stopRoof} from './shared/shelter.js'

export function busStop(){
 const [x,z,dx,dz]=stop,y=meshHeight(x,z)
 const {box,rod,plane}=frame(x,y,z,dx,dz)
 const steel=0x646e6b,silver=0xb3b6b0
 chunk(x,z,4)
 for(const [x,z,r] of stopPosts)solid(x,z,r)
 for(const [x,z,X,Z,r] of stopWalls)barrier([x,z],[X,Z],r)
 addTex('shelterPane',32,32,(g,w,h)=>{
  g.fillStyle='#b9ccce';g.fillRect(0,0,w,h)
  g.fillStyle='#f6fbf9';g.fillRect(0,16,w,1)
 })
 Object.assign(materials.shelterPane,{transparent:true,opacity:.35,depthWrite:false})
 addTex('robledoStop',384,150,(g,w,h)=>{
  g.fillStyle='#f8faf6';g.fillRect(0,0,w,h)
  g.fillStyle='#234776';g.fillRect(0,0,37,h)
  g.textAlign='center';g.font='800 52px Barlow, sans-serif'
  g.fillText('ROBLEDO',212,94,302)
 })
 box(0,.014,0,4.35,.17,2.09,0xb4afa0)
 box(0,1.24,-.779,3.98,2.29,.072,0xe6e5de)
 for(const s of [-1,1]){
  for(const v of [-.77,.79])box(s*1.96,1.238,v,.082,2.48,.082,steel)
  for(const h of [.188,1.08,2.35])box(s*1.96,h,0,.068,.064,1.59,steel)
  const [a,b]=stopPoint(1.96*s,0)
  const {plane:side}=frame(a,y,b,-dz,dx)
  side(0,1.276,0,1.5,2.14,0xffffff,'shelterPane')
  box(s*.87,.306,-.34,.069,.421,.343,steel)
 }
 box(0,.495,-.34,2.35,.085,.455,silver)
 box(0,.87,-.673,2.35,.26,.081,silver)
 plane(1.47,1.47,-.733,.47,.74,0xe8edeb)
 for(let i=0;i<9;i++)box(1.47,1.721-i*.053,-.722,.361,.013,.008,steel)
 face(stopRoof(y),silver)
 for(const v of [-.95,1.07])box(0,2.42+.062*v,v,4.33,.143,.093,steel)
 box(-1.07,2.82,.97,1.59,.633,.118,0x294863)
 plane(-1.07,2.82,1.035,1.53,.575,0xffffff,'robledoStop')
 // Parking paint follows the road grade instead of the shelter floor.
 const level=(u,v)=>{
  const [a,b]=stopPoint(u,v)
  return [a,meshHeight(a,b)+.009,b]
 }
 for(let j=0;j<=5;j++){
  const u=-17.4+j*2.39
  for(let k=0;k<8;k++){
   const a=.49+.598*k,b=a+.598
   face([level(u,a),level(u,b),level(u+.079,b),level(u+.079,a)],0xe7e2d4)
  }
 }
 const [a,b]=stopPosts[0],charger=frame(a,meshHeight(a,b),b,dx,dz)
 charger.box(0,.89,0,.72,1.86,.42,0x393e3d)
 for(const s of [-1,1]){
  charger.box(.196*s,.854,.221,.319,1.61,.042,0xb9362c)
  charger.box(.187*s,1.283,.25,.168,.26,.023,0x212729)
  charger.rod(s*.8,-.136,.32,s*.8,1.03,.32,.073,steel)
 }
 const [X,Z]=stopPosts[3],p=frame(X,meshHeight(X,Z),Z,dx,dz)
 for(const s of [-1,1])p.rod(s*.214,-.18,0,s*.119,7.58,0,.041,steel,4)
 for(let i=0;i<17;i++){
  const r=.21-.0054*i
  p.rod(-r,.15+i*.43,0,r,.15+i*.43,0,.027,steel,4)
 }
}

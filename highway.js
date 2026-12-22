import {ground,solid,meshHeight,barrier} from './world.js'
import {beamProfile,guardrailSegments,highwayPoint,curveSigns,signPosts,speedLimit,entradaBolea,entradaRobledo,cartelBolea,hitosBolea} from './shared/guardrail.js'
import {uv as tunnelUV} from './shared/tunnel.js'
import {addTex,frame,face,chunk} from './geometry.js'
function sign(u,v){
 chunk(u,v)
 const {box,rod,plane}=frame(u,ground(u,v),v,.371,.929)
 for(const t of [-.728,.728])rod(t,-.24,0,t,2.52,0,.042,0x899190)
 box(0,2.196,0,2.142,.759,.078,0xabb1ac)
 plane(0,2.196,.044,2.145,.761,0xfefdfa,'townSign')
}
export function highway(){
 addTex('townSign',512,180,(g,w,h)=>{
 g.fillStyle='#fffcf3';g.fillRect(0,0,w,h)
 g.beginPath();g.roundRect(11,11,w-22,h-22,17);g.strokeStyle='#c2201f';g.lineWidth=16;g.stroke()
 g.textAlign='center';g.fillStyle='#222124';g.font='800 95px Barlow, sans-serif';g.fillText('ROBLEDO',256,122,432)
 })
 sign(...entradaRobledo)
 for(const [x,z,r] of signPosts)solid(x,z,r)
 for(const [x,z] of curveSigns){
  chunk(x,z,4)
  const {box,pt}=frame(x,meshHeight(x,z),z,-1,0)
  for(const u of [-.78,.78])box(u,.83,0,.089,2.14,.085,0x939d9d)
  box(0,1.63,0,2.36,.625,.098,0x1d2831)
  for(const d of [-.051,.051])for(let i=-2;i<=2;i++){
   const u=i*.46-.08
   for(const h of [-.303,.303]){
    face([pt(u-.238,1.63+h,d),pt(u-.013,1.63+h,d),pt(u+.238,1.63,d),pt(u+.013,1.63,d)],0xf2f5ee)
   }
  }
 }
 speedSigns()
 markings()
 guardrails()
}

function speedSigns(){
 addTex('speed50',192,192,(g,w,h)=>{
  g.fillStyle='#be2721';g.fillRect(0,0,w,h)
  g.beginPath();g.arc(w/2,h/2,76,0,Math.PI*2);g.fillStyle='#fcfcf8';g.fill()
  g.textAlign='center';g.fillStyle='#212020';g.font='bold 98px Arial';g.fillText('50',96,131,129)
 })
 speedSign(...speedLimit,-.828,-.56)
 for(const p of entradaBolea)speedSign(...p,.368,.93)
 for(const [x,z] of hitosBolea){
  chunk(x,z)
  const {box}=frame(x,meshHeight(x,z),z,.37,.929)
  box(0,.39,0,.137,1.09,.088,0xf6f5eb)
  box(0,.68,0,.143,.31,.094,0x262525)
  box(0,.68,.054,.072,.134,.023,0xe9a332)
 }
 addTex('cartelBolea',360,294,(g,w,h)=>{
  g.fillStyle='#efe6cb';g.fillRect(0,0,w,h)
  g.lineWidth=7;g.strokeStyle=g.fillStyle='#5e493a';g.strokeRect(7,7,w-14,h-14)
  g.textAlign='center';g.font='bold 23px Arial'
  for(const [i,t] of ['Excmo. Ayuntamiento','de ROBLEDO','','PROHIBIDA','LA VENTA AMBULANTE','EN ESTA POBLACIÓN','EXCEPTO VIERNES'].entries())g.fillText(t,w/2,50+i*34)
 })
 const [x,z]=cartelBolea
 chunk(x,z)
 const {plane,box}=frame(x,meshHeight(x,z),z,.37,.929)
 for(const u of [-.39,.39])box(u,.79,0,.051,1.86,.05,0x99978c)
 box(0,1.36,.063,1.14,.93,.062,0xa9a798)
 plane(0,1.36,.098,1.14,.93,0xffffff,'cartelBolea')
}

function speedSign(x,z,dx,dz){
 chunk(x,z,4)
 const {pt,box,rod}=frame(x,meshHeight(x,z),z,dx,dz)
 rod(0,-.18,0,0,2.075,0,.037,0x939c9e,8)
 for(const y of [1.73,2.04])box(0,y,.031,.31,.043,.039,0x707777)
 const edge=0xb9c0bf
 const at=(a,v)=>pt(.39*Math.cos(a),1.885+.39*Math.sin(a),v)
 const uv=a=>[.5+.5*Math.cos(a),.5+.5*Math.sin(a)]
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,b=a+Math.PI/12
  face([pt(0,1.885,.081),at(a,.081),at(b,.081)],0xffffff,'speed50',[.5,.5,...uv(a),...uv(b)])
  face([pt(0,1.885,.047),at(b,.047),at(a,.047)],edge)
  face([at(a,.047),at(b,.047),at(b,.081),at(a,.081)],edge)
 }
}

function markings(){
 const paint=(s,d)=>{
  const [x,z]=highwayPoint(s,d)
  return [x,meshHeight(x,z)+.004,z]
 }
 const ink=0xeeeae0
 function strip(s,t,d,w=.074){
  face([paint(s,d-w),paint(s,d+w),paint(t,d+w),paint(t,d-w)],ink,'old',[0,0,0,.05,.35,.05,.35,0])
 }
 // The broken edge lines continue around the lay-bys and entrances.
 const left=[[-234,-174],[-98,-59],[18,39],[92,138],[199,235],[275,290]]
 const right=[[-96,-70],[122,148],[277,292]]
 const opening=(s,spans)=>spans.some(([a,b])=>s>=a&&s<b)
 for(let s=-300;s<312;s+=.5){
  chunk(...highwayPoint(s,0),4)
  const t=s+.5
  const dash=(s+300)%2<1
  if(dash||!opening(s,left))strip(s,t,-3.63)
  if(dash||!opening(s,right))strip(s,t,3.63)
  if(s< -82){
   if((s+300)%10<4)strip(s,t,0)
  }else if(s<5){
   strip(s,t,.105)
   if((s+82)%7<3.5)strip(s,t,-.105)
  }else if(!(s>=122&&s<148||s>=196&&s<220)||s%8<3.5)strip(s,t,0)
 }
 // Return arrows on the north approach curve towards the travel lane.
 for(const s of [-260,-188,-139,-115]){
  chunk(...highwayPoint(s,0),4)
  const point=(t,w)=>paint(s+t,.24+.53*(t/4)**2+w)
  for(let j=0;j<8;j++){
   const a=j*.45,b=a+.45
   face([point(a,-.08),point(a,.08),point(b,.08),point(b,-.08)],ink)
  }
  face([point(3.35,-.32),point(3.35,.32),point(4.55,0)],ink)
 }
}

function guardrails(){
 const metal=0x9ca6aa,posts=new Set()
 for(const [x,z,X,Z,r,height] of guardrailSegments()){
  barrier([x,z],[X,Z],r)
  chunk(x,z,4)
  const len=Math.hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len
  const [start,end]=Array.isArray(height)?height:[height,height]
  const {box,pt}=frame(x,0,z,dx,dz)
  const y=meshHeight(x,z),Y=meshHeight(X,Z)
  // The ridged galvanized section follows the grade between its posts.
  for(let i=1;i<beamProfile.length;i++){
   const [a,d]=beamProfile[i-1],[b,D]=beamProfile[i]
   face([pt(0,y+start+a,d),pt(len,Y+end+a,d),pt(len,Y+end+b,D),pt(0,y+start+b,D)],i%2?0xbcc5c7:0x909a9e)
  }
  for(const [a,b,t,h] of [[x,z,0,y],[X,Z,len,Y]]){
   if(t&&end<.3)continue
   const key=a+','+b
   if(posts.has(key))continue
   posts.add(key)
   const [u,v]=tunnelUV(a,b)
   if(Math.abs(Math.abs(u)-5.7)<.01&&Math.abs(Math.abs(v)-3.6)<.01)continue
   box(t,h+.34,-.065,.102,.94,.096,metal)
   box(t,h+.63,.062,.105,.112,.024,0xf5f2d9)
  }
 }
}

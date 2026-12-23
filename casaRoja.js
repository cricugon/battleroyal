import {patioFences,patioCircles,patioSegments,poles,seat} from './shared/casaRoja.js'
import {addTex,chunk,face,frame,grain,lod,materials,tint,tube} from './geometry.js'
import {barrier,meshHeight,prng,solid} from './world.js'
import {overhead} from './exteriors.js'
import {virgenCortes} from './virgenCortes.js'
import {patioGarden} from './patioGarden.js'

const iron=0x913733,cream=0xe8dfce,brown=0x663425

// Malla tejida tensada en la reja roja, con banda de refuerzo y pliegues.
function net(){
 if(materials.mallaPatio)return
 addTex('mallaPatio',512,256,(g,w,h)=>{
  const random=prng(300)
  grain(g,w,h,34,217)
  g.globalCompositeOperation='multiply'
  g.fillStyle='#56583f';g.fillRect(0,0,w,h)
  g.globalCompositeOperation='source-over'
  g.fillStyle='#cab990d2';g.fillRect(0,205,w,31)
  for(let i=0;i<32;i++){
   const x=random()*w,y=i%2?h:0,d=(random()-.5)*174
   g.beginPath();g.moveTo(x,y);g.lineTo(x+d,y+(h-2*y)*(.21+random()*.62));g.lineTo(x+random()*38,y)
   g.closePath()
   g.fillStyle=i%3?'#131d1428':'#fbf2cc22';g.fill()
  }
  for(let x=0;x<w;x+=3){g.fillStyle='#100b0022';g.fillRect(x,0,1,h)}
  for(let y=0;y<h;y+=2){g.fillStyle='#fffab61c';g.fillRect(0,y,w,1)}
  g.fillStyle='#170f0b5c';g.fillRect(0,0,w,5);g.fillRect(0,247,w,9)
 })
}

function enclosure({pts:[[x,z],[X,Z]],type,height}){
 const len=Math.hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len
 const {pt,rod}=frame(x,0,z,dx,dz)
 const y=u=>meshHeight(x+dx*u,z+dz*u)
 const point=(u,h,d)=>pt(u,y(u)+h,d)
 const gate=type==='gate',wall=type==='wall'
 const base=wall?height:gate?.321:.517
 const n=Math.ceil(len/1.44)
 for(let i=0;i<n;i++){
  const a=i*len/n,b=(i+1)*len/n
  for(const s of [-1,1]){
   const d=s*(gate?.049:.1)
   const quad=(u,v,l,h,D)=>[point(u,l,D),point(v,l,D),point(v,h,D),point(u,h,D)]
   face(quad(a,b,gate?.045:-.32,base,d),gate?iron:wall?0xbe6945:0xeee7d9,gate?'sheetMetal':wall?'brick':'plaster',[0,0,1,0,1,1,0,1])
   if(wall)continue
   face(quad(a,b,base-.024,base+.048,d*1.07),cream)
   for(let j=0;j<5;j++){
    const u=a+(b-a)*j/5,v=a+(b-a)*(j+1)/5
    const fold=k=>s*(.057+.025*Math.sin(k*2.821+.723*i)**2)
    const h=k=>height-.04-.062*Math.sin(k*Math.PI/5)
    face([point(u,base,fold(j)),point(v,base,fold(j+1)),point(v,h(j+1),fold(j+1)),point(u,h(j),fold(j))],
      0xffffff,'mallaPatio',[u/2,0,v/2,0,v/2,1,u/2,1])
   }
  }
  face([point(a,base,-.105),point(b,base,-.105),point(b,base,.105),point(a,base,.105)],cream)
  if(wall)continue
  rod(a,y(a)+height-.078,0,b,y(b)+height-.078,0,.026,iron,5)
  if(gate||type==='rail'){
   lod(1)
   for(let j=0;j<10;j++){
    const u=a+(j+.5)*(b-a)/10,h=y(u)+height
    rod(u,h-.165,0,u,h-.041,0,.012,iron,4)
    rod(u,h-.052,0,u,h,0,.031,iron,4,.003)
   }
   lod(0)
  }
 }
 if(!wall)for(let i=0;i<=n;i++){
  const u=len*i/n
  rod(u,y(u)+.015,0,u,y(u)+height,0,.043,iron,6)
 }
}

function bench(){
 const [x,z,dx,dz]=seat
 const {box,rod}=frame(x,meshHeight(x,z)+.094,z,dx,dz)
 const steel=0x4e5053
 for(const u of [-.7,.7]){
  box(u,.201,.178,.051,.502,.065,steel)
  rod(u,-.064,-.178,u,.892,-.327,.037,steel)
  box(u,.415,0,.063,.071,.525,steel)
  rod(u,.41,.226,u,.651,.204,.023,steel)
  rod(u,.651,.204,u,.663,-.285,.023,steel)
 }
 for(let i=-1;i<=1;i++){
  box(0,.468,i*.149,1.888,.054,.138,tint(brown,1+i*.12))
  box(0,.743+i*.139,-.255-i*.026,1.888,.117,.045,tint(brown,1-i*.1))
 }
}

function patioWall(){
 // El paño encalado se prolonga sobre el siguiente tramo hasta la puerta del patio.
 const dx=1.71,dz=-.4,L=Math.hypot(dx,dz)
 const {plane,box,rod}=frame(104.22,39.68,-827.07,-dx/L,-dz/L)
 const w=L+1.79
 plane(-w/2,2.29,.073,w,5.08,0xf5f2e7,'plaster',2.45)
 if(!materials.virgenCortes)addTex('virgenCortes',512,512,virgenCortes)
 box(-w/2,3.17,.085,2.81,2.81,.041,0xc1b8a2)
 plane(-w/2,3.17,.115,2.8,2.8,0xffffff,'virgenCortes')
 rod(-w+.18,4.676,.117,-.18,4.676,.117,.018,0x443832,5)
 for(const x of [-w+.18,-.18])rod(x,4.676,.117,x,4.545,.092,.012,0x443832,5)
 if(!materials.numero31)addTex('numero31',128,128,g=>{
  g.fillStyle='#fffcf1';g.fillRect(0,0,128,128)
  g.fillStyle='#1e376b';g.fillRect(6,6,116,116)
  g.fillStyle='#fff9e6';g.font='bold 86px Georgia, serif';g.fillText('31',16,92)
 })
 plane(-.19,2.62,.097,.215,.215,0xffffff,'numero31')
}

function pergola(){
 // Toldo de rayas recogido contra la pared, dejando libre el paso a la obra.
 const {rod,pt}=frame(110.55,40,-828.54,-.974,.226)
 const d=2.54
 for(const u of [-2.64,2.64]){
  rod(u,2.99,0,u,2.86,d,.028,iron)
  rod(u,2.86,d,u,3.226,.954,.026,iron)
  rod(u,3.226,.954,u,2.99,0,.027,iron)
 }
 for(let j=0;j<=10;j++){
  const v=j*d/10,h=2.99+.19*Math.sin(Math.PI*j/10)-j*.013
  rod(-2.64,h,v,2.64,h,v,.018,iron,5)
 }
 for(let i=0;i<24;i++){
  const a=-2.64+i*.22,b=a+.22
  face([pt(a,2.99,0),pt(b,2.99,0),pt(b,3.129,.74),pt(a,3.129,.74)],i%2?0xd89a47:cream)
 }
}

export function casaRoja(){
 chunk(108,-835)
 net()
 for(const q of patioFences)enclosure(q)
 for(const [x,z,X,Z,r,,profile] of patioSegments)barrier([x,z],[X,Z],r,profile)
 for(const [x,z,r] of patioCircles)solid(x,z,r)
 bench()
 patioWall()
 pergola()
 patioGarden()
 for(const [x,z] of poles){
  const y=meshHeight(x,z)
  tube([x,y,z],[x,y+6.12,z],.086,.066,0x80634c,8)
  for(const h of [5.32,5.64])tube([x,y+h,z],[x,y+h+.083,z],.084,.084,0x393631,7)
 }
 overhead(...poles[0],...poles[1],5.622)
 overhead(...poles[1],104.22,-827.07,5.622)
 lod(0)
}

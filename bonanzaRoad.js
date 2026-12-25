import {addTex,chunk,frame,face} from './geometry.js'
import {meshHeight,barrier} from './world.js'
import {approachN322,roadX,roadSigns,markerPosts} from './shared/bonanza.js'
import {bonanzaRails,opening} from './shared/bonanzaRails.js'

// Las líneas continúan la pintura de highway.js. Muestrear en cada cambio
// de rasante para evitar que la señalización se hunda entre dos curvas.
function markings(){
 const white=0xe5e2d6
 for(let i=1;i<approachN322.length;i++){
  const [a,b]=approachN322[i-1],[u,v]=approachN322[i]
  const n=Math.ceil((b-v)/1.15),slope=(a-u)/(b-v)
  const corner=(z,d)=>{
   const x=a+(z-b)*slope+d
   return [x,meshHeight(x,z)+.007,z]
  }
  for(let j=0;j<n;j++){
   const z=b+(v-b)*j/n,Z=b+(v-b)*(j+1)/n,m=-z
   chunk(a+(z-b)*slope,z,5)
   function line(d,w=.073){
    face([corner(z,d-w),corner(z,d+w),corner(Z,d+w),corner(Z,d-w)],white,'old',[0,0,.07,0,.07,.45,0,.45])
   }
   if(m%12<4||m<1302||m>2470)line(0)
   if(m%3<1.46||!(m>2265&&m<2360||m>2406&&m<2438||m>opening[0]&&m<opening[1]))line(3.63)
   if(m%3<1.46||!(m>2394&&m<2440))line(-3.63)
  }
 }
}

const signSizes={town:[2.38,.83],exit:[2.38,.83],distance:[2.47,1.38],service:[3.35,1.83],turn:[2.64,1.38],km:[.62,.92],south:[2.33,1.12]}
function paintSign(type,w,h){
 const key='n322-'+type
 addTex(key,512,Math.round(512*h/w),(g,W,H)=>{
  const town=type==='town'||type==='exit',km=type==='km'
  const blue=type==='service'||type==='turn',red='#b32229',black='#17191a'
  const label=(title,x,y,size,color=black,width=470)=>{
   g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
   g.font='bold '+size+'px Arial, sans-serif';g.fillText(title,x,y,width)
  }
  g.fillStyle=blue?'#164584':'#f9f8ed';g.fillRect(0,0,W,H)
  g.lineWidth=town?15:km?20:7;g.strokeStyle=town?red:blue?'white':black
  g.beginPath();g.roundRect(11,11,W-22,H-22,17);g.stroke()
  if(town){
   label('ROBLEDO',256,H*.53,93)
   if(type==='exit'){
    g.strokeStyle=red;g.lineWidth=19;g.beginPath();g.moveTo(13,H-13);g.lineTo(499,13);g.stroke()
   }
  }else if(km){
   g.fillStyle=red;g.fillRect(12,12,488,212)
   label('N-322',256,120,143,'white')
   label('km',256,344,108)
   label('289',256,549,245)
  }else if(blue){
   label('VENTA BONANZA',256,54,49,'white')
   label('Hotel   ·   Gasolinera   ·   ITV',256,116,34,'white')
   g.fillStyle='white';g.fillRect(20,155,472,H-175)
   if(type==='service')label('300 m',256,220,70)
   else label('ACCESO   ↗',256,212,51)
  }else{
   g.fillStyle=red;g.fillRect(152,19,208,69)
   label('N-322',256,55,47,'white')
   label(type==='south'?'ROBLEDO':'ALBACETE',256,145,67)
   label(type==='south'?'↑    1 km':'↑    Venta Bonanza    1 km',256,H-47,35)
  }
 })
 return key
}

function signs(){
 for(const [m,d,type] of roadSigns){
  const [w,h]=signSizes[type],x=roadX(-m)+d,z=-m,side=Math.sign(d)
  const mat=paintSign(type,w,h),base=type==='km'?.35:1.55
  const slope=(roadX(z+1)-roadX(z-1))*.5,dx=side/Math.hypot(1,slope)
  chunk(x,z,5)
  const {box,rod,plane}=frame(x,meshHeight(x,z),z,dx,-dx*slope)
  const offset=type==='service'?1.02:.73
  for(const a of type==='km'?[0]:[-offset,offset])rod(a,-.21,0,a,base+h-.06,0,.054,0x959b99)
  box(0,base+h/2,.048,w,h,.064,0x9da1a1)
  for(const y of [.15,h-.15])box(0,base+y,-.01,w-.08,.051,.041,0x787c7d)
  plane(0,base+h/2,.083,w,h,0xffffff,mat)
 }
 for(const [x,z] of markerPosts){
  chunk(x,z,4)
  const {box}=frame(x,meshHeight(x,z),z)
  box(0,.39,0,.128,1.07,.083,0xf5f2e7)
  box(0,.68,0,.136,.303,.095,0x232524)
  for(const d of [-1,1])box(0,.68,.052*d,.079,.13,.01,d===1?0xf9aa27:0xeeeece)
 }
}

function railPost(x,y,z,dx,dz,reflector){
 const {box,pt}=frame(x,y,z,dx,dz)
 box(0,.333,0,.108,.924,.11,0x939fa4)
 if(!reflector){
  box(0,.63,.079,.049,.043,.045,0x788389)
  return
 }
 // Catadióptrico ámbar a la derecha del conductor y blanco al volver.
 box(0,.64,.137,.042,.136,.172,0x363a3c)
 for(const s of [-.022,.022])
  face([pt(s,.592,.121),pt(s,.688,.121),pt(s,.688,.21),pt(s,.592,.21)],s>0?0xffaf21:0xfff9d6)
}

export function bonanzaRoad(){
 markings()
 signs()
 bonanzaRails({barrier,post:railPost,face(points,color){
  const [x,,z]=points[0]
  chunk(x,z,4)
  face(points,color)
 }})
}

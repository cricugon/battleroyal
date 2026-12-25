import {MeshBasicMaterial,DoubleSide} from 'three'
import {addTex,materials,canvas,texture} from './geometry.js'
import {prng} from './world.js'
import {pewRows} from './shared/church.js'

// Las luces indirectas y las sombras de contacto se pintan una sola vez.
// Así las arañas y los apliques no necesitan luces dinámicas por bombilla.
export const sconces=[2.15,7.48,12.25,16.01,21.42]
export const lamps=[6.32,11.06,15.8,20.54]
const rand=prng(4207)
function light(g,x,y,w,h,tint){
 g.save()
 g.translate(x,y)
 g.scale(w,h)
 const gradient=g.createRadialGradient(0,0,0,0,0,1)
 gradient.addColorStop(0,tint)
 gradient.addColorStop(1,tint.slice(0,7)+'00')
 g.fillStyle=gradient
 g.fillRect(-1,-1,2,2)
 g.restore()
}
function grain(g,w,h,amount){
 const patch=document.createElement('canvas')
 patch.width=patch.height=128
 const ctx=patch.getContext('2d'),image=ctx.createImageData(128,128)
 for(let i=0;i<image.data.length;i+=4){
  image.data[i]=image.data[i+1]=image.data[i+2]=rand()>.5?255:0
  image.data[i+3]=255*rand()**3*amount
 }
 ctx.putImageData(image,0,0)
 g.fillStyle=g.createPattern(patch,'repeat')
 g.fillRect(0,0,w,h)
}
function baked(id,w,h,draw){
 addTex(id,w,h,draw)
 const material=materials[id]
 material.emissiveMap=material.map
 material.emissive.setScalar(.32)
}
function wall(g,w,h){
 const grad=g.createLinearGradient(0,0,0,h)
 for(const [t,col] of [[0,'#70523b'],[.13,'#c7b69a'],[.34,'#f3ead4'],[.62,'#efe5d2'],[.95,'#d7c6ad'],[1,'#907660']])
  grad.addColorStop(t,col)
 g.fillStyle=grad
 g.fillRect(0,0,w,h)
 g.save()
 g.scale(w/23.25,h/5.7)
 for(const u of lamps)light(g,u,.45,2.1,3.8,'#ffdea05b')
 for(const u of sconces){
  light(g,u,3.42,1.56,2.28,'#ffbb58a8')
  light(g,u,3.36,.63,.88,'#fffadaec')
  light(g,u,3.58,.2,.39,'#fffff8fe')
 }
 for(const u of pewRows)light(g,u,5.48,.55,.99,'#4826103d')
 for(const u of [0,23.25])light(g,u,2.76,1.1,6,'#51321a5a')
 g.restore()
 grain(g,w,h,.036)
}
function floor(g,w,h){
 g.fillStyle='#bd856b'
 g.fillRect(0,0,w,h)
 const step=w/46
 for(let a=0;a<46;a++)for(let b=0;b<17;b++){
  g.fillStyle=['#d5a589','#d4a086','#d7a88f','#d3a28b'][Math.floor(rand()*4)]
  g.fillRect(a*step,b*h/17,step-.52,h/17-.45)
 }
 grain(g,w,h,.24)
 g.save()
 g.scale(w/23.58,h/8.536)
 // Reflejo de la entrada de Correos y penumbra bajo el coro.
 light(g,5.44,8.48,1.61,4.87,'#ffffefbf')
 for(const u of [0,23.58])light(g,u,4.27,5.4,11,'#3b1b1398')
 for(const v of [0,8.54])light(g,11.79,v,22,.86,'#36160764')
 for(const u of lamps)light(g,u,4.268,1.62,3.4,'#fffbd49b')
 for(const u of pewRows)for(const v of [1.777,6.759]){
  for(const z of [-1.32,0,1.32])light(g,u,v+z,.48,.26,'#210c089b')
  light(g,u,v,.74,2.1,'#27120cac')
  light(g,u-.15,v,.32,1.83,'#2c150586')
 }
 for(const v of [2.856,5.68])light(g,3.68,v,.54,.42,'#210e059e')
 for(const u of [4.1,6.7])light(g,u,8.15,.42,1.17,'#30140085')
 g.restore()
}

function carpet(g,w,h){
 g.fillStyle='#691322';g.fillRect(0,0,w,h)
 const band=(d,width,col)=>{
  g.fillStyle=col
  for(const x of [d,w-d-width])g.fillRect(x,0,width,h)
 }
 band(0,3,'#401515');band(5,2,'#dea56e');band(11,21,'#44121b')
 band(14,15,'#8e3841');band(32,2,'#deb67c');band(38,1,'#c19866')
 for(const x of [21.5,w-21.5])for(let y=0;y<h;y+=32){
  g.save();g.translate(x,y+16);g.rotate(Math.PI*.25)
  for(const [a,c] of [[5,'#e1ba7e'],[3,'#732630']]){
   g.fillStyle=c;g.fillRect(-a,-a,a*2,a*2)
  }
  g.restore()
  g.fillStyle='#b88a5e';g.fillRect(x-2,y-2,4,4)
 }
 grain(g,w,h,.105)
}
function boards(g,w,h){
 for(let i=0;i<14;i++){
  const y=i*h/14
  g.fillStyle=['#996043','#895537','#945b3a','#91593b'][Math.floor(rand()*4)]
  g.fillRect(0,y,w,h/14)
  g.fillStyle='#361e15';g.fillRect(0,y,w,1.8)
  g.fillStyle='#daa376';g.fillRect(0,y+2,w,1)
  for(let n=0;n<115;n++){
   g.fillStyle=n%2?'#39140025':'#ffb77024'
   g.fillRect(rand()*w,y+h/14*rand(),rand()*145,rand()+.32)
  }
  for(let j=0;j<3;j++){
   const x=rand()*w
   light(g,x,y+12,22,6,'#421e13c0')
  }
 }
}
function vignette(g,w,h){
 g.translate(w/2,h/2)
 g.lineJoin='round'
 g.beginPath()
 for(let n=0;n<4;n++){
  g.arc(0,-43,40,Math.PI*1.04,Math.PI*1.96)
  g.rotate(Math.PI/2)
 }
 g.closePath()
 for(const [width,col] of [[17,'#583514'],[13,'#be8942'],[9,'#ffdf95'],[6,'#784314'],[3,'#dab068']]){
  g.strokeStyle=col;g.lineWidth=width;g.stroke()
 }
 g.clip()
 const bg=g.createLinearGradient(0,-74,0,64)
 bg.addColorStop(0,'#6398ac');bg.addColorStop(.5,'#fae3b4');bg.addColorStop(1,'#855124')
 g.fillStyle=bg;g.fillRect(-96,-96,192,192)
 g.rotate(-.43);g.fillStyle='#57351d';g.fillRect(-6,-67,12,108);g.fillRect(-47,-43,94,12)
 g.rotate(.43)
 for(const [x,y,c] of [[-42,6,'#304966'],[38,1,'#88502a'],[0,-11,'#903419']]){
  g.fillStyle='#f8c963';g.beginPath();g.arc(x,y,16,0,7);g.fill()
  g.fillStyle='#553424';g.beginPath();g.ellipse(x,y,12,15,0,0,7);g.fill()
  g.fillStyle='#ecba8a';g.beginPath();g.ellipse(x+2,y,8,10,0,0,7);g.fill()
  g.fillStyle=c;g.beginPath();g.ellipse(x,y+53,22,41,0,0,7);g.fill()
  g.strokeStyle='#e2b77f';g.lineWidth=4;g.beginPath();g.moveTo(x-15,y+19);g.lineTo(x+17,y+44);g.stroke()
 }
}
export function churchFinishes(){
 if(materials.churchFloor)return
 // La sombra de la cubierta sobre el enlucido generaba franjas con los
 // mapas de sombras de menor resolución. Aquí ya está pintada en la textura.
 materials.churchWall=new MeshBasicMaterial({map:texture(canvas(1536,384,wall)),side:DoubleSide})
 baked('churchTile',256,256,(g,w,h)=>{
  g.fillStyle='#705645'
  g.fillRect(0,0,w,h)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   g.fillStyle=['#bd8b69','#af7d5e','#b48462'][(i*4+j)%3]
   g.fillRect(i*64+1,j*64+1,62,62)
  }
  grain(g,w,h,.155)
 })
 baked('churchFloor',1472,544,floor)
 baked('churchRunner',256,256,carpet)
 baked('churchTimber',512,448,boards)
 baked('churchRelief',192,192,vignette)
 materials.churchRelief.alphaTest=.48
 materials.churchLight=new MeshBasicMaterial({side:DoubleSide,vertexColors:true,toneMapped:false})
 const glowMap=texture(canvas(96,96,(g,w,h)=>{
  const glow=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2)
  for(const [t,col] of [[0,'#fffef7d0'],[.18,'#fff5cd73'],[.4,'#ffe7a72e'],[.75,'#ffd8990a'],[1,'#ffd89900']])
   glow.addColorStop(t,col)
  g.fillStyle=glow
  g.fillRect(0,0,w,h)
 }))
 materials.churchGlow=new MeshBasicMaterial({map:glowMap,transparent:true,
  side:DoubleSide,depthWrite:false,forceSinglePass:true,toneMapped:false})
}

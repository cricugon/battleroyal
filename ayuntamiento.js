// Plaza Mayor, 1. Referencias: catálogo municipal de Robledo (ficha P2)
// y vistas «AyuntamientoRobledo.JPG» y «EscudoRobledo.jpg» de Wikimedia.
import {addTex,materials,face,frame,tint} from './geometry.js'

const metal=0x323336
const tau=Math.PI*2

// La hora de Robledo es independiente del ciclo meteorológico simulado.
function clock(){
 const local=new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 let last=-1
 function draw(g,now){
  last=Math.floor(now/60000)
  const [hours,minutes]=local.format(now).split(':').map(Number)
  g.save()
  g.translate(256,256)
  g.fillStyle='#fffbec'
  g.fillRect(-256,-256,512,512)
  g.lineWidth=12
  g.strokeStyle=g.fillStyle='#212530'
  g.beginPath();g.arc(0,0,247,0,tau);g.stroke()
  g.font='bold 62px Arial';g.textAlign='center';g.textBaseline='middle'
  for(let i=0;i<60;i++){
   const a=i/60*tau
   g.save();g.rotate(a);g.fillRect(-4,-232,8,i%5?11:21);g.restore()
   if(i%5===0)g.fillText(i?i/5:12,Math.sin(a)*171,-Math.cos(a)*171+3)
  }
  for(const [turn,length,width] of [[(hours+minutes/60)/12,133,25],[minutes/60,221,17]]){
   g.save();g.rotate(tau*turn);g.fillRect(-width/2,-length,width,length+16);g.restore()
  }
  g.beginPath();g.arc(0,0,20,0,tau);g.fill()
  g.restore()
 }
 addTex('clock',512,512,g=>draw(g,Date.now()))
 // Actualizar únicamente al volver a ser visible y como máximo una vez por minuto.
 materials.clock.onBeforeRender=()=>{
  const now=Date.now()
  if(Math.floor(now/60000)===last)return
  const texture=materials.clock.map
  draw(texture.image.getContext('2d'),now)
  texture.needsUpdate=true
 }
}

function escudo(g){
 // Llaves de plata en campo de gules y un sembrado de robles en plata.
 const oro='#d5a74a'
 const ellipse=(x,y,w,h,fill,stroke)=>{
  g.beginPath();g.ellipse(x,y,w,h,0,0,tau)
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.stroke()}
 }
 g.lineWidth=5
 g.beginPath();g.moveTo(23,103);g.lineTo(233,103);g.lineTo(233,228)
 g.arc(128,228,105,0,Math.PI);g.closePath()
 g.fillStyle='#faf9e6';g.fill();g.strokeStyle='#514232';g.stroke()
 g.save();g.clip()
 for(let row=0;row<7;row++)for(let i=0;i<4;i++){
  const x=131+i*35+(row%2)*17.5,y=119+row*35
  g.fillStyle='#674a30';g.fillRect(x-2,y,4,21)
  ellipse(x-5,y+1,8,7,'#386734')
  ellipse(x+4,y,9,8,'#467938')
  ellipse(x-1,y-4,9,7,'#4e823e')
 }
 g.fillStyle='#a92633';g.fillRect(23,103,105,236)
 g.fillStyle='#ece8d8'
 for(const side of [-1,1]){
  g.save();g.translate(76,194);g.scale(side,1);g.rotate(.317)
  g.fillRect(-3,-59,6,127)
  g.fillRect(0,-49,24,5);g.fillRect(0,-30,24,5);g.fillRect(0,-40,15,5)
  ellipse(-7,77,9,11,null,'#ece8d8');ellipse(7,77,9,11,null,'#ece8d8')
  g.restore()
 }
 g.strokeStyle='#433e3c';g.lineWidth=3
 g.beginPath();g.moveTo(59,274);g.lineTo(70,286);g.lineTo(82,286);g.lineTo(93,274);g.stroke()
 g.restore()
 ellipse(128,69,105,33,'#8e2631',oro)
 for(let i=-2;i<=2;i++)ellipse(128+i*43,55+Math.abs(i)*4,34,30,null,oro)
 g.fillStyle=oro;g.fillRect(54,88,148,15);g.fillRect(125,2,6,38);g.fillRect(115,9,26,6)
 for(let x=65;x<209;x+=21)ellipse(x,95,5,4,'#4e613c')
}

export function hallTextures(){
 clock()
 addTex('shield',256,340,escudo)
 materials.shield.alphaTest=.5
 addTex('ayun',512,270,g=>{
  g.textAlign='center';g.font='bold 51px serif'
  for(const [i,line] of ['AYUNTAMIENTO','DE','ROBLEDO'].entries()){
   const width=[500,104,311][i],x=256-width/2,y=5+i*90
   g.fillStyle='#fff9eb';g.fillRect(x,y,width,78)
   g.fillStyle=g.strokeStyle='#254568';g.lineWidth=2;g.strokeRect(x+4,y+4,width-8,70)
   g.fillText(line,256,y+56,width-14)
  }
 })
 materials.ayun.alphaTest=.5
}

// Dos estrellas tartésicas de ocho puntas entre cada par de canecillos.
export function frieze(f,start,end,count,y,z,paint){
 const pitch=(end-start)/count
 for(let i=0;i<=count;i++){
  const x=start+i*pitch
  f.box(x,y,z,.135,.17,.4,tint(paint,.72))
  if(i===count)break
  for(const d of [1/3,2/3]){
   const u=x+d*pitch
   for(let j=0;j<2;j++){
    const tip=k=>f.pt(u+.078*Math.cos(k*tau/8),y+.078*Math.sin(k*tau/8),.013+j*.003)
    face([tip(j),tip(j+2),tip(j+4),tip(j+6)],paint)
   }
  }
 }
}

export function tower(f,paint){
 const {pt,rod}=f
 const [x,,z]=pt(0,0,0),[a,,b]=pt(1,0,0)
 // Los óculos laterales tienen lamas horizontales, sin manecillas.
 for(let side=0;side<4;side++){
  const u=[0,1.9,0,-1.9][side],v=[.13,-1.89,-3.91,-1.89][side]
  const [dx,dz]=[[a-x,b-z],[b-z,x-a],[x-a,z-b],[z-b,a-x]][side]
  const g=frame(...pt(u,0,v),dx,dz),vent=side%2===1
  if(side===0)frieze(g,-1.765,1.765,5,10.12,.071,paint)
  const y=vent?8.16:8.9,r=vent?.446:.548
  g.rod(0,y,-.013,0,y,.048,r+.106,0xe5d6bc,48)
  const arc=(i,R)=>g.pt(R*Math.cos(i*tau/48),y+R*Math.sin(i*tau/48),.052)
  for(let i=0;i<48;i++){
   face([arc(i,r),arc(i+.72,r),arc(i+.72,r+.106),arc(i,r+.106)],i%2?0xa35b45:0x9a5747)
  }
  g.rod(0,y,.05,0,y,.07,r,metal,48)
  if(vent){
   for(let j=-5;j<=5;j++){
    const h=j*.074,w=Math.sqrt(r*r-(Math.abs(h)+.031)**2)
    g.box(0,y+h,.081,w*2,.056,.055,0x897566)
   }
  }else{
   const circle=t=>[Math.cos(t*tau/48),Math.sin(t*tau/48)]
   for(let i=0;i<48;i++){
    const [l,h]=circle(i),[L,H]=circle(i+1)
    face([g.pt(0,y,.074),g.pt(l*r,y+h*r,.074),g.pt(L*r,y+H*r,.074)],0xffffff,'clock',
     [.5,.5,.5+l/2,.5+h/2,.5+L/2,.5+H/2])
   }
  }
 }
 for(const s of [-1,1])frieze(f,1.975*s,6.259*s,6,6.795,.137,paint)
 // Mástil, veleta y bocinas de megafonía en la cubierta.
 rod(0,10.88,-1.89,0,12.95,-1.89,.025,metal)
 rod(-.45,11.86,-1.89,.45,11.86,-1.89,.021,metal)
 rod(-.47,11.34,-1.89,.43,11.34,-1.89,.014,metal)
 face([[.24,11.39],[.45,11.43],[.407,11.34],[.45,11.26]].map(([u,h])=>pt(u,h,-1.89)),metal)
 for(const [dx,dz,h] of [[1,0,12.55],[0,1,12.34],[-1,0,12.29],[0,-1,12.23]]){
  const p=t=>[t*dx,h,-1.89+t*dz]
  rod(...p(0),...p(.169),.054,metal,8)
  rod(...p(.167),...p(.45),.06,0x777a72,12,.184)
  rod(...p(.45),...p(.46),.166,0x20201f,12)
 }
}

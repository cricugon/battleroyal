import {addTex,grain,materials} from './geometry.js'
import {prng} from './world.js'

// One atlas for the small signs, caseta numbers and the notices on the way
// into the arena. The posters are scenery, not dated announcements.
export function fairFinishes(){
 const random=prng(71893)
 addTex('fairDoor',512,512,(g,w,h)=>{
  const wash=g.createLinearGradient(0,0,0,h)
  for(const [s,c] of [[0,'#4b3540'],[.22,'#713841'],[.8,'#844839'],[1,'#462121']])wash.addColorStop(s,c)
  g.fillStyle=wash;g.fillRect(0,0,w,h)
  for(let i=0;i<32;i++){
   const x=i*16
   g.fillStyle='rgba(16,6,9,'+(.03+random()*.2)+')';g.fillRect(x,0,16,h)
   g.fillStyle='#160b14af';g.fillRect(x,0,2,h)
   g.fillStyle='#ecba994f';g.fillRect(x+2,0,1.3,h)
   g.fillStyle='#fff3e522';g.fillRect(x+14,0,.92,h)
   for(let j=0;j<20;j++){
    g.fillStyle=random()>.6?'#150d1130':'#ffceab14'
    g.fillRect(x+3+random()*11,random()*h,.6,random()*68)
   }
  }
  g.strokeStyle='#21161b';g.lineWidth=7;g.strokeRect(1,0,w-2,h)
 })
 // Recently painted surfaces and the soffit have much less pronounced grain
 // than the weathered masonry used for the town's older façades.
 addTex('fairRender',256,256,(g,w,h)=>{
  grain(g,w,h,14,245)
  for(let i=0;i<1400;i++){
   g.fillStyle=i%2?'#b0895a13':'#ffffff81'
   g.fillRect(random()*w,random()*h,.7+random(),.9+random())
  }
 })
 addTex('fairCanvas',128,128,(g,w,h)=>{
  grain(g,w,h,9,248)
  for(let i=0;i<w;i+=3){
   g.fillStyle='#755c4c16';g.fillRect(i,0,.7,h);g.fillRect(0,i,w,.64)
  }
 })
 addTex('fairStone',512,512,(g,w,h)=>{
  grain(g,w,h,34,232)
  for(let i=0;i<7000;i++){
   g.fillStyle=i%3?'#4431201c':'#ffffff81'
   g.fillRect(random()*w,random()*h,random()*2+1,random()*1.7)
  }
  for(let i=0;i<4;i++){
   g.fillStyle='#60493342';g.fillRect(i*128,0,1.42,h);g.fillRect(0,i*128,w,1.42)
   g.fillStyle='#ffffff86';g.fillRect(i*128+1.5,0,.9,h);g.fillRect(0,i*128+1.5,w,.9)
  }
 })
 addTex('fairGlass',256,256,(g,w,h)=>{
  const glass=g.createLinearGradient(0,0,0,h)
  for(const [s,c] of [[0,'#87d2de'],[.3,'#b5f2ee'],[.82,'#e1f4ff'],[1,'#97d1d2']])glass.addColorStop(s,c)
  g.fillStyle=glass;g.fillRect(0,0,w,h)
  for(let j=0;j<256;j+=4){
   g.fillStyle='#47859544';g.fillRect(j,0,.86,h)
   g.fillStyle='#ffffff4e';g.fillRect(j+1,0,.94,h)
  }
 })
 Object.assign(materials.fairGlass,{transparent:true,opacity:.76,depthWrite:false,forceSinglePass:true})
 materials.fairGlass.emissive.setHex(0x418592)
 addTex('fairSigns',1024,1024,(g,w,h)=>{
  g.fillStyle='#eee6d4';g.fillRect(0,0,w,h)
  function label(msg,x,y,px,colour,width,style='bold',family='Georgia'){
   g.font=style+' '+px+'px '+family;g.fillStyle=colour;g.textAlign='center'
   g.fillText(msg,x,y,width)
  }
  for(let i=0;i<6;i++){
   const x=(i%3)*256,y=Math.floor(i/3)*128
   g.fillStyle='#fffae9';g.fillRect(x,y,256,128)
   g.lineWidth=4;g.strokeStyle='#b8af97';g.strokeRect(x+3,y+3,250,122)
   label('C - '+(i+1),x+128,y+93,78,'#222029',211)
  }
  g.strokeStyle='#151b34';g.lineWidth=4;g.strokeRect(773,5,246,246)
  label('PLAZA DE TOROS',896,105,32,'#161c30',220)
  label('DE ROBLEDO',896,158,29,'#161c30',220)
  g.fillStyle='#075342';g.fillRect(0,256,768,256)
  for(let i=0;i<5;i++){
   g.fillStyle='#ddc345';g.beginPath();g.ellipse(70+i*11,397-i*6,7,33,-.77+i*.26,0,Math.PI*2);g.fill()
  }
  label('Globalcaja',430,425,116,'#f8f6df',552,'normal','Arial')
  for(let i=0;i<4;i++){
   const x=i*256
   g.save();g.translate(x,512)
   const ink=['#5b2228','#f4e3bf','#293840','#e3c36f'][i]
   const paper=i===0||i===2?'#f8ead8':'#552426'
   g.fillStyle=ink;g.fillRect(0,0,256,512)
   g.strokeStyle=paper;g.lineWidth=2;g.strokeRect(9,9,238,494)
   label(['FERIA','PLAZA','FIESTAS','ROBLEDO'][i],128,62,47,paper,220)
   label(['DE ROBLEDO','DE TOROS','ROBLEDO','EN FIESTAS'][i],128,99,27,paper,213)
   g.fillStyle='#d57b49';g.beginPath();g.arc(126,213,83,0,Math.PI*2);g.fill()
   g.fillStyle=paper
   for(let j=0;j<28;j++){
    const a=2*Math.PI*j/28
    g.fillRect(126+93*Math.cos(a),213+93*Math.sin(a),3,3)
   }
   g.beginPath();g.moveTo(115,210);g.quadraticCurveTo(58,227,39,174)
   g.quadraticCurveTo(44,250,91,246);g.lineTo(107,280);g.lineTo(146,280)
   g.lineTo(162,246);g.quadraticCurveTo(208,251,217,174)
   g.quadraticCurveTo(195,225,140,210);g.fill()
   label(['FIESTAS','ROBLEDO','FERIA','PLAZA DE TOROS'][i],128,353,32,paper,212)
   for(let j=0;j<7;j++){
    const w=83+random()*116
    g.fillRect(128-w/2,376+j*10,w,3)
   }
   for(let j=0;j<4;j++)g.fillRect(19+j*56,459,48,27)
   g.restore()
  }
 })
}
export function notice(f,x,y,d,w,h,index){
 const [a,b,W,H]=index<6?[(index%3)*256,Math.floor(index/3)*128,256,128]:
   index===6?[768,0,256,256]:index===7?[0,256,768,256]:[(index-8)*256,512,256,512]
 const l=(a+2)/1024,r=(a+W-2)/1024,t=1-(b+2)/1024,s=1-(b+H-2)/1024
 const p=(u,v)=>f.pt(x+u*w*.5,y+v*h*.5,d)
 return [[p(-1,-1),p(1,-1),p(1,1),p(-1,1)],[l,s,r,s,r,t,l,t]]
}

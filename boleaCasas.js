import {cocheras,alero,cumbrera,terraza,faldonesGaraje} from './shared/bolea.js'
import {addTex,face,frame,lod,tube} from './geometry.js'
import {ground,prng} from './world.js'
import {baseboard,reveal,tileLip,wallSkin} from './exteriors.js'
import {aperture,drain,grille,light} from './correos.js'

const cal=0xfffcf4,canteria=0xe7caac,teja=0xc16e46,forja=0x342e29,ladrillo=0xda966e
const frentes={
 265:[0,1],264:[0,1],267:[1,2],268:[3],266:[9],270:[2,3,7],
 92:[2,3],90:[1],89:[0,1,2],82:[0,1]
}

function piso(f,u,d=.2){
 const [x,y,z]=f.pt(u,0,d)
 return ground(x,z)-y+.11
}

function chapa(f,x,w,h,color){
 const y=piso(f,x)
 reveal(f,x,y-.12,w,h+.12,.12,.1,canteria)
 f.plane(x,y+h/2-.055,.051,w,h+.11,color,'sheetMetal',1.33)
 f.box(x+w*.29,y+.95,.105,.17,.036,.089,forja)
}

function tejaroz({box,pt,rod},x,y,w,d){
 box(x,y-.19,d*.48,w,.09,d,0x765540)
 face([pt(x-w/2,y,0),pt(x+w/2,y,0),pt(x+w/2,y-.19,d),pt(x-w/2,y-.19,d)],
  teja,'tile',[0,0,w/2.3,0,w/2.3,.33,0,.33])
 lod(1)
 for(const s of [-1,1])rod(x+s*w*.39,y-.53,.06,x+s*w*.39,y-.21,d*.84,.034,forja,4)
 for(let u=x-w/2+.1;u<x+w/2;u+=.19)rod(u,y,.02,u,y-.19,d,.075,teja,6)
 lod(0)
}

// La primera casa tras las eras tiene el porche retranqueado entre dos
// ventanas anchas y ladrillo visto en las jambas y los paños inferiores.
function porcheEras(f,L,H){
 const {plane,box,rod}=f
 const h=H-.55
 plane(-.64,h/2,.014,4.35,h,0x967965,'plaster',2)
 aperture(f,-2.16,.33,1.08,2.18,{door:true})
 for(const x of [-5.47,4.72]){
  const y=piso(f,x)+1.28,w=x<0?3.2:3.85
  plane(x,y-.63,.039,w+.87,1.51,ladrillo,'lightBrick',1.73)
  for(const s of [-1,1])plane(x+s*(w+.45)/2,(y+h)/2,.038,.45,h-y,ladrillo,'lightBrick',1.73)
  aperture(f,x,y,w,h-y-.07,{barred:true,shutter:0x654e41})
  const franja=(h-y)*.39
  plane(x,y+franja/2,.073,w-.029,franja,0xded8c9,'glass')
  box(x,y+franja,.088,w,.077,.046,0x645044)
 }
 for(const x of [-L+.21,-2.96,1.57,L-.21]){
  box(x,h/2-.29,.33,.41,h+.6,.63,0xb8764e)
  plane(x,h/2-.29,.649,.41,h+.6,ladrillo,'lightBrick',1.73)
 }
 box(0,H-.34,.38,L*2,.4,.79,cal)
 box(-.7,.237,.53,4.22,.19,1.17,canteria)
 box(-.7,.131,1.14,4.22,.16,.25,canteria)
 // Ramaje del patio detrás de la verja.
 const R=prng(265)
 for(const x of [-4.6,1.02,3.8]){
  const d=1.39,y=piso(f,x,d)
  rod(x,y-.16,d,x-.07,y+1.36,d,.064,0x614530)
  for(let k=0;k<8;k++){
   const u=x+R()*1.8-.9,b=y+1.96+R()*.61
   rod(x-.07,y+1.33,d,u,b,d+R()*.26,.023,0x684731,4,.007)
  }
 }
}

// Soportal, portón y casa de piedra de la esquina de Milagros.
function porcheMilagros(f,L,H,a,b){
 const {plane,box,rod}=f
 const w=L-.85
 plane(0,H*.5,.014,2*w,H-.28,0x9e8d80,'old',3.3)
 baseboard(f,L,a,b,1.03,canteria,'rock')
 for(const x of [-w,w,0]){
  const y=piso(f,x)
  rod(x,y+.91,.093,x,H-.35,.093,.198,ladrillo,12)
  box(x,H-.28,.13,.48,.167,.41,0x805a44)
  lod(1)
  for(let q=y+1;q<H-.33;q+=.088)rod(x,q,.093,x,q+.011,.093,.201,0xe5cdb2,12)
  lod(0)
 }
 for(const x of [-w/2,w/2]){
  const y=piso(f,x)
  aperture(f,x,y+1.02,1.12,1.37,{shutter:0x765342})
  grille(f,x,y+.96,w-.23,.41,.221)
 }
 box(0,H-.25,.173,L*2,.177,.48,0x704739)
}

function casasBajas(i,j,f,L,H,a,b){
 if(i===265){
  if(j===0)porcheEras(f,L,H)
  else{
   drain(f,-L+.22,H)
   // Parabólica y antena en la medianera que mira a las eras.
   f.rod(-L+1.18,H-.95,.02,-L+1.18,H-.47,.53,.031,0x878384)
   f.rod(-L+1.18,H-.49,.47,-L+1.25,H-.41,.56,.11,cal,14,.369)
   f.rod(-L+1.36,H-.72,.52,-L+1.36,H-.34,.85,.018,0xa9a597)
   f.rod(-L+1.86,H-.98,.071,-L+1.86,H+1.29,.071,.023,0xb7b8b2)
   f.rod(-L+1.1,H+1.15,.071,-L+2.42,H+1.15,.071,.017,0x827971)
  }
 }else if(i===264){
  if(j===0){
   aperture(f,-2.28,piso(f,-2.28)+.64,1.03,1.14,{barred:true})
   chapa(f,L-.91,1.32,1.99,0x5b5550)
   drain(f,-L+.13,H)
  }
 }else if(i===267){
  if(j===2)porcheMilagros(f,L,H,a,b)
 }else if(i===268){
  baseboard(f,L,a,b,.65,canteria,'rock')
  chapa(f,-.49,3.09,2.38,0x777070)
  tejaroz(f,-.49,2.74,3.86,.52)
  drain(f,L-.19,H)
 }else if(i===266){
  aperture(f,-1.92,piso(f,-1.92)+.88,1.08,1.32,{barred:true})
  aperture(f,.46,piso(f,.46),1.04,2.27,{door:true})
  light(f,1.24,2.74)
 }else if(i===270&&j===2){
  aperture(f,-2.3,piso(f,-2.3),1.32,2.16,{barred:true,trim:canteria})
  aperture(f,.34,piso(f,.34)+.69,1.1,1.44,{barred:true})
  drain(f,-L+.084,H)
 }
}

// La placa de barro y los frentes de piedra rojiza identifican la curva.
function cincoReales(f,L,H,a,b){
 const piedra=0xda9370
 baseboard(f,L,a,b,.66,piedra,'rock')
 for(const x of [-L+.29,L-.29])f.plane(x,H/2,.022,.56,H,piedra,'rock',2.52)
 for(const x of [-2.27,2.31]){
  const y=piso(f,x)
  f.plane(x,y+1.27,.029,3.12,2.71,piedra,'rock',2.52)
  f.plane(x,H-1.6,.03,1.93,2.66,piedra,'rock',2.52)
  aperture(f,x,H-2.85,1.48,2.24,{balcony:true,shutter:0xd5996f,trim:0xf3c4a4})
  aperture(f,x+.53,y+.7,1.04,1.55,{barred:true,shutter:0xb27550})
  if(x<0){
   aperture(f,x-.95,y,.95,2.21,{door:true})
   tejaroz(f,x-.95,y+2.6,1.45,.49)
  }
 }
 drain(f,-.55,H)
 light(f,-.52,H-1)
 addTex('cincoReales',256,160,(g,w,h)=>{
  g.fillStyle='#edc693';g.fillRect(0,0,w,h)
  g.fillStyle=g.strokeStyle='#663833';g.lineWidth=7;g.strokeRect(4,4,w-8,h-8)
  g.font='bold 44px Georgia';g.textAlign='center'
  for(const [j,l] of ['NIETA DE','CINCO','REALES'].entries())g.fillText(l,w/2,47+j*47,226)
 })
 f.plane(.09,2.59,.055,.61,.387,0xffffff,'cincoReales')
}

// El portón de la casa contigua salva el retranqueo hasta la esquina.
// El triángulo entre las dos fachadas queda cubierto por la terraza.
function cancela(){
 const [[x,z],[X,Z]]=terraza,len=Math.hypot(X-x,Z-z)
 const y=(ground(x,z)+ground(X,Z))/2
 const f=frame((x+X)/2,y,(z+Z)/2,(X-x)/len,(Z-z)/len)
 const L=len/2,H=49.95-y,piedra=0xcfc2b0
 lod(5)
 wallSkin(f,0,0,H,L,0xf5ebd6,'plaster',true)
 const [A,B,C,D,E,F]=terraza.map(([u,v])=>[u,49.95,v])
 face([A,B,C,D],0xe9d8bd)
 face([A,D,E,F],0xe9d8bd)
 for(const [p,q] of [[D,E],[E,F],[F,A]]){
  face([p,q,[q[0],47.2,q[2]],[p[0],47.2,p[2]]],cal,'plaster',[0,0,1,0,1,1,0,1])
 }
 lod(0)
 f.plane(0,1.27,.02,len,3.8,piedra,'pattern',1.73)
 f.box(0,H-.1,.203,len,.16,.53,cal)
 f.box(0,3.15,.095,len,.165,.29,cal)
 const w=4.88
 reveal(f,0,.04,w,2.52,.17)
 f.plane(0,1.28,.054,w,2.51,0x777061)
 for(const s of [-1,1]){
  f.box(s*w/4,.57,.147,w/2-.022,1.09,.075,0x53594e)
  grille(f,s*w/4,1.12,w/2-.035,1.27,.154)
  for(const t of [-1,1])f.rod(s*w/4,2.56,.171,s*w/4+t*w/4,2.18,.171,.025,0x5c655c)
 }
 for(const x of [-2.32,2.32])aperture(f,x,3.31,1.81,1.98,{shutter:0xb8a99a})
 grille(f,0,3.26,len-.2,1.02,.37)
}

function parra(f,L,H,a,b){
 baseboard(f,L,a,b,.89,canteria,'rock')
 chapa(f,-L+1.39,2.19,2.41,0xab4434)
 for(const x of [-4.26,-1.47,1.41])aperture(f,x,piso(f,x)+.79,1.33,1.31,{barred:true,shutter:0x925439})
 aperture(f,3.68,piso(f,3.68),1.01,2.15,{door:true})
 drain(f,-L+2.71,H)
 const {rod}=f,R=prng(89)
 for(const x of [-5.62,-2.91,-.06,2.79]){
  rod(x,piso(f,x,1.1)-.13,1.1,x,2.65,1.1,.035,0x744538)
  rod(x,2.65,1.1,x,2.65,0,.033,0x744538)
 }
 rod(-5.65,2.63,1.1,2.85,2.63,1.1,.028,0x5e4435)
 for(const [x,s] of [[-5.67,1],[2.83,-1]]){
  rod(x,.01,.88,x+s*.16,1.09,.89,.088,0x62402c)
  rod(x+s*.16,1.09,.89,x-s*.05,1.57,.96,.073,0x6a462f)
  rod(x-s*.05,1.57,.96,x+s*.16,2.69,.99,.064,0x563a27)
  for(let k=0;k<8;k++){
   const u=x+s*(.16+.5*k),h=2.69+Math.sin(k*1.6)*.108
   rod(u,h,1,u+.5*s,2.69+Math.sin((k+1)*1.6)*.108,1,.039,0x76513a,5)
   for(let j=0;j<3;j++)rod(u,h,1,u+R()*.38,h+R()*.34,.24+R(),.016,0x69412a,4,.004)
  }
 }
 f.plane(6.41,1.57,.013,3.73,1.33,0x8e816e,'old',2.9)
 grille(f,6.41,.94,3.59,.66,.195)
}

// Dos portones independientes con ripias, dintel enrejado y tejados a dos aguas.
function garajes(){
 const [a,b,c,d]=cocheras
 const lerp=([x,z],[X,Z],t)=>[x+(X-x)*t,z+(Z-z)*t]
 const P=(p,h)=>[p[0],h,p[1]]
 const muro=(p,q,alto)=>{
  const w=Math.hypot(q[0]-p[0],q[1]-p[1])/2.72,y=alto-5.3
  face([P(p,y),P(q,y),P(q,alto),P(p,alto)],canteria,'rock',[0,0,w,0,w,2,0,2])
 }
 lod(5)
 muro(a,b,alero);muro(b,c,alero);muro(c,d,alero);muro(d,a,alero)
 faldonesGaraje(pts=>{
  if(pts.length===3)face(pts,canteria,'rock',[0,2,1.84,2,.92,2+(cumbrera-alero)/2.65])
  else face(pts,teja,'tile',[0,0,0,1,3.6,1,3.6,0])
 })
 const l=Math.hypot(b[0]-a[0],b[1]-a[1])
 for(const t of [.25,.75]){
  const p=lerp(a,b,t),q=lerp(d,c,t)
  const f=frame(p[0],alero,p[1],(b[0]-a[0])/l,(b[1]-a[1])/l)
  lod(5)
  for(const s of [-1,1])f.rod(0,cumbrera-alero,.02,l*.25*s,0,.02,.09,teja,7)
  tube(P(p,cumbrera),P(q,cumbrera),.107,.107,teja)
  lod(0)
  const pie=piso(f,0)
  const w=3.78,h=2.63
  reveal(f,0,pie-.14,w,h+.14,.169,.1,canteria)
  f.plane(0,pie+h/2-.058,.058,w,h+.119,0x755349,'wood',2.45)
  for(let i=0;i<6;i++)f.plane(0,pie+i*h/6,.081,w,.023,0x51362d)
  aperture(f,0,pie+2.92,1.83,.523,{barred:true,trim:canteria,shutter:0x635244})
  if(t===.25){
   f.box(-2.18,pie+1.31,.158,.4,.45,.289,0xeeb644)
   f.box(-2.18,pie+1.43,.31,.267,.046,.026,forja)
  }else{
   f.rod(2.23,pie-.14,.28,2.23,pie+.6,.28,.238,0xa56c46,14)
   for(const v of [.07,.531,.605])f.rod(2.23,pie+v,.28,2.23,pie+v+.044,.28,.248,forja,14)
  }
 }
}

function numero16(j,f,L,H,a,b){
 baseboard(f,L,a,b,.78,canteria,'rock')
 if(j===1)return
 for(let k=0;k<4;k++){
  const x=(k-1.5)*3.16,y=piso(f,x)
  aperture(f,x,H-1.71,1.093,1.15,{shutter:0xbbb2a4})
  if(k===2){
   aperture(f,x,y,.918,2.05,{door:true})
   f.box(x-.851,y+1.33,.092,.28,.414,.157,cal)
   addTex('bolea16',128,80,(g,w,h)=>{
    g.fillStyle='#fffbec';g.fillRect(0,0,w,h)
    g.fillStyle='#293c4c';g.font='bold 70px serif';g.fillText('16',28,64)
   })
   f.plane(x,y+2.24,.088,.241,.15,0xffffff,'bolea16')
  }else aperture(f,x,y+.765,1.038,1.267,{barred:true,shutter:0x4e4540})
 }
 light(f,-3.483,H-1.05)
 drain(f,L-.108,H)
 garajes()
}

export function fachadasBolea(i,j,f,L,H,a,b,tile){
 if(!frentes[i]?.includes(j))return false
 const piedra=i===266||i===270
 lod(5)
 wallSkin(f,a,b,H,L,piedra?canteria:cal,piedra?'rock':'plaster',true)
 lod(0)
 if(i===90){
  cancela()
  return true
 }
 if(L>1.3){
  f.box(0,H-.121,.091,L*2,.136,.29,cal,true)
  f.rod(-L,H-.083,.24,L,H-.083,.24,.064,0x876654)
  lod(1)
  tileLip(f,L*2,H,tile,false,prng(i*81+j))
  lod(0)
 }
 if(i===82)numero16(j,f,L,H,a,b)
 else if(i===89){
  if(j===0)parra(f,L,H,a,b)
 }else if(i===92){
  if(j===2)cincoReales(f,L,H,a,b)
  else{
   baseboard(f,L,a,b,.66,0xda9370,'rock')
   for(const u of [-1.57,1.54]){
    aperture(f,u,piso(f,u)+.812,1.14,1.44,{barred:true})
    aperture(f,u,H-2.17,1.18,1.47,{shutter:0xce9072})
   }
  }
 }else casasBajas(i,j,f,L,H,a,b)
 return true
}

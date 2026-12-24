import {addTex,chunk,face,frame,lod,tint} from './geometry.js'
import {BONANZA_Y} from './shared/bonanza.js'
import {itv,almacen,canoil,canales,columnas,surtidores,vuelos} from './shared/bonanzaServicios.js'

const azul=0x1768ac,acero=0x79868a,oscuro=0x2d3539,cal=0xf5f2ea,amarillo=0xffcf34,rojo=0xc22c30
const colors={hall:azul,office:azul,post:0xe9e9df,pump:0xe9e8e1,shop:0xe9dabc,
 pylon:rojo,machine:0x394550,monitor:oscuro,island:0xbdb9ad,shed:0xd9d8d1}

// Una sola textura para los letreros de la estación, la ITV y sus señales.
const labels={}
function signs(){
 addTex('bonanzaSigns',1024,512,(g,w,h)=>{
  g.fillStyle='#f9f8ed';g.fillRect(0,0,w,h)
  function block(name,x,y,width,height,background,draw){
   g.save();g.translate(x,y)
   g.fillStyle=background;g.fillRect(0,0,width,height)
   const l=(x+2)/w,r=(x+width-2)/w,t=1-(y+2)/h,b=1-(y+height-2)/h
   labels[name]=[l,b,r,b,r,t,l,t]
   draw(width,height);g.restore()
  }
  function text(title,x,y,size,color,limit,font='Arial'){
   g.font='900 '+size+'px '+font;g.textAlign='center';g.textBaseline='middle'
   g.fillStyle=color;g.fillText(title,x,y,limit)
  }
  const blue='#165996',cream='#fffefa',red='#cb2228'
  block('salida',0,0,320,64,cream,()=>{
   text('SALIDA',160,35,48,blue,182)
   for(const x of [36,284]){
    g.beginPath();g.arc(x,32,24,0,Math.PI*2);g.fillStyle=red;g.fill()
    g.fillStyle=cream;g.fillRect(x-18,27,36,10)
   }
  })
  block('recepcion',0,64,320,64,cream,()=>text('RECEPCIÓN',160,36,48,blue,293))
  block('entrada',0,128,320,64,cream,()=>text('ENTRADA',160,35,49,'#187352',255))
  block('itv',0,192,320,144,'#1768ac',()=>text('i t v',160,80,150,'#ffde29',294))
  block('canoil',320,0,448,92,cream,()=>{
   g.fillStyle=red;g.beginPath();g.moveTo(52,8);g.bezierCurveTo(58,24,83,35,83,55)
   g.bezierCurveTo(83,95,17,95,17,55);g.bezierCurveTo(17,35,44,21,52,8);g.fill()
   g.strokeStyle=cream;g.lineWidth=7;g.beginPath();g.arc(49,54,18,.4,4.35);g.stroke()
   text('CANOIL',263,51,80,red,341)
  })
  block('caza',320,92,704,72,'#e7d8ac',()=>text('TIENDA DE CAZA Y CAMPO',352,39,66,'#232a23',680))
  block('maquina',320,164,256,256,cream,()=>{
   g.fillStyle='#151f24';g.fillRect(14,12,228,140)
   for(const [i,t] of ['IMPORTE   €','LITROS','€ / L'].entries()){
    const y=21+44*i
    text(t,61,y+17,13,cream,76)
    g.fillStyle='#b8cfb2';g.fillRect(104,y,127,34)
    text(i===2?'–.–––':'0.00',171,y+18,29,'#253229',105,'monospace')
   }
   for(const s of [-1,1]){
    const x=128+s*61
    g.fillStyle=s<0?'#229153':'#26262c';g.fillRect(x-54,164,108,80)
    text(s<0?'95':'A',x,193,43,cream,89)
    text(s<0?'SIN PLOMO':'GASÓLEO',x,228,17,cream,100)
   }
  })
  block('servicio',576,164,448,88,red,()=>text('ESTACIÓN DE SERVICIO',224,48,38,cream,419))
  block('aire',576,252,172,168,'#b3babc',()=>{
   g.strokeStyle='#525659';g.lineWidth=3
   for(let r=3;r<79;r+=5){g.beginPath();g.arc(86,84,r,0,2*Math.PI);g.stroke()}
   for(let x=14;x<166;x+=17)g.fillRect(x,10,2,148)
  })
  block('pmr',768,252,134,168,'#2273bc',()=>{
   g.fillStyle=g.strokeStyle=cream;g.lineWidth=10
   g.beginPath();g.arc(53,26,13,0,7);g.fill()
   g.beginPath();g.arc(53,107,37,.55,4.44);g.stroke()
   g.beginPath();g.moveTo(53,42);g.lineTo(59,89);g.lineTo(91,89);g.lineTo(111,131)
   g.lineTo(122,126);g.moveTo(55,64);g.lineTo(85,64);g.stroke()
  })
  block('precios',902,252,122,168,'#282c31',()=>{
   for(const [i,t] of ['95','A','B'].entries()){
    const y=11+50*i
    g.fillStyle=['#24844e','#32383f','#e39338'][i];g.fillRect(7,y,42,45)
    text(t,28,y+25,24,cream,38)
    text('–.––',83,y+25,28,'#ffb26d',58,'monospace')
   }
  })
  block('control',0,336,320,128,'#1c2633',()=>{
   text('CONTROL DE FRENADO',160,23,19,cream,294)
   for(let i=0;i<15;i++)for(const x of [12,171]){
    g.fillStyle=i<11?'#52b17e':i<13?'#f8cb3e':'#f04534'
    g.fillRect(x+9*i,51,7,26)
   }
   text('IZQUIERDA                 DERECHA',160,102,17,cream,295)
  })
  block('caja',320,420,290,92,'#a62726',()=>text('PAGO EN CAJA',145,49,39,cream,268))
  block('personal',610,420,296,92,blue,()=>text('SOLO PERSONAL',148,48,37,cream,272))
  block('placa',906,420,118,92,blue,()=>{
   text('itv',59,27,51,cream,95)
   text('Robledo',59,69,21,cream,102)
  })
 })
}
function local({dx,dz,point},x=0,z=0,u=1,v=0){
 const [a,b]=point(x,z)
 return frame(a,BONANZA_Y,b,dx*u-dz*v,dz*u+dx*v)
}
function sign({pt},name,x,y,z,w,h,color=0xffffff){
 face([pt(x-w/2,y-h/2,z),pt(x+w/2,y-h/2,z),pt(x+w/2,y+h/2,z),pt(x-w/2,y+h/2,z)],color,'bonanzaSigns',labels[name])
}
function paint({pt},x,z,w,d,color,height=.046,image){
 face([pt(x-w/2,height,z+d/2),pt(x+w/2,height,z+d/2),pt(x+w/2,height,z-d/2),pt(x-w/2,height,z-d/2)],
  color,image?'bonanzaSigns':'std',image&&labels[image])
}
function shell(area){
 const f=local(area)
 chunk(area.x,area.z,5)
 for(const {kind,x,y,z,w,h,d} of area.boxes){
  f.box(x,y,z,w,h,d,colors[kind])
 }
 if(area===canoil)return f
 for(const [i,p] of area.panels.entries()){
  const pts=p.map(a=>f.pt(...a))
  if(p.length===3)face(pts,0xd3d4d0)
  else face(pts,i?0xb5b7b1:0xa9b1b5,'sheetMetal',[0,0,0,5,13,5,13,0])
 }
 return f
}
function windowFrame(f,x,y,z,w,h,n){
 const {plane,box}=f
 plane(x,y,z+.016,w+.11,h+.14,cal)
 plane(x,y,z+.029,w,h,0xc6d7da,'glass')
 for(let j=0;j<=n;j++)box(x-w/2+w*j/n,y,z+.054,.065,h+.04,.066,acero)
 for(const v of [-h/2,h/2,.27*h])box(x,y+v,z+.054,w,.065,.066,acero)
}

function fachadasItv(){
 for(const s of [-1,1]){
  const f=local(itv,0,s*16.2,s),{plane,box,rod}=f
  lod(4)
  sign(f,'itv',0,6.53,.022,5.02,2.4)
  for(const [u,w,h] of canales){
   const x=u*s
   for(const side of [-1,1])box(x+side*(w/2+.065),h/2,.055,.13,h,.15,cal)
   box(x,h+.08,.055,w+.26,.16,.15,cal)
   box(x,h-.16,-.11,w,.32,.12,0xa9adaf)
   sign(f,s>0?'salida':'entrada',x,h+.49,.025,2.61,.54)
  }
  // Peldaño bajo y marquesina de la recepción.
  const x=s*5.79
  box(x,1.59,.044,3.54,3.18,.10,cal)
  windowFrame(f,x,1.52,.092,3.25,2.90,4)
  sign(f,'recepcion',x,3.82,.029,2.29,.49)
  box(s*2.15,1.77,.035,.68,.59,.08,cal)
  sign(f,'placa',s*2.15,1.77,.08,.628,.54)
  lod(0)
  for(const u of [-.11,.11])rod(x+u,.92,.21,x+u,1.33,.21,.023,cal,6)
  for(const a of [-9,-3.63,3.54,8.35]){
   box(a,5.94,.18,.38,.26,.23,oscuro)
   plane(a,5.93,.305,.33,.182,0xfffae6)
  }
  for(const [a,w] of [[-10.38,1.38],[-4.15,.84],[2.46,3.31],[9.3,3.34]])
   plane(s*a,.14,.012,w,.29,0x23568a)
  const ground=local(itv,0,0,s)
  for(const [u] of canales){
   // La flecha apunta en el mismo sentido en entrada y salida.
   paint(ground,u*s,21.8,.31,2.39,cal)
   const {pt}=ground
   face([pt(u*s-.66,.048,21.8+s),pt(u*s+.66,.048,21.8+s),pt(u*s,.048,21.8+2.32*s)],cal)
  }
  for(const a of [-9.89,-4.2,.73])paint(ground,a*s,21.57,.097,10.65,cal)
  paint(ground,-4.88*s,16.98,12.41,1.34,0xbcb8af,.033)
  for(let i=0;i<17;i++)paint(ground,s*(-10.44+i*.70),16.97,.30,1.22,cal,.052)
  paint(ground,5.91*s,17.42,10.61,2.55,0xb4a69e,.036)
  paint(ground,5.91*s,18.74,10.68,.112,cal,.05)
  // Recuadro amarillo reservado frente al acceso.
  for(const v of [18.96,21.61])paint(ground,x,v,5.40,.074,amarillo)
  for(const a of [-2.7,2.7])paint(ground,x+a,20.27,.074,2.65,amarillo)
  for(let i=0;i<7;i++){
   const a=x-2.67+.715*i,{pt}=ground
   face([pt(a,.049,18.97),pt(a+.096,.049,18.97),pt(a+.912,.049,21.60),pt(a+.816,.049,21.60)],amarillo)
  }
 }
 // En el lateral sur las ventanas y el compresor dan a las plazas.
 const side=local(itv,11.1,0,0,-1)
 lod(4)
 for(const x of [-14.04,-11.72,-9.41,-5.22,1.39,8.9,13.4])
  windowFrame(side,x,2.27,0,x===-5.22?3.29:1.04,1.13,x===-5.22?3:1)
 lod(0)
 for(const y of [4.17,5.19]){
  side.box(-13.98,y,.23,1.29,.87,.44,0xd3cfc5)
  sign(side,'aire',-14.15,y,.458,.77,.77)
  for(const x of [-14.48,-13.55])side.box(x,y-.465,.24,.055,.069,.51,acero)
 }
 for(const i of [-1,1])side.rod(-13.26+i*.035,4.15,.048,-13.26+i*.035,5.54,.048,.024,cal,5)
 for(const z of [-11,0,11])side.rod(z,0,.056,z,6.83,.056,.067,acero,6)
 side.box(0,6.71,.12,32.74,.19,.22,acero)
 paint(side,0,.62,32.56,1.23,0xbcb3a6,.036)
 paint(side,0,1.25,32.79,.11,cal,.047)
 for(let i=0;i<6;i++)paint(side,-9.3+2.6*i,3.52,.1,4.86,cal,.052)
 paint(side,-11.19,3.63,3.59,4.79,0x297ab7,.043)
 paint(side,-11.19,3.63,1.55,1.91,0xffffff,.058,'pmr')
}

function inspeccion(){
 const f=local(itv),{box,plane}=f
 // Los lucernarios y las cerchas dan profundidad al paso aun sin sombras dinámicas.
 lod(4)
 for(const [i,p] of itv.panels.entries())for(const z of [-9.88,0,9.88]){
  const x0=i?4.7:-5.86,x1=x0+1.16
  const pnt=(x,t)=>f.pt(x,p[0][1]-.98*Math.abs(x)/11.21+.024,z+t)
  face([pnt(x0,-1.47),pnt(x1,-1.47),pnt(x1,1.47),pnt(x0,1.47)],0x879497)
 }
 paint(f,-5.02,0,11.84,31.95,0x56595b,.028)
 for(const x of [-10.81,.735]){
  const s=x<0?1:-1
  const inside=local(itv,x+s*.05,0,0,-s)
  const shades=[.74,.74,.36,.36].map(d=>tint(0xb7b9b6,d))
  inside.plane(0,4.22,0,31.90,4.88,{corners:shades})
  box(x+s*.06,.84,0,.036,1.69,31.91,0x234874)
  box(x+s*.06,1.76,0,.036,.13,31.91,0xe5bc3a)
 }
 for(const z of [-14,-7,0,7,14]){
  box(-5,5.89,z,11.66,.25,.19,0x30363c)
  for(const x of [-10.67,.61])box(x,3.29,z,.18,6.58,.22,0x31383e)
  for(const [x] of canales)box(x,5.71,z,2.14,.095,.15,0xf5edcd)
 }
 lod(0)
 // Ventanas del puesto de control y puerta de personal, a ras de pared.
 const booth=local(itv,.62,0,0,1)
 for(const z of [-8.45,3.65,10.45])windowFrame(booth,z,1.76,0,4.02,1.39,4)
 booth.plane(-2.87,1.14,.01,1.24,2.28,0x363e44)
 booth.plane(-2.87,1.11,.03,1.13,2.22,0x9ca5a3)
 booth.box(-3.29,1.02,.089,.18,.05,.06,oscuro)
 sign(booth,'personal',-2.87,1.67,.05,.83,.26)
 for(const [x] of canales){
  paint(f,x,0,3.05,31.94,0x848582,.041)
  for(const s of [-1,1]){
   paint(f,x+s*1.52,0,.14,31.94,amarillo,.052)
   paint(f,x+s*.82,0,.46,31.94,0x777878,.049)
  }
  // Banco de rodillos y línea de foso enrasados con la calzada.
  for(const z of [-6.1,7.23]){
   paint(f,x,z,2.87,1.42,oscuro,.066)
   for(const s of [-1,1])for(const offset of [-.32,.32]){
    const roll=x+s*.88
    paint(f,roll,z+offset,1.015,.33,{corners:[.4,1.2,1.2,.4].map(a=>tint(acero,a))},.086)
    paint(f,roll,z+offset+.05,1.015,.032,0x9eacae,.099)
   }
  }
  paint(f,x,.14,.81,6.67,oscuro,.062)
  for(let k=0;k<16;k++)paint(f,x,-2.99+k*.419,.79,.055,acero,.074)
 }
 for(const {kind,x,z} of itv.boxes){
  if(kind!=='machine')continue
  box(x,1.58,z,.12,.65,.14,oscuro)
  sign(f,'control',x,1.97,z+.068,1.05,.44)
  sign(local(itv,x,z,-1),'control',0,1.97,.068,1.05,.44)
  plane(x,1.15,z+.548,.51,.079,amarillo)
 }
}

function marquesina(f){
 lod(5)
 for(const h of [4.97,5.86])face(vuelos.map(([x,z])=>f.pt(x,h,z)),h>5?0xb8b8b3:0xd9d3c6)
 for(let i=0;i<4;i++){
  const [x,z]=vuelos[i],[X,Z]=vuelos[(i+1)%4]
  const w=Math.hypot(X-x,Z-z)
  const edge=local(canoil,(x+X)/2,(z+Z)/2,(X-x)/w,(Z-z)/w)
  edge.plane(0,5.415,0,w,.89,rojo)
  edge.box(0,5.84,0,w,.09,.11,cal)
  edge.box(0,5.04,0,w,.13,.12,0x913339)
  sign(edge,'canoil',0,5.45,.017,3.98,.75)
  if(i===0)for(const s of [-1,1])edge.plane(s*8.46,5.42,.022,.51,.73,cal)
 }
 lod(4)
 for(const x of columnas){
  f.box(x,4.87,0,.32,.28,10.36,0x8c938f)
  f.box(x,.43,0,.49,.59,.65,0x787777)
  f.box(x,1.3,0,.46,.17,.62,rojo)
  for(const z of [-3.1,3.1])f.box(x,4.69,z,.84,.13,.75,0xfffcdd)
 }
 f.box(0,.098,0,10.97,.086,1.05,amarillo)
 for(const s of [-1,1]){
  const pylon=local(canoil,18.9,12.7,0,s)
  pylon.box(0,.32,.254,1.84,.64,.06,0x57595b)
  sign(pylon,'canoil',0,5.16,.276,1.76,.58)
  sign(pylon,'precios',0,3.37,.276,1.69,2.4)
  pylon.plane(0,1.18,.275,1.75,.12,cal)
  pylon.plane(0,1.39,.275,1.75,.078,cal)
 }
 f.box(18.9,.12,12.7,.93,.28,2.06,acero)
 lod(0)
 for(const s of [-1,1]){
  paint(f,0,s*2.99,13.16,4.27,0xaba9a4,.027)
  for(const j of [.84,5.06])paint(f,0,s*j,13.16,.076,cal)
  for(const x of [-6.53,6.53])paint(f,x,s*2.94,.08,4.3,cal)
 }
 for(const x of surtidores){
  f.box(x,.22,0,1.41,.138,.72,oscuro)
  f.box(x,2.08,0,1.49,.23,.79,rojo)
  for(const s of [-1,1]){
   const display=local(canoil,x,0,s)
   sign(display,'maquina',0,1.41,.348,.99,1.02)
   sign(display,'canoil',0,.66,.348,.97,.22)
   for(const u of [-1,1]){
    const handle=u<0?0x208556:0x151d27
    display.box(u*.56,1.23,.356,.11,.44,.049,oscuro)
    display.rod(u*.56,1.06,.39,u*.56,1.33,.44,.043,handle,6)
    display.rod(u*.56,1.33,.44,u*.56,1.48,.369,.021,acero,5)
    // El latiguillo vuelve por su costado al cabezal del surtidor.
    const hose=[[.56,1.07,.38],[.59,.49,.36],[.76,.32,.27],[.91,.54,.21],[.88,1.74,.19],[.66,1.94,.15]]
    for(let i=1;i<hose.length;i++){
     const [a,b,c]=hose[i-1],[d,e,h]=hose[i]
     display.rod(u*a,b,c,u*d,e,h,.023,0x252623,5)
    }
   }
  }
 }
 for(const s of [-1,1]){
  const x=s*5
  f.rod(x,1.11,.38,x,1.59,.38,.102,0xb02c21,7)
  f.box(x,1.33,.477,.12,.17,.024,cal)
  f.box(x,1.64,.38,.17,.085,.062,oscuro)
 }
}

function tienda(f){
 lod(4)
 const front=local(canoil,.02,-5.67)
 for(const x of [-4.47,3.76])windowFrame(front,x,1.64,0,3.25,1.64,3)
 windowFrame(front,-.68,1.21,0,1.5,2.41,2)
 front.box(0,.18,.04,13.51,.35,.10,0xaca491)
 front.box(-.68,.105,.27,1.75,.22,.52,0xcac2ae)
 front.box(-.68,.63,.089,1.41,.62,.041,acero)
 sign(front,'servicio',-.26,3.19,.077,5.15,.85)
 sign(front,'caja',-.68,1.74,.106,1.03,.34)
 f.box(0,3.92,-9,13.86,.19,7.15,0x4c7776)
 for(let j=0;j<18;j++)f.box(j*.754-6.44,4.04,-9,.069,.077,7.1,0x638d8d)
 // El nombre se lee desde la galería del hostal.
 const side=local(canoil,6.77,-8.99,0,-1)
 sign(side,'caza',0,3.27,.019,6.49,.83)
 side.box(0,.29,.03,6.65,.58,.087,0xa09380)
 lod(0)
 for(const x of [-1.76,1.85]){
  windowFrame(side,x,1.59,0,1.19,1.13,2)
  for(let n=-2;n<=2;n++)side.box(x+n*.208,1.58,.114,.03,1.15,.048,oscuro)
 }
 for(const x of [-6,6]){
  front.rod(x,.011,.59,x,1.02,.59,.078,amarillo,7)
  front.rod(x,.71,.59,x,.86,.59,.079,oscuro,7)
 }
 for(const s of [-1,1])front.box(-.68+s*.12,1.28,.13,.041,.44,.063,cal)
 front.box(5.96,2.78,.16,.29,.37,.34,oscuro)
 front.plane(5.96,2.8,.34,.23,.23,0xfff0b4)
}

function naveAnexa(){
 const f=shell(almacen)
 for(const s of [-1,1]){
  const side=local(almacen,10.7*s,0,0,-s)
  side.plane(0,3.11,.016,31.39,4.98,0xe5e4dc,'sheetMetal',3.3)
  side.box(0,5.57,.14,31.83,.21,.23,acero)
  const end=local(almacen,0,15.7*s,s)
  end.plane(0,3.11,.012,21.38,4.99,0xe5e4dc,'sheetMetal',3.3)
 }
 f.box(0,6.77,0,.32,.19,31.8,acero)
 lod(4)
 const door=local(almacen,-10.7,6,0,1)
 door.plane(0,2.32,.035,6.59,4.64,oscuro)
 door.plane(0,2.24,.058,6.28,4.47,0x898e8f,'sheetMetal',2.52)
 door.box(0,2.27,.085,.083,4.5,.052,oscuro)
 door.box(0,4.71,.19,6.78,.19,.52,acero)
 for(const s of [-1,1])door.box(3.43*s,2.4,.11,.15,4.8,.26,acero)
}

export function bonanzaServicios(){
 signs()
 shell(itv)
 fachadasItv()
 inspeccion()
 const gas=shell(canoil)
 marquesina(gas)
 tienda(gas)
 naveAnexa()
 lod(0)
}

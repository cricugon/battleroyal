import {face,frame,lod,tint,addTex,materials} from './geometry.js'
import {meshHeight,prng,solid} from './world.js'
import {wallSkin,tileLip,reveal} from './exteriors.js'
import {alero,solera,semiancho,vuelo,ejes,fondoPilar,cubiertaPorche,columnasPorche,vallaPorche} from './shared/porcheZapateros.js'

const cal=0xfff9ea,piedra=0xefd9b7,ocre=0xf5cd89,teja=0xbb6940
const hierro=0x322d29,barro=0xb36a48

// Un módulo de dos barrotes con volutas, puntas y roseta central.
// El recorte deja ver la galería y proyecta la sombra de la forja en el suelo.
function forja(){
 if(materials.forjaZapateros)return
 addTex('forjaZapateros',192,576,(g,w,h)=>{
  g.fillStyle=g.strokeStyle='#fff'
  g.lineJoin=g.lineCap='round'
  g.lineWidth=7
  for(const x of [48,144]){
   g.fillRect(x-5,24,10,h-24)
   g.beginPath();g.moveTo(x,4);g.lineTo(x-13,30);g.lineTo(x+13,30);g.closePath();g.fill()
   for(const y of [81,495])for(const s of [-1,1]){
    g.beginPath();g.moveTo(x,y-35);g.bezierCurveTo(x,y+13,x+40*s,y+2,x+35*s,y-15)
    g.bezierCurveTo(x+32*s,y-27,x+17*s,y-26,x+19*s,y-16);g.stroke()
   }
   for(const y of [40,89,480])g.fillRect(x-9,y,18,11)
  }
  g.lineWidth=6
  for(const s of [-1,1])for(const t of [-1,1]){
   g.save();g.translate(w/2,h/2);g.scale(s,t)
   g.beginPath();g.moveTo(0,0);g.bezierCurveTo(84,46,-7,44,12,77)
   g.bezierCurveTo(31,93,44,60,26,63);g.stroke()
   g.restore()
  }
  g.beginPath();g.arc(w/2,h/2,11,0,Math.PI*2);g.fill()
 })
 materials.forjaZapateros.alphaTest=.29
}

function barrotes({pt,box,plane},u,v,d,w,h,ventana=false){
 const n=ventana?1:Math.max(2,Math.round(w/.331)),ancho=ventana?.312:w
 const a=u-ancho/2,b=u+ancho/2
 face([pt(a,v,d),pt(b,v,d),pt(b,v+h,d),pt(a,v+h,d)],hierro,'forjaZapateros',[0,0,n,0,n,1,0,1])
 if(ventana)for(const s of [-1,1]){
  for(let x=.212;x<w/2;x+=.132)plane(u+s*x,v+h/2,d,.018,h,hierro)
  box(u+s*w/2,v+h/2,d,.036,h,.042,hierro)
 }
 for(const y of [v+.042,v+h-.119])box(u,y,d,w,.034,.045,hierro)
}

function vallado(){
 for(const [i,{pts:[[x,z],[X,Z]],height,baseHeight,color,type}] of vallaPorche.entries()){
  const w=Math.hypot(X-x,Z-z),y=meshHeight((x+X)/2,(z+Z)/2)
  // El eje va hacia la iglesia. El exterior de la reja queda en -d.
  const f=frame(x,y,z,(X-x)/w,(Z-z)/w),{box,plane}=f
  const gate=type==='gate'
  const start=i?.162:.308,end=w-(i===3?.28:.162)
  const u=(start+end)/2,width=end-start
  lod(4)
  if(gate){
   box(u,.192,0,width,.291,.074,color)
   for(const v of [start,u,end])box(v,.901,0,.052,1.71,.077,color)
   box(u,baseHeight,.001,width,.044,.10,color)
   lod(1)
   const n=i===0?4:2
   for(let j=0;j<n;j++){
    const a=start+width*(j+.5)/n
    plane(a,.189,-.041,width/n-.057,.19,0x55473d)
    plane(a,.189,-.047,width/n-.084,.166,0x372f2a)
   }
   if(i===2)box(end-.103,.989,-.066,.133,.036,.083,0xc0a377)
  }else{
   box(u,(baseHeight-.25)/2,0,width,baseHeight+.25,.254,piedra)
   box(u,baseHeight-.015,0,width,.052,.311,0xcbb99d)
   lod(1)
   for(let k=0;k<3;k++){
    const h=baseHeight-.25*k-.074
    plane(u,h,-.129,width,.009,0xb1987e)
    for(let t=start+.23+.38*(k%2);t<end;t+=.76)plane(t,h-.125,-.129,.009,.246,0xc7ab8e)
   }
   for(let j=1;j<width/2.1;j++)box(start+2.1*j,1.227,0,.047,1.24,.058,hierro)
  }
  lod(0)
  barrotes(f,u,baseHeight,.001,width,height-baseHeight)
  for(const v of i===3?[.0,w-.14]:[i?0:.15]){
   box(v,.874,0,.309,2.104,.334,piedra)
   box(v,.112,0,.351,.208,.36,0xd1b793)
   for(const [h,s] of [[1.841,.349],[1.895,.393],[1.949,.422],[2.012,.294]])box(v,h,0,s,.057,s,cal)
   if(i===2){
    box(v,1.25,-.185,.151,.239,.045,0x39312d)
    plane(v,1.188,-.213,.072,.034,0xe1d2b2)
   }
  }
 }
}

function ventana(f,u,v,w,h,d,arco){
 const {plane,box,pt}=f
 plane(u,v+h/2,d+.019,w+.053,h+.024,0x554636)
 plane(u,v+h/2,d+.034,w,h,0xfffcf4,'shutter',1.31)
 for(const s of [-1,1]){
  const x=u+s*(w+.156)/2
  box(x,v+h/2,d+.093,.151,h+.08,.159,piedra,true)
  box(x+s*.067,v+h/2,d+.171,.042,h+.07,.056,cal,true)
 }
 box(u,v-.07,d+.112,w+.36,.129,.247,cal,true)
 if(arco){
  // Tres dinteles rebajados sobre los ventanales de la planta baja.
  const p=(i,t)=>pt(u+w*(i/10-.5),v+h+t+.117*Math.sin(i*Math.PI/10),d+.152)
  for(let i=0;i<10;i++)face([p(i,.0),p(i+1,0),p(i+1,.177),p(i,.177)],cal)
  box(u,v+h+.163,d+.076,w+.308,.272,.128,piedra,true)
 }else{
  box(u,v+h+.084,d+.085,w+.34,.162,.178,piedra,true)
  box(u,v+h+.154,d+.155,w+.42,.062,.141,cal,true)
 }
 barrotes(f,u,v,d+.128,w,h,true)
}

function puerta(f,y){
 const {box,plane,rod,pt}=f,u=-.59
 reveal(f,u,y,1.558,2.361,.138,.07,piedra)
 for(const s of [-1,1]){
  box(u+s*.862,y+1.183,.082,.172,2.376,.174,piedra,true)
  plane(u+s*.387,y+1.173,.062,.757,2.339,0x97542d,'wood',1.43)
  for(const k of [.22,.88,1.56]){
   plane(u+s*.387,y+k,.079,.624,k===.22?.28:.436,0x69391e)
   plane(u+s*.387,y+k,.082,.567,k===.22?.221:.387,0x9b582d,'wood',1.26)
  }
  for(const r of [.659,.614]){
   const arc=(a,t)=>pt(u+s*(r+t)*Math.cos(a),y+1.56+(r+t)*Math.sin(a),.089)
   for(let i=0;i<12;i++){
    const a=i*Math.PI/24,b=a+Math.PI/24
    face([arc(a,0),arc(b,0),arc(b,.03),arc(a,.03)],0x5b2f18)
   }
  }
  rod(u+s*.117,y+1.013,.09,u+s*.117,y+1.013,.165,.041,0xc59a4a,8)
 }
 box(u,y+2.449,.081,1.906,.173,.172,cal,true)
}

function farol({box,rod},u,h){
 box(u,h,.075,.126,.157,.14,hierro)
 rod(u,h,.127,u,h+.111,.327,.023,hierro,6)
 rod(u,h+.024,.313,u,h+.228,.313,.064,0xffe6aa,5,.11)
 rod(u,h+.228,.313,u,h+.336,.313,.151,hierro,5,.021)
 rod(u,h-.037,.313,u,h+.024,.313,.036,hierro,5,.087)
}

function galeria(f,L,H,tile,R){
 const {box,rod,pt}=f
 const origen=pt(0,0,0)[1],suelo=solera-origen,borde=alero-origen
 const a=semiancho,v=vuelo
 lod(4)
 for(const [i,panel] of [...cubiertaPorche()].entries()){
  if(i===0)face(panel,teja,'tile',[0,0,a,0,a,1.52,0,1.52])
  else face(panel,i===1?0xe4c89e:cal)
 }
 // El porche de barro se detiene antes del acceso para coches.
 box(-.456,suelo-.32,1.174,11.42,.64,2.38,0xc17b53)
 box(-.455,suelo-.024,1.188,11.48,.06,2.409,0xd78f66)
 for(const [y,d] of [[-.132,2.486],[-.256,2.603]]){
  box(-.59,suelo+y-.059,d,1.89,.138,.235,barro)
  box(-.59,suelo+y,d,1.93,.034,.262,0xe29d6d)
 }
 for(const u of ejes){
  rod(u,suelo,fondoPilar,u,borde-.177,fondoPilar,.111,cal,12,.098)
  for(const h of [suelo+.081,borde-.293]){
   box(u,h,fondoPilar,.269,.148,.269,piedra)
   rod(u,h-.05,fondoPilar,u,h+.067,fondoPilar,.147,cal,12)
  }
 }
 for(const [x,z,r] of columnasPorche)solid(x,z,r)
 // Doble moldura, vigas vistas y teja curva sobre la línea de las columnas.
 for(const [h,d] of [[-.226,.017],[-.079,.054],[-.026,.091]]){
  box(0,borde+h,v+d,2*a+.162,.061,.101,cal)
  for(const s of [-1,1])box(s*(a+d),borde+h,v/2,.095,.061,v,cal)
  box(0,H+h,.18+d,L*2+.29,.064,.125,cal)
 }
 box(0,H-.117,.073,L*2+.162,.23,.213,piedra)
 lod(1)
 for(let x=-5.98;x<6.2;x+=.722)box(x,borde-.233,v/2,.085,.089,v-.066,0xc4a884)
 for(let x=-6.03;x<5.24;x+=.476)box(x,suelo+.009,1.181,.009,.009,2.38,0xa35e40)
 for(let d=.43;d<2.38;d+=.476)box(-.456,suelo+.009,d,11.466,.009,.008,0xa35e40)
 face([pt(-L,H,0),pt(0,H,0),pt(0,H,.234),pt(-L,H,.234)],tile,'tile',[0,0,L/2,0,L/2,.117,0,.117])
 tileLip({pt:(u,y,d)=>pt(u-L/2,y,d+.218)},L,H,tile,false,R)
 tileLip({pt:(u,y,d)=>pt(u+L/2,y,d+.031)},L,H,tile,false,R)
 tileLip({pt:(u,y,d)=>pt(u,y,d+v-.197)},2*a,borde+.017,teja,false,R)
 lod(0)
}

function plantas(f,y,R){
 const {rod,pt}=f
 // Adelfas tras el último tramo de la reja. Brotes estrechos en varias ramas.
 for(const u of [-8.08,-7.2]){
  for(let k=0;k<8;k++){
   const a=k*2.4,r=.31+.44*R(),x=u+Math.cos(a)*r,d=1.38+Math.sin(a)*r,h=y+1.86+1.21*R()
   rod(u,y-.52,1.38,x,h,d,.042,0x614d39,5,.008)
   for(let j=0;j<57;j++){
    const b=j*2.4,dx=Math.sin(b),dz=Math.cos(b),v=.29*R()
    const p=(l,w,t)=>pt(x+(l+v)*dx-w*dz,h+(j-24)*.014+t,d+(l+v)*dz+w*dx)
    face([p(0,0,0),p(.14,.032,.136),p(.254,0,.181),p(.14,-.032,.137)],
      tint(j%3?0x627035:0x788047,.67+.61*R()))
   }
  }
 }
 for(const [x,d] of [[-2.27,1.84],[4.42,1.86],[2.12,.41]]){
  rod(x,y,d,x,y+.287,d,.108,0xaa5430,9,.174)
  rod(x,y+.244,d,x,y+.301,d,.186,barro,9)
  for(let i=0;i<17;i++){
   const a=i*2.4,X=x+Math.sin(a)*.191,Z=d+Math.cos(a)*.191
   face([pt(x-.041,y+.289,d),pt(X,y+.421+R()*.22,Z),pt(x+.058,y+.289,d+.062)],i%3?0x496330:0x879040)
  }
 }
}

export function porcheZapateros(f,L,H,a,b,tile){
 const R=prng(15719),{box,pt,rod}=f
 const y=solera-pt(0,0,0)[1]
 forja()
 lod(5)
 wallSkin(f,a,b,H,L,ocre,'std',true)
 lod(0)
 // A la izquierda, la planta alta avanza respecto al paño de la derecha.
 box(-L/2,H-1.534,.098,L,3.051,.207,0xebc385)
 box(-L/2,H-.109,.313,L+.081,.215,.241,cal,true)
 rod(.07,H-.179,.193,.07,H-2.899,.193,.046,0xdfc9a9)
 for(const x of [-4.47,-1.62,1.69,4.52])ventana(f,x,H-2.221,1.417,1.484,x<0?.205:0,false)
 box(0,y+.391,.032,L*2,.792,.084,piedra)
 box(0,y+.82,.057,L*2,.071,.173,cal)
 ventana(f,-4.01,y+.952,1.44,1.223,0,false)
 for(const x of [1.71,2.99,4.27])ventana(f,x,y+.863,.949,1.286,0,true)
 puerta(f,y)
 for(const x of [-5.47,-2.16,.831,5.47])farol(f,x,y+1.988)
 galeria(f,L,H,tile,R)
 lod(1)
 plantas(f,y,R)
 vallado()
 lod(0)
}

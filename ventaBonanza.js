import {prng} from './world.js'
import {addTex,blob,chunk,face,frame,lod,materials,tube} from './geometry.js'
import {shade} from './surfaces.js'
import {ventaPoint,ventaWorld,ventaDX,ventaDZ,ventaPlan,ventaRoofs,ventaPorch,
 galeria,laterales,pilares,bolardos,macetas,refrescos} from './shared/ventaBonanza.js'

const stucco=0xeaa545,ivory=0xffefcf,clay=0xd97548,metal=0xa7a39a,umber=0x5b3931

function textures(){
 addTex('bonanzaSign',768,96,(g,w,h)=>{
  g.fillStyle='#fffcf1';g.fillRect(0,0,w,h)
  g.fillStyle='#442631'
  g.font='bold 34px Arial';g.fillText('H O T E L',20,39,158)
  g.font='bold 25px Arial';g.fillText('RESTAURANTE',13,78,172)
  g.fillRect(200,13,2,70)
  g.font='italic 73px serif';g.fillText('Venta',218,71,150)
  g.font='italic bold 75px serif';g.fillText('BONANZA',377,74,372)
 })
 addTex('bonanzaSide',384,64,(g,w,h)=>{
  g.fillStyle='#9f2920';g.fillRect(0,0,w,h)
  g.fillStyle='#fff4d7';g.font='bold 34px serif';g.fillText('VENTA BONANZA',18,45,346)
 })
 // El acristalamiento ocupa toda la planta baja. Las mesas quedan detrás
 // del reflejo de la marquesina y del arbolado del otro lado de la nacional.
 addTex('bonanzaGlass',1024,256,(g,w,h)=>{
  const random=prng(289)
  const gradient=g.createLinearGradient(0,0,0,h)
  gradient.addColorStop(0,'#2c3039');gradient.addColorStop(.24,'#6896ac')
  gradient.addColorStop(.41,'#ced4c6');gradient.addColorStop(.68,'#605551')
  gradient.addColorStop(1,'#282528')
  g.fillStyle=gradient;g.fillRect(0,0,w,h)
  g.fillStyle='#52564d';g.beginPath();g.moveTo(0,96)
  for(let x=0;x<=w;x+=16)g.lineTo(x,96+9*Math.sin(x*.01227)-random()*4)
  g.lineTo(w,122);g.lineTo(0,122);g.fill()
  for(let j=0;j<68;j++){
   g.fillStyle=j%2?'#383d38':'#424e43'
   g.beginPath();g.ellipse(random()*w,109,random()*38+12,9+random()*17,0,0,Math.PI*2);g.fill()
  }
  g.fillStyle='#bdaba0';g.fillRect(0,123,w,39)
  for(const x of [70,314,552]){
   g.fillStyle='#615550';g.fillRect(x,26,10,106)
   g.fillStyle='#d2c8ba';g.fillRect(x+8,26,6,106)
  }
  g.fillStyle='#e7e5df';g.fillRect(0,38,632,22)
  g.fillStyle='#a44136';g.fillRect(0,38,632,15)
  g.fillStyle='#15161c86';g.fillRect(0,0,w,h)
  for(let x=30;x<w;x+=255){
   g.save();g.translate(0,Math.floor(random()*18))
   g.fillStyle='#342e2d';g.fillRect(x+71,182,12,74);g.fillRect(x+47,241,59,9)
   g.fillStyle='#b8a190';g.fillRect(x+3,164,132,15)
   g.fillStyle='#dccbbe';g.fillRect(x,159,141,7)
   g.fillStyle='#672625'
   for(let j=0;j<2;j++){
    const u=x+139-j*6,v=143-j*3
    g.fillRect(u,v,49,46)
    for(const k of [0,42])g.fillRect(u+k,v+41,7,69)
    g.fillStyle='#9f3a29'
   }
   g.fillStyle='#e6d9cd';g.fillRect(x+56,149,9,10)
   g.fillStyle='#43623e';g.fillRect(x+70,141,7,18);g.fillRect(x+72,134,3,7)
   g.restore()
  }
  g.fillStyle='#8c9aaa29';g.fillRect(0,104,w,152)
  for(let x=-80;x<w;x+=103){
   g.fillStyle='rgba(222,239,250,'+(.055+random()*.085)+')'
   g.beginPath();g.moveTo(x,0);g.lineTo(x+36,0);g.lineTo(x+124,h);g.lineTo(x+88,h);g.fill()
  }
 })
 addTex('bonanzaDrinks',128,256,(g,w,h)=>{
  g.fillStyle='#1b2635';g.fillRect(0,0,w,h)
  for(let i=0;i<5;i++){
   for(let j=0;j<4;j++){
    const x=8+j*21,y=22+i*38
    g.fillStyle=['#aee6f3','#50739c','#b13027','#e6af3c','#42644b'][i]
    g.fillRect(x,y,15,28);g.fillStyle='#faf8e8';g.fillRect(x,y+9,15,7)
   }
   g.fillStyle='#a4a4b0';g.fillRect(6,54+i*38,86,3)
  }
  g.fillStyle='#0c1521';g.fillRect(8,219,85,23)
  g.fillStyle='#98eee3';g.fillRect(101,83,21,9)
  g.fillStyle='#9d9180';g.fillRect(101,102,21,32)
  g.fillStyle='#eff9ff';g.font='bold 12px Arial';g.fillText('BEBIDAS FRÍAS',7,15)
 })
}

// La marquesina protege las plazas laterales aun en el perfil sin sombras.
// La máscara solo oscurece el pavimento, sin sustituir el asfalto del terreno.
function contact(f){
 addTex('bonanzaContact',528,576,g=>{
  g.setTransform(12,0,0,12,48,528)
  g.strokeStyle=g.fillStyle='#2d211b'
  g.lineJoin=g.lineCap='round'
  g.beginPath()
  for(const [x,z] of [[.45,0],[galeria,0],[galeria,-4.85],...ventaPlan.slice(1)])g.lineTo(x,z)
  g.closePath()
  for(const [w,a] of [[3.8,.045],[1.9,.09],[.9,.11],[.39,.19]]){
   g.globalAlpha=a;g.lineWidth=w;g.stroke()
  }
  for(let i=0;i<10;i++){
   const k=i*.15
   g.globalAlpha=.037
   g.fillRect(26.56,-4.85,8.75-k,5.86-k)
   g.fillRect(29.59,-31.2+k,5.72-k,26.35-k)
  }
  for(const [points,r] of [[pilares,.57],[bolardos,.32],[macetas,.79],[[refrescos],1.03]]){
   for(const [x,z] of points){
    const grad=g.createRadialGradient(x,z,0,x,z,r)
    grad.addColorStop(0,'#1c120dba');grad.addColorStop(1,'#29190c00')
    g.globalAlpha=1;g.fillStyle=grad;g.fillRect(x-r,z-r,r*2,r*2)
   }
  }
 })
 Object.assign(materials.bonanzaContact,{transparent:true,forceSinglePass:true,depthWrite:false,alphaTest:.008})
 const pt=(x,z)=>f.pt(x,.018,z)
 face([pt(-4,-44),pt(40,-44),pt(40,4),pt(-4,4)],0xffffff,'bonanzaContact',[0,1,1,1,1,0,0,0])
}

function wall([u,v],[x,z]){
 const w=Math.hypot(x-u,z-v),a=(x-u)/w,b=(z-v)/w
 return {...frame(...ventaWorld([u,0,v]),ventaDX*a-ventaDZ*b,ventaDZ*a+ventaDX*b),w}
}

// El faldón y el sofito del porche comparten los vértices del servidor.
function roof(panel,porch){
 const [p,q]=panel,dx=q[0]-p[0],dz=q[2]-p[2],len=Math.hypot(dx,dz)
 const pts=panel.map(ventaWorld)
 const uv=panel.flatMap(([x,,z])=>[(x*dx+z*dz)/(len*1.98),(x*dz-z*dx)/(len*1.86)])
 lod(5)
 face(pts,porch?0xe5814c:clay,'tile',uv)
 const under=pts.map(([x,y,z])=>[x,y-.135,z])
 face(under,porch?0xb5926d:umber)
 for(let i=0;i<pts.length;i++){
  const j=(i+1)%pts.length
  if(i===0||porch&&pts[i][1]!==pts[j][1])face([under[i],under[j],pts[j],pts[i]],0xac5d39)
 }
 lod(0)
 tube(pts[1],pts[2],.067,.067,0xc66338,6)
 if(!porch&&pts.length===4&&dx>0)tube(pts[2],pts[3],.09,.09,clay,6)
 const {box}=wall([p[0],p[2]],[q[0],q[2]])
 box(len/2,p[1]-.125,.054,len+.068,.147,.145,ivory,true)
 box(len/2,p[1]-.036,.038,len+.04,.035,.15,0xc5ac88,true)
}

function bedroom(f,x,w,drop,y=4.99,h=1.55){
 const {plane,box}=f
 lod(4)
 plane(x,y+h/2,.016,w+.31,h+.30,ivory)
 plane(x,y+h/2,.031,w,h,0xf2f6ff,'glass')
 if(drop)plane(x,y+h-drop/2,.053,w,drop,0x93929a,'shutter',1.72)
 lod(0)
 if(drop<h-.06)box(x,y+(h-drop)/2,.049,.043,h-drop,.035,0x9b9586,true)
 for(const s of [-1,1])box(x+s*(w/2+.065),y+h/2,.06,.134,h+.12,.114,ivory,true)
 box(x,y+h+.072,.086,w+.34,.15,.186,ivory,true)
 box(x,y+h+.159,.117,w+.46,.055,.228,ivory,true)
 box(x,y-.062,.105,w+.38,.108,.216,0xe9d2b3,true)
}

function rooms(f,i){
 const {w,box,plane,pt}=f
 lod(5)
 // Reducir la luz junto al zócalo, bajo las tejas y detrás de la marquesina.
 const covered=i===0||i===1
 const levels=[[-.42,.34],[.51,.59],[2.61,covered?.58:1],[4.09,covered?.32:.93],[4.39,1],[6.68,1],[7.12,.64]]
 for(let j=1;j<levels.length;j++){
  const [a,c]=levels[j-1],[b,d]=levels[j]
  face([pt(0,a,0),pt(w,a,0),pt(w,b,0),pt(0,b,0)],shade(stucco,[c,c,d,d]),'plaster',
   [0,a/3,w/3,a/3,w/3,b/3,0,b/3])
 }
 lod(4)
 plane(w/2,.31,.016,w,.69,0xb69373,'stone',2.76)
 box(w/2,6.99,.052,w+.17,.152,.162,ivory,true)
 if(i===0){
  // Ventanas estrechas en el ala de la gasolinera. Dos habitaciones con
  // ventana panorámica encima de la entrada y del cartel del restaurante.
  for(const param of [[1.84,1.42,.82],[4.96,1.10,1.53],[8.02,1.3,1.24],[11.3,1.44,.52],
   [14.61,1.42,1.53],[18.89,2.52,.47],[23.07,1.42,.64],[27.12,2.39,.14]])bedroom(f,...param)
  for(const x of [.21,w-.21]){
   for(let j=0;j<7;j++)plane(x,4.36+j*.397,.039,j%2?.28:.42,.376,ivory)
  }
  return
 }
 const rooms=Math.max(1,Math.floor(w/3.83))
 for(let n=0;n<rooms;n++){
  const x=(n+.5)*w/rooms
  bedroom(f,x,i===1&&n===0?2.36:1.55,[1.55,.88,1.42,.25][(n+2*i)%4])
  if(i===1&&n===0||n===2&&i===7){
   plane(x,1.19,.041,1.84,2.49,0x28252a)
   for(const s of [-1,1]){
    const a=x+s*.41
    plane(a,1.18,.063,.76,2.21,0xc4b49f,'glass')
    box(a,1.19,.097,.76,.072,.062,metal,true)
    box(a,.36,.078,.76,.57,.047,0x66544a,true)
    box(x+s*.092,1.15,.151,.039,.41,.068,metal,true)
   }
  }else if(n%2===0||i===7)bedroom(f,x,1.48,n%3?.62:1.1,1.04,1.18)
 }
 // Bajante y abrazaderas en los extremos de cada ala.
 lod(0)
 box(.13,3.54,.064,.108,7.08,.129,0xf1dfc4)
 for(const y of [.44,2.4,4.64,6.52])box(.13,y,.077,.124,.072,.139,metal)
}

function veranda(f,count,entrance=false){
 const {w,pt,plane,box}=f
 const pitch=w/count
 lod(4)
 // Carpintería de aluminio, paños inferiores opacos y franja superior fija.
 plane(w/2,1.46,0,w,2.99,0x3c3935)
 face([pt(0,.66,.019),pt(w,.66,.019),pt(w,2.79,.019),pt(0,2.79,.019)],
  shade(0xffffff,[1.27,1.27,.91,.91]),'bonanzaGlass',[0,0,count/6,0,count/6,1,0,1])
 plane(w/2,.39,.025,w,.52,0xa69f90,'plaster',1.6)
 for(let j=0;j<=count;j++)plane(j*pitch,1.46,.049,.097,2.81,ivory)
 for(const h of [.14,.67,2.30,2.78])plane(w/2,h,.054,w,.088,ivory)
 lod(0)
 for(let j=0;j<=count;j++)box(j*pitch,1.46,.068,.071,2.81,.06,0xdfd5c3,true)
 for(const h of [.13,.69,2.31,2.77])box(w/2,h,.107,w,.059,.046,0xede7d7,true)
 if(entrance){
  const x=w*.5
  box(x,1.27,.143,1.96,2.32,.08,0x8e8477,true)
  for(const s of [-1,1]){
   plane(x+s*.45,1.23,.191,.85,2.12,0xb8b198,'glass')
   box(x+s*.101,1.11,.27,.046,.53,.056,ivory)
   box(x+s*.45,.297,.21,.85,.25,.041,metal,true)
  }
  box(x,2.49,.18,2.19,.125,.204,ivory)
 }
}

function apron(f){
 const {pt,box}=f
 lod(4)
 const stripe=(a,b,c,d,h,color)=>face([pt(a,h,b),pt(c,h,b),pt(c,h,d),pt(a,h,d)],color)
 stripe(0,-.015,galeria+.4,.47,.074,0xb86a41)
 stripe(galeria,-4.88,galeria+.4,.4,.073,0xb86a41)
 box((galeria+.4)/2,.012,.47,galeria+.4,.124,.038,0xa45937)
 for(const [a,w,n] of [[.75,2.5,8],[24.25,2.5,4]]){
  stripe(a,1.09,a+w*n,1.198,.035,0xefe9d8)
  for(let i=0;i<=n;i++)stripe(a+w*i,1.08,a+w*i+.103,6.38,.035,0xefe9d8)
 }
 for(let x=21.14;x<=23.84;x+=.59)stripe(x,1.1,x+.32,6.22,.035,0xfaf2d8)
 for(let z=-6;z>=-29;z-=2.96)stripe(29.83,z,34.03,z+.087,.035,0xe9e4d7)
 // Un único lote para los postes. La franja oscura protege el pie de la
 // carpintería y continúa por el lateral abierto hacia el pinar.
 for(const [x,z] of pilares){
  box(x,1.44,z,.146,2.9,.156,umber)
  box(x,.34,z,.164,.72,.166,0xb09d80)
 }
 for(const [x,z] of bolardos)box(x,.32,z,.105,.64,.105,0xffb728)
 lod(0)
 for(const [x,z] of bolardos)box(x,.041,z,.139,.066,.139,0xc57a12)
 box(13.45,2.78,.086,26.38,.19,.162,umber)
 box(30.58,2.86,-.39,7.86,.284,.162,umber)
 box(34.43,2.83,-15.31,.167,.178,30.38,umber)
 for(let i=0;i<5;i++){
  const z=-3.39-i*6
  box(32,3.39,z,.178,.121,1.12,metal)
  box(32,3.31,z,.108,.073,1.02,0xfff1cd)
 }
}

function details(f){
 const {plane,box,pt}=f
 const front=wall(ventaPlan[0],ventaPlan[1])
 lod(4)
 front.box(15.1,4.55,.153,6.38,.734,.179,0x684d40)
 front.plane(15.1,4.55,.26,6.29,.705,0xffffff,'bonanzaSign')
 const side=wall(ventaPlan[1],ventaPlan[2])
 side.plane(4.28,6.34,.036,2.16,.378,0xffffff,'bonanzaSide')
 for(const [x,z,height] of [[6.2,-11.3,8.94],[12.72,-12.1,8.61],[24.3,-22,8.98],[10.61,-26.91,9.24]]){
  box(x,height-1,z,.59,2,.52,ivory)
  for(const d of [0,.16,.32])box(x,height+d,z,.72,.093,.65,0xac8c6f)
 }
 lod(0)
 for(const x of [3.58,11.06,19.1,26.85]){
  box(x,2.77,.066,.94,.062,.357,0x594337)
  box(x,2.70,.242,.81,.077,.102,0xffedc1)
 }
 for(const x of [3.76,16.9,25.25]){
  front.box(x,6.35,.143,.17,.13,.31,0x3f3734)
  front.box(x,6.31,.324,.37,.22,.11,0x423a3a)
  front.plane(x,6.31,.385,.31,.16,0xe3dbc8)
 }
 const [a,b]=refrescos
 box(a,.997,b,1.02,1.971,.9,0x183143)
 plane(a,.999,b+.456,1,1.94,0xf6f7f8,'bonanzaDrinks')
 const random=prng(344)
 for(const [x,z] of macetas){
  const [X,Y,Z]=pt(x,0,z)
  tube([X,Y,Z],[X,Y+.59,Z],.245,.37,0xf1dfc4,9)
  tube([X,Y+.55,Z],[X,Y+.628,Z],.381,.377,ivory,9)
  for(let j=0;j<4;j++)blob(X+(random()-.5)*.49,Y+.86+j*.081,Z+(random()-.5)*.52,.39,.39,.36,
   [0x34472d,0x56672d,0x5a7233,0x6e904b][j],0,.16,random)
 }
}

export function ventaBonanza(){
 textures()
 chunk(...ventaPoint(16,-12),5)
 for(const [i,p] of ventaPlan.entries())rooms(wall(p,ventaPlan[(i+1)%ventaPlan.length]),i)
 for(const panel of ventaRoofs)roof(panel,false)
 for(const panel of ventaPorch)roof(panel,true)
 for(const panel of laterales)face(panel.map(ventaWorld),0xb0753d)
 veranda(wall([.45,0],[galeria,0]),22)
 veranda(wall([galeria,0],[galeria,-4.85]),4,true)
 veranda(wall([.45,-4.85],[.45,0]),4)
 const front=wall([0,0],[galeria,0])
 contact(front)
 apron(front)
 details(front)
 lod(0)
}

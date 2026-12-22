// Subida del paso de la N-322 hasta el cruce con Huertas.
import {addTex,face,lod,tint} from './geometry.js'
import {baseboard,reveal,skipFinish,tileLip,wallSkin} from './exteriors.js'
import {aperture,light} from './correos.js'
import {shade} from './surfaces.js'
import {ground,prng,rand} from './world.js'

const blanco=0xfcf9f2,marfil=0xf5ebd6,hierro=0x343338,oliva=0xcbca9e
function acera(f,u){
 const [x,y,z]=f.pt(u,0,.18)
 return ground(x,z)-y+.114
}

// La puerta remata el frente de chapa. La tapia continúa en pendiente
// hasta el quiebro del tejado, con una franja baja de enfoscado gris.
export function tapiaMayorBaja(q,f,len,base){
 const {box,plane,pt}=f,L=len/2,h=q.height
 if(q.type==='gate'){
  const y=base(0),d=.105
  for(const s of [-1,1]){
   box(s*(L-.148),y+1.23,0,.296,3.07,.258,0xe9dfca)
   box(s*(L-.324),y+1.12,-.093,.071,2.52,.111,0x928775)
   plane(0,y+1.06,d*s,len-.56,2.57,q.color,'sheetMetal',2.24)
  }
  box(0,y+2.55,0,len,.441,.265,0xefe8da)
  box(0,y+2.318,-.072,len-.54,.065,.187,0x8c7c69)
  box(0,y+1.136,-.12,.038,2.42,.041,0x7f7260)
  box(.211,y+.916,-.144,.176,.039,.072,hierro)
  box(0,y+h,0,len+.077,.091,.433,0xb08965)
  lod(1)
  const n=Math.round(len/.203)
  for(let i=0;i<n;i++){
   const x=len*((i+.5)/n-.5)
   f.rod(x,y+h+.083,.164,x,y+h,-.257,.097,i%3?0xb5704c:0xb6623d,7,.103)
  }
  lod(4)
  return
 }
 const n=Math.ceil(len/1.26)
 for(let i=0;i<n;i++){
  const a=len*i/n-L,b=len*(i+1)/n-L,A=base(a),B=base(b)
  const p=(u,y,v)=>pt(u,(u===a?A:B)+y,v)
  for(const s of [-1,1]){
   const section=(lo,hi,c,k,t,l)=>face([p(a,lo,.105*s),p(b,lo,.105*s),p(b,hi,.105*s),p(a,hi,.105*s)],
    shade(c,[t,t,l,l]),k,[a/3,lo/3,b/3,lo/3,b/3,hi/3,a/3,hi/3])
   section(-.18,.81,0xd3cbbc,'old',.41,.84)
   section(.81,.88,0xe4d9c2,'plaster',.78,1)
   section(.88,h-.124,q.color,'plaster',1,.87)
   section(h-.124,h,0xd4c4a9,'old',.82,.78)
  }
  face([p(a,h,-.105),p(b,h,-.105),p(b,h,.105),p(a,h,.105)],0xc8b59f)
 }
}

function alero(f,L,H,tile,canalon){
 const {box,rod}=f
 box(0,H-.091,.073,L*2,.183,.344,marfil,true)
 lod(1)
 const n=Math.round(L/.169)
 for(let i=0;i<n;i++)box(L*((2*i+1)/n-1),H-.169,.106,.133,.123,.23,tile,true)
 tileLip(f,L*2,H,tile,false,prng(253))
 if(canalon){
  const u=-L+.184
  rod(-L,H-.083,.303,L,H-.083,.303,.068,canalon,8)
  rod(u,H-.083,.303,u,H-.314,.107,.053,canalon)
  rod(u,H-.314,.107,u,acera(f,u)-.174,.107,.053,canalon)
  for(let h=.31;h<H-.392;h+=1.533)rod(u,h,.107,u,h+.041,.107,.062,tint(canalon,.71))
 }
 lod(0)
}

// Los dos ventanales bajos tienen la forja dentro del hueco. Enmarcar
// los rombos y las volutas entre las dos traviesas de cada reja.
function reja({plane,rod,pt},x,y,w,h){
 const n=2*Math.ceil(w/.249)
 for(let i=1;i<n;i++)rod(x+w*(i/n-.5),y,.015,x+w*(i/n-.5),y+h,.015,.011,hierro,4)
 for(const t of [.18,h-.18]){
  plane(x,y+t,.024,w,.026,hierro)
  for(const s of [-1,1]){
   for(let j=0;j<13;j++){
    const p=(k,d)=>{
     const a=k*.618,r=(.091-.0047*k)+d
     return pt(x+s*(w*.168+r*Math.cos(a)),y+t+(t<.2?-1:1)*(.087-r*Math.sin(a)),.026)
    }
    face([p(j,0),p(j,.013),p(j+1,.013),p(j+1,0)],hierro)
   }
  }
 }
 for(const s of [-1,1])for(const t of [-1,1])
  rod(x,y+h/2+t*h*.251,.023,x+s*.134,y+h/2,.023,.013,hierro,4)
}

// Portal con cortina de tiras, telefonillo y la placa azul del n.º 2.
function portal({box,plane,pt},x,y,w,h){
 const t=(s,v)=>pt(x+s*w/2,y+v*h,-.133)
 face([t(-1,0),t(1,0),t(1,1),t(-1,1)],0xc8c8bd,'sheetMetal',[0,0,2,0,2,1,0,1])
 box(x,y-.054,.027,w+.15,.108,.438,0xcfbfa5)
 const u=x-w/2-.258
 box(u,y+1.412,.041,.19,.41,.097,0xd6c6a9)
 plane(u,y+1.477,.094,.127,.141,0x645f52)
 plane(u,y+1.296,.096,.081,.034,0xece9df)
 addTex('placasMayor2',256,160,(g,W,H)=>{
  g.fillStyle='#192e59';g.fillRect(0,0,W,H)
  g.fillStyle=g.strokeStyle='#fffaef';g.lineWidth=4;g.strokeRect(7,7,114,146)
  g.font='bold 119px serif';g.fillText('2',35,121)
  g.fillRect(128,0,128,H)
  g.fillStyle='#ce3226';g.fillRect(128,44,128,116)
  g.fillStyle='#fff9f2';g.font='bold 34px sans-serif';g.fillText('Alarma',135,83,114)
  for(let i=0;i<3;i++)g.fillRect(136+i*39,101,31,44)
  g.fillStyle='#352a27';g.fillRect(166,12,52,21)
  g.fillStyle='#e0573d'
  for(let i=0;i<3;i++)g.fillRect(171+i*16,16,11,11)
 })
 for(const i of [0,1]){
  const a=x+i*(w*.5-.093),b=y+h+.284,d=i?.098:.079
  const p=(s,t)=>pt(a+s*d,b+t*d*1.25,.042)
  const l=.5*i+.006,r=l+.487
  face([p(-1,-1),p(1,-1),p(1,1),p(-1,1)],blanco,'placasMayor2',[l,0,r,0,r,1,l,1])
 }
}

function numeroDos(f,L,H){
 const {box,pt,plane,rod}=f
 const puerta=-3.94,y=acera(f,puerta)+.063
 const altas=[-5.22,-.576,2.079,4.841].map(x=>[x,H-2.128,1.44,1.422])
 const bajas=[[puerta,y,1.88,2.393],[-.412,.996,1.464,1.346],[4.835,.996,1.353,1.346]]
 // Dividir el paño por hiladas, para que jambas y alféizares tengan fondo
 // real incluso mirando calle arriba casi en paralelo a la fachada.
 const panel=(x,X,a,b,c,r)=>face([pt(x,a,0),pt(X,a,0),pt(X,b,0),pt(x,b,0)],c,'plaster',
  [x/r,a/r,X/r,a/r,X/r,b/r,x/r,b/r])
 const zocalo=.626
 lod(5)
 for(const [huecos,a,b] of [[bajas,-1.7,H-2.426],[altas,H-2.426,H]]){
  let anterior=-L
  const tramo=(x,X,v,V)=>{
   if(v<zocalo)panel(x,X,v,Math.min(V,zocalo),0xe3d5bd,2.4)
   if(V>zocalo)panel(x,X,Math.max(v,zocalo),V,oliva,3.61)
  }
  for(const [x,v,w,h] of huecos){
   tramo(anterior,x-w/2,a,b)
   tramo(x-w/2,x+w/2,a,v)
   tramo(x-w/2,x+w/2,v+h,b)
   // Mantener cerrado el fondo hasta donde es visible la casa.
   plane(x,v+h/2,-.163,w+.046,h+.043,0x453924)
   anterior=x+w/2
  }
  tramo(anterior,L,a,b)
 }
 lod(0)
 for(const [x,v,w,h] of [...altas,...bajas]){
  const p=x===puerta
  for(const s of [-1,1]){
   const u=x+s*(w/2+.037)
   box(u,v+h/2,-.066,.084,h+.159,.219,marfil)
   plane(u+s*.046,v+h/2,.015,.017,h+.18,0xb6a881)
  }
  box(x,v+h+.043,-.064,w+.159,.086,.211,marfil)
  if(p){
   portal(f,x,v,w,h)
  }else{
   const baja=v<2
   plane(x,v+h/2,-.151,w,h,baja?0xb5a889:0xf7eed5,'shutter',1.57)
   box(x,v-.046,-.024,w+.205,.092,.331,marfil)
   box(x,v-.114,.022,w+.16,.038,.084,0xdccda4)
   if(baja){lod(1);reja(f,x,v,w,h);lod(0)}
  }
 }
 for(const s of [-1,1]){
  const x=s>0?L:-L,X=s>0?puerta+.99:puerta-.99
  const len=Math.abs(X-x)
  box((x+X)/2,zocalo,.022,len,.071,.058,marfil,true)
  lod(1)
  plane((x+X)/2,.688,.004,len,.016,0xb0a57f)
  for(let i=0;i<4;i++){
   const v=zocalo-(i+1)*.322
   plane((x+X)/2,v,.004,len,.009,0xb39f81)
   for(let j=.337+(i%2)*.338;j<len;j+=.676)
    plane(x-j*s,v+.161,.004,.008,.322,0xb39f81)
  }
  lod(0)
  for(let j=0;j<13;j++){
   const w=j%2?.227:.381
   box(x-s*w/2,zocalo+.19+j*.38,.026,w,.361,.081,marfil,true)
  }
 }
 for(const x of [-5.61,-.412,1.331]){
  const v=acera(f,x)+.192
  plane(x,v,.009,.341,.174,0x534735)
 }
 light(f,3.376,H-.595)
 alero(f,L,H,0xc1633e,0xede8d9)
 lod(1)
 plane(0,2.969,.004,L*2,.016,0xb0a57f)
 for(const x of [-5.745,-2.36,1.123,3.426,6.136]){
  const h=x===-5.745?2.206:H-.927
  plane(x,.704+h/2,.004,.014,h,0xb0a57f)
 }
 rod(-L+.46,H-.197,.069,-L+.49,2.16,.061,.014,hierro,4)
 rod(-L+.49,2.16,.061,-5.138,y+1.603,.067,.014,hierro,4)
 rod(3.393,H-.584,.086,3.393,H-.162,.086,.019,hierro,4)
 lod(0)
}

function casaBlanca(f,L,H,a,b){
 baseboard(f,L,a,b,.682,0xd5c0a3,'rock')
 for(const x of [-5.77,-1.58,2.42,5.726]){
  aperture(f,x,H-1.719,1.085,1.109,{shutter:0x584d41})
 }
 for(const x of [-5.682,5.782]){
  aperture(f,x,acera(f,x)+.817,1.221,1.255,{barred:true,shutter:0xac9881})
 }
 for(const [x,w,c] of [[-2.327,1.409,0x98877a],[1.885,3.414,0x4b4b44]]){
  const y=acera(f,x)+.065,h=2.296
  reveal(f,x,y,w,h,.136,.083,marfil)
  f.plane(x,y+h/2,.066,w-.027,h-.015,c,'sheetMetal',2.45)
  f.box(x,y-.083,.121,w+.117,.163,.327,0xb6aa9d)
  f.box(x,y+h+.064,.035,w+.241,.128,.123,0xd0cdc2)
  f.box(x+w*.39,y+.902,.101,.153,.033,.074,0xbca978)
 }
 alero(f,L,H,0xc49775,0x94897c)
 light(f,L-.605,H-.462)
 lod(1)
 for(const d of [0,.054]){
  f.rod(-L,3.072+d,.106,0,2.969+d,.114,.014,hierro,4)
  f.rod(0,2.969+d,.114,L,3.081+d,.106,.014,hierro,4)
 }
 f.rod(L-.605,3.085,.106,L-.605,H-.462,.106,.017,hierro,4)
 lod(0)
}

// Conservar las secuencias de ventanas y acabados de las demás calles.
const sorteos={53:[[38,56],[48,65]],54:[[66,74]],57:{3:[15,20]}}
export function mayorBaja(i,j,f,L,H,a,b){
 const cuenta=sorteos[i]?.[j]
 if(!cuenta)return false
 for(let n=0;n<cuenta[0];n++)rand()
 skipFinish(cuenta[1])
 if(i===53&&j===1)numeroDos(f,L,H)
 else{
  lod(5)
  wallSkin(f,a,b,H,L,i===57?0xd9ab8e:i===53?0xe0dcd2:blanco,'plaster',true)
  lod(0)
  if(i===54)casaBlanca(f,L,H,a,b)
  if(i===57)alero(f,L,H,0xa45b41)
 }
 return true
}

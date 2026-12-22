import {addTex,face,frame,grain,lod,materials,tube} from './geometry.js'
import {baseboard,reveal} from './exteriors.js'
import {aperture,grille} from './correos.js'
import {houses,meshHeight} from './world.js'
import {shade} from './surfaces.js'

const piedra=0xe1d6c3,metal=0x302b2a,marron=0x583a31,cal=0xf5ebd7,fondo=.143

// Hiladas largas de caliza en las dos fachadas y en los vuelos del balcón.
addTex('calizaN322',256,256,(g,w,h)=>{
 grain(g,w,h,13,246)
 for(let i=0;i<8;i++){
  g.fillStyle='#58473736'
  g.fillRect(0,i*32,w,1)
  g.fillStyle='#ffffff99'
  g.fillRect(0,i*32+1,w,1)
  g.fillStyle='#674a391c'
  g.fillRect((89*i)%256,i*32,1,32)
 }
})

function ventana(f,u,y,w,h,cierre){
 const {plane,box}=f
 plane(u,y+h/2,.048,w-.04,h-.04,metal)
 for(const s of [-1,1]){
  const x=u+s*w*.24
  plane(x,y+h/2,.052,w*.48-.056,h-.13,cal,'glass')
  if(cierre!=='reja')plane(x,y+h/2,.059,w*.48-.128,h-.21,0xb6b8b2)
 }
 box(u,y+h/2,.067,.053,h,.028,marron,true)
 box(u,y-.026,.11,w+.048,.052,.203,0xd1c4b0,true)
 if(cierre==='reja'){
  grille(f,u,y,w,h,.166)
  return
 }
 plane(u,y+h*(1-cierre/2),.09,w-.036,h*cierre,marron,'shutter',1.62)
 box(u,y+h*(1-cierre)+.016,.093,w-.03,.032,.029,metal,true)
}

function entrada({plane,box,rod},u,y,w,h){
 plane(u,y+h/2,.046,w-.051,h-.055,0x342622,'wood',2.4)
 box(u,y-.042,.177,w+.079,.108,.352,0xb9afa0)
 box(u,y+1.38,.074,w-.184,1.108,.049,metal,true)
 plane(u,y+1.38,.106,w-.259,.984,0xc0caca,'glass')
 lod(1)
 for(let i=-3;i<=3;i++)box(u+.145*i,y+1.38,.118,.024,1.06,.023,metal,true)
 for(const v of [.175,.74,.978,1.766])box(u,y+v,.123,w-.198,.029,.03,metal,true)
 rod(u+.466,y+1.04,.122,u+.466,y+1.04,.212,.049,0xad8e66,8)
 box(u-.99,y+1.497,.225,.263,.341,.174,metal,true)
 plane(u-.99,y+1.555,.317,.222,.019,0x85827b)
 lod(0)
}

function garaje({plane,box},u,y,w,h){
 plane(u,y+h/2,.053,w-.087,h-.059,0x50372b,'shutter')
 for(const s of [-1,1])box(u+s*(w/2-.039),y+h/2,.088,.072,h,.075,metal,true)
 box(u,y+h-.056,.085,w,.119,.078,metal,true)
 box(u,y+.033,.088,w,.066,.094,0x312725,true)
 box(u,y-.061,.167,w+.11,.132,.334,0x9b958c)
}

function aire({box,rod,plane},u,y){
 box(u,y,.334,.85,.569,.363,0xf5f0e5)
 rod(u-.103,y,.511,u-.103,y,.532,.228,0x515c60,14)
 lod(1)
 for(const s of [-1,1])box(u+s*.317,y-.307,.335,.043,.051,.445,metal)
 for(let i=-4;i<=4;i++)plane(u-.103,y+.046*i,.538,2*Math.sqrt(.225**2-(.046*i)**2),.014,0xaeaead)
 rod(u-.103,y,.534,u-.103,y,.552,.056,0xbdb9ae,8)
 plane(u+.281,y+.158,.521,.169,.065,0x8097aa)
 rod(u+.437,y-.18,.317,u+.458,y-.39,.152,.025,0xb4ac95,5)
 lod(0)
}

function balcon({box,plane,pt},L,y,alto){
 if(!materials.lunaN322)materials.lunaN322=Object.assign(materials.glass.clone(),{
  transparent:true,opacity:.66,depthWrite:false,forceSinglePass:true
 })
 // Losa corrida, peto superior y revestimiento oscuro de ambos intradós.
 const vuelo=1.038,w=L*2
 lod(4)
 for(const [t,h] of [[y,.342],[alto,1.695]]){
  box(0,t-h/2,vuelo/2,w,h,vuelo,piedra)
  plane(0,t-h/2,vuelo+.005,w,h,piedra,'calizaN322',2.63)
  box(0,t-h-.035,vuelo/2,w,.073,vuelo,0x453e36)
 }
 const r=L-.067,z=vuelo-.066
 for(const v of [.115,1.043]){
  box(0,y+v,z,2*r,.044,.047,metal)
  for(const s of [-1,1])box(s*r,y+v,z/2,.043,.044,z,metal)
 }
 for(let i=0;i<=7;i++){
  const u=r*(i*2/7-1)
  box(u,y+.53,z,.036,1.06,.052,metal)
  if(i)plane(u-r/7,y+.579,z,2*r/7-.025,.909,cal,'lunaN322')
 }
 for(const u of [-r,r]){
  box(u,y+.53,.172,.037,1.06,.047,metal)
  face([pt(u,y+.124,.172),pt(u,y+.124,z),pt(u,y+1.035,z),pt(u,y+1.035,.172)],cal,'lunaN322',[0,0,1,0,1,1,0,1])
 }
 lod(0)
}

// La medianera asoma por encima del chalet. El pavés y la chimenea
// se ven al bajar desde la curva de la carretera, detrás de la hiedra.
function medianera(altura){
 const {pts,ctr}=houses[21],[[x,z],[a,b]]=pts.slice(4),l=Math.hypot(a-x,b-z)
 const {box,plane}=frame(x,altura,z,(a-x)/l,(b-z)/l)
 box(5.93,-3.011,.159,.59,6.821,.346,0xcebb9e)
 box(5.93,.418,.159,.667,.067,.407,0x897a68)
 plane(3.43,-1.57,.026,1.49,2.302,0x9d8b7b)
 for(let i=-3;i<=3;i++)for(let j=0;j<11;j++)
  plane(3.43+i*.202,-.557-j*.202,.032,.189,.189,shade(0xd2dddb,[.63,.88,1,.69]))
 const azotea=frame(ctr[0],altura,ctr[1],(a-x)/l,(b-z)/l)
 azotea.box(0,1.06,0,2.548,2.145,2.01,piedra)
 azotea.box(0,2.165,0,2.797,.142,2.297,0xae6945)
 const esquinas=[[-1.42,-1.18],[1.42,-1.18],[1.42,1.18],[-1.42,1.18]]
 const cima=azotea.pt(0,2.606,0)
 for(let k=0;k<4;k++){
  const p=j=>azotea.pt(esquinas[j%4][0],2.22,esquinas[j%4][1])
  face([p(k),p(k+1),cima],0xc9895d,'tile',[0,0,1.26,0,.63,.54])
  tube(p(k),cima,.061,.041,0xc17a54,5)
 }
}

// En la carretera se ven tres plantas. Al otro lado, la acera de García
// Lorca queda por encima del garaje. Todas las filas conservan la cota
// al doblar la esquina del parque, incluso donde sube el suelo.
export function casaN322(j,f,L,H){
 const {pt,box,plane}=f,pie=19.3-pt(0,0,0)[1]
 const izq=j===0?-L-.135:-L,der=j===5?L+.135:L
 function paño(a,b,v,t){
  const p=(u,y)=>pt(u,pie+y,fondo)
  const tono=y=>y<2.77?.61+.39*(y+1)/3.77:y>5.6?1-.13*(y-5.6)/4:1
  face([p(a,v),p(b,v),p(b,t),p(a,t)],shade(piedra,[tono(v),tono(v),tono(t),tono(t)]),
   'calizaN322',[a,v,b,v,b,t,a,t].map(n=>n/2.63))
 }
 function fila(base,techo,huecos){
  let a=izq
  for(const [u,w,v,h,tipo] of huecos){
   paño(a,u-w/2,base,techo)
   paño(u-w/2,u+w/2,base,v)
   paño(u-w/2,u+w/2,v+h,techo)
   a=u+w/2
   const y=pie+v
   reveal(f,u,y,w,h,fondo,.1,piedra)
   if(tipo==='portal')entrada(f,u,y,w,h)
   else if(tipo==='cochera')garaje(f,u,y,w,h)
   else ventana(f,u,y,w,h,tipo)
  }
  paño(a,der,base,techo)
 }
 const borde=j===5?-L:L
 face([pt(borde,pie-1,0),pt(borde,pie-1,fondo),pt(borde,H,fondo),pt(borde,H,0)],piedra)
 box(0,H,.044,2*L+.29,.072,.264,0xc8bcac)
 if(j===6){
  fila(-1,2.77,[[-.36,1.47,1.61,.457,'reja']])
  fila(2.77,H-pie,[[.05,1.64,3.8,1.11,.73]])
  return
 }
 if(j===0){
  fila(-1,2.77,[[-3.31,1.68,1.61,.457,'reja'],[1.52,1.47,1.61,.457,'reja']])
  fila(2.77,5.6,[[-4.44,1.84,3.8,1.11,.74],[-2.2,.73,3.8,1.11,.94],[.85,.97,3.8,1.11,1],
   [2.81,.97,3.8,1.11,.94],[5.29,1.85,3.8,1.11,.87]])
  fila(5.6,H-pie,[[-1.69,.79,6.53,1.28,.19],[2.89,.73,6.53,1.28,.93],[5.16,.79,6.53,1.28,1]])
  return
 }
 const suelo=u=>{
  const [x,y,z]=pt(u,pie,.164)
  return meshHeight(x,z)-y+.043
 }
 fila(-1,2.77,[[-4.05,1.44,suelo(-4.05),2.174,'portal'],[-1.14,1.73,.99,1.148,'reja'],[3.38,4.16,suelo(3.38),2.185,'cochera']])
 fila(2.77,5.6,[[-3.98,1.62,3.8,1.11,.36],[-1.13,1.43,3.8,1.11,.77],[3.58,1.72,3.8,1.11,.73]])
 fila(5.6,H-pie,[[-3.98,1.81,5.66,1.98,.52],[-1.13,1.81,5.66,1.98,.47],[3.58,1.81,5.66,1.98,.61]])
 balcon(f,L,pie+5.61,H)
 aire(f,1.921,pie+7.437)
 medianera(pt(0,H,0)[1])
 for(const u of [-L+.362,L-.621]){
  box(u,pie+2.56,.166,.329,.156,.041,0xe6bc24,true)
  plane(u,pie+2.56,.19,.228,.029,0x675431)
 }
 // Bajada y bucle de los cables a la izquierda de la puerta.
 lod(1)
 const u=-L+.16,v=pie+4.57
 box(u-.036,pie+5.08,.214,.173,.129,.125,metal,true)
 f.rod(u,pie+5.23,.222,u,v,.218,.029,metal,5)
 f.rod(u,v,.218,u-.245,v-.534,.173,.024,metal,5)
 for(let i=0;i<12;i++){
  const n=i*Math.PI/6,m=n+Math.PI/6
  f.rod(u+.139*Math.cos(n),v+.223*Math.sin(n),.221,u+.139*Math.cos(m),v+.223*Math.sin(m),.221,.015,metal,4)
 }
 lod(0)
}

export function chaletN322(f,L,H,a,b){
 const {box,rod}=f
 baseboard(f,L,a,b,.538,0xceaa8b,'rock')
 for(const x of [-L+.22,L-.22])box(x,H*.45,.072,.394,H*1.1,.147,0xd9b991,true)
 for(const x of [-5.37,-2.14,1.03])aperture(f,x,H-2.418,1.586,1.382,{trim:cal,barred:true,shutter:marron})
 // Porche a la sombra, detrás de la cancela lateral que da al vado.
 const x=4.79,y=H-3.219
 f.plane(x,y+1.269,.051,3.8,2.538,0x976f58,'plaster',2.45)
 box(x,y-.108,.17,3.814,.215,.361,0xc99b78)
 aperture(f,x+.74,y+.088,1.355,2.249,{trim:cal,door:true})
 aperture(f,x-.934,y+.934,1.096,1.384,{trim:cal,barred:true,shutter:marron})
 box(x,y+2.561,.512,4.028,.138,1.045,0x83624b)
 for(const s of [-1,1]){
  const u=x+s*1.891
  box(u,y+1.236,.155,.245,2.59,.316,0xdac29e)
  rod(u,y+1.856,.207,u,y+2.503,.876,.037,metal,5)
 }
 rod(-L,H-.158,.341,L,H-.158,.341,.071,0x846856,7)
 rod(L-.366,H-.158,.341,L-.366,-.2,.191,.054,0x75543f,7)
}

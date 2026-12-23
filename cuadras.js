// Sobre la Travesía Zapateros, del callejón de la Bolea al portón de Mayor.
import {ground,solid} from './world.js'
import {blob,face,frame,lod,tint,tube} from './geometry.js'
import {shade} from './surfaces.js'
import {cubiertaCuadras,silo,panelesSilo} from './shared/cuadras.js'

const cal=0xefe8d7,verde=0x286457,oscuro=0x26433c,metal=0xa9aea9,hierro=0x393631
const chapa={verde:0x337365,rojo:0x9e4439,claro:0xe5e6db,gris:0x98958b,teja:0xc07b53}
const length=([x,z],[a,b])=>Math.hypot(x-a,z-b)
const mix=(p,q,t)=>p.map((v,k)=>v+(q[k]-v)*t)
function frente(a,b){
 const w=length(a,b)
 return {...frame(a[0],0,a[1],(b[0]-a[0])/w,(b[1]-a[1])/w),w,piso:t=>ground(...mix(a,b,t/w))}
}

// El caballo asoma sobre la media puerta. Cada sección transversal describe
// el perfil de la cara desde la nuca hasta el hocico y gira con el cuello.
function caballo(f,u,y,giro,capa,crin){
 const p=(x,h,d)=>f.pt(u+x+giro*d*d,y+h,d)
 const b=(x,h,d,w,t,l,c,n=0)=>blob(...p(x,h,d),w,t,l,c,n)
 const seccion=([h,d,w,v],a)=>p(Math.cos(a)*w,h+Math.sin(a)*v*.61,d+Math.sin(a)*v*.79)
 function mallar(perfil,punto,color,n=12){
  for(let i=1;i<perfil.length;i++){
   for(let j=0;j<n;j++){
    const a=2*Math.PI*j/n,r=2*Math.PI*(j+1)/n
    const l=perfil[i-1],s=perfil[i]
    face([punto(l,a),punto(l,r),punto(s,r),punto(s,a)],tint(color(i),.84+.19*Math.sin(a)))
   }
  }
 }
 const cuello=[[1.4,.046,.273,.32],[1.59,.18,.231,.291],[1.78,.304,.177,.263],[1.91,.384,.147,.207],[1.98,.412,.12,.128]]
 mallar(cuello,([h,d,w,v],a)=>p(Math.cos(a)*w,h+Math.sin(a)*v,d),()=>capa)
 const cara=[[2.094,.355,.072,.054],[2.013,.418,.141,.149],[1.922,.486,.153,.174],
  [1.836,.548,.151,.167],[1.732,.621,.119,.135],[1.615,.71,.105,.119],
  [1.546,.764,.11,.109],[1.495,.801,.098,.092],[1.466,.827,.061,.054],[1.46,.83,0,0]]
 mallar(cara,seccion,i=>i<6?capa:i===6?0x684636:0x423731)
 // Lucero y lista en la frente, interrumpidos por la muserola.
 const ancho=[0,.18,.41,.19,.085,.098,.12,0]
 for(let i=2;i<ancho.length;i++){
  const lista=(k,s)=>{const [h,d,w,v]=cara[k];return seccion([h,d,w,v+.008],Math.PI/2+s*ancho[k])}
  for(const s of [-1,1])face([lista(i-1,0),lista(i-1,s),lista(i,s),lista(i,0)],0xf2e5c9)
 }
 for(const s of [-1,1]){
  const ear=(h,d,x)=>p(s*x,h,d)
  const tip=ear(2.305,.392,.161)
  tube(ear(2.036,.367,.084),ear(2.188,.387,.119),.035,.056,capa,6)
  tube(ear(2.188,.387,.119),tip,.056,.004,tint(capa,.62),6)
  face([ear(2.11,.43,.105),ear(2.185,.444,.151),ear(2.263,.421,.15),ear(2.18,.444,.086)],0x63382c)
  b(s*.14,1.963,.538,.036,.035,.038,0x552f1d)
  b(s*.151,1.967,.554,.022,.021,.029,0x191510,1)
  b(s*.161,1.973,.574,.005,.006,.008,0xfffcf8)
  b(s*.081,1.548,.815,.027,.02,.031,0x211c19)
  tube(p(s*.128,2.053,.397),p(s*.154,1.86,.525),.014,.012,0x382a1e,5)
  tube(p(s*.154,1.86,.525),p(s*.118,1.628,.704),.013,.012,0x382a1e,5)
  b(s*.131,1.63,.697,.017,.024,.027,0xe2bb77)
 }
 mallar([[1.655,.682,.121,.137],[1.622,.708,.116,.13]],seccion,()=>0x396b60)
 b(0,1.486,.825,.088,.011,.078,0x201c17)
 for(let i=0;i<7;i++){
  const x=(i-3)*.033
  tube(p(x,2.111,.404),p(x*.7-.043,2.039-.04*Math.sin(i*.62),.553),.051,.004,crin,6)
 }
 for(let i=0;i<6;i++)b(.04,2.038-i*.015,.34-i*.054,.118,.074,.094,crin)
 for(let i=0;i<8;i++){
  const d=.318-i*.032
  tube(p(.04,2.067-i*.013,d),p(.21,1.86-i*.03,d+.033),.052,.005,crin,5)
 }
}

function boxCaballo(f,x,hueco=0){
 const {plane,box,rod,piso}=f,y=piso(x)-.03,roble=0x996342
 plane(x,y+1.31,.021,1.86,2.67,0x2a2119)
 plane(x,y+1.68,.041,1.65,1.87,0x120f0c)
 for(const s of [-1,1]){
  box(x+s*.898,y+1.286,.089,.147,2.72,.217,0x755038)
  box(x+s*.787,y+1.901,.096,.058,1.268,.091,0x4f3724)
 }
 box(x,y+2.644,.131,2.087,.164,.27,0x5d4029)
 box(x,y+.639,.148,1.631,1.29,.085,0x503721)
 plane(x,y+.64,.195,1.576,1.189,roble,'wood')
 for(const s of [-1,1]){
  box(x+s*.744,y+.634,.218,.088,1.25,.04,0x5b4127)
  rod(x-s*.69,y+.144,.235,x+s*.69,y+1.121,.235,.061,0x79502c,4)
 }
 box(x,y+1.22,.205,1.646,.115,.11,0x724528)
 box(x,y+1.291,.21,1.651,.034,.127,0x88847b)
 box(x,y+.088,.216,1.635,.135,.044,0x62402d)
 for(const h of [.188,1.129])box(x-.638,y+h,.252,.545,.054,.04,hierro)
 box(x+.794,y+1.094,.258,.342,.071,.042,metal)
 if(hueco)caballo(f,x,y,hueco,hueco>0?0xad6032:hueco===-.22?0xbab9af:0x6d3926,0x2d251e)
 else for(let j=-4;j<=4;j++)rod(x+j*.163,y+1.28,.116,x+j*.163,y+2.586,.116,.016,hierro,5)
}

// Pesebre de heno con aros de hierro y un tramo de canalón con bajante.
function pesebre(f,x){
 const {rod,pt,box,piso}=f,y=piso(x)
 const borde=(u,t)=>pt(x+u,y+.66+.68*t,.22+.31*t)
 face([borde(-.57,0),borde(.57,0),borde(.57,1),borde(-.57,1)],0xc89b4f,'wood',[0,0,1.83,0,1.83,.54,0,.54])
 for(const s of [-1,1]){
  const a=pt(x+s*.57,y+.66,.046),b=pt(x+s*.57,y+1.34,.046)
  face([a,b,borde(s*.57,1),borde(s*.57,0)],0xb78b4b)
  tube(a,borde(s*.57,0),.026,.026,hierro,5)
  tube(b,borde(s*.57,1),.026,.026,hierro,5)
 }
 box(x,y+1.31,.29,1.15,.079,.468,0xbe914b)
 lod(1)
 for(let j=0;j<52;j++){
  const v=x-.51+(j%17)*.062,w=.137+(j%9)*.036
  rod(v,y+1.28,w,v+.082*Math.cos(j*2.91),y+1.436+.082*Math.sin(j),w+.095*Math.cos(j),.029,j%3?0xd4b267:0xb88441,4,.008)
 }
 lod(0)
 for(const t of [0,1])tube(borde(-.606,t),borde(.606,t),.026,.026,hierro,5)
 for(let j=-4;j<=4;j++)tube(borde(j*.145,0),borde(j*.145,1),.017,.017,hierro,4)
}

function cancela(f,x,w,h,c){
 const {plane,box,piso}=f,y=piso(x)-.045
 plane(x,y+h/2,.017,w+.226,h+.2,0x25231c)
 for(const s of [-1,1]){
  const ancho=w/2-.037,v=x+w*.25*s
  plane(v,y+h/2,.055,ancho,h,c,'sheetMetal',2.45)
  for(const z of [-1,1]){
   box(v+z*ancho/2,y+h/2,.082,.041,h,.063,tint(c,.6))
   box(v,y+h/2+z*h*.43,.082,ancho,.058,.066,tint(c,.6))
  }
  box(x+s*(w/2+.102),y+h/2,.072,.136,h+.225,.147,0xd4cfc0)
 }
 box(x,y+h+.157,.155,w+.4,.133,.434,0xc0baac)
 box(x,y+1.071,.103,.31,.056,.064,hierro)
}

function ventana(f,x,y,w,h){
 const {plane,box,rod}=f
 plane(x,y,.021,w+.172,h+.16,0x938776,'old')
 plane(x,y,.034,w,h,0x201e1a)
 for(let j=-3;j<=3;j++)rod(x+w*j/8,y-h*.5,.087,x+w*j/8,y+h*.5,.087,.018,0x55463c,4)
 box(x,y-h*.5-.062,.06,w+.25,.13,.224,0xb9ae9a)
}

function fachada([a,b,H,kind,K]){
 const f=frente(a,b),{w,pt}=f
 const h=f.piso(0),k=f.piso(w),nave=kind==='nave'
 const fondo=kind==='bloque'?0xd4cab8:kind==='boxes'?0xdfd5c2:cal
 const parte=(l,r,L,R,c,m,t=3.82)=>{
  face([pt(0,l,0),pt(w,r,0),pt(w,R,0),pt(0,L,0)],c,m,[0,l/t,w/t,r/t,w/t,R/t,0,L/t])
 }
 const zocalo=kind==='nave'?50.55:h+.52,fin=nave?50.55:k+.52
 parte(h-1.6,k-1.6,zocalo,fin,shade(nave?0xd4d0c3:0xb8a991,[.24,.24,.89,.89]),'old')
 parte(zocalo,fin,H,K,shade(nave?verde:fondo,[.91,.91,1,1]),nave?'sheetMetal':kind==='bloque'?'cinder':'old',nave?2.54:3.85)
 tube(pt(0,H,.025),pt(w,K,.025),.067,.067,nave?cal:0x978977,5)
 if(nave)f.box(.019,(H+zocalo)/2,.023,.088,H-zocalo,.122,0xeaeae1)
}

function cubierta(i,{walls,slopes,gables}){
 lod(5)
 for(const w of walls)fachada(w)
 for(const [a,b,c] of gables){
  const n=i===356,L=length([a[0],a[2]],[b[0],b[2]])
  face([a,b,c],n?verde:cal,n?'sheetMetal':'old',[0,0,L/2.54,0,L/5.08,.56])
  for(const p of [a,b])tube(p,c,.089,.089,n?cal:0xd9d3be,5)
 }
 for(const {points:p,finish} of slopes){
  const tile=finish==='teja',c=chapa[finish],a=p[0],b=p[1],l=Math.hypot(b[0]-a[0],b[2]-a[2])
  const dx=(b[0]-a[0])/l,dz=(b[2]-a[2])/l
  face(p,c,tile?'tile':'sheetMetal',p.flatMap(([x,,z])=>[(x*dx+z*dz)/2.52,(z*dx-x*dz)/2.52]))
  tube(a,b,.086,.086,tile?0xb66e46:finish==='verde'?cal:tint(c,.81),6)
  if(i===356&&finish==='verde'&&l>13){
   tube(p[2],p[3],.113,.113,cal,6)
   const vidrio=(s,t)=>{const [x,y,z]=mix(mix(a,b,s),mix(p[3],p[2],s),t);return [x,y+.05,z]}
   face([vidrio(.458,.289),vidrio(.527,.289),vidrio(.527,.68),vidrio(.458,.68)],0xe2f3dd,'sheetMetal')
  }
 }
 lod(0)
}

function tolva(){
 const [x,z,r]=silo,y=ground(x,z)
 solid(...silo)
 lod(4)
 panelesSilo(y,face)
 const f=frame(x,y,z),{rod}=f
 for(const s of [-1,1]){
  for(const t of [-1,1]){
   rod(s*.86,-.2,t*.86,s*.86,3.72,t*.86,.074,0x6e7872)
   rod(s*.86,.38,t*.86,-s*.86,2.94,t*.86,.029,0x8e968f,4)
   rod(s*.86,.38,t*.86,s*.86,2.94,-t*.86,.029,0x8e968f,4)
  }
  rod(r+.116,.52,s*.226,r+.116,6.51,s*.226,.031,metal,5)
 }
 for(let h=.52;h<6.45;h+=.311)rod(r+.116,h,-.226,r+.116,h,.226,.018,metal,4)
 for(const h of [3.56,4.85,6.121])rod(0,h,0,0,h+.053,0,r+.016,metal,16)
 rod(0,1.31,0,0,1.66,0,.197,oscuro,8)
 rod(0,6.64,0,0,6.772,0,.311,0x595b56,8)
 lod(0)
}

export function cuadras(i,pts){
 const shell=cubiertaCuadras(i,pts)
 cubierta(i,shell)
 const frenteDe=n=>frente(pts[n],pts[(n+1)%pts.length])
 if(i===355){
  cancela(frenteDe(3),4.5,3.71,2.57,0x567971)
 }else if(i===356){
  const f=frenteDe(0),lateral=frenteDe(14),nave=frenteDe(3)
  for(const [x,giro] of [[2.28,.27],[6.02,0],[9.95,-.22]])boxCaballo(f,x,giro)
  boxCaballo(lateral,lateral.w-3.68,-.28)
  for(const x of [6.8,11.44,15.92,21.12,26.83,31.72])ventana(lateral,x,lateral.piso(x)+2.19,1.34,.66)
  for(const x of [4.16,8.01])pesebre(f,x)
  pesebre(lateral,lateral.w-1.42)
  f.rod(.13,51.356,.167,f.w-.13,51.356,.167,.078,0x7d7770)
  for(const x of [.13,f.w-.13]){
   f.rod(x,f.piso(x)+.152,.152,x,51.35,.152,.058,0x88847b)
   for(const h of [.26,1.09,2.93])f.rod(x,f.piso(x)+h,.152,x,f.piso(x)+h+.053,.152,.068,hierro)
  }
  cancela(nave,5.09,6.41,4.17,0x214e47)
  cancela(frenteDe(4),5.45,3.76,3.31,verde)
  cancela(frenteDe(8),9.34,4.67,2.72,0xafaba1)
  cancela(frenteDe(5),6.89,3.72,2.59,0x9b4838)
  tolva()
 }else{
  const f=frenteDe(0),g=frenteDe(1)
  cancela(f,6.33,1.05,2.14,0x784c35)
  for(const x of [2.67,9.43])ventana(f,x,f.piso(x)+1.61,1.14,1.18)
  for(const x of [2.12,5.63])ventana(g,x,g.piso(x)+1.6,1.14,1.18)
  cancela(frenteDe(4),4.12,3.23,2.34,verde)
  f.box(2.7,51.58,-1.34,.575,1.82,.59,cal)
  f.box(2.7,52.47,-1.34,.731,.14,.739,0xac603f)
 }
}

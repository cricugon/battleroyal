import {houses} from './world.js'
import {frame,face,chunk,lod,tint} from './geometry.js'
import {reveal} from './exteriors.js'
import {grille} from './correos.js'
import {piedra} from './lorcaPiedra.js'
import {garajeBar,garajeCasa,barWalkY} from './shared/barWalk.js'
import {azotea,esquinaAnexo} from './shared/barShell.js'

const cal=0xfffdf7,hierro=0x323132,gris=0xa7aaa7,teja=0xbb6242

// Los dos frentes se recorren de la avenida hacia el bar. Cada umbral
// sigue la rasante de la acera, con el rebaje de su vado.
function frente([x,z],[X,Z]){
 const largo=Math.hypot(X-x,Z-z)
 const f=frame(x,0,z,(X-x)/largo,(Z-z)/largo)
 const cota=u=>{
  const [a,,b]=f.pt(u,0,.19)
  return barWalkY(a,b)
 }
 chunk((x+X)/2,(z+Z)/2)
 return {...f,largo,cota}
}

function zocalo({pt,box,cota},a,b,h,color){
 const bajo=cota(a)-.31
 face([pt(a,bajo,.021),pt(b,bajo,.021),pt(b,h,.021),pt(a,h,.021)],color,'lorcaLajas',
  [a,bajo,b,bajo,b,h,a,h].map(n=>n/3.77))
 box((a+b)/2,h,.026,b-a,.031,.064,0xcac1ae,true)
}

function cochera(f,u,w,h,blanca){
 const {plane,box,cota}=f,y=cota(u)+.045
 const color=blanca?0xf9f8f2:0xa88462
 reveal(f,u,y,w,h,.148,.1,cal)
 const puertas=h-(blanca?.29:0)
 plane(u,y+puertas/2,.048,w-.04,puertas-.02,color,blanca?'sheetMetal':'plaster',w)
 for(let j=1;j<6;j++)plane(u,y+j*puertas/6,.059,w-.025,.019,tint(color,.48))
 for(const s of [-1,1])box(u+s*(w/2+.033),y+h/2,.065,.065,h,.161,cal,true)
 box(u,y+h+.034,.065,w+.13,.068,.161,cal,true)
 if(blanca){
  plane(u,y+h-.14,.052,w-.03,.237,0xd4dedb,'glass',.65)
  for(let i=-1;i<=1;i++)box(u+i*w/4,y+h-.14,.085,.033,.26,.043,cal)
 }
 box(u,y+.92,.081,.123,.039,.069,hierro)
 box(u,y-.092,.091,w+.11,.188,.19,0xc0ad99)
}

// El ala del bar conserva el peto con el resalto sobre las dos rejas.
function anexo(f){
 const {largo,plane,box,rod}=f
 const oro=tint(0xfff8ea,1.24)
 zocalo(f,0,garajeBar-1.37,22.72,oro)
 zocalo(f,garajeBar+1.37,6.45,22.93,oro)
 zocalo(f,6.45,10.64,23.27,oro)
 zocalo(f,10.64,largo,23.97,oro)
 cochera(f,garajeBar,2.75,3.21,false)
 for(const x of [11.46,15.95]){
  reveal(f,x,24,1.49,1.32,.128,.09,cal)
  plane(x,24.66,.046,1.455,1.297,0x966437,'shutter',1.67)
  box(x,23.977,.085,1.55,.059,.19,0xcfc3b2)
  grille(f,x,24,1.535,1.345,.161)
  for(const s of [-1,1])for(const y of [24.036,25.312])box(x+s*.78,y,.08,.063,.034,.186,hierro)
 }
 box(14.03,azotea+.58,-2.16,.65,1.19,.67,cal)
 rod(14.03,azotea+1.16,-2.16,14.03,azotea+2.81,-2.16,.135,0x5e4439,9)
 rod(14.03,azotea+2.79,-2.16,14.03,azotea+3.03,-2.16,.141,0x514b44,9)
 box(21.86,azotea+.67,-1.7,.74,1.39,.94,0xdddcd4)
 lod(1)
 for(const h of [26.11,26.16]){
  for(let j=0;j<8;j++){
   const y=i=>h-.043*(i%2)
   rod(j*largo/8,y(j),.067,(j+1)*largo/8,y(j+1),.067,.014,hierro,4)
  }
 }
 rod(0,26.16,.067,0,24.51,.067,.019,hierro,4)
 for(let j=1;j<8;j++)box(j*largo/8,26.135-.043*(j%2),.049,.052,.096,.088,0x64615a,true)
 lod(0)
}

function ventana(f,u){
 const {box,plane,rod}=f
 const y=22.54,w=1.61,h=1.34
 reveal(f,u,y,w,h,.155,.13,cal)
 plane(u,y+h/2,.047,w-.02,h-.02,0xdcdad4,'glass')
 for(const s of [-1,1]){
  box(u+s*(w/2-.035),y+h/2,.077,.064,h,.079,gris)
  plane(u+s*w/4,y+.816,.087,w/2-.072,1.026,0xd0cec4,'shutter',1.28)
 }
 box(u,y+h/2,.112,.049,h,.067,gris)
 box(u,y-.033,.095,w+.16,.069,.237,cal)
 // Rejería gris abombada con un remate central de dos volutas.
 const H=y+h+.045
 for(const Y of [y+.031,H]){
  box(u,Y,.224,w+.12,.035,.038,gris)
  for(const s of [-1,1])box(u+s*(w/2+.034),Y,.106,.037,.035,.247,gris)
 }
 lod(1)
 for(let i=-6;i<=6;i++){
  const x=u+i*(w+.06)/12
  for(const s of [-1,1]){
   const Y=s>0?H:y+.031
   rod(x,Y,.217,x,Y-s*.318,.292,.012,gris,4)
  }
  box(x,y+.705,.291,.022,.754,.024,gris)
 }
 for(const s of [-1,1]){
  rod(u+s*.64,H,.222,u,H+.137,.222,.017,gris,4)
  for(let j=0;j<9;j++){
   const curva=i=>{
    const r=.094-i*.007
    return [u+s*(.088+r*Math.cos(i*.65)),H+.094+r*Math.sin(i*.65),.221]
   }
   rod(...curva(j),...curva(j+1),.012,gris,4)
  }
 }
 lod(0)
}

function entrada(f,u){
 const {box,rod,plane,pt,cota}=f,y=cota(u)+.039
 reveal(f,u,y,1.15,2.24,.174,.1,cal)
 box(u,y-.059,.149,1.34,.12,.328,0xcabda9)
 plane(u,y+1.12,.044,1.12,2.19,gris)
 plane(u,y+1.357,.066,.731,1.454,0xafaba0,'glass')
 for(const s of [-1,1]){
  box(u+s*.39,y+1.326,.097,.051,1.532,.049,gris)
  rod(u+s*.853,y+1.997,-.01,u+s*.853,y+2.39,.848,.023,0x595557,6)
 }
 box(u,y+1.351,.121,.037,1.492,.034,gris)
 box(u+.465,y+1.021,.096,.142,.037,.068,hierro)
 box(u+1.021,y+1.413,.052,.293,.276,.106,0xc8beac)
 plane(u+1.021,y+1.436,.112,.158,.102,hierro)
 const a=pt(u,y+2.83,-.028),b=pt(u-.945,y+2.42,.959),c=pt(u+.945,y+2.42,.959)
 face([a,b,c],teja,'tile',[.5,.57,0,0,1,0])
 for(const s of [-1,1]){
  face([a,pt(u+s*.945,y+2.42,-.028),s<0?b:c],teja,'tile',[0,.51,0,0,.51,0])
  rod(u,y+2.83,0,u+s*.945,y+2.42,.959,.045,teja)
 }
 box(u,y+2.386,.462,1.901,.072,.987,0x71412d)
 lod(1)
 for(const s of [-1,1])for(const alt of [.885,1.331,1.773]){
  for(let j=0;j<10;j++){
   const curva=i=>[u+s*(.174+.149*Math.cos(i*Math.PI/5)),y+alt+.232*Math.sin(i*Math.PI/5),.126]
   rod(...curva(j),...curva(j+1),.014,gris,4)
  }
 }
 lod(0)
}

export function bajadaN322(tope){
 piedra()
 const p=houses[34].pts
 anexo(frente(p[0],esquinaAnexo))
 const f=frente(p[6],p[0])
 const piedraGris=tint(0xb9d8ef,1.42)
 for(const [a,b] of [[0,garajeCasa-1.43],[garajeCasa+1.43,10.821],[11.979,f.largo]]){
  zocalo(f,a,b,22.395,piedraGris)
 }
 cochera(f,garajeCasa,2.86,2.68,true)
 for(const u of [5.47,8.52,14.35])ventana(f,u)
 entrada(f,11.4)
 const {rod,largo,cota}=f
 rod(0,tope-.126,.243,largo,tope-.126,.243,.072,0x89847e)
 for(const u of [.178,largo-.176]){
  rod(u,tope-.126,.243,u,tope-.29,.093,.052,0x89847e)
  rod(u,tope-.29,.093,u,cota(u)-.09,.093,.052,0x89847e)
  for(const h of [.48,1.81])rod(u,cota(u)+h,.093,u,cota(u)+h+.041,.093,.064,0x605e5c)
 }
}

import {ground,rand} from './world.js'
import {face,lod} from './geometry.js'
import {shade} from './surfaces.js'
import {baseboard,reveal,tileLip} from './exteriors.js'

// Conservar la secuencia de las demás casas al sustituir las fachadas
// generadas. El número de sorteos corresponde a cada frente original.
function advance(n){
 for(let k=0;k<n;k++)rand()
}

// Proyección continua del revoco a ambos lados de la línea del tejado.
export function limePanel(panel,light=[1,1,1,1]){
 face(panel,shade(0xfffefb,light),'plaster',panel.flatMap(([x,y,z])=>[(x+z)/4,(y-.16*z)/4]))
}

export function partyFront(i,j,f,L,H,a,b){
 const {pt,box,plane}=f
 lod(5)
 const low=Math.min(a,b)-.86
 for(const [u,v,s,t] of [[low,.09,.43,.68],[.09,1.22,.68,1],[1.22,H,1,1]]){
  limePanel([pt(-L,u,0),pt(L,u,0),pt(L,v,0),pt(-L,v,0)],[s,s,t,t])
 }
 // El alero corto y el zócalo de piedra solo llegan hasta el árbol
 // del fondo. La esquina saliente queda enteramente ciega.
 const span=i===151?2*L*.64:j===9?2*L:0
 const eave=i===151?H-.45:H
 lod(1)
 tileLip(f,2*L,eave,0xc17a53,false,undefined,span)
 lod(0)
 advance(i===151?1:[12,9,15,11,27][j-5])
 if(!span)return
 box(-L+span/2,eave-.08,.091,span,.135,.312,0xe3d7c6,true)
 if(j===9){
  blind(f,.89,H-1.82,1.08,1.31,0xcabda9)
  gutter(f,L,H,L-.19,b)
  return
 }
 const u=-L+span-1.54
 plane(u,H-1.91,.039,1.27,1.65,0x645d53)
 plane(u,H-1.91,.057,1.15,1.55,0xb7cfe6,'shutter',1.72)
 box(u,H-2.77,.061,1.45,.09,.208,0xe4ddd2)
 const [x,y,z]=pt(-L+span,0,0)
 const stone={pt:(x,y,d)=>pt(x-L+span/2,y,d)}
 baseboard(stone,span/2,a,ground(x,z)-y,.59,0xc2ab91,'rock')
}

function gutter({rod},L,H,u,v){
 const metal=0x9b9286
 lod(1)
 rod(-L,H-.098,.292,L,H-.098,.292,.071,metal,8)
 rod(u,H-.098,.292,u,H-.32,.089,.056,metal,7)
 rod(u,H-.32,.089,u,v+.02,.089,.056,metal,7)
 for(let h=v+.48;h<H-.33;h+=1.67)rod(u,h,.089,u,h+.052,.089,.064,0x645f58,7)
 lod(0)
}

function blind({box,plane},x,y,w,h,c){
 plane(x,y,.046,w+.075,h+.075,0x847666)
 plane(x,y,.059,w,h,c,'shutter',1.85)
 box(x,y-h/2-.067,.062,w+.24,.1,.2,0xdacdb9,true)
 for(const s of [-1,1])box(x+s*(w+.068)/2,y,.057,.068,h+.066,.119,0xf5ebd9,true)
}

// C. Mayor, entre el ensanche y el cruce con Zapateros.
export function mayorFront(i,j,f,L,H,a,b){
 const {pt,plane,box}=f
 const floor=u=>{const [x,y,z]=pt(u,0,.19);return ground(x,z)-y+.06}
 if(i===153&&j===4){
  advance(37)
  baseboard(f,L,a,b,.56,0xb6a99b,'plaster')
  blind(f,-2.62,H-1.27,1.23,1.45,0xf1dfc7)
  blind(f,2.14,H-1.27,1.29,1.45,0xf1dfc7)
  blind(f,2.12,floor(2.12)+1.55,2.71,1.42,0xf4eee2)
  const y=floor(-2.61)
  reveal(f,-2.61,y,1.18,2.39,.11,.08,0xfff2d8)
  plane(-2.61,y+1.19,.051,1.15,2.37,0xf0e3cf,'sheetMetal',1.84)
  box(-2.61,y,.136,1.34,.104,.32,0xcabfaa)
  gutter(f,L,H,L-.23,b)
  return true
 }
 if(i===148&&j===2){
  advance(46)
  const y=floor(-4.79)
  reveal(f,-4.79,y,1.12,2.38,.114,.08,0xe5d0ae)
  plane(-4.79,y+1.19,.046,1.08,2.36,0x73432a,'wood',2.24)
  box(-4.79,y,.135,1.32,.113,.334,0xb9a894)
  const mid=floor(-1.23)+1.64
  blind(f,-1.23,mid,1.18,1.32,0xd9cbb1)
  for(let k=-4;k<=4;k++)box(-1.23+.131*k,mid,.15,.025,1.44,.026,0x3e3a34)
  const garage=floor(3.41)
  plane(3.41,garage+1.28,.032,3.05,2.61,0x563925,'wood',2.58)
  box(3.41,garage+1.28,.068,.066,2.61,.09,0x48342c)
  for(const u of [-4.79,-1.23,3.41])blind(f,u,H-1.82,1.21,1.51,0xe0d5c1)
  gutter(f,L,H,-L+.19,a)
  return true
 }
 if(i===123&&j===9){
  advance(80)
  // La crujía se conserva detrás del cerramiento de la acera opuesta.
  plane(0,H*.5,.007,2*L,H,0xe5b2a1,'plaster',4.2)
  for(const u of [-L+1.53,-L+5.11])blind(f,u,H-1.31,1.03,1.26,0xf8ece0)
  for(let k=0;k<5;k++){
   const w=2*L/5,u=-L+(k+.5)*w,t=floor(u)+2.82
   plane(u,(t-1)/2,.063,w,t+1,0xecd9b8,'plaster',3.65)
   box(u,t,.093,w,.086,.221,0xe6d7bd,true)
   box(u-w/2+.088,(t-1)/2,.111,.176,t+1,.144,0xddc8aa,true)
  }
  const u=-L+2.99,y=floor(u)
  plane(u,y+1.03,.095,1.03,2.12,0xfff6e5,'sheetMetal',1.78)
  box(u+.31,y+1,.118,.15,.045,.06,0x675e4f)
  return true
 }
 return false
}

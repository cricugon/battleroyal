import {ground,prng,rand} from './world.js'
import {face,lod,tint} from './geometry.js'
import {shade} from './surfaces.js'
import {baseboard,reveal,skipFinish,tileLip} from './exteriors.js'
import {aperture,grille,light} from './correos.js'

// Conservar la secuencia de las demás casas al sustituir las fachadas
// generadas. El número de sorteos corresponde a cada frente original.
function advance(n){
 for(let k=0;k<n;k++)rand()
}

// Proyección continua del revoco a ambos lados de la línea del tejado.
export function limePanel(panel,light=[1,1,1,1]){
 const [[x,y,z],[X,,Z]]=panel
 const axis=Math.abs(X-x)>Math.abs(Z-z)?0:2
 const uv=panel.every(p=>p[1]===y)?panel.flatMap(([a,,b])=>[a/4,b/4])
  :panel.flatMap(p=>[p[axis]/4,p[1]/4])
 face(panel,shade(0xfffefb,light),'plaster',uv)
}

export function partyFront(i,j,f,L,H,a,b){
 const {pt,box}=f
 lod(5)
 const low=Math.min(a,b)-.86
 for(const [u,v,s,t] of [[low,.09,.43,.68],[.09,1.22,.68,1],[1.22,H,1,1]]){
  limePanel([pt(-L,u,0),pt(L,u,0),pt(L,v,0),pt(-L,v,0)],[s,s,t,t])
 }
 // El alero corto y el zócalo de piedra solo llegan hasta el árbol
 // del fondo. La esquina saliente queda enteramente ciega.
 const span=i===151?2*L*.64:j===9?2*L:0
 lod(1)
 tileLip(f,2*L,H,0xc17a53,false,undefined,span)
 lod(0)
 advance(i===151?1:[12,9,15,11,27][j-5])
 if(!span)return
 box(-L+span/2,H-.08,.091,span,.135,.312,0xe3d7c6,true)
 if(j===9){
  blind(f,.89,H-1.82,1.08,1.31,0xcabda9)
  gutter(f,L,H,L-.19,b)
  return
 }
 fondoPlaceta(f,L,H,span)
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

const iron=0x342d2a,white=0xfbf4e5
function suelo(f,u){
 const [x,y,z]=f.pt(u,0,.13)
 return ground(x,z)-y+.027
}

function tejadillo(f,u,y,w,teja){
 const {pt,box,rod}=f
 box(u,y-.052,.377,w,.086,.767,0x806854)
 const a=u-w/2,b=u+w/2
 face([pt(a,y+.23,.034),pt(a,y,.772),pt(b,y,.772),pt(b,y+.23,.034)],teja,'tile',[0,0,0,.41,w/2,.41,w/2,0])
 lod(1)
 for(const s of [-1,1])rod(u+s*w*.39,y-.473,.05,u+s*w*.39,y-.083,.636,.021,iron,5)
 const n=Math.ceil(w/.192)
 for(let k=0;k<n;k++){
  const x=a+(k+.5)*w/n
  rod(x,y+.22,.026,x,y,.804,.062,teja,7,.082)
 }
 lod(0)
}

function puerta(f,u,w,h,c){
 const y=suelo(f,u)
 reveal(f,u,y,w,h,.143,.08,white)
 f.plane(u,y+h/2,.056,w-.04,h-.028,c,'wood',2.24)
 f.box(u,y,.129,w+.15,.085,.38,0xc0ad95)
 f.box(u+w*.322,y+1.052,.124,.114,.035,.092,0xc9a665)
 return y
}

function fondoPlaceta(f,L,H,span){
 const {plane,box,rod,pt}=f
 // El frente de sillería y la casa encalada comparten la misma crujía.
 const w=6.01,join=-L+w,u=join-1.81
 const bottom=suelo(f,-L)-.24
 lod(4)
 plane(-L+w/2,(bottom+H)/2,.009,w,H-bottom,0xc19467,'plaster',3.24)
 lod(0)
 const R=prng(151)
 for(let k=0;k<15;k++){
  const y=H-.113-k*.46
  if(y<bottom)break
  plane(-L+w/2,y-.016,.014,w,.012,0x9c7658)
  for(let x=-L-(k%2?.477:0);x<join;x+=.967){
   const a=Math.max(x,-L),b=Math.min(x+.967,join)
   plane((a+b)/2,y-.23,.016,b-a-.011,.435,tint(0xca9e73,.86+R()*.18),'plaster',3.29)
  }
 }
 const y=puerta(f,u,1.19,2.31,0x503122)
 tejadillo(f,u,y+2.49,1.914,0x696259)
 for(const x of [-L+1.13,u]){
  aperture(f,x,H-2.55,1.08,1.65,{shutter:0x523828})
 }
 aperture(f,-L+1.13,suelo(f,-L+1.13)+.918,.987,1.09,{shutter:0x765945,barred:true})
 light(f,join-.258,H-1.19)
 box(u+1.04,y+1.497,.062,.36,.33,.109,0xd7c7af)
 for(const x of [u+.958,u+1.115])plane(x,y+1.529,.122,.083,.086,0x8c867c)
 rod(join,y-.3,.115,join,H-.062,.115,.058,0x665145)
 const end=span-L
 const stone={pt:(x,y,d)=>pt(x+(join+end)/2,y,d)}
 baseboard(stone,(end-join)/2,0,0,.732,0xb49978,'rock')
 blind(f,join+1.69,H-1.821,1.13,1.58,0xb7cfe6)
 aperture(f,join+3.99,suelo(f,join+3.99)+.941,1.07,1.38,{shutter:0x69716b,barred:true})
 const h=suelo(f,join+1.62)
 puerta(f,join+1.62,1.14,2.226,0x914e2b)
 tejadillo(f,join+1.62,h+2.45,1.93,0xbf7551)
 box(join+.482,h+1.52,.083,.251,.176,.144,0xc4bda9)
 // El cobertizo bajo acaba en la medianera alta junto al solar.
 const cap=suelo(f,end)+3.18
 box((end+L)/2,cap,.119,L-end,.099,.272,0xdfd5c1,true)
 lod(1)
 const lip={pt:(x,y,d)=>pt(x+(end+L)/2,y,d)}
 tileLip(lip,L-end,cap+.054,0xb9724a,false,R)
 rod(L-.108,cap,.096,L-.108,suelo(f,L),.096,.045,0xd7cbb7)
 lod(0)
}

function cableado({rod},L,h){
 lod(1)
 for(const dy of [0,.063,.109]){
  const y=k=>h+dy-(.113+dy)*Math.abs(Math.sin(k*Math.PI/6))
  for(let k=0;k<12;k++)rod(-L+L*k/6,y(k),.126,-L+L*(k+1)/6,y(k+1),.126,.013,iron,4)
 }
 lod(0)
}

function fachadasPatio(f,L,H){
 // Sótano a ras del hormigón, ventana de escalera y dos portales contiguos.
 const {box,rod,plane}=f
 for(const x of [-5.47,-3.18,5.51])aperture(f,x,suelo(f,x)+.354,.81,.986,{shutter:0x755446,barred:true})
 for(const x of [-5.39,-2.36,3.15]){
  aperture(f,x,suelo(f,x)+2.53,1.017,1.372,{barred:true,shutter:0x966d50,trim:0xe9d9c0})
 }
 aperture(f,.298,3.147,.571,.559,{barred:true,shutter:0x916040,trim:white})
 for(const x of [-4.7,-1.69,1.65])blind(f,x,H-1.326,1.067,1.425,0xb28259)
 const y=suelo(f,.36)
 aperture(f,.36,y,1.111,2.044,{shutter:0xe5dccb,trim:white})
 for(let i=0;i<5;i++)plane(.36+(i-2)*.191,y+1,.085,.018,1.94,0xafa591)
 const v=puerta(f,3.16,1.184,2.23,0xa55d38)
 plane(3.16,v+1.652,.066,.358,.622,0x574b3e,'glass')
 grille(f,3.16,v+1.343,.365,.617,.095)
 box(3.16,v+2.305,.098,1.46,.133,.244,white)
 gutter(f,L,H,4.14,suelo(f,4.14))
 cableado(f,L,3.978)
 for(const x of [-2.95,-1.85])rod(x,3.84,.113,.52,2.34,.154,.009,iron,4)
 // Señal de ceda el paso adosada al extremo que da a Mayor.
 const x=-L+.16,h=suelo(f,x)+1.971
 rod(x,h-2,.135,x,h+.19,.135,.039,0x975834)
 for(const [w,d,c] of [[.423,.182,0x99362c],[.316,.188,0xf1eddb]]){
  face([f.pt(x-w,h+w*.58,d),f.pt(x+w,h+w*.58,d),f.pt(x,h-w*1.155,d)],c)
 }
}

// El alero y los huecos cambian de altura al girar hacia el fondo.
export function mayorFront(i,j,f,L,H,a,b,tile){
 const beige=i===148&&j===2
 if(!beige&&!(i===149&&j===0))return false
 advance(beige?46:48)
 skipFinish(beige?61:64)
 f.box(0,H-.091,.081,2*L,.156,.23,beige?0xdec7ab:white,true)
 lod(1);tileLip(f,2*L,H,tile,false,prng(i));lod(0)
 if(beige)fachadasPatio(f,L,H)
 else{
  baseboard(f,L,a,b,.659,0xd2b99a,'rock')
  for(const x of [-L+1.43,-L+4.24]){
   aperture(f,x,suelo(f,x)+.694,.957,1.159,{barred:true,shutter:0x827361})
  }
  for(const x of [-L+1.69,-L+4.39,-L+6.65]){
   aperture(f,x,H-1.83,.834,1.14,{shutter:0xbba687})
   grille(f,x,H-1.82,.846,.467,.19)
  }
  const u=-L+6.728
  const y=puerta(f,u,1.342,2.259,0x985938)
  tejadillo(f,u,y+2.392,1.839,0xc76c42)
  cableado(f,L,3.705)
 }
 return true
}

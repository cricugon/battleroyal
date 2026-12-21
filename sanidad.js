import {addTex,blob,face,lod,frame} from './geometry.js'
import {forecourtRise,forecourtSteps,forecourtPoint} from './shared/forecourt.js'
import {ground,meshHeight} from './world.js'
import streetTrees from './geo/streetTrees.json'

// Farmacia y consultorio de la calle Nueva. En ambas parcelas el acceso
// está en la explanada, en un lado distinto del más próximo a la calzada.
const white=0xf6f5f0,blue=0x345698,iron=0x283039,stone=0xc8b59f
const level=(f,u)=>{
 const [x,y,z]=f.pt(u,0,.14)
 return ground(x,z)-y
}

function grille(f,u,v,w,h,border,bars,screen=false){
 const {plane:p,box:b}=f
 p(u,v,.027,w+.27,h+.26,border)
 p(u,v,.038,w,h,0xb7c4c6,'glass')
 b(u,v,.054,.047,h,.033,white,true)
 const drop=screen?h*.78:h*.22
 p(u,v+h*.5-drop*.5,.073,w,drop,0xe6e1d7,'shutter',1.45)
 b(u,v-h*.5-.045,.083,w+.22,.094,.21,0xe7ded1,true)
 lod(1)
 const n=Math.ceil(w/.127)
 for(let i=0;i<=n;i++)b(u+w*(i/n-.5),v,.126,.024,h+.06,.028,bars,true)
 for(let k of [-.42,.09,.43])b(u,v+h*k,.129,w+.054,.024,.026,bars,true)
 lod(0)
}

function condenser(f,x,y){
 const {box:b,rod:r}=f
 b(x,y,.173,.84,.59,.356,0xe8e5dd)
 r(x-.075,y,.348,x-.075,y,.37,.242,0x697273,16)
 for(let j=-5;j<=5;j++)b(x-.075,y+.043*j,.38,.54,.014,.017,0xbbbdbb,true)
 for(let s of [-1,1])b(x+s*.29,y-.31,.181,.03,.044,.39,iron,true)
}

// Pavimento rojo entre la calle y las dos entradas. El borde sur se
// encuentra con la acera del testero. Cada paño sigue el relieve dibujado.
function forecourt(){
 const edge=[[-159.87,-878.47],[-149.18,-880.84],[-146.17,-879.31],[-146.79,-878.25],[-151.83,-871.44],[-151.08,-871.03],[-156.73,-863.12],[-159.23,-864.77]]
 const center=[-155,-872.55],steps=15
 forecourtSteps(meshHeight,(points,tread)=>face(points,tread?0xbe8271:0x9a6756))
 const [x,z]=forecourtPoint(0,0)
 const post=frame(x,meshHeight(x,z),z,.976,-.217)
 post.rod(0,0,0,0,3.98,0,.063,0x646e6d)
 post.box(.52,3.41,0,1.05,.34,.15,0x10573c)
 post.box(.52,3.41,0,.34,1.05,.144,0x10573c)
 for(const d of [-.079,.079]){
  post.box(.52,3.41,d,.88,.167,.012,0x5fa458)
  post.box(.52,3.41,d,.167,.88,.012,0x5fa458)
 }
 const pave=points=>face(points,0xe99d8d,'pattern',points.flatMap(([x,,z])=>[(x-.222*z)/2.46,(z+.222*x)/2.46]))
 for(let k=0;k<edge.length;k++){
  const a=edge[k],b=edge[(k+1)%edge.length]
  const point=(i,j)=>{
   const [x,z]=center.map((c,m)=>c+((a[m]-c)*i+(b[m]-c)*j)/steps)
   return [x,meshHeight(x,z)+.017+forecourtRise(x,z),z]
  }
  for(let i=0;i<steps;i++)for(let j=0;j<steps-i;j++){
   const u=point(i,j+1),v=point(i+1,j)
   pave([point(i,j),u,v])
   if(i+j<steps-1)pave([u,point(i+1,j+1),v])
  }
 }
 // Los dos árboles de la explanada no llevan alcorque de acera.
 for(const [x,z,,,angle] of streetTrees){
  if(angle!==undefined||x< -159||x> -152||z< -879||z> -876)continue
  const square=(r,h)=>[[-r,-r],[-r,r],[r,r],[r,-r]].map(([u,v])=>{
   const X=x+.976*u+.217*v,Z=z-.217*u+.976*v
   return [X,meshHeight(X,Z)+h+forecourtRise(X,Z),Z]
  })
  const soil=square(.349,.036),rim=square(.409,.058)
  face(soil,0x684933)
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   face([soil[i],soil[j],rim[j],rim[i]],0xc8ab88)
  }
 }
}

function consultorio(f,L,H){
 forecourt()
 const {plane:p,box:b}=f
 const v=level(f,-2.36)+.039,top=H-.73
 p(0,-.243,.017,2*L,1.44,stone,'rock',2.52)
 for(const x of [-3.74,.64,2.93])grille(f,x,top-.69,1.04,1.24,blue,white,x!==-3.74)
 const h=top-v+.11
 p(-2.36,v+h*.5,.035,1.22,h,blue)
 p(-2.36,v+h*.5-.045,.044,.956,h-.09,0xb0c3d6)
 b(-2.013,v+1.04,.082,.041,.219,.054,0x636e80)
 // Pórtico con dos machones de mampostería y banco de lamas.
 const roof=H-.51
 b(0,roof+.225,.237,3.38,.45,.55,white,true)
 for(const u of [-1.46,1.46]){
  b(u,(roof-.56)*.5,.233,.42,roof+.56,.534,stone,true)
  p(u,(roof-.56)*.5,.503,.42,roof+.56,stone,'rock',2.36)
 }
 b(-.76,1.52,.04,.48,.299,.049,0xbcb8b1,true)
 p(-.76,1.52,.069,.439,.271,0xe7e5df)
 lod(1)
 for(const u of [.04,1.039]){
  b(u,.209,.286,.041,.65,.051,iron)
  b(u,.714,.16,.045,.528,.046,iron)
 }
 for(let i=0;i<4;i++){
  b(.54,.485,.127+.086*i,1.37,.042,.076,0x734335)
  b(.54,.635+.096*i,.19,1.37,.08,.037,0x764937)
 }
 lod(0)
}

function pharmacy(f,L,H){
 const {plane:p,box:b,pt,rod:r}=f
 const mid=H*.5,d=2.55,v=level(f,d)+.04
 const bay=-.14
 grille(f,bay,mid-1.42,2.14,1.51,white,white)
 // El rótulo horizontal va encima de la ventana enrejada.
 addTex('farmacia',640,100,(g,w,h)=>{
  g.fillStyle='#192e4e';g.fillRect(0,0,w,h)
  g.fillStyle='#f7f8ff';g.font='900 96px Arial';g.textAlign='center'
  g.fillText('FARMACIA',w/2,85,w-25)
 })
 b(bay,mid-.377,.057,3.05,.433,.138,0x1e344c,true)
 p(bay,mid-.377,.131,3.026,.428,white,'farmacia')
 // Hueco de entrada con arco rebajado y puerta lateral.
 const arch=(x,z)=>pt(d+x,mid-.846+.208*Math.sqrt(1-x*x),z)
 p(d,(v+mid-.846)/2,.038,2,mid-.846-v,0xd1cdc5)
 for(let k=0;k<14;k++){
  const a=k/7-1,c=(k+1)/7-1
  face([pt(d+a,mid-.848,.038),pt(d+c,mid-.848,.038),arch(c,.038),arch(a,.038)],0xd1cdc5)
  face([arch(a,.038),arch(c,.038),arch(c,.219),arch(a,.219)],0xb9b3a8)
 }
 for(const s of [-1,1])b(d+s*1.028,(v+mid-.846)/2,.122,.084,mid-.846-v,.206,0xe9e5d9)
 p(d+.328,v+1.055,.046,1.017,2.11,white)
 b(d+.67,v+.978,.088,.035,.28,.041,0x64615a)
 for(const x of [-.716,-.432])b(d+x,v+1.54,.069,.237,.19,.041,x<-.5?0x805443:0xa7a299)
 b(d,v-.015,.159,2.113,.092,.341,0xc0ad9a)
 const potY=level(f,bay)+.225
 b(bay,potY,.235,2.365,.424,.45,blue)
 b(bay,potY+.218,.244,2.4,.046,.483,0x4c71bf)
 b(bay,potY+.249,.243,2.306,.029,.4,0x645037)
 for(const x of [.05,.31,.51])blob(...pt(x,potY+.392,.268),.228,.236,.21,0x4a703f,1)
 // Rejas laterales y balcón central con toldo recogido.
 for(const x of [-2.71,2.55])grille(f,x,mid+1.694,1.017,1.323,white,iron)
 p(bay,mid+1.36,.043,1.133,2.049,0xb4bdc4,'glass')
 p(bay,mid+2.146,.053,1.147,.514,0xe2e1d9,'shutter',1.22)
 b(bay,mid+.251,.264,2.94,.131,.627,white)
 b(bay,mid+2.486,.22,2.601,.123,.465,0xe9e5d9)
 lod(1)
 for(let i=-10;i<=10;i++)b(bay+.138*i,mid+.805,.541,.026,.99,.026,iron,true)
 for(const y of [.37,1.31])b(bay,mid+y,.541,2.8,.038,.043,iron)
 for(const s of [-1,1]){
  const x=bay+s*1.38
  b(x,mid+1.31,.27,.041,.041,.54,iron)
  for(let k=1;k<4;k++)b(x,mid+.805,.137*k,.025,.995,.027,iron)
  r(bay+s*1.19,mid+1.986,.022,bay+s*1.19,mid+2.456,.393,.018,iron)
 }
 lod(0)
 // Banderola verde perpendicular a la fachada, visible desde ambos lados.
 const u=L-.25,y=mid+.53
 b(u,y,.528,.077,.788,.813,0x166751)
 for(const s of [-1,1]){
  b(u+s*.042,y,.521,.02,.57,.153,white,true)
  b(u+s*.043,y,.521,.022,.151,.581,white,true)
  b(u,y+s*.357,.105,.11,.041,.21,iron)
 }
}

export function healthFront(i,j,f,L,H){
 if(i===15&&j===3){consultorio(f,L,H);return true}
 if(i===15&&j===0){
  f.plane(0,-.037,.021,2*L,1.739,0x4072b3,'plaster',2.67)
  condenser(f,-L+1.36,H-.72)
  return true
 }
 if(i===77&&j===4){pharmacy(f,L,H);return true}
 if(i===77&&j===3){
  for(const x of [-.17,3.78])grille(f,x,1.609,1.11,1.293,stone,iron,x>0)
  condenser(f,2.682,H-1.21)
  const x=-L+2.44
  f.plane(x,1.142,.03,1.074,2.121,0x949c9e)
  f.box(x+.364,1.074,.079,.062,.07,.092,iron)
  return true
 }
 return false
}

import {addTex,chunk,face,frame,grain,lod,materials,tube} from './geometry.js'
import {meshHeight,prng} from './world.js'
import {shade} from './surfaces.js'
import {boxes,point,dx,dz,width,depth,levels} from './shared/obra.js'
import {poles} from './shared/casaRoja.js'

// Pátina adherida al material, sin planos transparentes ni luces dinámicas.
function finishes(){
 if(materials.obraBloque)return
 const random=prng(84219)
 addTex('obraBloque',512,512,(g,w,h)=>{
  grain(g,w,h,54,208)
  g.globalCompositeOperation='multiply'
  for(let j=0;j<16;j++){
   const off=j%2*32+random()*11
   for(let i=-1;i<8;i++){
    const x=i*64+off,y=j*32,dy=random()*1.3
    g.fillStyle=['#da7348','#d56641','#df7753','#e4845b','#cc5d40','#cc6945'][Math.floor(random()*6)]
    g.fillRect(x+.55,y+.89+dy,63.2,30.7-dy)
    g.fillStyle='#62201448';g.fillRect(x+1,y+1,63,1.3)
    // Estrías del tabicón cerámico y desconchones en los tendeles.
    g.fillStyle='#67190c2b'
    for(let n=0;n<6;n++)g.fillRect(x+1,y+5+n*4.64,62,.93)
   }
  }
  g.globalCompositeOperation='source-over'
  for(let i=0;i<660;i++){
   const x=random()*w,y=Math.floor(random()*16)*32+random()*2
   g.fillStyle=i%3?'#dac9ac77':'#f6efe592'
   g.fillRect(x,y,random()*12,.9+random()**6*4)
  }
 })
 addTex('obraHormigon',512,512,(g,w,h)=>{
  grain(g,w,h,56,223)
  for(let i=0;i<2100;i++){
   const x=random()*w,y=random()*h,s=1+random()**7*25
   g.fillStyle=i%3?'#3623100a':'#ffffff21'
   g.beginPath();g.ellipse(x,y,s*.71,s,0,0,Math.PI*2);g.fill()
  }
  // Improntas de los tablones y juntas de encofrado.
  for(let i=0;i<8;i++){
   const x=i*64
   g.fillStyle=i%3?'#3d352c0d':'#fff1';g.fillRect(x,0,64,h)
   g.fillStyle='#38261842';g.fillRect(x,0,1.2,h)
   g.fillStyle='#ffffff86';g.fillRect(x+1.3,0,1,h)
   g.fillStyle='#40352b38';g.fillRect(x,i%2*256,64,1.5)
  }
  for(let i=0;i<102;i++){
   const x=random()*w,y=random()*h,s=random()**3*16+1
   const runoff=g.createLinearGradient(x,y,x,y+s*8)
   runoff.addColorStop(0,'#4a37222a');runoff.addColorStop(1,'#4a372200')
   g.fillStyle=runoff;g.fillRect(x,y,s,s*8)
  }
  for(let i=0;i<3600;i++){
   const x=random()*w,y=random()*h,s=.55+random()**7*2
   g.fillStyle='#3929196b';g.fillRect(x,y,s,s)
   g.fillStyle='#fff9';g.fillRect(x,y+s,s,.72)
  }
 })
 addTex('obraBovedillas',256,256,(g,w,h)=>{
  grain(g,w,h,40,222)
  for(let i=0;i<4;i++){
   const x=i*64
   for(let j=0;j<8;j++){
    const y=j*32
    g.fillStyle=j%3?'#b5845d95':'#be866e90';g.fillRect(x,y,52,32)
    g.fillStyle='#4b322942';g.fillRect(x,y,52,1.6)
    g.fillStyle='#ffefc539';g.fillRect(x,y+1.6,52,.9)
   }
   for(const u of [x,x+51]){g.fillStyle='#30201656';g.fillRect(u,0,1.2,h)}
  }
 })
}

// El despiece y los huecos coinciden con la geometría de tránsito y de tiro.
// Las UV se anclan en la parcela. Las juntas de la losa continúan de una
// caja a la siguiente, también al rodear el hueco de la escalera.
function structure({pt},s){
 const {kind,bottom,top,w,d}=s
 let {l,r,f,b}=s
 const brick=kind==='brick',column=kind==='column',step=kind==='step'
 const slab=kind==='floor',lintel=kind==='beam'
 if(brick){
  // El encuentro de ambas paredes queda dentro del pilar de esquina.
  if(w>d){l+=.024;r-=.024;f+=.011;b-=.011}
  else {l+=.021;r-=.021}
 }
 function side(x,z,X,Z){
  const u=x===X?z:x,U=x===X?Z:X,base=brick?41.72:0
  const strip=(y,Y,k,c,size,a=1,B=1)=>face(
   [pt(x,y,z),pt(X,y,Z),pt(X,Y,Z),pt(x,Y,z)],shade(c,[a,a,B,B]),k,
   [u/size,(y-base)/size,U/size,(y-base)/size,U/size,(Y-base)/size,u/size,(Y-base)/size])
  if(brick){
   const whitewash=x===X&&x<.03
   strip(bottom,base,whitewash?'lightBrick':'obraBloque',whitewash?0xe4d8c6:[1.1,1.47,1.8],1.96,.28,.97)
   strip(base,top-.2,'obraBloque',0xfff8ef,3.84,.98,.89)
   strip(top-.2,top,'obraBloque',0xfff8ef,3.84,.89,.49)
  }else if(column){
   const k='obraHormigon',c=0xbeb9b1
   strip(bottom,bottom+.25,k,c,2.4,.51,.92)
   strip(bottom+.25,top-.25,k,c,2.4,.92,1)
   strip(top-.25,top,k,c,2.4,1,.51)
  }else{
   const c=step?0xa9a198:0xb6b1a8
   strip(bottom,top,'obraHormigon',c,2.4,step?.52:.64,1)
  }
 }
 side(r,f,l,f);side(l,b,r,b)
 side(l,f,l,b);side(r,b,r,f)
 if(column||brick)return
 // Nervios y bovedillas vistos desde el interior; canto macizo en los voladizos.
 const ceiling=slab&&f>=0
 face([pt(l,bottom,f),pt(r,bottom,f),pt(r,bottom,b),pt(l,bottom,b)],
  ceiling?0xc2b7a9:0x9b958c,ceiling?'obraBovedillas':'obraHormigon',
  [l,f,r,f,r,b,l,b].map(n=>n/2.4))
 if(lintel)return
 const floorColor=top===levels.at(-1)?0xd6cfc2:step?0xccc6b9:0xc2bdb2
 face([pt(l,top,f),pt(l,top,b),pt(r,top,b),pt(r,top,f)],floorColor,'obraHormigon',
  [l,f,l,b,r,b,r,f].map(n=>n/2.4))
 if(step){
  // Filete del borde de ataque, en los dos sentidos de subida.
  const forward=s.v<depth/2,u=forward?l:r,a=forward?u+.03:u-.03
  face([pt(u,top+.001,f),pt(u,top+.001,b),pt(a,top+.001,b),pt(a,top+.001,f)],0xdcd6cb)
 }
}

// La solera conserva la pendiente de la calle. El claro del patio deja
// entrar luz lateral; a los pies de los muros se acumula más suciedad.
function paving(){
 const surface=(u,v)=>{
  const [x,z]=point(u,v)
  return [x,meshHeight(x,z)+.015,z]
 }
 const light=(u,v)=>{
  const edge=Math.min(u,width-u,v,depth-v)
  const door=Math.max(0,1-Math.hypot(u,v-5.2)*.22)
  return .25+Math.min(.48,edge*.62)+door*.91
 }
 const n=Math.ceil(width/.82),m=Math.ceil(depth/.82)
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const l=width*i/n,r=width*(i+1)/n,f=depth*j/m,b=depth*(j+1)/m
  const pts=[[l,f],[l,b],[r,b],[r,f]]
  face(pts.map(([u,v])=>surface(u,v)),shade(0xbfb5a7,pts.map(([u,v])=>light(u,v))),
   'obraHormigon',pts.flat().map(n=>n/2.4))
 }
}

// El tendido sale del poste de la esquina de la casa roja y se sujeta
// al canto del primer forjado. Un pequeño foco da al portón del patio.
function utility({pt,box,rod}){
 const [x,z]=poles[0],Y=levels[1]-.46,wire=0x302d28
 for(let k=0;k<2;k++){
  const h=meshHeight(x,z)+5.64-k*.32
  const anchor=pt(.094,Y-k*.055,-.094)
  let a=[x,h,z]
  for(let i=1;i<=13;i++){
   const t=i/13
   const c=[x+(anchor[0]-x)*t,h+(anchor[1]-h)*t-(2.53+k*.52)*t*(1-t),z+(anchor[2]-z)*t]
   tube(a,c,.013,.013,wire,4)
   a=c
  }
  rod(.094,Y-k*.055,-.094,width-.02,Y-k*.055,-.095,.015,wire,5)
 }
 for(const u of [.097,4.93,11.76,width-.13])box(u,Y-.029,-.05,.068,.147,.122,0x353639)
 const v=3.58,h=43.13
 rod(.091,Y,-.07,-.052,Y,.07,.012,wire,5)
 rod(-.052,Y,.07,-.052,Y,v,.012,wire,5)
 rod(-.052,Y,v,-.052,h,v,.012,wire,5)
 box(-.081,h,v,.176,.066,.213,wire)
 box(-.17,h,v,.084,.173,.317,0x303334)
 box(-.218,h,v,.013,.122,.262,0xddd8c6)
 for(const s of boxes){
  if(s.kind!=='floor'||s.f>=0)continue
  box(s.u,s.bottom-.022,s.f+.047,s.w-.02,.044,.08,0xaa9581)
  for(const u of [s.l+.053,s.r-.053])box(u,s.bottom-.022,s.v,.082,.044,s.d,0xa18b72)
 }
}

export function obra(){
 finishes()
 const [x,z]=point(0,0),local=frame(x,0,z,dx,dz)
 chunk(x,z,5)
 for(const s of boxes)structure(local,s)
 lod(0)
 paving()
 lod(1)
 utility(local)
 lod(0)
}

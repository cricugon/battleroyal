import earcut from 'earcut'
import {addTex,blob,chunk,face,frame,grain,lod,materials,tint} from './geometry.js'
import {meshHeight,prng,solid} from './world.js'
import {churchGarden} from './churchGround.js'
import {kerb,yard,beds,conifers,lights,benches,direction,pole,schoolPole,tap,bin} from './shared/jardinIglesia.js'
import {shade,grassMap} from './surfaces.js'
import {cypress} from './cypress.js'
import {overhead} from './exteriors.js'
import {fuente,indicadores,papelera} from './senalesJardin.js'

const {dx,dz,point,gardenPosts}=churchGarden
const along=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
function at([u,v],h=.091){
 const [x,z]=point(u,v)
 return [x,meshHeight(x,z)+h,z]
}
const stand=(pos,a=dx,b=dz)=>frame(...at(pos),a,b)

function surfaces(){
 if(materials.atrioTrasero)return
 // El césped conserva la textura común del terreno. El color de cada
 // vértice atenúa la hierba a los pies de los árboles y junto al bordillo.
 materials.cespedIglesia=materials.std.clone()
 materials.cespedIglesia.map=grassMap
 addTex('atrioTrasero',512,512,(g,w,h)=>{
  const R=prng(368)
  grain(g,w,h,43,203)
  for(let i=0;i<22000;i++){
   const x=w*R(),y=h*R()
   g.fillStyle=['#85624945','#f6e5c546','#74696056','#fffcf564'][i%4]
   g.fillRect(x,y,1+R()*3,1+R()*2)
  }
  g.fillStyle='#59442f51';g.fillRect(0,0,1.8,h);g.fillRect(0,0,w,1.8)
  g.fillStyle='#fff9eb78';g.fillRect(2,0,1,h);g.fillRect(0,2,w,1)
 })
}

// Recortar los tres parterres en la solera evita superponer planos.
// Bisecar el lado más largo hace que la malla siga la subida hacia la nave.
function groundCover(vertices,holes,grass){
 const ids=earcut(vertices.flat(),holes)
 function lay(a,b,c){
  const ab=length(a,b),bc=length(b,c),ca=length(c,a)
  if(Math.max(ab,bc,ca)>1.28){
   if(bc>ab&&bc>=ca)[a,b,c]=[b,c,a]
   else if(ca>ab&&ca>bc)[a,b,c]=[c,a,b]
   const m=along(a,b,.5)
   lay(a,m,c);lay(m,b,c)
   return
  }
  const pts=[a,b,c]
  if(grass){
   const corners=pts.map(([u,v])=>{
    const dry=.5+.3*Math.sin(u*.87-v*.49)+.2*Math.sin(2.31*u+1.78*v)
    let t=1.06+.21*Math.sin(u*1.35+v*1.8)+.09*Math.cos(4*u-.5*v)
    for(const [x,z,,r] of conifers)t*=Math.min(1,.25+.43*Math.hypot(x-u,z-v)/r)
    return [t*(.33+.36*dry),t*(.94-.22*dry),t*.59]
   })
   face(pts.map(p=>at(p)),{corners},'cespedIglesia',pts.flatMap(([u,v])=>[(u-.72*v)/5.1,(v+.72*u)/5.1]))
  }else{
   const col=pts.map(([,v])=>.97-.32*Math.max(0,1-Math.abs(v+13.17)*.8)-.25*Math.min(1,Math.max(0,(-v-23)/2)))
   face(pts.map(p=>at(p)),shade(0xf5ebd7,col),'atrioTrasero',pts.flatMap(([u,v])=>[u/2.81,v/2.81]))
  }
 }
 for(let i=0;i<ids.length;i+=3)lay(vertices[ids[i]],vertices[ids[i+1]],vertices[ids[i+2]])
}

// Tres hileras de baldosa roja y crema. Las esquinas comparten la
// bisectriz para que no queden huecos al girar hacia el colegio.
function sidewalk(){
 const normals=kerb.slice(1).map(([u,v],i)=>{
  const a=kerb[i],l=length(a,[u,v])
  return [(a[1]-v)/l,(u-a[0])/l]
 })
 const joins=kerb.map((p,i)=>{
  const a=normals[i-1]||normals[0],b=normals[i]||a
  const d=1+a[0]*b[0]+a[1]*b[1]
  return [(a[0]+b[0])/d,(a[1]+b[1])/d]
 })
 let offset=0
 for(let i=0;i<kerb.length-1;i++){
  const a=kerb[i],b=kerb[i+1],len=length(a,b),n=Math.ceil(len/.61)
  const p=(j,s,h)=>{
   const t=j/n,[u,v]=along(a,b,t),[x,z]=along(joins[i],joins[i+1],t)
   const scale=i===kerb.length-2?Math.min(1,.23+(1-t)*2.1):1
   return at([u+s*x*scale,v+s*z*scale],h)
  }
  for(let j=0;j<n;j++){
   const k=j+1,r=offset+j*len/n/2.4,s=r+len/n/2.4
   const c=i===kerb.length-2&&j%2?0xbf912b:j%2?0xb7ad9e:0xaba498
   face([p(j,.111,.105),p(k,.111,.105),p(k,1.011,.111),p(j,1.011,.111)],
    0xfffcf6,'curb',[r,0,s,0,s,.375,r,.375])
   face([p(j,0,.099),p(k,0,.099),p(k,.113,.107),p(j,.113,.107)],c)
   face([p(j,0,.099),p(k,0,.099),p(k,0,-.076),p(j,0,-.076)],shade(c,[.84,.84,.29,.29]))
   face([p(j,1.011,.111),p(k,1.011,.111),p(k,1.011,.061),p(j,1.011,.061)],0xc8bcab)
   if(j)face([p(j,0,.1),p(j,.111,.108),p(j+.023,.111,.108),p(j+.023,0,.1)],0x766b5a)
  }
  offset+=len/2.4
 }
}

// La caliza del bordillo asoma a alturas distintas. Se comparten los
// vértices de las caras laterales y de la cresta de cada piedra.
function rock(x,y,z,du,dv,h,R){
 const L=.168+.057*R(),w=.088+.061*R(),c=tint(0xaa9b81,.57+.64*R())
 const band=(k,t,r)=>{
  const a=k*Math.PI/3,da=Math.cos(a)*L*r,db=Math.sin(a)*w*r
  const u=da*du-db*dv,v=db*du+da*dv
  return [x+u*dx-v*dz,y+t*h,z+u*dz+v*dx]
 }
 const foot=[],rim=[],peak=band(R()*6,1,.28)
 for(let k=0;k<6;k++){
  foot.push(band(k,-.31,.92+.21*R()))
  rim.push(band(k+.29*R(),.28+.61*R(),.48+.65*R()))
 }
 for(let k=0;k<6;k++){
  const n=(k+1)%6,u=k*.18
  face([foot[k],foot[n],rim[n],rim[k]],shade(c,[.44,.44,1,.88]),'rock',[u,0,u+.18,0,u+.18,.26,u,.24])
  face([rim[k],rim[n],peak],c,'rock',[u,.24,u+.18,.26,u+.12,.41])
 }
}

function limestone(line,R){
 for(let i=0;i<line.length;i++){
  const a=line[i],b=line[(i+1)%line.length],len=length(a,b)
  const n=Math.ceil(len/.259),du=(b[0]-a[0])/len,dv=(b[1]-a[1])/len
  for(let j=0;j<n;j++){
   const [u,v]=along(a,b,(j+.36+.24*R())/n)
   const h=.089+.144*R(),off=(R()-.5)*.086
   const [x,y,z]=at([u-off*dv,v+off*du],.098)
   rock(x,y,z,du,dv,h,R)
   if(R()<.31)blob(x+.07,y+h*.22,z+.057,.107,h*.69,.086,tint(0x918675,.66+.37*R()),0,.31,R)
   // Algunas briznas y brotes entre las piedras, solo a corta distancia.
   if(R()>.39)continue
   const [X,Y,Z]=at([u-.17*dv,v+.17*du],.079)
   lod(1)
   for(let j=0;j<7;j++){
    const a=R()*Math.PI*2,l=.038+R()*.147
    const U=X+Math.sin(a)*l,V=Z+Math.cos(a)*l
    face([[X,Y,Z],[U,Y+.05+.11*R(),V],[X+.028*Math.cos(a),Y,Z-.028*Math.sin(a)]],j%3?0x70863d:0x9da450)
   }
   lod(0)
  }
 }
}

function planting(R){
 for(const [u,v,h,w,d,clear] of conifers){
  const tree=stand([u,v])
  tree.rod(0,-.139,0,0,clear+.82,0,.172,0x685141,8,.112)
  for(const s of [-1,1])tree.rod(.03*s,.21,0,.34*s,clear+.81,.15*s,.094,0x79614b,7,.051)
  cypress(tree,0,clear,0,h-clear,w,d,R,false,true,true)
 }
 const bed=stand([11.53,-20.63])
 for(const [u,v,h,r] of [[-.69,.16,1.22,.84],[.76,-.18,1.51,.91],[.24,.38,.84,.71]]){
  cypress(bed,u,-.14,v,h,r,r*.91,R,false,true,true)
 }
 for(let i=0;i<29;i++){
  const a=i*Math.PI*2/29
  const p=at([11.53+2.18*Math.cos(a),-20.63+1.86*Math.sin(a)],.133)
  blob(...p,.213,.137+.12*R(),.263,tint(0x567235,.75+.51*R()),0,.29,R)
 }
}

function furniture(lamp){
 for(const pos of lights){
  const [x,y,z]=at(pos)
  lamp(x,z,y,3.06)
 }
 // La farola de la avenida ya pertenece al alumbrado de la calle.
 indicadores(stand(direction,.31,.950736))
 fuente(stand(tap,-dz,dx))
 papelera(stand(bin,-dz,dx))
 const mast=stand(pole)
 mast.rod(0,-.1,0,0,6.65,0,.139,0xaaa79d,10,.087)
 for(const h of [6.24,6.44])mast.rod(0,h,0,0,h+.053,0,.102,0x47433d,10)
 for(const [y,c] of [[.96,0xaf4b36],[1.16,0xdfd5c6],[1.29,0xe5e4d7]])mast.plane(0,y,-.138,.102,.069,c)
 for(const [u,v,s] of benches){
  const {box,plane}=stand([u,v],dx*s,dz*s)
  for(const t of [-1,1]){
   box(.78*t,.218,0,.153,.516,.504,0xa9a190)
   box(.78*t,.672,-.214,.062,.61,.082,0x474e49)
  }
  box(0,.444,0,2.117,.106,.54,0xdbcdb2)
  box(0,.81,-.219,2.101,.327,.103,0xd4c9b3)
  plane(0,.82,-.166,2.09,.301,0xeddfc9,'plaster',1.8)
 }
 for(const [x,z,r] of gardenPosts)solid(x,z,r)
 // El otro extremo va al poste de la esquina de la tapia del colegio.
 const [x,z]=schoolPole,corner=frame(x,meshHeight(x,z),z,-.738,.6748)
 corner.rod(0,-.12,0,0,6.68,0,.104,0x76513b,9,.064)
 for(const y of [6.25,6.42])corner.rod(0,y,0,0,y+.061,0,.092,0x403733)
 overhead(...point(...pole),x,z,6.31,2)
}

export function jardinIglesia(lamp){
 chunk(...point(11,-23),4)
 surfaces()
 const outline=yard.slice(),holes=[]
 for(const bed of beds){
  holes.push(outline.length)
  outline.push(...bed)
  groundCover(bed,[],true)
 }
 groundCover(outline,holes,false)
 sidewalk()
 const random=prng(2931)
 lod(0)
 for(const bed of beds)limestone(bed,random)
 planting(random)
 furniture(lamp)
}

import earcut from 'earcut'
import {addTex,blob,face,frame,materials,lod,tint} from './geometry.js'
import {meshHeight,prng} from './world.js'
import {fountain,palms,patioOutline} from './shared/casaRoja.js'
import {patioPalms} from './patioPalms.js'

const {cos,sin,PI}=Math,turn=2*PI
const limestone=0xe6d5b5,sand=0xc6aa83,blue=0x266d85

// Césped peinado en bandas paralelas al muro. Las sombras de contacto
// quedan en la propia textura incluso con las sombras dinámicas apagadas.
function turf(){
 const uv=([x,z])=>[(x-101)/15,1-(z+842)/16]
 if(!materials.patioGrass)addTex('patioGrass',768,768,(g,w,h)=>{
  const random=prng(3131)
  const pixel=p=>{const [u,v]=uv(p);return [u*w,(1-v)*h]}
  const data=g.createImageData(w,h)
  for(let i=0;i<data.data.length;i+=4){
   const f=.755+.49*random()
   data.data[i]=89*f;data.data[i+1]=149*f;data.data[i+2]=74*f
   data.data[i+3]=255
  }
  g.putImageData(data,0,0)
  g.save()
  g.rotate(-.16)
  for(let i=-1;i<6;i++){
   g.fillStyle='#153d2921'
   g.fillRect(i*166,0,83,h*1.3)
  }
  g.restore()
  for(let i=0;i<32000;i++){
   g.fillStyle=i%2?'#bbdc6460':'#00553350'
   g.fillRect(random()*w,random()*h,.9,1+random()*2)
  }
  g.beginPath()
  for(const p of patioOutline)g.lineTo(...pixel(p))
  g.closePath()
  for(let d=1;d<=8;d++){
   g.lineWidth=d*10;g.strokeStyle='#08291c10';g.stroke()
  }
  for(const p of [...palms,fountain]){
   const [u,v]=pixel(p),r=p===fountain?76:65
   const shadow=g.createRadialGradient(u,v,18,u,v,r)
   shadow.addColorStop(0,'#072e1ac7');shadow.addColorStop(1,'#072e1a00')
   g.fillStyle=shadow;g.fillRect(u-r,v-r,2*r,2*r)
  }
 })
 // Respetar el desnivel del terreno sin extender el verde a la calle.
 const mid=([a,b],[x,z])=>[(a+x)/2,(b+z)/2]
 function triangle(a,b,c,depth){
  if(!depth){
   const pts=[a,c,b]
   return face(pts.map(([x,z])=>[x,meshHeight(x,z)+.014,z]),0xffffff,'patioGrass',pts.flatMap(uv))
  }
  const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a)
  triangle(a,ab,ca,depth-1);triangle(ab,b,bc,depth-1)
  triangle(ca,bc,c,depth-1);triangle(ab,bc,ca,depth-1)
 }
 const ids=earcut(patioOutline.flat())
 for(let i=0;i<ids.length;i+=3)triangle(...ids.slice(i,i+3).map(j=>patioOutline[j]),3)
}

// Perfiles de revolución. Los radios siguen la silueta desde el pie
// hasta el interior para dejar la pila abierta por arriba.
function rings(pt,profile,n=24){
 const at=(i,[r,y])=>pt(r*cos(i*turn/n),y,r*sin(i*turn/n))
 for(let i=0;i<n;i++)for(let j=1;j<profile.length;j++){
  const a=profile[j-1],b=profile[j],c=b[2]
  face([at(i,a),at(i,b),at(i+1,b),at(i+1,a)],tint(c,1-.085*(i%2)))
 }
}

function water(){
 if(materials.patioWater)return
 addTex('patioWater',128,128,(g,w,h)=>{
  const rand=prng(712)
  g.fillStyle='#75c9d6';g.fillRect(0,0,w,h)
  for(let j=0;j<320;j++){
   g.fillStyle=j%3?'#efffff59':'#00558145'
   const x=rand()*w,y=rand()*h
   for(const a of [x,x-w])g.fillRect(a,y,5+rand()*22,1+rand()*3)
  }
 })
 // El material de los caños solo se actualiza al dibujar el patio.
 const m=materials.patioWater
 m.onBeforeRender=()=>{m.map.offset.y=-(performance.now()*.00054%1)}
}

function gardenFountain(){
 const [x,z,r,h]=fountain
 const {pt,rod}=frame(x,meshHeight(x,z),z)
 water()
 rings(pt,[[r,-.105],[r,.115,sand],[.79,.154,limestone],[.79,.21,sand],
  [.79,.285,blue],[.81,.305,limestone],[r,.33,sand],[r,.392,limestone],
  [.84,.42,0xffefd7],[.70,.42,limestone],[.67,.38,sand],[.67,.17,blue]],32)
 rings(pt,[[.27,.23],[.25,.44,limestone],[.17,.48,sand],[.13,.53,limestone],
  [.10,.65,sand],[.15,.74,limestone],[.33,.79,sand],[.40,.89,limestone],
  [.40,.92,blue],[.425,.94,sand],[.425,.986,limestone],[.34,.986,0xf5ebca],[.31,.84,blue]])
 rod(0,.84,0,0,1.08,0,.112,sand,12,.06)
 rod(0,1.079,0,0,1.125,0,.095,limestone,12)
 for(const [radius,y] of [[.675,.358],[.34,.949]]){
  const edge=a=>pt(radius*cos(a),y,radius*sin(a))
  for(let i=0;i<32;i++){
   const a=turn*i/32,b=turn*(i+1)/32
   face([pt(0,y,0),edge(b),edge(a)],0x99f4ed,'patioWater',[0,0,cos(b),sin(b),cos(a),sin(a)])
  }
 }
 // Un surtidor central y seis caños parabólicos. Las vetas del agua
 // recorren los chorros y se abren al caer en la pila de abajo.
 function jet(a,center){
  function point(j,t){
   const d=center?.019+.12*t:.38+.211*t
   const y=center?1.12+(h-1.12)*4*t*(1-t)-.18*t*t:1+.16*t-.81*t*t
   const width=center?.014:.022-.009*t
   return pt(d*cos(a)+width*cos(j*turn/5),y,d*sin(a)+width*sin(j*turn/5))
  }
  for(let i=0;i<8;i++)for(let j=0;j<5;j++){
   const u=i/8,v=(i+1)/8
   face([point(j,u),point(j+1,u),point(j+1,v),point(j,v)],0xeaffff,'patioWater',
    [j/5,u,(j+1)/5,u,(j+1)/5,v,j/5,v])
  }
 }
 for(let i=0;i<6;i++){
  const a=i*turn/6
  jet(a,false)
  if(i%2===0)jet(a,true)
  const [u,y,v]=pt(.59*cos(a),.362,.59*sin(a))
  blob(u,y,v,.048,.022,.048,0xc0f4e9)
 }
}

// Alcorques de caliza con canto rodado, hojas de agave y flores.
function palmBed([x,z,,rotation],rand){
 const y=meshHeight(x,z)
 const {pt}=frame(x,y,z)
 rings(pt,[[.65,-.07],[.65,.112,sand],[.62,.147,limestone],[.535,.147,0xffe6c6],[.51,.105,sand],[.01,.105,0x875333]],20)
 lod(1)
 for(let j=0;j<35;j++){
  const a=j*2.4,r=.24+rand()*.237,w=.034+rand()*.05
  blob(...pt(r*cos(a),.121,r*sin(a)),w,w*.46,w*.83,tint(limestone,.48+rand()*.53))
 }
 for(let k=0;k<6;k++){
  const a=k*turn/6+rotation,u=.4*cos(a),v=.4*sin(a)
  for(let j=0;j<9;j++){
   const b=j*2.4+a,d=.08+rand()*.17,H=.47-d,h=H*.82
   const leaf=(w,t,y)=>pt(u+t*d*cos(b)-w*sin(b),.12+y,v+t*d*sin(b)+w*cos(b))
   const root=leaf(0,0,0),tip=leaf(0,1,H),mid=leaf(0,.42,h)
   for(const s of [-1,1]){
    const edge=leaf(s*.044,.4,h*.72)
    face([root,edge,mid],s===1?0x427e45:0x225d43)
    face([mid,edge,tip],s===1?0x9ab94b:0x6a9c46)
   }
  }
  const petals=[0xee457d,0xffb936,0xfa6b52][k%3]
  for(let i=0;i<4;i++)blob(...pt(u+.053*cos(i*1.57),.418+.043*rand(),v+.053*sin(i*1.57)),.061,.05,.058,petals)
 }
 lod(0)
}

function steppingStones(){
 // Losas enrasadas desde el umbral hacia el jardín.
 for(let i=0;i<6;i++){
  const x=108.43+.14*i+.07*sin(i*.88),z=-828.67-i*.77
  const p=(u,v,h)=>{
   const a=x+.98*u+.2*v,b=z-.2*u+.98*v
   return [a,meshHeight(a,b)+h,b]
  }
  const outline=[[-.46,-.26],[-.42,-.295],[.42,-.295],[.46,-.26],[.46,.26],[.42,.295],[-.42,.295],[-.46,.26]]
  for(let k=0;k<8;k++){
   const a=outline[k],b=outline[(k+1)%8]
   face([p(...a,.009),p(...a,.05),p(...b,.05),p(...b,.009)],sand)
   face([p(0,0,.05),p(...b,.05),p(...a,.05)],limestone,'plaster',[0,0,...b,...a])
  }
 }
}

// Geranios colgados del paño encalado bajo el toldo del 31.
function wallFlowers(random){
 const {pt,box,rod}=frame(110.55,40,-828.54,-.974,.226)
 lod(1)
 for(const [u,h] of [[-1.98,1.52],[-.99,2.04],[0,1.52]]){
  const pot=(x,y,z)=>pt(u+x,h+y,.22+z)
  rings(pot,[[.104,0],[.15,.202,0x19547e],[.165,.202,limestone],[.165,.245,blue],[.025,.245,0x43332a]],12)
  for(let i=0;i<9;i++){
   const a=turn*i/9,x=.164*cos(a),z=.12*sin(a)
   blob(...pot(x,.252+random()*.08,z),.132,.091,.115,tint(0x397633,.62+random()))
   const base=.355+random()*.095
   blob(...pot(x,base,z+.015),.084,.078,.073,i%3?0xcb1043:0xff5469)
   blob(...pot(x-.024,base+.029,z+.059),.044,.039,.037,0xff7890)
  }
  for(const s of [-1,1])for(let i=0;i<5;i++){
   blob(...pot(s*(.19+.04*sin(i)),.22-i*.066,.097+i*.016),.058,.064,.035,tint(0x489538,1-.09*i))
  }
 }
 // Farol junto a la puerta.
 const iron=0x342c28
 box(1.13,2.16,.11,.105,.31,.135,iron)
 box(1.13,2.28,.25,.034,.033,.29,iron)
 rod(1.13,2.29,.35,1.13,2.12,.35,.019,iron)
 rod(1.13,2.11,.35,1.13,2.21,.35,.168,iron,6,.02)
 rod(1.13,1.86,.35,1.13,2.11,.35,.082,0xffcd6e,6,.135)
 rod(1.13,1.78,.35,1.13,1.867,.35,.023,iron,6,.103)
 lod(0)
}

export function patioGarden(){
 turf()
 steppingStones()
 gardenFountain()
 const rand=prng(317)
 for(const p of palms)palmBed(p,rand)
 wallFlowers(rand)
 patioPalms()
 lod(0)
}

import * as T from 'three'
import {canvas,grain,texture} from './geometry.js'
import {barLocal,barYaw} from './shared/barNuevo.js'
import {barMenu,seats} from './shared/barMenu.js'

const {PI,sin,cos,sqrt,sign,abs}=Math
const cream=0xfffaeb,blue=0x284873,steel=0xc4c8c8,basil=0x49722b,red=0xc72d17

// Medidas de la vajilla y las raciones en milímetros. El eje +Z apunta
// al comensal, también en las dos plazas laterales.
export function createServings(room,interiorKit){
 const models=new Map(),placed=[]
 let shadow,crumb
 function build(id){
  const dish=new T.Group(),kit=interiorKit(dish)
  dish.name=barMenu[id].name
  dish.scale.setScalar(.001)
  shadow??=kit.print(64,64,g=>{
   const grad=g.createRadialGradient(32,32,1,32,32,32)
   grad.addColorStop(0,'#1c0c07dc');grad.addColorStop(.63,'#1c0c079e');grad.addColorStop(1,'#1c0c0700')
   g.fillStyle=grad;g.fillRect(0,0,64,64)
  },true)
  const w=barMenu[id].drink?185:346
  kit.frame().panel(0,.7,0,w,w,shadow,-PI/2)
  if(barMenu[id].drink)drink(dish,kit,id)
  else{
   crumb??=new T.MeshPhongMaterial({vertexColors:true,shininess:12,specular:0x160d06,
    map:texture(canvas(128,128,(g,w,h)=>grain(g,w,h,64,244)))})
   lunch(dish,kit,id,crumb)
  }
  kit.finish()
  return dish
 }
 // Fabricar solo lo pedido. Al compartir ración, los modelos reutilizan
 // geometrías y texturas pero cada silla conserva su propio pedido.
 return orders=>{
  for(let i=0;i<seats.length;i++){
   const id=orders?.[i]??null
   if((placed[i]?.id??null)===id)continue
   placed[i]?.dish.removeFromParent()
   placed[i]=null
   if(!Object.hasOwn(barMenu,id))continue
   if(!models.has(id))models.set(id,build(id))
   const dish=models.get(id).clone(),a=seats[i].yaw-barYaw,{x,z}=barLocal(seats[i])
   dish.rotation.y=a
   dish.position.set(x-.48*sin(a),.76,z-.48*cos(a))
   room.add(dish)
   placed[i]={id,dish}
  }
 }
}

function porcelain(f,r){
 // Pie, loza esmaltada y doble hilo azul en el borde.
 const disk=(y,h,a,b,c)=>f.cyl(0,y,0,r*a,h,c,r*b,null,44)
 disk(3,5,.53,.58,0xbdb6a0)
 disk(10,11,.59,1,cream)
 disk(16,2,1,1,blue)
 disk(17,2,.979,.979,cream)
 disk(18,1,.92,.92,blue)
 disk(18.6,1,.91,.91,cream)
}

function cutlery({box,ball,rod}){
 box(0,2.1,0,57,3,200,0xe6d9bf)
 box(1,4,0,54,1.3,198,cream)
 for(const d of [-22,22])box(d,4.8,0,1.7,.3,190,0xa03b34)
 box(0,7,41,12,4,85,steel)
 ball(0,7,82,6,2,7,steel)
 rod(0,7,0,0,9,-38,3.8,steel)
 box(0,9,-39,23,3,12,steel)
 for(const x of [-9,-3,3,9])rod(x,9,-43,x,12,-82,1.8,steel)
}

function drink(dish,{frame,glass,rand,print},id){
 const f=frame(),{cyl,rod,ball,box,panel}=f
 if(id==='coffee'){
  porcelain(f,78)
  cyl(0,42,0,26,46,cream,44)
  cyl(0,66,0,44,3,blue)
  cyl(0,70,0,44,6,cream)
  cyl(0,73,0,40,1,0xc17d3d)
  cyl(0,74,0,36,1,0x522714)
  for(let i=0;i<14;i++){
   const a=rand()*6.28,r=33-rand()*6
   cyl(r*cos(a),74.4,r*sin(a),rand()*3,1,0xc48b53,2,null,7)
  }
  for(let i=0;i<10;i++){
   const a=-1.85+i*.35
   rod(40+18*cos(a),49+14*sin(a),0,40+18*cos(a+.35),49+14*sin(a+.35),0,4.6,cream)
  }
  box(-51,22,3,19,5,69,0xb22416,.02)
  box(-51,25,3,18,1,47,cream,.02)
  ball(-26,23,52,15,3,9,steel)
  rod(-14,23,52,75,28,52,3.4,steel)
  return
 }
 const coaster=print(192,192,(g,w,h)=>{
  g.fillStyle='#efe4c1';g.fillRect(0,0,w,h)
  g.strokeStyle='#981c17';g.lineWidth=5;g.strokeRect(6,6,w-12,h-12)
  g.beginPath();g.arc(w/2,h/2,68,0,PI*2);g.stroke()
  g.fillStyle='#981c17';g.textAlign='center'
  g.font='bold 17px Georgia';g.fillText('BAR NUEVO',96,176);g.fillText('ROBLEDO',96,26)
 })
 panel(0,2,0,131,131,coaster,-PI/2)
 // El cristal se modela abierto para que se vea el vino desde arriba.
 glass.vertexColors=false
 glass.color.setHex(0xc6e5ec)
 glass.opacity=.09
 const profile=id==='beer'?[[31,8],[32,13],[43,157],[42,158],[40,158]]:
  [[0,3],[41,3],[41,6],[24,8],[7,10],[4,15],[3,80],[6,85],[28,96],
   [40,111],[47,128],[49,146],[46,176],[40,197],[38,197]]
 const lathe=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),32)
 dish.add(new T.Mesh(lathe,glass))
 if(id==='beer'){
  cyl(0,8,0,32,11,0xc1b39b)
  cyl(0,72,0,29,116,0xd57a06,38,null,28)
  cyl(0,135,0,38,12,0xffcb56,40,null,28)
  cyl(0,147,0,40,16,cream,41,null,28)
  for(let j=0;j<9;j++){
   const r=sqrt(rand())*33,a=j*2.4
   ball(r*sin(a),154,r*cos(a),7,1+rand()*3,7,cream)
  }
  rod(13,20,28,18,143,37,1.6,cream)
  return
 }
 rod(0,10,0,0,86,0,2.1,steel)
 cyl(0,104,0,10,26,0x661532,38,null,28)
 cyl(0,128,0,38,23,0x8c142d,44,null,28)
 cyl(0,140,0,44,1,0x4a1123,44,null,28)
 rod(-22,115,34,-26,148,42,1.5,cream)
 rod(-26,148,42,-23,186,35,1.5,cream)
}

// Superelipsoides para las piezas de comida. Las caras se redondean más
// en una croqueta que en un dado de patata. Una sola malla por plato.
function kitchen(dish,material,rand){
 const vertices=[],colors=[],uv=[],indices=[],pigment=new T.Color()
 const signed=(x,e)=>sign(x)*abs(x)**e
 function vertex(x,y,z,color,light){
  vertices.push(x,y,z)
  pigment.set(color).multiplyScalar(light)
  colors.push(pigment.r,pigment.g,pigment.b)
  uv.push((x+y*.52)/132,(z-y*.37)/132)
 }
 function piece(x,y,z,w,h,d,col,turn=0,power=.58,rough=.1){
  const first=vertices.length/3,size=Math.max(w,d)
  const n=size<12?7:size<30?10:14,m=size<12?4:size<30?6:8,s=sin(turn),c=cos(turn)
  for(let j=0;j<=m;j++){
   const a=PI*(j/m-.5),r=signed(cos(a),power),v=signed(sin(a),power)
   for(let i=0;i<n;i++){
    const b=2*PI*i/n,k=(rand()-.5)*rough
    const u=w*r*signed(cos(b),power)*(1+k),t=d*r*signed(sin(b),power)*(1+k)
    vertex(x+u*c+t*s,Math.max(18,y+h*(v+k)),z+t*c-u*s,col,.87+.23*v+rough*(rand()-.5)*2)
    if(j===m)continue
    const p=first+j*n+i,q=first+j*n+(i+1)%n
    indices.push(p,p+n,q,q,p+n,q+n)
   }
  }
 }
 // Una porción cortada conserva la corteza únicamente en el arco.
 function wedge(x,z,base,height,a,arc,r,top,side,rind){
  const end=base+height
  for(let i=0;i<16;i++){
   const p=a+arc*(i/16-.5),q=p+arc/16,k=vertices.length/3
   const u=x+r*sin(p),v=z+r*cos(p),U=x+r*sin(q),V=z+r*cos(q)
   vertex(x,end,z,top,1)
   vertex(u,end,v,top,.69+rand()*.45)
   vertex(U,end,V,top,.69+rand()*.45)
   indices.push(k,k+1,k+2)
   wall(u,v,U,V,rind)
   if(i===0)wall(x,z,u,v,side)
   if(i===15)wall(U,V,x,z,side)
  }
  function wall(u,v,U,V,c){
   const i=vertices.length/3
   vertex(u,base,v,c,.6);vertex(U,base,V,c,.6)
   vertex(U,end,V,c,1);vertex(u,end,v,c,1)
   indices.push(i,i+1,i+2,i,i+2,i+3)
  }
 }
 function finish(){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  dish.add(new T.Mesh(geo,material))
 }
 return {piece,wedge,finish}
}

function lunch(dish,{frame,rand},id,material){
 const f=frame(),{rod,box}=f
 porcelain(f,149)
 cutlery(frame(189,0,.03))
 const {piece,wedge,finish}=kitchen(dish,material,rand)
 function olive(x,z,y=27){
  piece(x,y,z,10,8,13,0x89922c,.23,1)
  piece(x,y+5,z+8,4,3,4,red)
 }
 function parsley(x,y,z){
  for(let i=0;i<4;i++){
   const a=i*1.57+rand()*.46
   piece(x+6*cos(a),y+i*.5,z+6*sin(a),8,2,4,i%2?basil:0x72a63c,-a)
  }
 }
 function lemon(){
  wedge(67,-57,20,16,2.38,1.83,50,0xffdb44,0xfff0a2,0xe6b527)
  for(let i=-2;i<=2;i++){
   const a=2.38+i*.36
   rod(67,36,-57,67+48*sin(a),36,-57+48*cos(a),1.2,0xfff5ac)
  }
 }
 if(id==='ensaladilla'){
  piece(0,30,0,96,59,94,0xfeedbd,0,.92,.13)
  for(let i=0;i<58;i++){
   const r=rand(),a=i*2.4,h=30+sqrt(1-r*r)*57
   const pea=i%3===0,s=pea?6:9
   piece(r*91*cos(a),h,r*91*sin(a),s,s,s,pea?0x78972d:i%4?0xffefb5:0xed7128,a,pea?1:.45)
  }
  for(const x of [-23,23]){
   for(let j=-3;j<=3;j++)piece(x+j*4,89-j*j*3,j*15,7,3,12,red,.26)
  }
  piece(0,89,0,18,8,23,cream,0,1)
  piece(0,95,0,11,5,12,0xffce2f,0,1)
  parsley(21,97,5)
  for(let i=0;i<3;i++)piece(-36+i*35,29,100-4*i,28,8,8,0xe5a34d,.22*i,.79)
 }else if(id==='queso'){
  for(let i=0;i<7;i++){
   const a=2*PI*i/7
   wedge(26*sin(a),26*cos(a),19,15,a,PI/4,95,0xffe6a3,0xe4c388,0x7f5227)
  }
  olive(12,7);olive(-12,10);olive(0,-14);olive(-2,1,39)
  parsley(6,47,-8)
 }else if(id==='tortilla'){
  wedge(-47,82,19,55,2.85,1.42,167,0xe59731,0xffdb76,0xb7681c)
  for(let i=0;i<30;i++){
   const a=2.85+(rand()-.5)*1.2,r=23+130*sqrt(rand())
   piece(-47+r*sin(a),74,82+r*cos(a),7+rand()*9,2,6,i%2?0xb96c20:0xffc754,-a)
  }
  for(const a of [2.14,3.56])for(let i=0;i<18;i++){
   const r=18+rand()*136
   piece(-47+r*sin(a),30+rand()*32,82+r*cos(a),2,7,11,0xf5c969,a)
  }
  parsley(-12,78,-22)
  for(let i=0;i<3;i++)piece(38+i*16,31,76-i*22,29,12,14,red,-.34)
 }else if(id==='croquetas'){
  for(let i=0;i<5;i++){
   const a=i*PI*.4
   piece(72*sin(a),44,72*cos(a),41,26,25,i%2?0xd7751c:0xe89328,a,.72,.23)
  }
  piece(0,32,0,34,14,32,cream)
  parsley(0,46,0)
 }else if(id==='salmon'){
  // Dos lomos de salmón con sus vetas claras y los filetes de arenque.
  for(const z of [-18,34]){
   piece(-9,33,z,84,15,24,0xfb7342,.19,.52)
   for(let i=-4;i<=4;i++){
    const x=-10+i*15,v=z-i*3
    rod(x-5,47,v-18,x+5,49,v,1.6,0xffc69d)
    rod(x+5,49,v,x+1,47,v+18,1.6,0xffc69d)
   }
  }
  for(const s of [-1,1]){
   const a=s*.18
   piece(-16,29,s*79,65,11,16,0xc3b7a3,a)
   piece(-16,39,s*79,62,3,11,0x687d83,a)
   piece(-16,42,s*79,49,1,3,0xd7e2e3,a)
  }
  lemon();parsley(2,51,-19)
 }else if(id==='forro'){
  for(let i=0;i<13;i++){
   const a=i*2.4,r=26*sqrt(i),x=r*cos(a),z=r*sin(a)
   if(x>48&&z<-31)continue
   piece(x,32,z,28,14,19,0xeaac69,a,.44)
   piece(x,48,z,29,7,19,i%2?0xb05420:0xd17428,a,.46,.24)
   const strip=frame(x,z,a)
   for(let j=-1;j<=1;j++)strip.box(j*12,55,0,3,2,29,0x653419,.23)
  }
  lemon();parsley(-3,58,4)
 }else{
  const stew=id==='magra'
  if(stew)piece(0,25,0,119,10,117,0xc73813,0,1)
  for(let i=0;i<19;i++){
   const a=i*2.4,r=22*sqrt(i),x=r*sin(a),z=r*cos(a),h=36+rand()*(stew?10:2)
   piece(x,h,z,23,18,22,stew?(i%2?0xb84d21:0x99381b):0xf8b845,a,.43,.21)
   if(stew||i%3!==0)piece(x,h+16,z,18,6,22,stew?0xb33813:0xd43b15,a,.76,.19)
   if(!stew&&i%2)piece(x-4,h+21,z+6,10,5,16,cream,a,1)
   if(stew&&i%3===0)box(x+8,h+22,z,9,5,25,basil,a)
  }
  parsley(-11,stew?64:59,7)
 }
 finish()
}

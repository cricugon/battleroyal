import * as T from 'three'
import {meshHeight} from './world.js'
import {machineParts} from './machineParts.js'

const {sin,cos}=Math
const black=0x141d2a,red=0xe13930,white=0xf5f2e5,yellow=0xffc833

// El eje, el peralte y las dos caras interiores de las protecciones son
// los mismos que usa la simulación. +u queda a la derecha del piloto.
function on(p,u,v=0){
 const c=cos(p.yaw),s=sin(p.yaw)
 return [p.x+c*u-s*v,p.z-s*u-c*v]
}
function banner(root,p,trial){
 const image=document.createElement('canvas')
 image.width=1024;image.height=148
 const ctx=image.getContext('2d')
 ctx.fillStyle=trial?'#073972':'#101d2c'
 ctx.fillRect(0,0,1024,148)
 ctx.fillStyle=trial?'#7fcaff':'#ffc530'
 ctx.fillRect(0,136,1024,12)
 for(let row=0;row<4;row++)for(let col=0;col<4;col++){
  ctx.fillStyle=(row+col)%2?'#f7f5ec':'#0a111c'
  for(const x of [0,888])ctx.fillRect(x+34*col,row*34,34,34)
 }
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='italic 900 78px "Barlow Condensed",Arial,sans-serif'
 ctx.fillStyle='#fffcf2'
 ctx.fillText(trial?'GG  •  PRUEBAS':'ROBLEDO  ROYALE',512,70,692)
 const map=new T.CanvasTexture(image)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 const span=p.half*2,h=span*148/1024
 const flag=new T.Mesh(new T.PlaneGeometry(span,h),new T.MeshBasicMaterial({map}))
 flag.position.set(p.x,p.y+3.01+h*.5,p.z)
 flag.rotation.y=p.yaw
 root.add(flag)
}

export function createKartTrack(track){
 const {points,length}=track,root=new T.Group(),trial=track.id==='trial'
 const level=trial?()=>-.01:meshHeight
 const body=machineParts(),color=new T.Color(),vertices=[],colors=[]
 const add=(a,b,c,d,col,shade=1)=>{
  color.set(col).multiplyScalar(shade)
  for(const v of [a,b,c,a,c,d]){
   vertices.push(...v)
   colors.push(color.r,color.g,color.b)
  }
 }
 const paint=(p,x,z)=>{
  const [u,v]=on(p,x,z)
  return [u,level(u,v)+.026,v]
 }
 const stripe=(p,x,z,w,d,col)=>add(paint(p,x,z),paint(p,x+w,z),paint(p,x+w,z+d),paint(p,x,z+d),col)
 // Polietileno rojo y blanco con pie ensanchado. En la explanada se usa
 // un piano bajo con conos. Un solo lote de vértices para todo el perímetro.
 for(const side of [-1,1]){
  const sections=points.map(p=>{
   const [x,z]=on(p,side*p.half)
   const h=level(x,z)
   // En los pasos estrechos, reducir el grosor junto a las rejas sin
   // mover la cara interior que delimita el carril.
   const thickness=Math.min(1,Math.max(.4,p.half-1))
   const pt=(u,y)=>{
    const [X,Z]=on(p,side*(p.half+u*thickness))
    return [X,h+y,Z]
   }
   return trial?[pt(0,-.055),pt(0,.026),pt(.22,.047),pt(.22,-.055)]:
    [pt(0,-.2),pt(0,.12),pt(.115,.28),pt(.115,.52),pt(.29,.52),pt(.32,-.2)]
  })
  const blocks=Math.round(length/1.82/2)*2
  for(const [i,p] of points.entries()){
   const a=sections[i],b=sections[(i+1)%sections.length]
   const col=Math.floor(p.s*blocks/length)%2?red:white
   for(let j=1;j<a.length;j++)add(a[j-1],b[j-1],b[j],a[j],col,j===1?.59:1)
  }
 }
 function pole(p,u,height){
  const [x,z]=on(p,u)
  body.box(black,x,p.y+height*.5-.18,z,.14,height+.36,.14)
  body.box(yellow,x,p.y+.81,z,.145,.16,.145)
 }
 function box(p,col,u,v,y,w,h,d){
  const [x,z]=on(p,u,v)
  body.part(new T.BoxGeometry(w,h,d).rotateY(p.yaw),col,x,p.y+y,z)
 }
 // Flechas dobles sobre el firme. Cada vértice se apoya en la malla de
 // la calle para que el dibujo acompañe las subidas y las bajadas.
 function arrow(p){
  for(const side of [-1,1])for(const v of [0,.82]){
   add(paint(p,0,v),paint(p,side*.56,v-.48),paint(p,side*.56,v-.25),paint(p,0,v+.23),yellow)
  }
 }
 // Acercar las flechas entre el cruce de Huertas y la salida de Zapateros.
 for(let s=5;s<length-4;s+=trial?12:s>=347&&s<537?9.5:19)arrow(points.find(p=>p.s>=s))
 // Paneles de dirección en el exterior de las curvas. La cara se gira
 // hacia el kart que llega, antes del vértice.
 const turns=trial?[[31,-1],[54,-1],[71,-1],[89,1],[109,-1],[120,-1],[145,-1]]:
  [[49,1],[69,-1],[172,-1],[198,1],[229,-1],[276,-1],[309,-1],
   [364,1],[412,-1],[441,1],[454,-1],[463,-1],[533,1],[length-47.5,1],[length-7.5,-1]]
 for(const [s,side] of turns){
  const p=points.find(p=>p.s>=s)
  const [x,z]=on(p,-side*(p.half+.14))
  const y=level(x,z)
  const q={x,y,z,yaw:p.yaw+side*.69}
  body.box(black,x,y+.55,z,.075,1.05,.075)
  box(q,black,0,0,1.01,1.24,.61,.09)
  for(const u of [-.36,0,.36])for(const d of [-1,1]){
   const g=new T.BoxGeometry(.128,.332,.014)
   g.rotateZ(d*side*.62).rotateY(q.yaw)
   const [X,Z]=on(q,u,-.054)
   body.part(g,yellow,X,y+1.01+d*.116,Z)
  }
 }
 if(trial){
  for(let s=2.65;s<length-2;s+=3.8){
   const p=points.find(p=>p.s>=s)
   for(const side of [-1,1]){
    const [x,z]=on(p,side*(p.half+.115))
    body.box(black,x,.054,z,.41,.068,.41)
    body.part(new T.CylinderGeometry(.036,.16,.526,10),0xff5d14,x,.349,z)
    body.part(new T.CylinderGeometry(.08,.106,.11,10),white,x,.392,z)
   }
  }
 }
 const start=points[0],w=start.half*2
 const squares=Math.round(w/.32),unit=w/squares
 for(let i=0;i<squares;i++)for(let j=-1;j<1;j++){
  stripe(start,i*unit-start.half,j*unit,unit,unit,(i+j)%2?white:black)
 }
 // Pórtico con franjas de meta y tres luces verdes sobre la trazada.
 const h=3.01+w*148/1024
 for(const side of [-1,1])pole(start,side*(start.half+.08),h)
 box(start,black,0,.071,3.01+(h-3.01)*.5,w+.18,h-2.95,.13)
 box(start,black,0,0,2.88,.84,.27,.12)
 for(const x of [-.265,0,.265]){
  const [u,v]=on(start,x,-.06)
  body.part(new T.SphereGeometry(.084,10,7),0x51ff81,u,start.y+2.88,v)
 }
 banner(root,start,trial)
 const details=new T.Mesh(body.join(),new T.MeshLambertMaterial({vertexColors:true}))
 details.castShadow=details.receiveShadow=true
 root.add(details)
 const barrier=new T.BufferGeometry()
 barrier.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 barrier.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 barrier.computeVertexNormals()
 const fence=new T.Mesh(barrier,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 fence.receiveShadow=true
 root.add(fence)
 return root
}

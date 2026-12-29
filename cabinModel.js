import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {CABIN} from './shared/cabin.js'

// Ocho tablas de pino con sus juntas, vetas y nudos. Repetir la misma
// textura en suelos y paredes evita modelar cada listón de cada cabaña.
function pine(){
 const width=512,height=256,data=new Uint8Array(width*height*4)
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y>>5,v=y%32,t=(x/width+i*.37)*2*Math.PI
  const dx=(x+151*i+Math.floor(85*Math.sin(i*2)))%width-256,dy=v-14-4*Math.sin(i)
  const r=Math.hypot(dx*.56,dy)
  const grain=v+.8*Math.sin(t*2)+1.16*Math.sin(t)+dy*4/(r+1)
  const wave=Math.sin(grain*1.34+.42*Math.cos(t*3))
  const value=.82+.07*Math.cos(i*13.9)+.052*wave+.038*Math.cos(grain*4.74+t*4)
  const shade=r<3?.46:v===0?.34:v===1?.71:v===31?1:value
  const j=(y*width+x)*4
  data[j]=data[j+1]=data[j+2]=255*shade
  data[j+3]=255
 }
 const map=new T.DataTexture(data,width,height)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.needsUpdate=true
 return map
}

let finish
export function cabinMaterial(){
 return finish??=new T.MeshStandardMaterial({map:pine(),vertexColors:true,roughness:.89})
}

const timber=0xc98950,beam=0x663822,oak=0x9b5931,edge=0xd99851
const zinc=0x355951,rib=0x658778,iron=0x25312e,paint=0x326158,cream=0xffe6af
const stone=0x908476,brass=0xe6a953
const {PI,sin,cos,atan}=Math

// Origen en el centro de la planta. Las paredes y las jambas coinciden
// con los límites de movimiento compartidos entre la sala y el navegador.
export function cabinGeometry(){
 const {halfX:X,halfZ:Z,wall,door,doorHeight,top,rise,frontWindow,posts,postZ}=CABIN
 const parts=[],tint=new T.Color()
 const peak=top+rise,pitch=atan(rise/X)
 function part(g,color,x,y,z,ry=0,rz=0,rx=0,boards){
  const {position,uv}=g.attributes,colors=new Float32Array(3*position.count)
  tint.set(color)
  for(let i=0;i<position.count;i++){
   const u=position.getX(i),v=position.getY(i),w=position.getZ(i)
   if(boards==='wall')uv.setXY(i,(u+x)/3.8,(v+y)/1.84)
   else if(boards==='deck')uv.setXY(i,w/3.8,(u+x)/1.84)
   else if(boards==='door')uv.setXY(i,v/3.8,u/1.49)
   else uv.setXY(i,.5,31.5/256)
   tint.toArray(colors,3*i)
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  if(rx)g.rotateX(rx)
  if(rz)g.rotateZ(rz)
  g.translate(x,y,z)
  if(ry)g.rotateY(ry)
  parts.push(g)
 }
 const box=(x,y,z,w,h,d,color,rz=0,rx=0,boards)=>part(new T.BoxGeometry(w,h,d),color,x,y,z,0,rz,rx,boards)
 const disk=(x,y,z,r,d,color)=>part(new T.CylinderGeometry(r,r,d,20),color,x,y,z,0,0,PI/2)
 function facade(angle,half,depth,front){
  const board=(x,y,z,w,h,d,color,rz=0,boards)=>part(new T.BoxGeometry(w,h,d),color,x,y,depth+z,angle,rz,0,boards)
  const {windowWidth:width,sill:low,head:high}=CABIN
  const center=front?frontWindow:half*.52,middle=(low+high)/2
  function panel(x,w,bottom,height){
   board(x,bottom+height/2,0,w,height,wall,timber,0,'wall')
  }
  const outer=center+width/2,inner=center-width/2,limit=front?door/2+.03:0
  // El paso y las seis luces de cada ventana están realmente abiertos.
  for(const s of [-1,1]){
   panel(s*(outer+half)/2,half-outer,0,top)
   panel(s*(limit+inner)/2,inner-limit,0,top)
   panel(s*center,width,0,low)
   panel(s*center,width,high,top-high)
   const x=s*center
   for(const a of [-1,1]){
    board(x+a*width/2,middle,0,.118,high-low+.1,.29,beam)
    board(x+a*.26,middle,0,.044,high-low-.01,.095,cream)
    board(x,a<0?low:high,0,width+.26,.127,.31,beam)
    board(x+a*(width/2-.075),middle,0,.056,high-low-.08,.14,cream)
    board(x,a<0?low+.092:high-.092,0,width-.18,.062,.14,cream)
   }
   board(x,middle,0,width-.1,.053,.104,cream)
   board(x,low-.09,.052,width+.3,.1,.414,oak)
   board(x,high+.1,.046,width+.27,.058,.33,edge)
   const length=half-limit,mid=s*(limit+length/2)
   board(mid,.185,0,length,.37,.248,stone)
   board(mid,.395,0,length,.082,.281,beam)
   const n=Math.ceil(length/.74)
   for(let j=0;j<n;j++){
    const stoneX=s*(limit+length*(j+.5)/n)
    board(stoneX,.19,.114,length/n-.022,.32,.073,[0xb19d83,0x89796a,0xa8957a,0xb6a28e][j%4])
   }
  }
  if(front)panel(0,door+.08,doorHeight+.03,top-doorHeight-.03)
  board(0,top-.074,0,half*2,.21,.325,beam)
 }
 // Una planta diáfana sin postes interiores, con porche al mismo nivel.
 box(0,.026,.81,X*2+.24,.052,2*Z+1.85,0xb9804d,0,0,'deck')
 facade(0,X,Z,true)
 facade(PI,X,Z,false)
 for(const s of [-1,1]){
  facade(s*PI/2,Z,X,false)
  for(const d of [-1,1]){
   box(s*X,top/2,d*Z,.304,top,.304,beam)
   box(s*X,.245,d*Z,.38,.49,.38,stone)
  }
 }

 // Hastiales cerrados también por dentro y cerchas bajo la cumbrera.
 const roofLength=5.39/cos(pitch)
 for(const s of [-1,1]){
  const gable=new T.Shape()
  gable.moveTo(-X,0);gable.lineTo(X,0);gable.lineTo(0,rise);gable.closePath()
  for(const d of [-1,1])part(new T.ShapeGeometry(gable),0xb4713d,0,top-.03,(Z+d*.08)*d,s*d<0?PI:0,0,0,'wall')
  const x=s*2.695,y=peak-2.695*rise/X
  box(x,y+.13,0,roofLength,.145,10.05,zinc,-s*pitch)
  box(x,y-.009,0,roofLength,.116,10.028,oak,-s*pitch,0,'deck')
  for(let j=-10;j<=10;j++)box(x,y+.229,j*.48,roofLength,.05,.05,rib,-s*pitch)
  box(s*5.36,peak-5.36*rise/X-.028,0,.14,.245,10.17,beam)
  for(const d of [-1,1]){
   box(x,y+.005,d*5.012,roofLength+.07,.297,.157,beam,-s*pitch)
   box(x,y+.082,d*5.102,roofLength+.09,.052,.044,edge,-s*pitch)
   box(s*1.19,top+.613,d*4.469,2.62,.147,.162,beam,s*.446)
  }
 }
 box(0,peak+.235,0,.287,.157,10.203,rib)
 box(0,peak-.174,0,.216,.269,10.12,beam)
 for(const z of [-Z,-Z/2,0,Z/2,Z]){
  if(Math.abs(z)<Z)box(0,top-.082,z,9.78,.207,.19,beam)
  box(0,top+rise*.46,z,.19,rise,.25,beam)
  for(const s of [-1,1]){
   box(s*2.44,peak-2.44*rise/X-.16,z,5.64,.204,.2,beam,-s*pitch)
   box(s*2.089,top+.6,z,.133,1.36,.157,oak)
   box(s*3.1,top+.438,z,2.177,.138,.151,oak,-s*.452)
  }
 }
 // Respiradero de madera y latón, y remate de chimenea de piedra.
 disk(0,4.236,4.502,.58,.128,beam)
 disk(0,4.236,4.58,.503,.048,edge)
 disk(0,4.236,4.618,.416,.047,iron)
 for(let j=-2;j<=2;j++)box(0,4.236+j*.133,4.65,.752-.047*j*j,.057,.06,paint)
 box(2.7,5.448,-1.9,.749,2.027,.799,stone)
 box(2.7,4.485,-1.9,1.01,.135,1.04,iron,-pitch)
 for(let i=0;i<8;i++){
  box(2.7,4.581+.238*i,-1.9,.774,.214,.821,i%2?0xa69783:0xb6a085)
 }
 for(const y of [6.36,6.515])box(2.7,y,-1.9,y>6.4?.972:.873,.145,.948,0x9d5035)
 box(2.7,6.594,-1.9,.65,.02,.58,iron)

 // Las dos hojas abiertas quedan plegadas a la fachada.
 for(const s of [-1,1]){
  const x=s*(door/2+.63)
  box(s*(door/2+.087),1.33,Z,.174,2.66,.35,beam)
  box(x,1.26,Z+.24,door/2-.022,2.39,.093,paint,0,0,'door')
  for(const y of [.302,2.252]){
   box(x,y,Z+.302,1.073,.139,.058,0x487e6b)
   box(x-s*.171,y,Z+.352,.805,.073,.043,iron)
  }
  box(x,1.272,Z+.295,1.964,.138,.059,0x487e6b,s*1.1)
  box(x+s*.403,1.19,Z+.335,.119,.246,.05,iron)
  disk(x+s*.403,1.19,Z+.41,.064,.109,brass)
 }
 box(0,doorHeight+.1,Z,door+.72,.2,.378,beam)
 box(0,doorHeight+.223,Z,door+.81,.05,.39,edge)
 box(0,2.76,postZ,9.966,.19,.179,beam)
 box(0,2.99,5.24,10.16,.104,1.687,zinc,0,.248)
 box(0,2.791,6.049,10.22,.147,.093,beam)
 for(let i=-9;i<=9;i++)box(i*.544,3.069,5.249,.044,.044,1.654,rib,0,.248)
 for(const x of posts){
  const s=Math.sign(x)
  box(x,1.36,postZ,.172,2.72,.172,beam)
  box(x,.218,postZ,.266,.436,.267,stone)
  box(x,2.524,postZ,.264,.098,.25,oak)
  box(x-s*.29,2.422,postZ,.839,.113,.139,oak,-s*.757)
  box(x,2.887,5.24,.133,.138,1.665,beam,0,.248)
 }
 for(const s of [-1,1]){
  const x=s*1.67
  box(x,2.548,postZ,.063,.355,.063,iron)
  box(x,2.312,postZ,.196,.253,.196,0xffd06a)
  for(const y of [2.171,2.459])box(x,y,postZ,.252,.058,.252,iron)
  for(const d of [-1,1])box(x+d*.08,2.314,postZ+.103,.024,.266,.028,iron)
  // Jardineras de barro con sus dos soportes y geranios.
  const windowX=s*frontWindow,z=Z+.34
  box(windowX,.756,z,1.59,.208,.272,0xa4472d)
  box(windowX,.862,z,1.658,.06,.311,0xe68c54)
  for(const d of [-1,1])box(windowX+d*.552,.651,z-.074,.073,.105,.36,iron)
  for(let i=0;i<20;i++){
   const flower=i%3===0,a=2.396*i+s
   const bud=new T.OctahedronGeometry(1)
   bud.setIndex(Array.from({length:bud.attributes.position.count},(_,j)=>j))
   if(flower)bud.scale(.101,.09,.093)
   else bud.scale(.152,.136,.14)
   const color=flower?[0xff5135,0xf62932,0xff8c78][i/3%3]:[0x557c31,0x84a443][i%2]
   part(bud,color,windowX+(i-9.5)*.079,(flower?1.073:.937)+.052*sin(a),z+.069*cos(a),0,a)
  }
 }
 const geometry=mergeGeometries(parts)
 geometry.computeBoundingBox()
 return geometry
}

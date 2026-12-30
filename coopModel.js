import * as T from 'three'
import {piece} from './corderoModel.js'
import {COOP} from './shared/coop.js'
import {HEN_LIMIT} from './shared/henCare.js'

const {PI,sin,cos}=Math
const {halfX:X,back,front,gate,door,top,doorHeight,rise,roofX,roofBack,roofFront}=COOP
const pine=0x9b582d,wood=0xb2723d,beam=0x65402a,honey=0xd4914c,
 trim=0xf2d092,wire=0x484c44,red=0x9e3f2a,green=0x406352,hay=0xd9ab53
const sides=[-1,1]
const feederZ=1.55
const nestX=i=>(i%5-2)*.74

// Una única pieza de madera y malla por corral. También la usamos como
// geometría instanciada para todos los gallineros colocados en una huerta.
function house({part,box,rod,oval}){
 const center=(front+back)*.5,depth=front-back,span=(X-door/2)
 const mid=(roofFront+roofBack)*.5,length=roofFront-roofBack
 const slope=rise/X,pitch=Math.atan(slope),peak=top+rise
 const width=Math.hypot(roofX,roofX*slope)
 function board(c,x,y,z,w,h,d,angle){
  part(new T.BoxGeometry(w,h,d).rotateZ(angle),c,x,y,z)
 }
 box(beam,0,.033,center,2*X,.066,depth)
 box(0xb1884a,0,.075,center,2*X-.07,.023,depth)
 box(0x986937,0,.042,(gate+front)*.5,X*2,.084,gate-front)
 for(let i=0;i<91;i++){
  const x=1.93*sin(881*i),z=2.89*cos(101*i)-.34
  part(new T.BoxGeometry(.012,.006,.083+.03*sin(i)).rotateY(i*35),z<front?hay:0xc49147,x,.089,z)
 }
 // Juntas oscuras entre los tablones y listones de las dos fachadas.
 box(beam,0,top*.5,back,2*X,top,.09)
 for(let i=0;i<12;i++){
  const y=(i+.5)*top/12,c=[wood,pine,0xc17e44,0xb57139][i%4]
  box(c,0,y,back,2*X,top/12-.009,.13)
  for(const s of sides){
   box(c,s*X,y,center,.135,top/12-.009,depth)
   box(c,s*(X-span/2),y,front,span,top/12-.009,.135)
  }
 }
 for(const s of sides){
  box(beam,s*X,top/2,center,.09,top,depth)
  box(beam,s*(X-span/2),top/2,front,span,top,.09)
  for(const z of [back,front])box(beam,s*X,top*.5,z,.21,top,.19)
  box(trim,s*(door/2+.033),doorHeight/2,front,.11,doorHeight,.21)
  for(const y of [.24,1.98])box(beam,s*(X-.11),y,center,.14,.12,depth)
  // Correas del tejado, dos faldones teja y remates de alero.
  const roll=-s*pitch
  board(red,s*roofX/2,peak-roofX*slope/2,mid,width,.108,length,roll)
  for(let i=0;i<15;i++){
   const z=roofBack+.078+i*(length-.156)/14
   board(i%3===0?0xc96435:0xb65233,s*roofX/2,peak-roofX*slope/2+.066,z,width,.064,.08,roll)
  }
  for(const z of [roofBack,roofFront])board(trim,s*roofX/2,peak-roofX*slope/2-.022,z,width,.187,.066,roll)
  box(beam,s*(roofX-.034),peak-roofX*slope-.075,mid,.096,.18,length)
  const z=s>0?front:back
  for(let i=0;i<6;i++)box(wood,0,top+rise*(i+.48)/6,z,2*X*(1-(i+.1)/6),rise/6+.002,.11)
  box(beam,0,top-.021,z,2*X,.18,.18)
  box(pine,0,(doorHeight+top)/2,z,door+.04,top-doorHeight,.11)
 }
 rod(0xbe5c34,0,peak+.049,roofBack,0,peak+.049,roofFront,.12)
 box(trim,0,doorHeight,front,door+.21,.13,.21)
 // Contraste del letrero sobre la entrada. Gallina de chapa y huevo.
 oval(green,0,2.64,front+.09,.49,.327,.04)
 oval(trim,-.053,2.59,front+.124,.18,.116,.032,-.21)
 oval(trim,.048,2.68,front+.127,.079,.114,.03)
 oval(red,.058,2.78,front+.128,.063,.042,.027)
 oval(0xff9f31,.141,2.703,front+.13,.066,.032,.02)
 oval(beam,.067,2.719,front+.156,.016,.018,.012)
 oval(0xffecd3,.244,2.548,front+.125,.063,.078,.033,0,.32)

 // Cinco ponederos llenos de paja, con travesaño y percha.
 box(beam,0,.34,back+.345,3.8,.12,.63)
 box(honey,0,.48,back+.62,3.8,.18,.056)
 box(wood,0,.99,back+.317,3.8,.08,.76)
 for(let i=0;i<6;i++)box(pine,(i-2.5)*.74,.673,back+.31,.067,.6,.62)
 for(let i=0;i<5;i++){
  oval(hay,nestX(i),.495,back+.355,.325,.098,.28,0,0,8)
  for(let k=0;k<8;k++)box(trim,nestX(i)+.29*sin(k*.785),.565,back+.36+.194*cos(k*.785),.065,.025,.048)
 }
 for(const s of sides)box(beam,s*1.72,.69,back+.51,.083,1.33,.092)
 rod(honey,-1.81,1.32,back+.51,1.81,1.32,back+.51,.044)

 // Cerca calada y portillo abierto. Las dos traviesas rematan en postes
 // a los lados del acceso y no cruzan la puerta.
 const fenceMid=(gate+front)*.5
 for(const s of sides){
  for(const [x,z] of [[X,gate],[door/2+.034,gate],[X,fenceMid]]){
   box(beam,s*x,.65,z,.134,1.3,.134)
   box(honey,s*x,1.29,z,.158,.062,.157)
  }
  for(const y of [.159,1.13]){
   box(wood,s*X,y,fenceMid,.084,.114,gate-front)
   box(wood,s*(X-span/2),y,gate,span,.114,.084)
  }
  for(let j=1;j<6;j++){
   const y=.16+.16*j
   box(wire,s*X,y,fenceMid,.014,.017,gate-front)
   box(wire,s*(X-span/2),y,gate,span,.017,.014)
  }
  for(let i=1;i<17;i++)box(wire,s*X,.65,front+(gate-front)*i/17,.013,.97,.014)
  for(let i=1;i<6;i++)box(wire,s*(X-span*i/6),.65,gate,.014,.97,.013)
  const x=s*1.85
  for(const z of [feederZ-.4,feederZ+.4])box(beam,x,.11,z,.465,.194,.075)
  box(wire,x,.201,feederZ,.447,.086,1.17)
  const edge=s<0?0xc04b2b:0x2d8195
  for(const dir of sides){
   box(edge,x+dir*.214,.271,feederZ,.043,.157,1.17)
   box(edge,x,.271,feederZ+dir*.56,.41,.157,.041)
  }
 }
 // Grifo galvanizado con llave azul junto al bebedero.
 rod(0x9fabad,2.039,.18,1.14,2.039,.786,1.14,.033)
 rod(0x9fabad,2.039,.776,1.14,1.834,.776,1.14,.034)
 rod(wire,1.834,.776,1.14,1.834,.705,1.14,.037)
 box(0x2d8195,2.039,.874,1.14,.055,.036,.19)
}
export function coopShell(){
 return piece('Gallinero · Caseta y patio',house)
}

const white=0xfff9e3
function body({oval}){
 oval(white,0,.237,-.006,.118,.139,.191,.15,0,10)
 for(const s of sides){
  oval(0xe4cfaa,s*.091,.248,-.046,.043,.089,.133,.28,.21*s,7)
  for(let i=0;i<3;i++)oval(0xc9ae8c,s*.117,.239+.019*i,-.107,.018,.021,.072,.44-i*.12,.02,6)
 }
 for(let i=-1;i<2;i++)oval(i?0x746048:0x423e38,i*.044,.33,-.184,.036,.119,.052,-.665,.17*i,7)
}
function head({oval,part}){
 oval(white,0,.065,.044,.08,.127,.082,.48,0,8)
 oval(white,0,.159,.104,.073,.08,.079,.16,0,9)
 for(const s of sides){
  oval(0x241c12,s*.061,.176,.136,.013,.014,.016,0,0,6)
  oval(0xd1422b,s*.032,.104,.162,.018,.039,.022,0,0,6)
 }
 for(let i=-1;i<2;i++)oval(0xe43820,0,.238-i*i*.011,.089+i*.034,.017,.035,.03,0,0,6)
 part(new T.ConeGeometry(.032,.077,6).rotateX(PI/2+.13),0xf5a731,0,.149,.206)
}
function foot({rod}){
 rod(0xd4862d,0,.146,0,0,.016,.014,.012,5)
 for(let s=-1;s<2;s++)rod(0xeb9d39,0,.014,.014,s*.029,.008,.056,.008,4)
}

const plumage=[0xe8a453,0xfffcf4,0xab5832,0xfbefe5,0x443f3a,0xd97f3d].map(c=>new T.Color(c))
const bounds=new T.Sphere(new T.Vector3(0,.35,0),4.3)
function instances(root,name,make,n=HEN_LIMIT){
 const {geometry,material}=piece(name,make)
 const mesh=new T.InstancedMesh(geometry,material,n)
 mesh.name=name
 mesh.receiveShadow=true
 mesh.boundingSphere=bounds
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 root.add(mesh)
 return mesh
}

// El recorrido ovalado une la caseta y el patio. Desde la cuarta gallina
// hay una junto al agua y otra frente al pienso, como en la visita de Axel.
const radius=.54,straight=2.64,half=straight+PI*radius
const lane=[2.15,.88,.17,-1.082,-1.68,-2.253]
const eggOrder=[2,1,3,0,4]
const pose=new T.Object3D(),bone=new T.Object3D(),transform=new T.Matrix4()
function moveHen(i,t,body,head,legs,shades,mask,bath){
 const phase=i*77.47,turn=1.39*t+phase
 const slot=i<2?i:i<4?i+6:i<10?i-2:i
 let x,z,angle,stride,energy
 const drinking=slot===8&&(mask&2)||slot===9&&(mask&1)
 if(slot<8){
  const progress=(.31*t+.214*sin(turn)+.28+((slot*3)%8)*half/4)%(2*half)
  const s=progress%half,dir=progress<half?1:-1
  const bend=Math.max(0,s-straight)/radius
  x=-dir*radius*cos(bend)
  z=.37+dir*(Math.min(straight,s)-straight/2+radius*sin(bend))
  angle=bend+(dir<0?PI:0)
  stride=sin(progress*PI*48/half)
  energy=.51+.49*cos(turn)
 }else{
  const side=slot%2?-1:1
  const facing=sin(.7*t+phase)
  angle=drinking?side*PI/2+.24*facing:-side*PI/2+1.6*facing
  x=side*(drinking?1.39:1.14)+.063*sin(.87*t+phase)
  z=drinking?2.05+.012*cos(turn):lane[(slot-8)>>1]+.049*cos(.87*t+phase)
  stride=sin(t*8+phase)
  energy=.2+.2*cos(turn)
 }
 // Durante la lección la colorá salta al agua, chapotea y sale de
 // un brinco. El ave usa las mismas articulaciones que en el corral.
 let lift=0
 if(slot===8&&bath>0&&bath<5){
  const u=T.MathUtils.clamp((bath-.45)/.72,0,1)
  const v=T.MathUtils.clamp((bath-3.68)/.78,0,1)
  const f=u-v,step=T.MathUtils.smoothstep(f,0,1)
  x+=(1.835-x)*step
  z+=(1.73-z)*step
  angle+=(-1.06+.19*sin(6*bath)-angle)*step
  stride+=(sin(18*bath)-stride)*step
  energy+=(.99-energy)*step
  lift=.159*step+1.26*f*(1-f)
 }
 const peck=Math.pow(Math.max(0,sin(t*7.9+phase)),2)*(1-energy)
 pose.position.set(x,.091+lift,z)
 pose.rotation.y=angle
 pose.scale.setScalar(.97+.098*cos(phase))
 pose.updateMatrix()
 shades.setMatrixAt(i,pose.matrix)
 const bob=.016*(Math.abs(stride)*energy-peck)
 function joint(mesh,index,x,y,z,pitch,yaw=0){
  bone.position.set(x,y,z)
  bone.rotation.set(pitch,yaw,0)
  bone.updateMatrix()
  transform.multiplyMatrices(pose.matrix,bone.matrix)
  mesh.setMatrixAt(index,transform)
 }
 joint(body,i,0,bob,0,peck*.208)
 joint(head,i,0,.235+bob,.086,(drinking?.515:1.46)*peck+.055*stride,.18*sin(2.32*t+phase))
 for(const s of sides){
  const footstep=stride*energy*s
  joint(legs,i*2+(s>0?1:0),s*.045,.037*Math.max(0,footstep),.043*footstep,-.117*footstep)
 }
}

const shadowMat=new T.MeshBasicMaterial({color:0x311807,transparent:true,opacity:.26,depthWrite:false})
const shadowGeo=new T.CircleGeometry(1,10).rotateX(-PI/2).scale(.15,1,.225).translate(0,.006,0)
export function makeCoop({dynamicOnly=false}={}){
 const root=new T.Group()
 root.name='Gallinero'
 if(!dynamicOnly)root.add(coopShell())
 const water=piece('Gallinero · Agua',({box})=>{
  box(0x56c2e0,1.85,.29,feederZ,.393,.049,1.085)
  for(let i=0;i<3;i++)box(0xbdeafb,1.81+.05*cos(i),.317,feederZ-.35+.31*i,.05+.017*i,.005,.014)
 })
 const feed=piece('Gallinero · Grano',({box,oval})=>{
  box(0xe4b456,-1.85,.29,feederZ,.393,.049,1.085)
  for(let i=0;i<37;i++)oval(i%2?hay:0xffdd71,-1.85+.17*sin(i*577),.32,feederZ+.52*cos(i*27),.029,.025,.02,0,0,0)
 })
 const shades=new T.InstancedMesh(shadowGeo,shadowMat,HEN_LIMIT)
 shades.name='Gallinero · Sombra'
 shades.boundingSphere=bounds
 shades.instanceMatrix.setUsage(T.DynamicDrawUsage)
 root.add(water,feed,shades)
 const eggs=instances(root,'Gallinero · Huevos',({oval})=>oval(0xffead5,0,0,0,.044,.058,.044,.25,0,9))
 const bodies=instances(root,'Gallinero · Plumas',body)
 const heads=instances(root,'Gallinero · Cabeza',head)
 const feet=instances(root,'Gallinero · Patas',foot,HEN_LIMIT*2)
 const moving=[bodies,heads,feet,shades]
 for(let i=0;i<HEN_LIMIT;i++){
  const row=Math.floor(i/5)
  eggs.setMatrixAt(i,transform.makeTranslation(nestX(eggOrder[i%5])+[0,-.116,.116,0][row],.616,back+.355+(row===3?.116:0)))
  bodies.setColorAt(i,plumage[i%plumage.length])
  heads.setColorAt(i,plumage[i%plumage.length].clone().lerp(new T.Color(0xffffff),.18))
 }
 let last=-Infinity
 root.userData.update=(now,state={})=>{
  const n=Math.max(0,Math.min(HEN_LIMIT,state.count??0))
  eggs.count=Math.max(0,Math.min(HEN_LIMIT,state.eggs??0))
  feed.visible=!!(state.mask&1)
  water.visible=!!(state.mask&2)||state.bath!=null
  if(n===bodies.count&&(!n||now>=last&&now-last<53))return
  last=now
  for(let i=0;i<n;i++)moveHen(i,now*.001,bodies,heads,feet,shades,state.mask,state.bath)
  for(const mesh of moving){
   mesh.count=mesh===feet?n*2:n
   mesh.instanceMatrix.needsUpdate=true
  }
 }
 root.userData.dispose=()=>{
  root.removeFromParent()
  for(const mesh of [...moving,eggs])mesh.dispose()
 }
 root.userData.update(0)
 return root
}

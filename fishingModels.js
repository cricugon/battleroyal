import * as T from 'three'
import {piece,attach,hold} from './corderoModel.js'
import {sitFiestaActor} from './fiestaActors.js'
import {pilot,pedalSeatX} from './shared/arquillo.js'

const {PI,sin,cos,hypot,atan2,acos,asin}=Math
const {clamp}=T.MathUtils
const ivory=0xf7f1dc,ink=0x14303b,chrome=0xcad3cf,wood=0xb97844
const paints=[0x17a39e,0xe9542c,0x297ccc,0xf1ad24]
const gloss=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.06})

// Sombra plana, también en gráficos económicos y en el agua somera del
// embarcadero. Se comparte una sola geometría sin texturas por toda la flota.
let waterline
function boatShadow(){
 if(!waterline){
  const pos=[],color=[],index=[],n=32
  const edge=v=>Math.sign(v)*Math.sqrt(Math.abs(v))
  for(const [r,a] of [[.02,.58],[.82,.48],[1,.28],[1.39,0]]){
   const offset=pos.length/3
   for(let j=0;j<n;j++){
    const theta=j*2*PI/n,k=offset+j,l=offset+(j+1)%n
    pos.push(.96*r*edge(sin(theta)),0,1.52*r*edge(cos(theta))-.07)
    color.push(.004,.027,.039,a)
    if(offset)index.push(k-n,k,l,l,l-n,k-n)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(color,4))
  g.setIndex(index)
  waterline=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
 }
 return waterline.clone()
}

// Cuadernas en el sentido de la marcha. Las puntas redondeadas de cada patín
// nacen de estrechar y levantar las últimas secciones.
function hull(ribs,side){
 const section=[[1,0],[.95,.67],[.82,1],[-.82,1],[-.95,.67],[-1,0],[-.81,-.68],[-.52,-1],[.52,-1],[.81,-.68]]
 const pts=[],idx=[],n=section.length
 for(const [z,y,w,h,inside=w] of ribs){
  const i=pts.length/3
  for(const [x,v] of section)pts.push((x*side<0?inside:w)*x,y+h*v,z)
  for(let j=0;j<n;j++){
   const a=i+j,b=i+(j+1)%n
   if(i)idx.push(a-n,b-n,b,a-n,b,a)
   if(j>0&&j<n-1){
    if(!i)idx.push(i,b,a)
    if(i===(ribs.length-1)*n)idx.push(i,a,b)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*pts.length/3),2))
 g.setIndex(idx)
 g.computeVertexNormals()
 return g
}

export {pilot}
// Asiento y piloto comparten también el balanceo al mirar desde otra barca.
export function seatPedaller(boat,actor,t,moving,x=pilot.x){
 actor.position.set(x,pilot.y,pilot.z).applyQuaternion(boat.quaternion)
 actor.quaternion.copy(boat.quaternion)
 return posePedaller(actor,t,moving,boat.userData.crankAngle)
}

const hubY=.296,hubZ=.21,crank=.106,pedalX=.12,pedalTop=.0145,startAngle=.68
// En la parte alta del giro los pies avanzan hacia la proa (+Z).
const rotation=(dt,moving)=>moving?dt*(moving<0?4.2:-4.2):0
function stepPedal(side,a){
 return [hubY+crank*side*sin(a),hubZ+crank*side*cos(a)]
}

// El pie sigue el pedal horizontal. Resolver las dos piernas por separado
// según el largo de muslo y pantorrilla de cada uno de los avatares.
export function posePedaller(actor,t,moving=true,a=startAngle+rotation(t,moving)){
 sitFiestaActor(actor,t)
 const b=actor.userData.joints,size=actor.children[0].scale.y
 b.Spine.rotateX(.075+.036*cos(a))
 for(const side of [-1,1]){
  const k=side>0?'L_':'R_',hip=b[k+'Thigh'],knee=b[k+'Calf'],ankle=b[k+'Foot']
  const [y,z]=stepPedal(side,a)
  const pitch=.055+.073*side*sin(a+.43)
  // Apoyar la almohadilla del pie en el centro del pedal. El Inversor
  // tiene otra escala y las dos anatomías no abren igual las piernas.
  const u=knee.position,v=ankle.position,toe=b[k+'Toe0'].position,p=b.Pelvis.position
  const dx=side*pedalX/(size*actor.scale.x)-p.x-hip.position.x
  const reach=(z-pilot.z)/(size*actor.scale.z)-p.z-hip.position.z
  const yaw=atan2(dx,reach)-asin((u.x+v.x+toe.x*.8)/hypot(dx,reach))
  const sole=toe.y-.003,ball=toe.z*.74
  const dy=(y+pedalTop-pilot.y)/(size*actor.scale.y)-p.y-hip.position.y-sole*cos(pitch)+ball*sin(pitch)
  const dz=reach*cos(yaw)+dx*sin(yaw)-sole*sin(pitch)-ball*cos(pitch)
  const A=hypot(u.y,u.z),B=hypot(v.y,v.z)
  const d=clamp(hypot(dy,dz),.1,A+B-.001)
  const theta=atan2(dz,-dy)
  const upper=atan2(u.z,-u.y)-theta-acos(clamp((d*d+A*A-B*B)/(2*d*A),-1,1))
  const lower=atan2(v.z,-v.y)-theta+acos(clamp((d*d+B*B-A*A)/(2*d*B),-1,1))
  hip.rotation.set(upper,yaw,0,'YXZ')
  knee.rotation.set(lower-upper,0,0)
  ankle.rotation.set(pitch-lower,0,0)
 }
 return b
}

export function makePedalo(index){
 const root=new T.Group(),color=paints[index%paints.length]
 root.userData.dock=index
 root.rotation.order='YXZ'
 root.name='Hidropedal del Arquillo'
 const shadow=attach(root,boatShadow(),0,.012,0)
 attach(root,piece('Arquillo · casco '+color,({box,rod,part,oval,ring})=>{
  // Rebaje interior de ambos patines para que pasen las bielas exteriores.
  const ribs=[[-1.53,.168,.123,.142],[-1.47,.128,.213,.212],[-1.23,.1,.25,.275],
   [-.42,.097,.25,.273],[-.19,.096,.25,.273,.05],[.48,.094,.25,.271,.05],
   [.71,.11,.245,.265],[1.13,.14,.236,.253],[1.39,.24,.191,.19],[1.53,.313,.094,.104],[1.565,.345,.033,.055]]
  box(ivory,0,.074,0,1.52,.111,2.77,.048)
  box(color,0,.226,-.937,1.64,.286,.87,.084)
  box(ink,0,.139,.135,1.33,.034,1.22,.012)
  box(color,0,.255,.994,1.49,.241,.614,.078)
  box(ivory,0,.364,.868,1.41,.066,.384,.031)
  // Tapa de popa, respiraderos y agarradera para llevarlo desde la orilla.
  box(ivory,0,.381,-1.13,.929,.043,.461,.024)
  for(let j=-3;j<=3;j++)box(ink,j*.087,.403,-1.15,.032,.009,.222)
  for(const s of [-1,1]){
   const x=.68*s
   part(hull(ribs,s),color,x,0,0)
   for(let j=0;j<ribs.length-1;j++){
    const [z,y,w,h]=ribs[j],[Z,Y,W,H]=ribs[j+1]
    rod(ink,x+s*w,y+.032,z,x+s*W,Y+.032,Z,.022)
    rod(ivory,x+s*w*.97,y+.085,z,x+s*W*.97,Y+.085,Z,.023)
   }
   box(ivory,.76*s,.36,-.072,.26,.068,2.32,.034)
   box(color,.76*s,.392,-.248,.224,.042,1.46,.021)
   const rail=.803*s
   rod(chrome,rail,.383,-.701,rail,.587,-.526,.018)
   rod(chrome,rail,.587,-.526,rail,.587,.315,.018)
   rod(chrome,rail,.587,.315,rail,.378,.451,.018)
   rod(ink,rail,.587,-.222,rail,.587,.169,.026)
   for(const z of [-1.23,1.092]){
    rod(ink,x-.079,.427,z,x+.079,.427,z,.016)
    for(const k of [-1,1])rod(ink,x+k*.079,.427,z,x+k*.093,.368,z,.014)
   }
   const seat=s*.39
   box(color,seat,.313,-.365,.539,.341,.566,.069)
   box(ink,seat,.496,-.339,.557,.108,.532,.05)
   box(ivory,seat,.705,-.56,.575,.579,.11,.053,-.13)
   box(ink,seat,.731,-.508,.526,.445,.087,.038,-.13)
   for(let i=-1;i<=1;i++)box(0x355663,seat+.112*i,.755,-.462,.061,.302,.017,.007,-.13)
   rod(chrome,s*.6,hubY,hubZ,s*.67,hubY,hubZ,.022)
   // Aletas de flotación y ojos de amarre.
   oval(ivory,seat,.381,1.183,.154,.033,.123)
   ring(ink,seat,.417,1.19,.049,.008,PI/2)
  }
  box(color,0,.237,.097,.154,.217,1.14,.043)
  rod(chrome,-.18,hubY,hubZ,.18,hubY,hubZ,.024)
  rod(ink,0,.307,-.16,0,.684,-.032,.021)
  rod(wood,0,.684,-.032,0,.714,.088,.035)
  box(ink,0,.209,-1.432,.091,.338,.153,.023)
  box(ink,0,.021,-1.468,.051,.365,.162,.024)
 },gloss))
 const axle=attach(root,piece('Arquillo · bielas',({rod})=>{
  for(const s of [-1,1])for(const k of [-1,1]){
   const x=s*.39+k*.21
   rod(chrome,x,0,0,x,0,k*crank,.015)
   rod(chrome,x,0,k*crank,x-k*.14,0,k*crank,.011)
  }
 }),0,hubY,hubZ)
 const pedals=[-1,1].map(side=>attach(root,piece('Arquillo · pedales '+side,({box})=>{
  for(const s of [-1,1]){
   const x=s*.39+side*pedalX
   box(ink,x,0,0,.143,2*pedalTop,.128,.013)
   box(0xf6a027,x,0,.064,.091,.014,.005)
  }
 })))
 let lastTime=0
 root.userData.crankAngle=startAngle
 root.userData.pedal=(t,moving)=>{
  // Conservar el ángulo al parar, invertir el giro o reiniciar el reloj
  // entre dos planos. Ambos asientos leen la misma posición del eje.
  const a=root.userData.crankAngle+rotation(t<lastTime?t:t-lastTime,moving)
  lastTime=t
  root.userData.crankAngle=a
  axle.rotation.x=-a
  for(const [i,pedal] of pedals.entries()){
   const [y,z]=stepPedal(i*2-1,a)
   pedal.position.set(0,y,z)
  }
  root.rotation.x=.011*sin(1.71*t+index)
  root.rotation.z=.013*sin(1.29*t+index*2)
  shadow.rotation.set(-root.rotation.x,0,-root.rotation.z,'ZXY')
 }
 root.userData.pedal(0,false)
 return root
}

const ferrule=0xeaa83a,carbon=0x202c3c,cork=0xe0aa67
export const tip=[0,-.055,2.38]
const rootTip=new T.Vector3()
export const rodTip=node=>rootTip.set(...tip).applyQuaternion(node.quaternion).add(node.position)

export function makeString(){
 const geo=new T.BufferGeometry(),n=24
 const path=new T.BufferAttribute(new Float32Array((n+1)*3),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',path)
 const mat=new T.LineBasicMaterial({color:0xf9eed5,transparent:true,opacity:.83,depthWrite:false})
 const line=new T.Line(geo,mat)
 line.frustumCulled=false
 line.userData.draw=(rod,end,sag,bobber,fraction)=>{
  const a=rodTip(rod)
  for(let i=0;i<=n;i++){
   const k=i/n
   path.setXYZ(i,T.MathUtils.lerp(a.x,end.x,k),T.MathUtils.lerp(a.y,end.y,k)-4*k*(1-k)*sag,T.MathUtils.lerp(a.z,end.z,k))
  }
  if(bobber){
   bobber.lerpVectors(a,end,fraction)
   bobber.y-=4*fraction*(1-fraction)*sag
  }
  path.needsUpdate=true
 }
 line.userData.dispose=()=>{geo.dispose();mat.dispose()}
 return line
}

// El compañero copia la posición y el eje del casco que ya se ha dibujado,
// tanto si pertenece al jugador local como si está en otra barca. Su caña
// vive en su propio grupo para poder lanzar y recoger de forma independiente.
export function remotePedaller(a,time,distance,shared){
 const pedal=a.target.pedal,linked=!!shared
 if(!a.pedalo||a.pedalo.userData.dock!==pedal.dock||!!a.pedalo.userData.linked!==linked){
  removePedalo(a.pedalo)
  a.pedalo=linked?new T.Group():makePedalo(pedal.dock)
  a.pedalo.rotation.order='YXZ'
  Object.assign(a.pedalo.userData,{dock:pedal.dock,linked})
  a.group.add(a.pedalo)
 }
 const boat=a.pedalo
 if(shared){
  a.group.position.copy(shared.parent.position)
  boat.quaternion.multiplyQuaternions(shared.parent.quaternion,shared.quaternion)
  boat.userData.crankAngle=shared.userData.crankAngle
 }else{
  boat.rotation.y=a.yaw+PI
  boat.userData.pedal(time,pedal.moving)
 }
 seatPedaller(boat,a.body,time,pedal.moving,pedalSeatX(pedal))
 remoteRod(boat,a.body,time,pedal.casting&&distance<38,pedal)
}

// Los demás clientes sólo necesitan saber que está pescando. Reutilizan la
// misma caña y los mismos agarres, sin replicar cada giro del carrete.
export function remoteRod(boat,player,t,casting,pedal){
 if(!casting){
  if(boat.userData.tackle)boat.userData.tackle.visible=false
  return
 }
 const tackle=boat.userData.tackle??=attach(boat,new T.Group())
 tackle.visible=true
 const rod=tackle.userData.rod??=attach(tackle,makeRod())
 const float=tackle.userData.float??=attach(tackle,makeFloat())
 const line=tackle.userData.line??=attach(tackle,makeString())
 const x=pedalSeatX(pedal)
 rod.position.set(x-.099,.95+.018*sin(2*t),.044)
 rod.rotation.set(-.26+.021*sin(1.43*t),pedal?.passenger?.09:-.03,0)
 float.position.set(x+(pedal?.passenger?.17:-.17),.015*sin(3*t),3.62)
 float.position.y+=float.position.z*boat.rotation.x-float.position.x*boat.rotation.z
 line.userData.draw(rod,float.position,.071)
 const b=player.userData.joints
 hold(b,-1,rod,0,0,0)
 hold(b,1,rod.userData.handle,.056,.069,0)
}

export function removePedalo(boat){
 boat?.userData.tackle?.userData.line.userData.dispose()
 boat?.removeFromParent()
}

export function makeRod(){
 const rodGroup=new T.Group()
 rodGroup.name='Caña del Inversor'
 attach(rodGroup,piece('Caña · fibra y empuñadura',({rod,oval,ring})=>{
  rod(ink,0,0,-.304,0,0,.148,.019)
  for(const [a,b] of [[-.286,-.12],[-.069,.072],[.109,.158]]){
   rod(cork,0,0,a,0,0,b,.026)
   for(const z of [a,b])rod(ferrule,0,0,z,0,0,z+.009,.027)
  }
  for(let i=0;i<6;i++){
   const z=.16+.37*i,r=.014-.0015*i
   rod(i%2?carbon:0x992d21,0,0,z,0,0,z+.37,r)
   rod(ferrule,0,0,z+.308,0,0,z+.348,r+.002)
   rod(chrome,0,0,z+.33,0,-.028,z+.37,.004)
   ring(chrome,0,-.043,z+.37,.015,.0038)
  }
  rod(chrome,0,0,.095,0,-.1,.052,.012)
  oval(ink,0,-.103,.057,.055,.048,.067)
  rod(chrome,0,-.099,.088,0,-.099,.168,.044,14)
  rod(0xe2cc65,0,-.099,.107,0,-.099,.154,.045,14)
  ring(ink,0,-.099,.163,.052,.005)
  rod(ferrule,-.048,-.099,.053,.08,-.099,.053,.016)
 },gloss))
 const handle=attach(rodGroup,piece('Carrete · manivela',({rod})=>{
  rod(chrome,0,0,0,.013,.069,0,.008)
  rod(ink,.013,.069,0,.085,.069,0,.014)
 },gloss),.078,-.099,.053)
 rodGroup.userData.handle=handle
 return rodGroup
}

export function makeFloat(){
 return piece('Pesca · veleta',({rod,oval})=>{
  rod(ink,0,-.081,0,0,.155,0,.008)
  oval(ivory,0,.018,0,.04,.063,.04)
  oval(0xff3514,0,.046,0,.039,.049,.039)
  rod(0xffeb38,0,.117,0,0,.163,0,.014)
  rod(0xff3411,0,.163,0,0,.21,0,.015)
 },gloss)
}

export function makeBait(){
 const hook=piece('Pesca · anzuelo',({ring,rod})=>{
  rod(chrome,0,0,0,0,-.053,0,.0036)
  ring(chrome,.015,-.053,0,.015,.0035,PI,PI)
  rod(chrome,.03,-.053,0,.03,-.039,0,.0029)
 },gloss)
 hook.userData.crumb=attach(hook,piece('Pesca · miga de pan',({oval})=>{
  oval(0xffe6ba,.016,-.05,0,.026,.025,.02,0,0,0)
  for(let j=0;j<8;j++){
   oval(j%3?0xffefcf:0xe8c898,.015+.018*cos(7*j),-.05+.017*sin(7*j),.008*sin(j),.014,.016,.014,0,0,0)
  }
 }))
 return hook
}

const scales={
 carp:[0x59472a,0xb99744,0xf5df9b,0x9c5431],
 bass:[0x304338,0x809952,0xe5e5bb,0x606851],
 rainbow:[0x2d4d52,0xa9b8a4,0xf1ede2,0x966565],
 trout:[0x4c4230,0xba914f,0xf4dd9e,0x895034],
 barbel:[0x413b26,0x83703f,0xdac585,0xa54d34]
}
// El anzuelo queda en la boca. El cuerpo sigue hacia -Z y el pedúnculo
// mueve la aleta caudal alrededor de su propia inserción.
export function makeFish(species){
 const fish=new T.Group()
 const [back,side,bottom,fin]=scales[species]??scales.carp
 const h=species==='carp'||species==='bass'?1:.72
 const tail=attach(fish,piece('Pesca · cola '+species,({oval})=>{
  for(const s of [-1,1])oval(fin,0,s*.029,-.045,.011,.029,.078,s*.46,0,9)
 }),0,0,-.328)
 fish.userData.tail=tail
 attach(fish,piece('Pesca · '+species,({oval,rod})=>{
  oval(side,0,0,-.161,.052,.081,.158)
  oval(bottom,0,-.03,-.144,.046,.054,.129,.072)
  oval(back,0,.031,-.171,.044,.055,.138,.047)
  oval(fin,0,.079,-.188,.009,.038,.071,.21)
  oval(side,0,0,-.295,.025,.032,.066)
  oval(side,0,0,-.058,.044,.056,.058)
  oval(0xbb8358,0,-.013,-.009,.024,.016,.014)
  for(const s of [-1,1]){
   oval(ivory,s*.037,.015,-.039,.009,.014,.013)
   oval(ink,s*.044,.015,-.038,.005,.01,.009)
   oval(fin,s*.047,-.024,-.127,.011,.019,.048,-.57)
   oval(fin,s*.018,-.067,-.206,.009,.018,.036,-.62)
   if(species==='barbel')rod(back,s*.01,-.015,-.013,s*.043,-.043,-.046,.003)
   if(species==='rainbow')oval(0xb65a65,s*.043,0,-.163,.01,.018,.119)
   for(let j=1;j<10;j++){
    const z=-.053-j*.02,x=.051*Math.sqrt(1-((z+.161)/.158)**2)
    if(species==='carp'){
     for(const y of [-.018,.006,.03])oval(0xdabc66,s*(x-76*y*y*.1),y,z,.002,.006,.008,0,0,5)
    }else{
     const y=.023+.019*sin(77*j)
     oval(species==='trout'&&j%3===0?0xab3721:back,s*(x-.002),y,z,.004,.006,.006,0,0,5)
    }
   }
  }
 },gloss))
 fish.scale.y=h
 return fish
}

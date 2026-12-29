import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {machineParts} from './machineParts.js'
import {makeInvestor} from './online/avatarModel.js'
import {sitFiestaActor} from './fiestaActors.js'
import {makeCar} from './vehicles.js'
import {createSphinx} from './sphinxModel.js'

// Sobre la carrocería familiar. +Z hacia el capó, +X hacia el conductor.
// La baca y su carga siguen la suspensión incluso con el modelo lejano.
const cream=0xffedc2,ink=0x172b32
const {PI}=Math
function rack(granate,delivery=false){
 const {part,rod,box,join}=machineParts()
 const chrome=granate?0xe2bb7b:0xc6ceca,amber=granate?0xd4a451:0xf5a234
 box(cream,0,1.36,-.964,1.29,.146,1.96,.07)
 for(const s of [-1,1]){
  // Vierteaguas y molduras laterales.
  rod(chrome,.65*s,1.323,-1.82,.65*s,1.323,-.12,.012)
  box(cream,.879*s,.455,0,.018,.054,1.67)
  box(amber,.878*s,.405,0,.018,.016,1.68)
  for(const z of [-1.57,-.345]){
   box(ink,.55*s,1.44,z,.105,.098,.16,.022)
   rod(chrome,.59*s,1.49,z,.59*s,1.594,z,.015)
  }
  rod(chrome,.59*s,1.594,-1.57,.59*s,1.594,-.345,.016)
 }
 for(const z of [-1.57,-.345])box(ink,0,1.494,z,1.245,.04,.06,.015)
 for(let i=-3;i<=3;i++)box(granate?0x74422d:0xa06136,i*.157,1.526,-.96,.136,.026,1.51)

 box(ink,0,.493,2.035,.52,.112,.021,.008)
 const finish=()=>new T.Mesh(join(),new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.48}))
 if(delivery)return finish()
 box(ink,0,.699,-2.066,.524,.116,.026,.009)

 // Nevera de hielo con tapa, cierres y cincha. Al lado, la bolsa de pesca.
 box(granate?0x243849:0xc33823,.234,1.666,-1.292,.476,.26,.59,.041)
 box(cream,.234,1.807,-1.292,.497,.069,.616,.026)
 for(const s of [-1,1]){
  box(chrome,.234+s*.133,1.761,-1.593,.055,.086,.016,.005)
  box(ink,.234+s*.133,1.755,-1.603,.032,.034,.01)
  box(ink,.234+s*.245,1.729,-1.292,.04,.043,.19)
 }
 box(ink,.234,1.847,-1.292,.051,.016,.634)
 for(const z of [-1.604,-.98])box(ink,.234,1.673,z,.051,.35,.017)
 box(granate?0xab6033:0x687343,.239,1.66,-.631,.472,.258,.64,.113)
 for(const z of [-.815,-.453]){
  box(granate?0x4c291e:0x393e2a,.239,1.664,z,.48,.266,.054,.024)
  box(amber,.478,1.657,z,.017,.068,.071)
 }
 if(granate){
  for(const z of [-.747,-.521])box(chrome,.239,1.801,z,.035,.057,.032,.009)
  box(0x4c291e,.239,1.832,-.634,.045,.042,.267,.015)
 }

 // Dos cañas, con el corcho y los carretes hacia el portón.
 for(const x of [-.432,-.181]){
  rod(0xcb9153,x,1.571,-1.92,x,1.571,-1.33,.031,10)
  rod(ink,x,1.571,-1.945,x,1.571,-1.897,.034)
  rod(ink,x,1.571,-1.33,x,1.571,-.11,.018)
  rod(ink,x,1.571,-.11,x,1.571,1.32,.011)
  for(const z of [-1.31,-.34,.42,1.05,1.29]){
   rod(amber,x,1.571,z-.035,x,1.571,z,.019)
   part(new T.TorusGeometry(.025,.005,4,10),chrome,x,1.606,z)
  }
  rod(ink,x,1.57,-1.681,x,1.68,-1.697,.019)
  rod(ink,x,1.68,-1.77,x,1.68,-1.65,.062,12)
  rod(amber,x,1.68,-1.66,x,1.68,-1.591,.049,12)
  rod(chrome,x,1.68,-1.71,x-.085,1.723,-1.71,.011)
  rod(ink,x-.085,1.723,-1.71,x-.085,1.723,-1.768,.017)
  for(const z of [-1.48,-.38])box(amber,x,1.561,z,.088,.093,.052,.022)
 }
 return finish()
}

function badges(granate,delivery=false){
 const canvas=document.createElement('canvas')
 canvas.width=512
 canvas.height=256
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#ffedc2'
 ctx.beginPath()
 ctx.ellipse(256,94,248,87,0,0,PI*2)
 ctx.fill()
 ctx.strokeStyle=granate?'#721b32':'#123c3c'
 ctx.lineWidth=7
 ctx.stroke()
 ctx.fillStyle=ctx.strokeStyle
 ctx.textAlign='center'
 ctx.font='italic 900 91px Arial'
 ctx.fillText('Ribera',249,granate?101:114)
 if(granate){
  ctx.font='bold 39px Arial'
  ctx.fillText('GRANATE',256,148)
 }else{
  ctx.fillStyle='#ec8027'
  ctx.fillRect(141,130,220,8)
 }
 ctx.fillStyle='#fff9eb'
 ctx.fillRect(0,188,512,68)
 ctx.fillStyle='#163343'
 ctx.font='bold 66px monospace'
 ctx.fillText(granate?'RR · IM 31':'RR · RIBERA',256,245)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const pieces=[]
 for(const s of [-1,1]){
  const side=new T.PlaneGeometry(.535,.193).rotateY(s*PI/2).rotateZ(-s*.064)
  const plate=new T.PlaneGeometry(.494,.094).rotateY(s<0?PI:0)
  for(let i=0;i<4;i++){
   const a=side.attributes.uv,b=plate.attributes.uv
   a.setY(i,1-(1-a.getY(i))*.72)
   b.setY(i,b.getY(i)*.26)
  }
  pieces.push(side.translate(s*.889,.615,.14))
  if(!delivery||s>0)pieces.push(plate.translate(0,s<0?.699:.493,s<0?-2.082:2.048))
 }
 return new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({map,alphaTest:.5}))
}

// Cada versión comparte sus dos geometrías y su atlas desde el primer viaje.
function edition(granate){
 let gear,labels
 return {
  paint:granate?0x801c3a:0x107868,
  equip(shell){
   shell.name=granate?'Ribera Granate':'Ribera'
   gear??=rack(granate)
   labels??=badges(granate)
   const kit=gear.clone(),trim=labels.clone()
   kit.castShadow=kit.receiveShadow=true
   kit.position.y=trim.position.y=-shell.position.y
   shell.add(kit,trim)
  }
 }
}
export const ribera=edition(false),riberaGranate=edition(true)

export const sphinxMount={x:0,y:.62,z:-2.04,yaw:PI}
const shells=new WeakMap()

// El portón, el cristal, la junta y las letras de la matrícula ya son
// piezas independientes en ambos GLB. Agrupar por triángulos conexos para
// que no se estiren los pilares junto a la bisagra al levantar la puerta.
function hinged(source,bone){
 if(shells.has(source))return shells.get(source)
 const {position:p,skinIndex,uv}=source.attributes,index=source.index.array
 const parent=Uint32Array.from({length:p.count},(_,i)=>i),fixed=new Uint8Array(p.count)
 function root(i){
  while(i!==parent[i])i=parent[i]=parent[parent[i]]
  return i
 }
 for(let i=0;i<index.length;i+=3)parent[root(index[i+1])]=parent[root(index[i+2])]=root(index[i])
 // En el GLB de cerca, abatir la fila posterior y rebajar la bandeja.
 // Conservar sin cambios los atributos originales que usa el tráfico.
 const position=source.groups.length?p.clone():p
 for(let i=0;i<p.count;i++){
  const swatch=Math.floor(uv.getX(i)*32)
  if(Math.abs(p.getX(i))>.666||p.getZ(i)>-1.945||p.getY(i)<.574||p.getY(i)>1.352||swatch===5||swatch===6)fixed[root(i)]=1
  if(position!==p&&p.getZ(i)<-1.1&&(swatch===16||swatch===17))position.setY(i,Math.min(.55,p.getY(i)))
 }
 const joints=skinIndex.clone()
 for(let i=0;i<p.count;i++)if(!fixed[root(i)])joints.setX(i,bone)
 const g=new T.BufferGeometry()
 g.index=source.index
 g.attributes={...source.attributes,skinIndex:joints,position}
 g.groups=source.groups
 g.boundingBox=source.boundingBox
 g.boundingSphere=source.boundingSphere
 shells.set(source,g)
 return g
}

function cargoLatch(badgeMaterial){
 const {part,rod,box,join}=machineParts()
 // Umbral tapizado y revestimiento interior del hueco de carga.
 box(0x26272b,0,.57,-1.552,1.32,.098,1.001,.023)
 box(0x373439,0,.927,-1.075,1.36,.063,.685,.018,PI/2)
 for(const s of [-1,1]){
  box(0x373439,s*.644,.953,-1.557,.076,.706,.852,.026)
  box(ink,s*.611,.965,-1.976,.037,.747,.054,.012,.135)
 }
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.22,side:T.DoubleSide})
 const floor=new T.Mesh(join(),material)
 // Guías extensibles con reflectantes en el extremo.
 for(const s of [-1,1]){
  box(ink,s*.318,.569,-2.261,.082,.08,.729,.009)
  box(0xab9979,s*.318,.614,-2.261,.08,.012,.729)
  box(0xf25924,s*.318,.574,-2.63,.085,.077,.017)
 }
 // Cinchas ajustadas al perfil de la grupa y del lomo, con sus tensores.
 for(const [z,h,w] of [[-1.46,1.21,.346],[-1.913,1.146,.274]]){
  const left=[[-.475,.64],[-.424,.78],[-w,1.02],[-w*.65,h-.041]]
  const path=[...left,[0,h],...left.reverse().map(([x,y])=>[-x,y])]
  const points=new T.CatmullRomCurve3(path.map(([x,y])=>new T.Vector3(x,y,z))).getPoints(32)
  const strap=new T.PlaneGeometry(1,1,1,32)
  for(const [i,p] of points.entries()){
   strap.attributes.position.setXYZ(i*2,p.x,p.y,z-.031)
   strap.attributes.position.setXYZ(i*2+1,p.x,p.y,z+.031)
  }
  strap.computeVertexNormals()
  part(strap,0xff7926,0,0,0)
  for(const s of [-1,1]){
   box(ink,s*.474,.634,z,.105,.041,.107,.009)
   const x=.424-(.424-w)*.28
   part(new T.BoxGeometry(.035,.106,.08).rotateZ(s*Math.atan((.424-w)/.24)),0xd0a557,s*x,.847,z)
   box(ink,s*(x+.021),.847,z,.024,.044,.048)
  }
 }
 const load=new T.Mesh(join(),material)
 load.name='Guías y cinchas'
 // Ambos amortiguadores laterales de la puerta comparten inclinación.
 for(const s of [-1,1]){
  rod(ink,s*.56,0,0,s*.56,.6,0,.017)
  rod(0xe4cda9,s*.56,.58,0,s*.56,1,0,.011)
 }
 const props=new T.Mesh(join(),material)
 props.position.set(0,.801,-1.958)
 const plate=new T.PlaneGeometry(.494,.094).rotateY(PI)
 const uv=plate.attributes.uv
 for(let i=0;i<4;i++)uv.setY(i,uv.getY(i)*.26)
 const badge=new T.Mesh(plate,badgeMaterial)
 badge.position.set(0,.699-1.35,-2.082+1.95)
 return {floor,load,props,badge}
}

let accessories,signs,braces
const delivery={
 paint:riberaGranate.paint,
 equip(shell,group,index){
  shell.name='Ribera Granate · Esfinge'
  accessories??=rack(true,true)
  signs??=badges(true,true)
  braces??=cargoLatch(signs.material)
  const mount=new T.Group()
  mount.position.y=-shell.position.y
  shell.add(mount)
  const load=braces.load.clone(),props=braces.props.clone()
  mount.add(accessories.clone(),signs.clone(),braces.floor.clone(),load,props)
  const bone=new T.Bone()
  bone.name='Portón del Ribera'
  bone.position.set(0,1.35-shell.position.y,-1.95)
  shell.add(bone)
  bone.add(braces.badge.clone())
  const statue=createSphinx()
  statue.position.copy(sphinxMount)
  statue.rotation.y=sphinxMount.yaw
  load.add(statue)
  load.visible=false
  let opened
  group.userData.hatch=t=>{
   if(t===opened)return
   opened=t
   const angle=T.MathUtils.clamp(t,0,1)*2.54
   bone.rotation.x=angle
   props.visible=angle>.06
   const y=1.35-props.position.y-.36*Math.cos(angle)+.044*Math.sin(angle)
   const z=-1.95-props.position.z-.36*Math.sin(angle)-.044*Math.cos(angle)
   props.rotation.x=Math.atan2(z,y)
   props.scale.y=Math.hypot(y,z)
  }
  group.userData.hatch(0)
  group.userData.loaded=visible=>{load.visible=visible}
  return {bone,geometry:g=>hinged(g,index)}
 }
}
export const createSphinxRibera=()=>makeCar(1,delivery)

export const investorPassenger={
 create(){
  const man=makeInvestor()
  man.scale.multiplyScalar(.8)
  return man
 },
 pose(man,t){
  sitFiestaActor(man,t)
  const b=man.userData.joints
  b.Spine.rotateX(-.14)
  b.Head.rotateY(.22+.24*Math.sin(.82*t))
  // Apoyar los pies por delante del asiento, bajo la guantera.
  for(const side of ['L_','R_']){
   b[side+'Thigh'].rotateX(-.23)
   b[side+'Calf'].rotation.x=.9
   b[side+'Foot'].rotation.x=.56
  }
 }
}

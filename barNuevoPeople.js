import * as T from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {armIK} from './online/avatarArms.js'
import {barDrinkers,barPatrol,barTables,bartenderName,boardX} from './shared/barNuevo.js'
import {backgroundGames} from './barRegulars.js'
import {visitKeeper} from './barKeeperVisit.js'
import {makeFiestaActor} from './fiestaActors.js'
import {stand,face,lips,pulse,setAt} from './fiestaMotion.js'

const {PI,sin,cos,abs}=Math
const {smoothstep:step}=T.MathUtils

// Camisa de trabajo del tabernero. Se conservan el sombreado y los pliegues
// del avatar, cambiando únicamente la tela de esta instancia.
function shirt(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const g=canvas.getContext('2d')
 g.scale(.5,.5)
 const block=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 block('#f9f8ef',0,0,1024,1024)
 block('#313948',0,620,896,404)
 block('#c88865',896,318,128,706)
 block('#d3d5d4',896,300,128,5)
 block('#dadad4',210,72,29,548)
 block('#fffefa',213,72,23,548)
 block('#bfc2bd',269,206,96,116)
 block('#f5f4ed',272,209,90,109)
 block('#dadad4',272,223,90,3)
 function flap(fill,a,b,c,d,e,f){
  g.fillStyle=fill
  g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.lineTo(e,f);g.fill()
 }
 flap('#c58863',153,0,295,0,224,145)
 for(const s of [-1,1]){
  flap('#d3d2cd',224+s*92,0,224+s*16,116,224+s*87,166)
  flap('#fafaf7',224+s*92,0,224+s*16,112,224+s*84,155)
 }
 for(let y=182;y<600;y+=87){
  g.fillStyle='#959691';g.beginPath();g.arc(224,y,6,0,2*PI);g.fill()
  g.fillStyle='#f7f5ea';g.beginPath();g.arc(224,y-1,4,0,2*PI);g.fill()
 }
 const map=new T.CanvasTexture(canvas)
 map.flipY=false
 map.colorSpace=T.SRGBColorSpace
 return map
}

function dressBartender(mesh){
 const {position,cut}=mesh.geometry.attributes
 const root=mesh.skeleton.boneInverses[0].elements
 for(let i=0;i<position.count;i++){
  const x=(position.getX(i)*root[0]+root[12])*1000
  const y=(position.getY(i)*root[5]+root[13])*1000+895
  const z=(position.getZ(i)*root[10]+root[14])*1000
  const arm=cut.getX(i)>800
  const waist=arm?0:(1-step(abs(y-1094),46,390))*(1-step(abs(x),166,210))
  const cheek=(1-step(abs(y-1630),12,48))*step(abs(x),20,56)*step(z,30,78)
  const jaw=(1-step(abs(y-1595),7,59))*step(z,10,75)
  const sleeve=arm?.31*(1-step(y,860,1160)):0
  const dx=x*(.31*waist+.055*jaw+.05*cheek)+(Math.sign(x)*(266-(y-860)*.13)-x)*sleeve
  const dz=waist*(149*step(z,-52,128)-14)+6*cheek+5*jaw+(22-(y-860)*.25-z)*sleeve
  const smile=step(abs(x),1,26)*(1-step(abs(x),29,51))*(1-step(abs(y-1610),7,36))*step(z,83,115)
  position.setX(i,position.getX(i)+dx/(root[0]*1000))
  position.setY(i,position.getY(i)+(4*smile-7*jaw)/(root[5]*1000))
  position.setZ(i,position.getZ(i)+dz/(root[10]*1000))
 }
 // Entradas y patillas de pelo corto canoso. El pelo es una malla
 // propia del personaje, parametrizada en torno al centro del cráneo.
 const {Head}=mesh.parent.userData.joints
 Head.scale.set(1.09,1.05,1.065)
 const {position:p,color}=Head.children.find(c=>c.isMesh).geometry.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i)-.100,z=p.getZ(i)-.016
  const side=step(abs(x),.008,.055),front=step(z,.024,.075)
  const a=front*(.176+.26*side)
  p.setXYZ(i,x,.100+y*cos(a)+z*sin(a),.016+z*cos(a)-y*sin(a))
  const tone=.36+.31*side
  color.setXYZ(i,tone*color.getX(i),tone*color.getY(i),tone*color.getZ(i))
 }
 const map=shirt(),material=mesh.material,base=material.onBeforeCompile
 material.customProgramCacheKey=()=>'barBartender'
 material.onBeforeCompile=(shader,renderer)=>{
  base(shader,renderer)
  shader.uniforms.uniformMap.value=map
  shader.uniforms.lining.value.set(0xc58863)
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(vCut.w==0. && vCut.y>68. && vCut.y<120.){
    float iris=1.-smoothstep(.085,.29,diffuseColor.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.022,.012),iris*.77);
   }
   if(vCut.w < -.5 && vMapUv.x > .66667 && vMapUv.y < .28){
    float x=abs(vCut.x),y=vCut.y,z=vCut.z;
    float arch=y-106.-.17*x+.013*pow(max(0.,x-30.),2.);
    float brow=(1.-smoothstep(1.,6.+fwidth(arch),abs(arch)))
     *smoothstep(4.,14.,x)*(1.-smoothstep(34.,58.,x))*smoothstep(73.,101.,z);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.037,.024,.016),brow*.93);
    float ridge=y+.003*x*x+.36*sin(x*.32);
    float lines=(1.-smoothstep(.2,1.3+fwidth(ridge),abs(mod(ridge,8.)-4.)))
     *smoothstep(119.,124.,ridge)*(1.-smoothstep(140.,145.,ridge));
    float bag=abs(length(vec2((x-33.)*.49,y-84.))-12.);
    float under=(1.-smoothstep(.3,4.,bag))*(1.-smoothstep(73.,80.,y));
    float fold=abs(x-35.+.49*(y-29.));
    float smile=(1.-smoothstep(.2,5.,fold))*smoothstep(7.,23.,y)*(1.-smoothstep(41.,60.,y));
    diffuseColor.rgb*=1.-(.14*lines+.22*under+.22*smile)*smoothstep(65.,101.,z);
   }
  `)
 }
 return map
}

const grip=new T.Vector3(.05,-.092,0)
function serveBeer(mesh,hand){
 // El modelo no tiene falanges. Doblar los dedos de la mano derecha
 // alrededor del vaso en coordenadas de la palma, antes de animar.
 const iHand=mesh.skeleton.bones.indexOf(hand),local=mesh.skeleton.boneInverses[iHand]
 const bind=local.clone().invert(),p=new T.Vector3()
 const {position,normal,skinIndex}=mesh.geometry.attributes
 for(let i=0;i<position.count;i++){
  if(skinIndex.getX(i)!==iHand)continue
  p.fromBufferAttribute(position,i).applyMatrix4(local)
  const y=grip.y-.13*p.z,a=(y-p.y)/.047
  if(a<=0)continue
  const r=Math.max(.034,grip.x-p.x+.012*step(a,0,2))
  p.set(grip.x-r*cos(a),y-r*sin(a),p.z).applyMatrix4(bind)
  position.setXYZ(i,p.x,p.y,p.z)
  p.fromBufferAttribute(normal,i)
  normal.setXYZ(i,p.x*cos(a)-p.y*sin(a),p.y*cos(a)+p.x*sin(a),p.z)
 }
 const glass=new T.Group()
 glass.position.copy(grip)
 glass.rotation.x=PI/2
 hand.add(glass)
 function part(r1,r2,h,y,color,opacity=1){
  const mat=new T.MeshStandardMaterial({color,roughness:.27,opacity,transparent:opacity<1,depthWrite:opacity===1})
  const part=new T.Mesh(new T.CylinderGeometry(r1,r2,h,16),mat)
  glass.add(part)
  part.position.y=y
 }
 part(.037,.031,.13,0,0xd4edff,.25)
 part(.037,.037,.003,.065,0xe6faff,.68)
 part(.034,.029,.094,-.01,0xd78319)
 part(.034,.034,.013,.043,0xfff0cc)
 return glass
}

const chest=new T.Vector3(),inverse=new T.Quaternion(),target=new T.Vector3()
const wrist=new T.Quaternion(),angle=new T.Euler(),lip=new T.Vector3(),offset=new T.Vector3()
// Las manos se fijan en coordenadas de la mesa o barra, no del torso.
function space(b){
 chest.copy(b.Pelvis.position)
 inverse.copy(b.Pelvis.quaternion)
 for(const joint of [b.Spine,b.Spine1,b.Spine2]){
  chest.add(offset.copy(joint.position).applyQuaternion(inverse))
  inverse.multiply(joint.quaternion)
 }
 inverse.invert()
}
function plant(b,side){
 const prefix=side<0?'R_':'L_',upper=b[prefix+'UpperArm'],fore=b[prefix+'Forearm']
 armIK(upper,fore,target,side,0,0)
 const hand=b[prefix+'Hand']
 hand.quaternion.copy(upper.parent.quaternion).multiply(upper.quaternion).multiply(fore.quaternion)
  .invert().multiply(wrist)
}
function rest(b,scale,s,x,y,z,gesture=0){
 target.set(x,y+.029+gesture*.16,z).divide(scale).sub(chest).applyQuaternion(inverse)
 wrist.setFromEuler(angle.set(-PI/2-.085-.45*gesture,-s*(1.34-1.42*gesture),0)).premultiply(inverse)
 plant(b,s)
}
function drink(b,t,k){
 // El borde sigue la boca al levantar la cabeza, y la muñeca sigue el
 // vaso. Nunca se cambia el padre del vaso ni se sustituye la animación.
 b.Head.rotateX(-.24*k)
 const tilt=.72*k
 lips(b,lip)
 lip.y+=-.065*cos(tilt)+.036*sin(tilt)
 lip.z+=.065*sin(tilt)+.036*cos(tilt)
 target.set(-.234,-.113+.014*sin(2*t),.36+.023*sin(t)).lerp(lip,k)
 target.z+=.099*sin(k*PI)
 wrist.setFromEuler(angle.set(-PI/2-tilt,0,-.055))
 target.sub(offset.copy(grip).applyQuaternion(wrist))
 plant(b,-1)
}

function shadow(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=64
 const g=canvas.getContext('2d'),gradient=g.createRadialGradient(32,32,1,32,32,32)
 gradient.addColorStop(0,'rgba(40,24,17,.67)')
 gradient.addColorStop(.52,'rgba(40,24,17,.31)')
 gradient.addColorStop(1,'rgba(40,24,17,0)')
 g.fillStyle=gradient;g.fillRect(0,0,64,64)
 return new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false})
}

export function* createBarPeople(group){
 const actors=[],contact=shadow(),floor=new T.PlaneGeometry(1,1),extras=[]
 function add(name,x,z,yaw,body,skin,hair,hairColor,outfit,glasses,width,size,animate,seated=false,role){
  const a=role?makeFiestaActor(role):makeAvatar({body,skin,hair,hairColor,outfit,glasses})
  const mesh=a.children[0]
  if(!role)mesh.scale.set(width,size,width)
  a.name=name
  setAt(a,x,seated?.54-.895*size:0,z,yaw)
  group.add(a)
  const shade=new T.Mesh(floor,contact)
  shade.rotation.x=-PI/2
  shade.position.set(0,.005-a.position.y,seated?.39:0)
  shade.scale.set(.84,.56,1)
  a.add(shade)
  actors.push({a,animate,role})
  return mesh
 }

 function counter(b,scale,gesture,point=0){
  space(b)
  rest(b,scale,1,.33+.15*point,1.07,.469,.91*point)
  rest(b,scale,-1,-.28,1.07,.46,gesture)
 }
 const keeper=add(bartenderName,-2.08,-3.55,PI/2,0,2,0,5,0,0,1.09,.98,(b,scale,t)=>{
  const {order,scold}=keeper.parent.userData
  if(order)return order(b,scale,counter)
  if(scold){
   // Mira hacia el tapete junto a la entrada. Mantiene una mano en el
   // acero y alza la otra al compás de la riña, más si siguen golpeando.
   const {age,anger,beat,left}=scold
   const k=step(left,0,.54),speak=pulse(age,.02,.22,1.77,2.24)
   const stress=pulse(beat,0,.17,.22,.59)
   const wave=k*(.36+.40*anger+.21*stress+.10*speak*sin(9*age))
   b.Spine.rotateX(.094+k*(.045+.109*anger+.055*stress))
   b.Spine2.rotateY(-.105*k)
   b.Head.rotateY(k*(-.13+.14*sin(8*age)*speak))
   b.Head.rotateX(-.04-.128*wave)
   face(b,age,speak,-1.25*anger*k)
   for(const side of ['L','R'])b[side+'InnerEyebrow'].position.y-=.008*wave
   space(b)
   rest(b,scale,1,.33,1.07,.469)
   target.set(-.28+.125*wave,1.099+.365*wave,.46-.096*wave).divide(scale).sub(chest).applyQuaternion(inverse)
   wrist.setFromEuler(angle.set(-1.656-1.42*wave,1.34+.42*wave,.24*wave)).premultiply(inverse)
   return plant(b,-1)
  }
  const talk=pulse(t%9,.4,1.1,4.55,5.1)
  const turn=.47*sin(.74*t)-.19
  b.Spine.rotateX(.094)
  b.Head.rotateY(turn)
  b.Head.rotateX(-.038)
  b.Head.rotateZ(.05)
  face(b,t,talk,.8)
  counter(b,scale,talk*(.68+.26*sin(t*4.4)))
 })
 keeper.geometry=keeper.geometry.clone()
 extras.push(keeper.geometry,dressBartender(keeper))
 yield

 function atBar(index,z,{body,skin,hair,hairColor,outfit,width,size,role}){
  const side=index?1:-1
  const yaw=role?(role==='red'?-.9:-1.04):-PI/2+.24*side
  const mesh=add(role||'En la barra',-.52,z,yaw,body,skin,hair,hairColor,outfit,0,width,size,(b,scale,t)=>{
   let k=pulse((t+index*5.3)%(10.7+index),.9,1.92,3.01,4.1)
   let speaking=(1-k)*pulse(t%6,1,1.5,3,3.6),turn=0,gesture=0
   if(role&&panorama!=null){
    // El guardia que habla mira al jugador y gesticula con la mano libre.
    // Solo el compañero se lleva el vaso a la boca durante ese plano.
    const {age,line}=panorama,local=age-line.start,active=role===line.role
    k=line.role&&!active?pulse(local,.65,1.83,2.77,3.92):0
    speaking=active?pulse(local,0,.26,line.text.length/10,line.text.length/10+.55):0
    turn=active?pulse(age,line.start,line.start+.55,line.end-.6,line.end):0
    gesture=speaking*(.48+.18*sin(4*local))
   }
   b.Spine.rotateX(.088*(1-k))
   if(turn)b.Spine2.rotateY(.48*turn)
   b.Head.rotateX(-.065*(1-k))
   b.Head.rotateY((role?.58+.48*turn:.29*side)*(1-k))
   face(b,t,speaking,.42*(1-k))
   space(b)
   rest(b,scale,1,role?.11+.15*gesture:.232,1.07,role?.59-.22*gesture:.435+.053*side,gesture)
   drink(b,t,k)
  },false,role)
  mesh.geometry=mesh.geometry.clone()
  const glass=serveBeer(mesh,mesh.parent.userData.joints.R_Hand)
  extras.push(mesh.geometry,...glass.children.flatMap(m=>[m.geometry,m.material]))
 }
 atBar(0,barDrinkers[0],{body:0,skin:3,hair:2,hairColor:1,outfit:8,width:1.04,size:1.014})
 atBar(1,barDrinkers[1],{body:1,skin:1,hair:9,hairColor:2,outfit:9,width:.96,size:.985})
 yield

 function sitting(b,s,body){
  for(const side of ['L_','R_']){
   const sign=side==='L_'?1:-1
   const angle=.13*sign*s
   b[side+'Thigh'].rotation.set(-1.5,sign*(body?.04:.15),0)
   b[side+'Calf'].rotation.set(1.54+angle,0,0)
   b[side+'Foot'].rotation.set(-.04-angle,0,0)
  }
 }
 function seat(z,s,body,skin,hair,hairColor,glasses,size,phase){
  const y=.54-.895*size
  const mesh=add('De tertulia',1.86+.79*s,z,-s*PI/2,body,skin,hair,hairColor,0,glasses,size,size,(b,scale,t)=>{
   t+=phase
   const talking=pulse((t+(s>0?4.8:0))%9.6,.18,.84,3.72,4.58)
   const beat=talking*(.58+.21*sin(4*t)+.16*sin(6.6*t))
   sitting(b,s,body)
   b.Spine.rotateX(.10+.068*talking)
   b.Spine2.rotateY(.083*sin(t+phase))
   b.Head.rotateX(-.16+.05*sin(3*t))
   b.Head.rotateY(.12*sin(t))
   face(b,t,talking,.68)
   space(b)
   rest(b,scale,-1,-.2,.76-y,.345,s>0?.17*beat:beat)
   rest(b,scale,1,.18,.76-y,.354,s>0?beat:.17*beat)
  },true)
  // Dos jerséis a rayas en el otro lado de las mesas. Se reutiliza
  // el mismo programa de sombreado y se evita repetir la ropa de la barra.
  if(s<0)return
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const g=canvas.getContext('2d')
  g.fillStyle=body?'#b77638':'#263853';g.fillRect(0,0,256,256)
  g.fillStyle=body?'#684426':'#59728b'
  for(let i=0;i<5;i++){
   g.fillRect(0,47+17*i,224,body?3:6)
   g.fillRect(224,(47+17*i)*.78,32,body?2:5)
  }
  g.fillStyle='#374254';g.fillRect(0,155,224,101)
  const map=new T.CanvasTexture(canvas),base=mesh.material.onBeforeCompile
  map.colorSpace=T.SRGBColorSpace
  map.flipY=false
  extras.push(map)
  mesh.material.onBeforeCompile=(shader,renderer)=>{
   base(shader,renderer)
   shader.uniforms.uniformMap.value=map
  }
 }
 seat(barTables[1],-1,1,2,7,1,0,.98,0)
 seat(barTables[1],1,0,1,2,5,3,1,0)
 yield
 seat(barTables[2],-1,0,2,1,0,0,1.015,2.4)
 seat(barTables[2],1,1,1,10,3,0,.97,2.4)
 yield

 const {fans,tiles}=backgroundGames(group,extras)
 yield
 function player(cards,i,body,skin,hair,hairColor,outfit,glasses,size){
  const table=barTables[cards?1:2],yaw=i*PI/2,y=.54-.895*size
  const side=cards?1:-1,prop=cards?fans[i]:tiles[i]
  const rotation=new T.Quaternion(),tilt=new T.Euler()
  const mesh=add(cards?'Al mus':'Al dominó',boardX-.79*sin(yaw),table-.79*cos(yaw),yaw,
   body,skin,hair,hairColor,outfit,glasses,size,size,(b,scale,t)=>{
    const time=(t+i*(cards?3.29:3.71))%(cards?13.16:14.84)
    const bet=pulse(time,.55,1.18,2.2,2.97),reply=pulse(time,4,4.41,5.08,5.91)
    const beat=sin(3.1*t+i),talking=cards?bet:reply
    sitting(b,(i%2?1:-1)*.61,body)
    b.Spine.rotateX(.148+.117*bet)
    b.Spine2.rotateY(.071*beat+.093*reply)
    b.Head.rotateX((cards?.21:.35)-.35*talking+.055*sin(2*t+i))
    b.Head.rotateY(.32*reply-.14*beat)
    face(b,t,talking,.37+.41*reply)
    space(b)
    // Cuatro naipes en abanico en la mano izquierda. En el dominó
    // sacan una ficha de la fila, la miran y la vuelven a cuadrar.
    if(cards){
     const raise=.017*beat-.06*bet
     target.set(.094+.031*beat,1.042+raise-y,.367+.026*beat)
     wrist.setFromEuler(angle.set(-1.18+raise*2,-.045,-1.16+.19*beat))
    }else{
     target.set(-.086-.036*bet,.804+.115*bet-y,.42-.039*bet)
     wrist.setFromEuler(angle.set(-1.58-.36*bet,1.41,.03))
     rotation.setFromEuler(tilt.set(.59*bet,PI+.28*bet*beat,.11*bet))
     prop.quaternion.copy(wrist).invert().multiply(rotation)
    }
    target.divide(scale).sub(offset.copy(prop.position).applyQuaternion(wrist)).sub(chest).applyQuaternion(inverse)
    wrist.premultiply(inverse)
    plant(b,side)
    const tap=bet*(.47+.28*sin(6.6*t))
    rest(b,scale,-side,-side*(.205-.07*tap),.766-y,.345+.17*tap,cards?tap:reply*.32)
   },true)
  const hand=mesh.parent.userData.joints[cards?'L_Hand':'R_Hand']
  if(cards){
   // El canto inferior queda entre el pulgar y los demás dedos. La
   // baraja gira en bloque con la muñeca, sin atravesar la palma.
   prop.position.set(body?-.022:-.025,-.091,.081)
   prop.rotation.set(PI/2,-PI/2,0)
  }else prop.position.set(.036,-.09,0)
  hand.add(prop)
 }
 player(true,0,0,2,2,5,8,3,1)
 player(true,1,1,1,9,2,7,0,.976)
 yield
 player(true,2,0,3,1,0,0,4,.97)
 player(true,3,0,2,4,1,6,0,1.015)
 yield
 player(false,0,0,2,0,5,9,3,1.02)
 player(false,1,0,1,3,2,0,0,1.01)
 yield
 player(false,2,1,3,7,0,8,0,.986)
 player(false,3,0,1,2,5,7,0,.976)
 yield

 let patrol=false,panorama
 function update(t,guards=false,age,p){
  if(guards&&!patrol){
   atBar(2,barPatrol[0],{role:'guard'})
   atBar(3,barPatrol[1],{role:'red'})
   patrol=true
  }
  panorama=age
  for(const {a,animate,role} of actors){
   if(role)a.visible=guards
   if(a===keeper.parent&&visitKeeper(a,p,t))continue
   if(a.visible)animate(stand(a,t),a.children[0].scale,t)
  }
 }
 update.dispose=()=>{
  for(const {a} of actors){a.removeFromParent();a.userData.dispose()}
  for(const resource of [contact.map,contact,floor,...extras])resource.dispose()
 }
 update(0)
 return update
}

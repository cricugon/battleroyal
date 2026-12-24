import * as T from 'three'
import {machineParts} from './machineParts.js'
import {eye,slab} from './shared/fair.js'
import {OUTRO_SECONDS,PERFORMANCE_AT,PERFORMANCE_SECONDS} from './shared/fiesta.js'
import {walkingY} from './walking.js'
import {makePerson} from './models.js'
import {detailed} from './quality.js'
import {poseSmokingAvatar} from './smokingView.js'
import {holdGuitar} from './fiestaActors.js'
import {armIK} from './online/avatarArms.js'
import {face,frame,lips,narrow,pulse,reach,setAt,shot,stand,talk} from './fiestaMotion.js'

const {sin,cos,PI}=Math
const {lerp:mix,smoothstep:step}=T.MathUtils
const base={x:eye[0],z:eye[1]+1.4,y:slab,yaw:PI}
const top=.192
// La primera palma está a 135 ms del comienzo de la toma.
const lastNote=PERFORMANCE_AT+PERFORMANCE_SECONDS
const rhythm=t=>(t-PERFORMANCE_AT-.135)*PI/.3775
const dark=0x202335,gold=0xfeb749,cherry=0xbc213e,steel=0xc6c9d2
const bulbs=[0xffbd54,0xff658a,0x55eceb,0xfff0a3]

function backdrop(){
 const c=document.createElement('canvas')
 c.width=1024;c.height=384
 const g=c.getContext('2d')
 const gradient=g.createLinearGradient(0,0,0,384)
 gradient.addColorStop(0,'#26112b');gradient.addColorStop(1,'#670d30')
 g.fillStyle=gradient;g.fillRect(0,0,1024,384)
 g.strokeStyle='#faa746';g.lineWidth=4
 g.strokeRect(12,12,1000,360)
 for(const x of [115,909]){
  g.save();g.translate(x,160)
  for(let i=0;i<16;i++){
   g.rotate(PI/8)
   g.fillStyle=i%2?'#fec94c':'#df395b'
   g.beginPath();g.moveTo(-7,42);g.lineTo(0,96);g.lineTo(7,42);g.fill()
  }
  g.fillStyle='#ffae4a';g.beginPath();g.arc(0,0,32,0,2*PI);g.fill()
  g.restore()
 }
 g.textAlign='center'
 g.fillStyle='#fcba4c';g.font='bold 34px Arial'
 g.fillText('F E R I A    Y    F I E S T A S',512,76)
 g.font='italic 900 142px Georgia, serif'
 g.fillStyle='#d63255';g.fillText('Robledo',512,214,571)
 g.fillStyle='#fff0c1';g.fillText('Robledo',512,205,571)
 for(const x of [253,771]){
  g.beginPath();g.moveTo(x-25,127);g.lineTo(x,122);g.lineTo(x+6,91);g.lineTo(x+11,122)
  g.lineTo(x+32,128);g.lineTo(x+10,134);g.lineTo(x+6,157);g.lineTo(x+1,134);g.fill()
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 return tex
}

function scenery(group){
 const parts=machineParts(),{rod,box,part,join}=parts
 const materials=new Set(),geometries=new Set()
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.74})
 function place(parent,geometry,mat=paint){
  const mesh=new T.Mesh(geometry,mat)
  parent.add(mesh)
  materials.add(mat);geometries.add(geometry)
  return mesh
 }
 // El tablado de las casetas queda bajo el lucernario. Todo el montaje
 // rígido forma dos mallas, incluida la cadena de bombillas sobre el público.
 box(dark,0,.089,0,6.34,.178,2.52)
 box(cherry,0,.085,1.26,6.3,.15,.02)
 for(let i=0;i<22;i++)box(i%2?0x945333:0xb26b47,(i-10.5)*.288,.185,0,.285,.014,2.52)
 for(const s of [-1,1]){
  const x=s*2.85
  for(const z of [-1.12,-.93])rod(steel,x,top,z,x,2.89,z,.027)
  for(let i=0;i<11;i++)rod(steel,x,.22+i*.24,-1.12,x,.46+i*.24,-.93,.014)
  box(0x731432,2.66*s,1.5,-1.22,1.16,2.63,.045)
  for(let i=0;i<8;i++)rod(i%2?0x7a152d:cherry,(2.21+i*.13)*s,top,-1.17,(2.21+i*.13)*s,2.86,-1.17,.075)
  box(dark,x,.38,.43,.58,.38,.55,.03)
  rod(dark,x,.4,.43,x,1.15,.43,.032)
  rod(dark,x,2.5,-1,x,2.5,-.69,.184,16)
  box(dark,s*1.56,top+.076,1.13,.53,.17,.27,.02,.34)
 }
 for(const z of [-1.12,-.93])rod(steel,-2.85,2.86,z,2.85,2.86,z,.026)
 // Pie de jirafa por la izquierda para que Rafa pueda cantar sin
 // soltar la guitarra ni chocar con el pie al rasguear.
 rod(dark,-2.02,top,.78,-2.02,top+.035,.78,.146,16)
 rod(dark,-2.02,top,.78,-2.02,1.19,.78,.015)
 rod(steel,-2.02,1.18,.78,-2.02,1.5,.78,.011)
 rod(dark,-2.13,1.47,.85,-1.63,1.58,.48,.012)
 rod(dark,-1.73,1.54,.55,-1.55,1.64,.42,.018)
 part(new T.SphereGeometry(.038,12,9),steel,-1.55,1.64,.42)
 place(group,join())
 const bulbMaterial=new T.MeshBasicMaterial({vertexColors:true})
 for(const s of [-1,1]){
  rod(bulbs[s>0?1:2],2.85*s,2.5,-.69,2.85*s,2.5,-.678,.14,18)
  for(let i=0;i<=17;i++)part(new T.SphereGeometry(.044,7,5),bulbs[i%4],2.85*s,.235+i*.14,-.91)
 }
 for(let i=0;i<=21;i++)part(new T.SphereGeometry(.046,7,5),bulbs[i%4],-2.73+i*.26,2.86,-.908)
 for(let i=0;i<=17;i++)part(new T.SphereGeometry(.059,7,5),bulbs[i%4],-4.25+.5*i,2.96-.19*sin(PI*i/17),3.7)
 place(group,join(),bulbMaterial)
 const sign=place(group,new T.PlaneGeometry(4.5,1.79),new T.MeshBasicMaterial({map:backdrop()}))
 sign.position.set(0,1.902,-1.09)
 // El mango cruza la palma derecha. La rejilla queda por encima del pulgar.
 rod(dark,.034,-.077,-.079,.034,-.106,.13,.018,12)
 rod(0xe74a46,.034,-.099,.082,.034,-.101,.098,.021)
 part(new T.SphereGeometry(.038,12,9),steel,.034,-.106,.13)
 const mic=join()
 part(new T.CylinderGeometry(.039,.03,.118,12),0xec9928,0,0,0)
 rod(0xffe6af,0,.043,0,0,.058,0,.039,12)
 rod(0xfaf8ef,0,.058,0,0,.064,0,.042,12)
 const cup=join()
 const flash=detailed?170:85
 const rain=new T.InstancedMesh(new T.PlaneGeometry(.028,.063),new T.MeshBasicMaterial({side:T.DoubleSide}),flash)
 const flake=new T.Object3D()
 group.add(rain)
 for(let i=0;i<flash;i++)rain.setColorAt(i,new T.Color(bulbs[i%4]))
 rain.frustumCulled=false
 function flutter(t){
  for(let i=0;i<flash;i++){
   const h=(i*.373+t*(.24+.074*sin(i*7.7)))%1
   flake.position.set(-3.85+(i*.317%1)*7.7+.33*sin(h*10+i),3.02-3*h,.24+(i*.441%1)*1.61+.16*cos(h*13+i))
   flake.rotation.set(i+.56*t,i+13*h,21*h-i)
   flake.updateMatrix()
   rain.setMatrixAt(i,flake.matrix)
  }
  rain.instanceMatrix.needsUpdate=true
 }
 function dispose(){
  for(const g of geometries)g.dispose()
  for(const m of materials){m.map?.dispose();m.dispose()}
  rain.material.dispose();rain.geometry.dispose();rain.dispose()
 }
 function prop(body,sing){
  const b=body.userData.joints
  if(!sing)return place(b.Spine2,cup)
  // Solo el alguacil comparte malla con actores fuera de esta escena.
  const mesh=body.children[0]
  if(body.name==='alguacil')geometries.add(mesh.geometry=mesh.geometry.clone())
  graspMic(mesh,b.R_Hand)
  return place(b.R_Hand,mic)
 }
 return {prop,flutter,dispose}
}

// Este esqueleto no tiene falanges. Cerrar los cuatro dedos alrededor
// del mango una sola vez en las coordenadas locales de la palma.
function graspMic(mesh,hand){
 const {bones,boneInverses}=mesh.skeleton,index=bones.indexOf(hand)
 const local=boneInverses[index],bind=local.clone().invert()
 const {position,normal,skinIndex}=mesh.geometry.attributes,p=new T.Vector3()
 for(let i=0;i<position.count;i++){
  if(skinIndex.getX(i)!==index)continue
  p.fromBufferAttribute(position,i).applyMatrix4(local)
  const y=-.088-.14*p.z,a=(y-p.y)/.036
  if(a<=0)continue
  const r=Math.max(.017,.034-p.x+.019*step(a,0,2))
  p.set(.034-r*cos(a),y-r*sin(a),p.z).applyMatrix4(bind)
  position.setXYZ(i,p.x,p.y,p.z)
  p.fromBufferAttribute(normal,i)
  normal.setXYZ(i,p.x*cos(a)-p.y*sin(a),p.y*cos(a)+p.x*sin(a),p.z)
 }
}
const lip=new T.Vector3()
// El trío tiene mallas de vestuario propias. Separar los dos bordes
// del labio en esas mallas conserva la dentadura y las comisuras del rig.
function singingMouth(body){
 const mesh=body.children[0],g=mesh.geometry,{cut}=g.attributes
 const delta=new T.BufferAttribute(new Float32Array(3*cut.count),3)
 const mm=.001/mesh.skeleton.boneInverses[0].elements[5]
 for(let i=0;i<cut.count;i++){
  const x=cut.getX(i),y=cut.getY(i),side=Math.abs(x)
  if(cut.getW(i)>0||cut.getZ(i)<70||side>48||y< -42||y>36)continue
  const seam=22.15+(.07-.125*Math.sign(x))*step(side,2,8)-.23*step(side,11,16)
  const lower=1-step(y,seam-.02,seam+.02)
  const chin=step(y,-42,-6)*(1-step(side,16,48))
  const lips=(1-step(side,8,24))*(1-step(Math.abs(y-seam),2,12))
  delta.setY(i,mm*(2.5*lips-lower*(9*chin+7*lips)))
 }
 g.morphTargetsRelative=true
 g.morphAttributes.position=[delta]
 mesh.updateMorphTargets()
 return mesh.morphTargetInfluences
}
function drink(body,t,cup){
 const b=body.userData.joints
 const k=pulse(t%7,1.25,2.11,3.54,4.12)
 b.Head.rotateX(-.32*k)
 lips(b,lip)
 const r=-.82*k
 cup.rotation.x=r
 cup.position.set(mix(-.29,lip.x,k),mix(-.17,lip.y-.06*cos(r),k),mix(.29,lip.z-.063*sin(r)+.016,k))
 const p=cup.position
 reach(b,-1,p.x-.024,p.y,p.z)
}
const wrist=new T.Vector3(),grip=new T.Quaternion(),tilt=new T.Euler()
function singIntoMic(b,t,i,phase,finish){
 // Bajar el micro al respirar entre frases y al despedirse. La mano
 // izquierda queda libre para marcar el compás y saludar al público.
 const sway=sin(phase*.5+i),beat=cos(phase+i*.69)
 const breath=pulse((t+i*2.7)%7.55,.18,.69,1.08,1.56)
 const down=.44*breath*(1-finish)+finish
 wrist.set(-.112+.018*sway-.113*down,.135+.014*beat-.335*down,.267+.018*sway+.059*sin(PI*down))
 armIK(b.R_UpperArm,b.R_Forearm,wrist,-1,0,0)
 // La muñeca gira en el espacio del pecho, sin deslizar el micro
 // entre los dedos al doblarse el codo.
 tilt.set(-2.51+.067*beat+1.14*down,0,-.49+.12*sway-.05*down,'ZXY')
 grip.copy(b.R_Clavicle.quaternion).multiply(b.R_UpperArm.quaternion).multiply(b.R_Forearm.quaternion).invert()
 b.R_Hand.quaternion.setFromEuler(tilt).premultiply(grip)
}
function dance(body,t,i,action,prop,finish=0,mouth){
 const phase=rhythm(t)+.23*sin(i*1.82)
 const k=sin(phase),rock=sin(.5*phase+i*1.82),beat=.5+.5*cos(2*phase)
 const b=stand(body,t)
 const sing=action==='mic',high=action==='high',guitar=action==='guitar'
 const sway=(sing?.13:.075)*(1-finish)
 b.Pelvis.position.y-=.03*beat*(1-finish)
 b.Spine.rotateZ(sway*rock)
 b.Spine2.rotateY(.14*k*(1-finish))
 b.Head.rotateZ(-.07*k*(1-finish))
 b.Head.rotateX((.053*sin(phase*2)-.112*Number(sing))*(1-finish))
 if(finish){
  const bow=pulse(t-.07*i,lastNote,lastNote+.64,lastNote+1,lastNote+1.79)
  b.Spine.rotateX((guitar?.17:.4)*bow)
  b.Head.rotateX(.22*bow)
 }
 if(mouth){
  const open=(1-finish)*(.5+.32*sin(2*phase+.86*sin(phase))+.18*sin(phase))
  mouth[0]=open
  b.Head.rotateX(-.06*open)
  if(guitar)b.Spine.rotateX(.067)
 }
 face(b,t,(sing||mouth?1:.4)*(1-finish),.96)
 for(const s of [-1,1]){
  const side=s>0?'L_':'R_'
  const knee=(.27*beat+.087*s*rock)*(1-finish)
  b[side+'Thigh'].rotateX(-knee)
  b[side+'Calf'].rotateX(knee*1.86)
  b[side+'Foot'].rotateX(-knee*.86)
  if(sing&&s<0)continue
  if(action==='clap'){
   // Las palmas se encuentran junto a una mejilla y se vuelven a abrir.
   const spread=.022+.187*(1-beat)
   reach(b,s,.088*rock+s*spread,.09+.07*rock,.398)
   b[side+'Hand'].rotateX(-.71)
  }else if(sing){
   const raise=.5+.5*sin(.33*phase+2*i)
   reach(b,s,.32+.11*rock,.025+.39*raise+.05*k,.42-.088*raise)
   b.L_Hand.rotateY(.37*rock)
   if(finish)reach(b,s,.37+.12*sin(t*7+i),.64,.188,finish)
  }else if(high){
   const f=.53+.41*sin(phase*.5+s+i)
   b[side+'UpperArm'].rotateZ(s*(.55+f))
   b[side+'UpperArm'].rotateX(-.61-.67*f)
   b[side+'Forearm'].rotateX(-1.35+.44*k*s)
   b[side+'Hand'].rotateZ(.41*sin(phase*2))
  }else{
   b[side+'UpperArm'].rotateZ(s*(.29+.17*rock))
   b[side+'UpperArm'].rotateX(-.25+.41*k*s)
   b[side+'Forearm'].rotateX(-.84-.35*k*s)
  }
 }
 if(guitar)holdGuitar(body,2*phase/15.8,t<lastNote)
 if(action==='cup')drink(body,t+i,prop)
 if(action==='smoke')poseSmokingAvatar(prop,1000*((t-.58)%7.2),3)
 if(sing)singIntoMic(b,t,i,phase,finish)
}

function shots(t,mayor){
 const p=narrow()
 // Contraplano desde el borde del escenario y regreso junto al público.
 if(t<11){
  const k=step(t,6.7,11)
  return shot(base,1.48-1.6*k,2.93-.81*k,6.85-3*k,1.3,1.36,1.96)
 }
 if(t<16)return frame(base,mayor,1.23-.37*step(t,11,16),-.39+.099*(t-11),-.083)
 if(t<20){
  const k=step(t,16,20)
  return shot(base,-1.53+2.7*k,2.62-.5*k,1.15,-.34,1.43,5.55)
 }
 if(t<25){
  const k=step(t,20,25)
  return shot(base,1.23-1.57*k,1.7+.31*k,3.41+.34*p,1.55-1.49*k,1.49,1.98-1.4*k)
 }
 if(t<29){
  const k=step(t,25,29)
  return shot(base,-1.27+.94*k,1.42+.36*k,2.64-.6*k+.54*p,-.44,1.6,.59)
 }
 if(t<32.3)return shot(base,-2.28+.18*(t-29),1.84,2.83+p,-1.25,1.44,.14)
 if(t<36.6){
  const k=step(t,32.3,36.6)
  return shot(base,.035+1.02*k,1.74-.34*k,2.02+.46*k+.48*p,.45,1.62,.63)
 }
 if(t<39.4)return shot(base,.08-.23*(t-36.6),2.02,3.25+1.2*p,.05,1.47,.56)
 if(t<42.9){
  const k=step(t,39.4,42.9)
  return shot(base,-2.42+.86*k,1.61,2.02-.84*p,-2.3+1.06*k,1.4,3.69)
 }
 // De la mano de Rafa a su voz, y la respuesta de los otros dos.
 if(t<46.5){
  const k=step(t,42.9,46.5)
  return shot(base,-1.14+.15*k,1.4+.46*k,1.18-.17*k+.48*p,-1.52,1.34+.35*k,.26)
 }
 if(t<50){
  const k=step(t,46.5,50)
  // En vertical, abrir desde el lateral para que quepan los dos
  // manteniendo la cámara entre el tablado y Fabio.
  return shot(base,1.24+.85*k-p*(.82+.45*k),1.77-.23*k,1.41+.32*p,1.5+.32*k+p*(.25-.3*k),1.63,.13)
 }
 // Una pasada por la otra mitad de la pista antes de volver al dúo.
 if(t<53.5){
  const k=step(t,50,53.5)
  return shot(base,.09+1.12*k,1.55+.74*k,2.47,1.4+.84*k,1.4,4.87)
 }
 const wide=lastNote-.65
 if(t<wide){
  const k=step(t,53.5,wide)
  return shot(base,-1.17+1.4*k,1.15+.46*k,2.74+.72*p,-.395+.45*k,1.16+.24*k,.56)
 }
 const k=step(t,wide,OUTRO_SECONDS)
 return shot(base,.17-1.11*k,2.11+.77*k,3.63+3.16*k,0,1.26,.42)
}

// Solo se instancia al llegar al plano de la fiesta. Los figurantes usan
// las texturas compartidas del tráfico y ningún cuerpo de colisión.
export function createParty(cast){
 const {root,actor,gear}=cast
 setAt(root,base.x,base.y,base.z,base.yaw)
 const stage=scenery(root),people=[]
 function guest(body,action,x,y,z,yaw){
  const b=body.userData.joints
  const mouth=action==='guitar'||body.name==='violet'||body.name==='slim'?singingMouth(body):null
  const prop=action==='smoke'?{body,posture:0,chest:b.Spine2,armL:b.L_UpperArm,armR:b.R_UpperArm,
   foreL:b.L_Forearm,foreR:b.R_Forearm,target:{smoke:{kind:'cigarette',started:0}}}:
   action==='cup'||action==='mic'?stage.prop(body,action==='mic'):null
  setAt(body,x,y,z,yaw)
  people.push({body,action,x,yaw,prop,mouth})
 }
 const mayor=setAt(actor('fabio'),1.73,.02,2.06,-.18)
 for(const side of [-1,1])setAt(gear((side+1)/2),side*2.85,1.1,.43,-.21*side)
 setAt(gear(2),-2.21,top,-.23,-.52)
 guest(actor('guitar'),'guitar',-1.53,top,.16,.22)
 guest(actor('teniente'),'mic',-.445,top,.57,.055)
 guest(actor('alguacil'),'mic',.436,top,.59,-.068)
 guest(actor('violet'),'mic',1.45,top,.24,-.23)
 guest(actor('slim'),'clap',2.22,top,-.28,-.43)
 const roles=['cup','high','high','clap','dance','cup','clap','high','dance','clap']
 const rows=[[-2.38,-1.27,2.94],[-3.4,-2.11,-.95,.51,1.78,3.03],[-3.69,-2.48,-1.33,-.25,1.2,2.41,3.64],
  [-3.34,-2.03,-.89,.57,1.93,3.34],[-4.03,-2.52,-1.42,-.33,1.07,2.32,3.76]]
 let n=0
 for(const [j,row] of rows.entries()){
  if(!detailed&&j===4)break
  for(const x of row){
   const person=makePerson(2+n*5)
   person.children[0].castShadow=false
   cast.shade(person)
   root.add(person)
   const z=3.63+1.04*j+.12*sin(n*65)
   const yaw=PI+.24*sin(n*17)-x*.18
   // La última fila está al pie de las escaleras. Dejar libres los pilares.
   if(j===0&&n<2)person.scale.setScalar(1.035)
   guest(person,n===1?'smoke':roles[n%roles.length],x,walkingY(base.x-x,base.z-z)-slab+.017,z,yaw)
   n++
  }
 }
 function update(t,voice){
  const point=pulse(t,16.9,18,24,25.4)
  mayor.rotation.y=-.23-.95*point-2.27*step(t,24,26)
  const b=stand(mayor,t)
  if(t<25)talk(b,t,voice,{wave:pulse(t,7,7.6,9,10),show:point,open:pulse(t,12.3,13,14.4,15.2)})
  else dance(mayor,t,0,'clap')
  const farewell=step(t,lastNote-.28,lastNote+.32)
  for(const [i,p] of people.entries()){
   const {body,x,yaw,action,prop,mouth}=p
   if(i>=5&&p.last!=null&&t>=p.last&&t-p.last<.041)continue
   p.last=t
   const finish=i<5?farewell:0,sway=1-finish
   body.position.x=x+sway*(action==='guitar'?.03:.072)*sin(.5*rhythm(t)+i)
   body.rotation.y=yaw+sway*.109*sin(2.4*t+i)
   dance(body,t,i,action,prop,finish,mouth)
  }
  stage.flutter(t)
  return shots(t,mayor)
 }
 function dispose(){
  for(const {body,action,prop} of people.slice(5)){
   if(action==='smoke')prop.smoking?.dispose()
   body.children[0].skeleton.dispose()
  }
  stage.dispose()
 }
 return {update,dispose}
}

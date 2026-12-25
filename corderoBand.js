import * as T from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {skinColors} from './online/avatarCatalog.js'
import {machineParts} from './machineParts.js'
import {face,lips,pulse,reach,setAt,stand} from './fiestaMotion.js'

const {PI,sin,cos}=Math
const cream=0xffefc6,brass=0xffb521,gold=0xffde74,steel=0xe3e8eb,blue=0x15539b

// Un polo de manga corta con las letras en la espalda y la insignia al pecho.
function polo(body,skin){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 canvas.width=canvas.height=512
 g.scale(.5,.5)
 const fill=(color,...rect)=>{g.fillStyle=color;g.fillRect(...rect)}
 fill('#156bca',0,0,1024,1024)
 fill('#262639',0,620,895,404)
 fill('#163b7d',0,602,895,21)
 fill('#12336f',896,240,128,63)
 fill('#fbf0b3',896,255,128,7)
 fill(skinColors[skin],896,295,128,730)
 for(const s of [-1,1]){
  g.fillStyle='#ffde77'
  g.beginPath();g.moveTo(224,137);g.lineTo(224+74*s,0);g.lineTo(224+91*s,170);g.fill()
  g.fillStyle='#142e61'
  g.beginPath();g.moveTo(224,131);g.lineTo(224+78*s,0);g.lineTo(224+89*s,163);g.fill()
 }
 fill('#133673',211,85,24,139)
 for(const y of [114,157,200])fill('#fff5cc',219,y,9,10)
 g.textAlign='center'
 g.fillStyle='#ffe798';g.beginPath();g.arc(308,242,45,0,2*PI);g.fill()
 g.fillStyle='#142e61';g.beginPath();g.arc(308,242,39,0,2*PI);g.fill()
 for(const [text,x,y,w,font] of [['♫',308,261,64,55],['CHARANGA',672,217,339,64],['♫',672,338,156,111],['ROBLEDO',672,419,299,58]]){
  g.fillStyle='#fff4c4';g.font='900 '+font+'px Arial';g.fillText(text,x,y,w)
 }
 const map=new T.CanvasTexture(canvas),material=body.children[0].material
 map.colorSpace=T.SRGBColorSpace
 map.flipY=false
 const compile=material.onBeforeCompile
 material.onBeforeCompile=(shader,renderer)=>{
  compile(shader,renderer)
  shader.uniforms.uniformMap.value=map
  shader.uniforms.lining.value.set('#142e61')
 }
 return map
}

// El origen de los metales es la boquilla. El pabellón está abierto y
// la vara tiene una segunda malla para que la mano guíe sus dos tubos.
function horn(long){
 const {rod,part,join}=machineParts()
 const bend=(x,y,z,r,angle)=>part(new T.TorusGeometry(r,.009,7,13,PI)
  .rotateZ(angle).rotateY(PI/2),brass,x,y,z)
 rod(steel,0,0,0,0,0,.026,.014,14)
 rod(brass,0,0,.023,0,0,long?.55:.359,.009)
 const x=long?.105:.048,y=long?.043:.036,z=long?.632:.482
 const shape=[[.011,-.312],[.015,-.152],[.021,-.085],[.032,-.041],[.049,-.015],[.071,0],
  [.071,-.004],[.05,-.019],[.035,-.044],[.025,-.091],[.018,-.154],[.014,-.31]]
 const r=long?1.54:1
 part(new T.LatheGeometry(shape.map(([a,b])=>new T.Vector2(a*r,b)),28).rotateX(PI/2),brass,x,y,z)
 part(new T.TorusGeometry(.071*r,.004,6,32),gold,x,y,z)
 rod(0x603104,x,y,z-.154,x,y,z-.151,.014*r,16)
 if(long){
  rod(brass,x,y,-.235,x,y,z-.3,.013)
  rod(brass,x,y-.125,-.235,x,y-.125,.12,.012)
  bend(x,y-.0625,-.235,.0625,-PI/2)
  rod(gold,x,-.093,-.159,x,.053,-.159,.006)
  rod(brass,x,-.082,.12,0,-.116,.12,.013)
  rod(gold,0,-.116,.12,0,-.116,.55,.009)
  rod(gold,0,-.116,.123,0,0,.123,.009)
  const instrument=join()
  for(const a of [-.116,0])rod(steel,0,a,.258,0,a,.746,.011)
  bend(0,-.058,.746,.058,PI/2)
  rod(gold,0,-.116,.266,0,0,.266,.009)
  return [instrument,join()]
 }
 bend(0,-.056,.359,.056,PI/2)
 rod(brass,0,-.112,.359,x,-.112,.093,.009)
 rod(brass,x,.036,.093,x,.036,z-.31,.01)
 bend(x,-.038,.093,.074,-PI/2)
 for(let i=0;i<3;i++){
  const d=.159+i*.037
  rod(gold,.024,-.13,d,.024,.021,d,.016,12)
  rod(steel,.024,.021,d,.024,.052,d,.006)
  rod(cream,.024,.049,d,.024,.056,d,.015,10)
  rod(brass,.024,-.049,d,.085,-.049,d,.007)
 }
 return [join()]
}

function drums(big){
 const {rod,part,join}=machineParts()
 const r=big?.241:.179,h=big?.139:.088
 const line=(color,x,z,a,b,w,n)=>big?rod(color,a,x,z,b,x,z,w,n):rod(color,x,a,z,x,b,z,w,n)
 line(blue,0,0,-h,h,r,28)
 line(brass,0,0,-.009,.009,r+.002,28)
 for(const s of [-1,1]){
  line(steel,0,0,(h-.02)*s,h*s,r+.004,28)
  line(cream,0,0,h*s,(h+.002)*s,r-.009,28)
  for(let i=0;i<10;i++){
   const a=i*PI/5,x=(r+.002)*cos(a),z=(r+.002)*sin(a)
   line(steel,x,z,0,h*s,.005)
   line(gold,x,z,.024*s,(h-.025)*s,.007)
  }
  rod(0x182438,.157*s,.441,-.343,.098*s,h,-.072,.013)
  rod(0x182438,.157*s,.441,-.343,.148*s,.405,-.468,.013)
 }
 const shell=join()
 rod(0xe4ab69,0,0,-.056,0,0,.288,big?.012:.007)
 part(new T.SphereGeometry(big?.045:.009,10,7),big?cream:0xf8d68e,0,0,.288)
 return [shell,join()]
}

const grip=new T.Vector3()
function hold(b,s,attachment,x,y,z){
 grip.set(x,y,z).applyQuaternion(attachment.quaternion).add(attachment.position)
 reach(b,s,grip.x,grip.y,grip.z)
}
function playBrass(b,brass,slide,t,beat){
 const breath=.37*pulse(t%7.88,6.94,7.26,7.46,7.86)
 b.Head.rotateX(-.055+.065*sin(.25*beat)+breath)
 lips(b,brass.position)
 brass.position.z-=.006
 brass.rotation.set(-.043+.101*sin(.25*beat)+.035*sin(beat)+breath,.047*sin(.24*beat),0)
 if(slide){
  const shift=.087+.081*sin(.48*beat)+.028*sin(beat)
  slide.position.set(0,0,shift)
  hold(b,1,brass,.036,-.052,.128)
  hold(b,-1,brass,-.026,-.058,.265+shift)
 }else{
  hold(b,1,brass,.065,-.076,.206)
  hold(b,-1,brass,-.006,.052+.01*sin(beat*2),.185)
  b.R_Hand.rotateX(-.36+.19*sin(beat*2))
 }
}

function strike(b,big,drum,sticks,beat){
 drum.position.set(0,-.286,.372)
 for(let i=0;i<2;i++){
  const s=i?1:-1,stick=sticks[i],k=.5+.5*cos((big?.5:1)*beat+i*PI)
  // La maza describe un arco hasta el parche y vuelve a rebotar.
  const a=big?.26+.74*k:.78
  const x=big?s*.396:.237*s
  const y=big?-.124+.06*(1-k):-.053+.029*(1-k)
  stick.position.set(x,y,big?.171:.2)
  stick.rotation.set(big?.15+.355*k:.49-.67*(1-k),-s*a,0,'YXZ')
  reach(b,s,x,y,stick.position.z)
 }
}

export function createCharanga(cast){
 const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.38,side:T.DoubleSide})
 const shapes={trombon:horn(true),trompeta:horn(false),caja:drums(false),bombo:drums(true)}
 function musician(i,[type,x,z,yaw,body,skin,hair,color,glasses]){
  const person=cast.get('charanga'+i,()=>cast.shade(makeAvatar({body,skin,hair,hairColor:color,outfit:5,glasses})))
  const map=polo(person,skin),b=person.userData.joints
  person.name='Charanga · '+type
  setAt(person,x,.008,z,yaw)
  const attach=(parent,index)=>{
   const mesh=new T.Mesh(shapes[type][index],material)
   parent.add(mesh)
   return mesh
  }
  const prop=attach(b.Spine2,0)
  const slide=type==='trombon'?attach(prop,1):null
  const sticks=(type==='caja'||type==='bombo')?[attach(b.Spine2,1),attach(b.Spine2,1)]:null
  function move(t,phase){
   const beat=phase+.15*sin(i*1.76)
   stand(person,t)
   b.Pelvis.position.y-=.009*(1-cos(beat))
   b.Spine.rotateZ(.073*sin(.25*beat+.34*i))
   b.Spine2.rotateY(.125*sin(.25*beat+.64*i))
   b.Head.rotateX(.051*cos(.5*beat))
   face(b,t,0,.21)
   if(sticks)strike(b,type==='bombo',prop,sticks,phase)
   else playBrass(b,prop,slide,t+i,beat)
  }
  return {move,map}
 }
 const members=[
  ['trombon',.28,-3.39,.11,0,2,1,1,0],
  ['trompeta',1.25,-3.09,.34,1,1,8,2,0],
  ['caja',2.41,-3.04,.18,0,3,2,0,3],
  ['trombon',3.36,-3.47,0,0,1,2,1,0],
  ['trompeta',4.26,-3.09,-.48,0,2,1,0,0],
  ['bombo',5.56,-3.08,-.28,1,1,10,1,0]
 ].map((spec,i)=>musician(i,spec))
 return {
  update(t,beat){for(const member of members)member.move(t,beat)},
  dispose(){
   for(const member of members)member.map.dispose()
   for(const g of Object.values(shapes).flat())g.dispose()
   material.dispose()
  }
 }
}

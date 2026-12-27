import * as T from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {sitFiestaActor} from './fiestaActors.js'
import {reach} from './fiestaMotion.js'
import {piece,attach} from './corderoModel.js'
import {HUNTER} from './shared/huntTutorial.js'

// Camisa de cuadros finos, cuello con forro azul, bolsillo y pantalón gris.
function shirt(){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=1024
 const g=sheet.getContext('2d')
 function rect(c,...p){g.fillStyle=c;g.fillRect(...p)}
 function button(x,y){
  g.beginPath()
  g.arc(x,y,5,0,Math.PI*2)
  g.fillStyle='#414751'
  g.fill()
  rect('#c4cbd0',x-2,y-2,4,4)
 }
 rect('#eeeee8',0,0,1024,1024)
 for(let i=0;i<1024;i+=23){
  rect('#88909b',i,0,2,1024)
  rect('#9198a3',0,i,1024,2)
  rect('#9eabb3',i+6,0,1,1024)
  rect('#aaaeb5',0,i+6,1024,1)
 }
 rect('#77797d',0,615,890,409)
 rect('#544030',0,595,890,28)
 rect('#9c937b',196,598,56,22)
 rect('#382e29',201,601,46,16)
 rect('#d0d1d0',210,0,27,595)
 rect('#223141',201,0,46,98)
 for(const side of [-1,1]){
  g.beginPath()
  g.moveTo(224+side*22,0)
  g.lineTo(224+side*106,0)
  g.lineTo(224+side*57,115)
  g.lineTo(224+side*17,41)
  g.fillStyle='#d5dadf';g.fill()
  g.strokeStyle='#8c95a6';g.lineWidth=3;g.stroke()
  button(224+side*57,93)
 }
 for(let i=123;i<595;i+=87)button(224,i)
 rect('#798290',265,177,106,5)
 rect('#8d95a2',265,289,106,2)
 for(const x of [265,369])rect('#949dad',x,178,2,111)
 button(316,194)
 const map=new T.CanvasTexture(sheet)
 map.flipY=false
 map.colorSpace=T.SRGBColorSpace
 return map
}

function faceAndShirt(material,map){
 const initial=material.onBeforeCompile
 material.customProgramCacheKey=()=>'hunterShirt'
 material.onBeforeCompile=(shader,renderer)=>{
  initial(shader,renderer)
  shader.uniforms.uniformMap.value=map
  shader.uniforms.lining.value.set(0x243144)
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(vCut.w < -.5 && vMapUv.x > .66667 && vMapUv.y < .28){
    float x=abs(vCut.x),y=vCut.y,z=vCut.z;
    float front=smoothstep(64.,90.,z);
    float brow=(1.-smoothstep(2.,6.,abs(y-107.-.13*x+.015*pow(max(0.,x-30.),2.))))*smoothstep(5.,15.,x)*(1.-smoothstep(42.,60.,x));
    float lip=(1.-smoothstep(4.,8.,abs(y-24.)))*(1.-smoothstep(20.,29.,x));
    float moustache=(1.-smoothstep(1.,5.,abs(y-33.+.008*x*x)))*(1.-smoothstep(23.,31.,x));
    float chin=(1.-smoothstep(15.,20.,x-.49*min(y,0.)))*(1.-smoothstep(9.,13.,y+.22*x))*smoothstep(-35.,-23.,y);
    float grain=sin(x*3.1+.44*y+sin(x))*(1.-smoothstep(.2,2.,fwidth(x)));
    float stubble=(1.-smoothstep(6.,24.,y-.008*x*x))*smoothstep(-46.,-20.,y)*smoothstep(22.,50.,z);
    float hair=front*max(.89*brow,max(.64*moustache,.94*chin));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.024,.014,.011),max(hair,.24*stubble)*(1.-lip)*(.96+.09*grain));
   }`)
 }
}

export function createHunter(){
 const actor=makeAvatar({body:0,skin:2,hair:1,hairColor:0,outfit:0})
 const mesh=actor.children[0],{joints:b,dispose}=actor.userData
 actor.name=HUNTER
 const map=shirt()
 faceAndShirt(mesh.material,map)
 mesh.scale.multiply(new T.Vector3(.822,1.02,.867))
 b.Head.scale.set(1.09,1.016,1.08)
 const hair=b.Head.children.find(node=>node.isMesh).geometry.attributes.position
 for(let i=0;i<hair.count;i++){
  const y=hair.getY(i)
  if(y>.172)hair.setY(i,y-(y-.172)*.21)
 }
 // Un mechón central apenas levantado y una perilla más larga en la punta.
 attach(b.Head,piece('Cazador · perilla y flequillo',({part})=>{
  for(let i=-6;i<=6;i++){
   const s=i/6,r=Math.abs(s)
   part(new T.ConeGeometry(.008,.04-.021*r,6).rotateX(.25).rotateZ(.33*s),
    i%2?0x241d19:0x32231c,s*.038,.196-.019*r,.089)
   part(new T.ConeGeometry(.007,.036-.022*r,5).rotateX(Math.PI-.35).rotateZ(-s*.23),
    i%2?0x211815:0x2d1f1b,s*.014,-.011+.005*r,.105-.003*r)
  }
 }))
 // Prismáticos de bolsillo colgados al pecho. La correa parte del cuello.
 attach(b.Spine2,piece('Cazador · prismáticos',({rod,box})=>{
  for(const s of [-1,1]){
   rod(0x403528,.081*s,.174,.057,.075*s,.073,.152,.007)
   rod(0x403528,.075*s,.073,.152,.056*s,-.056,.174,.007)
   rod(0x252a22,.045*s,-.056,.174,.045*s,-.156,.184,.037,12)
   rod(0x3e5040,.045*s,-.073,.176,.045*s,-.133,.182,.04,12)
   rod(0x161c19,.045*s,-.021,.17,.045*s,-.059,.174,.022,12)
   rod(0x425969,.045*s,-.156,.184,.045*s,-.158,.185,.029,12)
  }
  box(0x292c23,0,-.091,.179,.077,.06,.044,.009)
  rod(0x1b2018,0,-.049,.174,0,-.077,.177,.019,10)
 }))
 // El modelo de peatón no tiene articulaciones en los dedos. Al cerrar
 // la mano, las falanges dobladas sustituyen la palma extendida.
 const thumb=attach(b.R_Forearm,piece('Cazador · pulgar en alto',({oval})=>{
  oval(0xc8916c,0,.005,.033,.036,.042,.044)
  for(let i=0;i<4;i++)oval(0xd79c77,.013,.032-.019*i,.062,.032,.011,.016)
  oval(0xce976e,.028,.021,.029,.017,.031,.019,.16)
  oval(0xd9a37f,.022,.059,.022,.013,.034,.014,-.15,.17)
  oval(0xe4b69c,.022,.08,.034,.009,.009,.003)
 }))
 thumb.visible=false
 thumb.position.copy(b.R_Hand.position)
 actor.userData.thumb=thumb
 actor.userData.dispose=()=>{map.dispose();dispose()}
 return actor
}

const local=new T.Quaternion()
export function thumbsUp(actor,k){
 const {thumb,joints:b}=actor.userData
 b.R_Hand.scale.setScalar(1-.94*k)
 thumb.visible=k>.04
 if(!thumb.visible)return
 reach(b,-1,-.206,.007,.405,k)
 thumb.scale.setScalar(k)
 b.R_Forearm.getWorldQuaternion(thumb.quaternion).invert()
 thumb.quaternion.multiply(actor.getWorldQuaternion(local))
}

// El origen coincide con la cara superior del asiento. La misma pose
// termina el plano de embarque y continúa en el Montero de la sala.
export function seatHunter(actor,t,weight=1){
 sitFiestaActor(actor,t,0,weight)
 const {Head,Spine}=actor.userData.joints
 Head.rotateY(weight*(.34*Math.sin(.82*t)+.21))
 Spine.rotateX(-.14*weight)
}

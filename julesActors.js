import * as T from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {attach,piece,hold} from './corderoModel.js'
import {sitFiestaActor} from './fiestaActors.js'

// La franja del polo da la vuelta al pecho y la espalda. Los dos centros
// del patrón de la ropa están en 224 y 672, la última tira viste las mangas.
function workwear(son){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=1024
 const g=sheet.getContext('2d')
 const fill=(c,...args)=>{g.fillStyle=c;g.fillRect(...args)}
 const stripe=(c,w,...p)=>{
  g.strokeStyle=c;g.lineWidth=w
  g.beginPath();g.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
  g.stroke()
 }
 const navy='#243451',canvas='#cecfbe',denim=son?'#365577':'#514c3b'
 fill(son?'#db531c':'#d6dbd6',0,0,1024,1024)
 fill(denim,0,607,896,417)
 fill('#221d18',0,581,896,33)
 fill('#80796a',197,587,54,22)
 fill('#e0d3b0',197,587,54,3)
 for(let x=31;x<896;x+=111)fill(denim,x,576,16,45)
 for(const x of [38,398,576,811]){
  fill('#1e191a47',x-37,691,75,129)
  fill(denim,x-34,703,69,106)
  fill('#d1bd8b77',x-36,694,72,5)
  fill('#26211c',x-4,715,9,7)
 }
 for(const x of [224,672]){
  if(son){
   stripe(navy,96,x-237,257,x+240,310)
   stripe('#fcde9d',10,x-237,195,x+240,249)
   g.font='900 154px sans-serif';g.textAlign='center'
   g.fillStyle='#ffeca1';g.fillText('21',x,348)
  }else{
   stripe(navy,91,x-234,138,x,332,x+234,138)
   stripe('#838d9a',5,x-234,209,x,402,x+234,209)
  }
  fill(navy,x-83,0,166,43)
 }
 fill(navy,896,122,128,112)
 fill(navy,896,356,128,23)
 fill(son?'#f6d79e':canvas,896,363,128,4)
 if(!son){
  fill('#505d69',205,0,38,154)
  for(const s of [-1,1])stripe(navy,41,224+s*34,-12,224+s*90,97)
  for(const y of [65,124])fill('#e3d6c6',219,y,10,10)
  // Costuras y polvo en los bajos del pantalón de faena.
  for(let i=0;i<460;i++)fill('#d4b07433',(i*87)%896,899+Math.sin(i)*84,(i%7)+2,i%5+1)
 }
 const map=new T.CanvasTexture(sheet)
 map.flipY=false
 map.colorSpace=T.SRGBColorSpace
 return map
}

function farmer(son){
 const actor=makeAvatar({body:0,skin:2,hair:son?0:1,hairColor:son?0:5,outfit:0})
 actor.name=son?'Cristóbal':'Jules'
 actor.userData.julesSon=son
 const {joints:b,dispose}=actor.userData
 const mesh=actor.children[0],mat=mesh.material,tailor=mat.onBeforeCompile
 const cloth=workwear(son)
 mesh.scale.multiplyScalar(son?.706:.968)
 mesh.scale.x*=son?.93:.854
 mesh.scale.z*=son?.96:.882
 b.Head.scale.setScalar(son?1.18:1.04)
 mat.customProgramCacheKey=()=>son?'julesSon':'jules'
 mat.onBeforeCompile=(shader,renderer)=>{
  tailor(shader,renderer)
  shader.uniforms.uniformMap.value=cloth
  shader.uniforms.lining.value.set(son?0xd75c2b:0x21314a)
  if(son)return
  shader.uniforms.roots.value.set(0x747578)
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if (vCut.w < -.5 && vMapUv.x > .66667 && vMapUv.y < .28) {
    float x=abs(vCut.x), y=vCut.y, front=smoothstep(63.,99.,vCut.z);
    float brow=smoothstep(6.,12.,x)*(1.-smoothstep(42.,60.,x))*(1.-smoothstep(2.,6.,abs(y-107.-.2*x+.023*pow(max(x-27.,0.),2.))));
    float cheek=1.-smoothstep(.2,2.4,abs(y-59.+1.47*(x-22.)));
    float lines=cheek*smoothstep(18.,26.,x)*(1.-smoothstep(40.,48.,x));
    float wrinkles=(1.-smoothstep(.1,1.8,abs(y-128.+.003*x*x)))*(1.-smoothstep(16.,44.,x));
    diffuseColor.rgb*=1.-front*(.56*brow+.21*lines+.17*wrinkles);
   }`)
 }
 if(!son){
  // Corte muy corto, sienes entrecanas y coronilla aún oscura.
  const {position,color}=b.Head.children.find(o=>o.isMesh).geometry.attributes
  for(let i=0;i<position.count;i++){
   const h=position.getY(i),grey=.23+.31*Math.min(1,Math.abs(position.getX(i))*11)+.042*Math.sin(i)
   if(h>.173)position.setY(i,h-.37*(h-.173))
   color.setXYZ(i,grey*color.getX(i),grey*color.getY(i),grey*color.getZ(i))
  }
  attach(b.Pelvis,piece('Jules · cinturón, llaves y alicates',({rod,box,ring})=>{
   box(0x64472c,.184,.023,.037,.081,.163,.107,.013)
   for(const s of [-1,1])rod(0xbe552f,.189,.064,.043,.194,.152,.04+.032*s,.012)
   ring(0xc5c5b2,-.146,-.02,.101,.031,.006)
   for(const i of [-1,0,1]){
    box(0xb4954f,-.146+i*.014,-.079,.106,.009,.071,.009)
    box(0xb4954f,-.146+i*.014,-.108,.11,.016,.009,.012)
   }
  }))
 }
 actor.userData.dispose=()=>{cloth.dispose();dispose()}
 return actor
}
export const createJules=()=>farmer(false)
export const createJulesSon=()=>farmer(true)

// Puntos de agarre en el espacio del propio manillar o volante, válidos
// para distintas tallas de avatar, también al cambiar la dirección.
export function rideMachine(actor,t,wheel,moto=false){
 sitFiestaActor(actor,t)
 const b=actor.userData.joints
 if(!wheel){
  b.Head.rotateY(.39+.08*Math.sin(1.6*t))
  return
 }
 const kid=actor.userData.julesSon
 b.Spine.rotateX(moto?.29:kid?.2:.096)
 b.Head.rotateX(moto?-.23:kid?-.13:-.09)
 for(const s of [-1,1]){
  const side=s<0?'R_':'L_'
  if(moto){
   // Separar las rodillas a ambos lados del depósito y apoyar las botas
   // en los estribos, en lugar de la posición sentada del tractor.
   b[side+'Thigh'].rotation.set(-1.021,.239*s,.324*s,'YXZ')
   b[side+'Calf'].rotation.set(1.432,0,.036*s)
   b[side+'Foot'].rotation.set(-.227,.113*s,0)
  }
  hold(b,s,wheel,s*(moto?.243:.18),moto?0:.027,0)
 }
}

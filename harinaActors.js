import * as T from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {attach,piece} from './corderoModel.js'

const {smoothstep:step}=T.MathUtils
const {abs,sin,cos,PI}=Math

// Proyección de la camisa y las rebecas sobre las mismas islas del avatar.
function clothes(priest,pilar){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=512
 const g=sheet.getContext('2d')
 g.scale(.5,.5)
 function rect(color,...p){g.fillStyle=color;g.fillRect(...p)}
 function dot(color,x,y,r){
  g.beginPath();g.arc(x,y,r,0,2*PI)
  g.fillStyle=color;g.fill()
 }
 const wool=pilar?'#682c47':'#254a6a',flower=pilar?'#ac4961':'#297a81'
 rect(priest?'#202125':wool,0,0,1024,1024)
 rect(priest?'#171922':'#343244',0,620,890,404)
 if(priest){
  rect('#101112',208,0,35,620)
  rect('#343238',210,0,28,620)
  rect('#131415',0,0,890,80)
  rect('#fff8e9',199,4,50,48)
  rect('#100f15',891,491,133,81)
  for(const y of [168,280,392,504]){
   dot('#14151b',224,y,10)
   dot('#a3a39b',224,y,7)
   dot('#38363b',223,y,3)
  }
 }else{
  rect('#e4d1aa',116,0,216,620)
  for(let i=0;i<4;i++)for(let j=0;j<10;j++){
   const x=137+51*i+11*(j%2),y=43+j*68
   for(let p=0;p<5;p++)dot(flower,x+8*cos(p*1.257),y+9*sin(p*1.257),6)
   dot('#ffdc83',x,y,4)
  }
  for(const x of [100,320,900])rect('#f3e7d692',x,0,18,620)
  for(let x=0;x<1024;x+=8)rect('#fff8e717',x,0,3,601)
  for(let j=0;j<13;j++)dot('#fff4d7',133+j*15,147-1.6*(j-6)**2,8)
 }
 const map=new T.CanvasTexture(sheet)
 map.colorSpace=T.SRGBColorSpace
 map.flipY=false
 return map
}

// Cuello romano, botones y el borde de la tira asoman cuando inclina la cabeza.
function collar({part,box}){
 part(new T.CylinderGeometry(.076,.093,.074,28).scale(1,1,1.08),0x111215,0,-.004,.013)
 box(0xfff9ec,0,.004,.106,.043,.028,.009,.003)
}

// Ensanchar las mejillas y dar volumen al abdomen en reposo. No se toca el
// esqueleto, que conserva sus longitudes al cargar o hacer la señal de la cruz.
function figure(mesh,priest,pilar){
 const geometry=mesh.geometry.clone()
 const {position:p,cut}=geometry.attributes
 const inv=mesh.skeleton.boneInverses[0].elements
 for(let i=0;i<p.count;i++){
  const x=(p.getX(i)*inv[0]+inv[12])*1000
  const y=(p.getY(i)*inv[5]+inv[13])*1000+(priest?895:919)
  const z=(p.getZ(i)*inv[10]+inv[14])*1000
  const radius=abs(x),arm=cut.getX(i)>800
  const waist=arm?0:(1-step(abs(y-1094),44,390))*(1-step(radius,168,218))
  const width=priest?1.43:pilar?.56:.25
  const round=step(z,14,73)*(1-step(abs(y-1603),8,71))*(priest?1:0)
  const cheeks=step(radius,20,55)*step(z,30,97)*(1-step(abs(y-1640),0,44))*(priest?1:0)
  const dx=x*(.235*waist*width+.15*round+.077*cheeks)
  const dz=width*waist*(130*step(z,-64,126)-18)+8*round+5*cheeks
  p.setX(i,p.getX(i)+dx/(inv[0]*1000))
  p.setY(i,p.getY(i)-6*round/(inv[5]*1000))
  p.setZ(i,p.getZ(i)+dz/(inv[10]*1000))
 }
 mesh.geometry=geometry
 return geometry
}

function complexion(material,map,priest){
 const before=material.onBeforeCompile
 material.customProgramCacheKey=()=>priest?'harinaCura':'harinaSenora'
 material.onBeforeCompile=(shader,renderer)=>{
  before(shader,renderer)
  shader.uniforms.uniformMap.value=map
  shader.uniforms.lining.value.set(priest?0x15161a:0xdfcfaf)
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(vCut.w < -.5 && vMapUv.x > .66667 && vMapUv.y < .28){
    float x=abs(vCut.x),y=vCut.y,z=vCut.z;
    ${priest?`
    float crown=smoothstep(121.,159.,y)*smoothstep(-52.,8.,z+y*.11);
    if(y< -96.)diffuseColor.rgb=vec3(.014,.015,.017);
    float brow=(1.-smoothstep(1.7,7.,abs(y-107.-.14*x+.014*pow(max(0.,x-30.),2.))))*smoothstep(4.,15.,x)*(1.-smoothstep(37.,55.,x));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.359,.213),crown*(1.-smoothstep(.15,.55,diffuseColor.r)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.049,.024,.016),.88*brow*smoothstep(67.,92.,z));
    `:`
    float fold=abs(mod(y+.003*x*x+.48*sin(x*.37),9.)-4.);
    float line=(1.-smoothstep(.24,1.63,fold))*smoothstep(116.,124.,y)*(1.-smoothstep(141.,147.,y));
    float cheek=abs(length(vec2(x-8.,.56*(y-8.)))-27.);
    float eye=abs(length(vec2((x-33.)*.51,y-86.))-15.);
    float crease=1.-smoothstep(.8,2.1,eye);
    diffuseColor.rgb*=1.-(.22*line+.31*(1.-smoothstep(.5,3.8,cheek))+.28*crease)*smoothstep(50.,91.,z);
    `}
   }`)
 }
}

export function parishioner(role){
 const priest=role==='Cura',pilar=role==='Pilar'
 const person=makeAvatar(priest?
  {body:0,skin:1,hair:'alguacil',hairColor:1,outfit:0}:
  {body:1,skin:pilar?2:1,hair:pilar?10:4,hairColor:5,outfit:0,glasses:pilar?3:0})
 person.name=role
 const mesh=person.children[0],{joints:b,dispose}=person.userData
 const map=clothes(priest,pilar),geometry=figure(mesh,priest,pilar)
 complexion(mesh.material,map,priest)
 mesh.scale.multiply(priest?new T.Vector3(1.22,1.143,1.134):new T.Vector3(pilar?1.15:1.04,pilar?.923:.96,1.05))
 b.Head.scale.set(priest?1.1:1.045,1,1.03)
 if(priest){
  attach(b.Neck,piece('Alzacuello',collar))
  // La coronilla se transparenta, con más pelo oscuro en las sienes.
  const {color,position}=b.Head.children.find(node=>node.isMesh).geometry.attributes
  for(let i=0;i<color.count;i++){
   const shade=.32+.23*color.getX(i)
   color.setXYZ(i,color.getX(i)*shade,color.getY(i)*shade*.81,color.getZ(i)*shade*.66)
   const y=position.getY(i)-.103,z=position.getZ(i)-.016
   const arc=.293*step(z,.01,.062)*step(y,.028,.08)
   position.setY(i,.103+y*cos(arc)-z*sin(arc))
   position.setZ(i,.016+z*cos(arc)+y*sin(arc))
  }
 }
 person.userData.dispose=()=>{
  geometry.dispose()
  map.dispose()
  dispose()
 }
 return person
}

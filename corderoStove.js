import * as T from 'three'
import {canvas,texture} from './geometry.js'
import {billboards,plumeMaterial} from './plumes.js'
import {piece,attach,baseGroup} from './corderoModel.js'

const {sin,cos,PI}=Math
const black=0x343032,steel=0xacb0ac,blue=0x23578e
const bark=[0x4a2d17,0x68411e,0x87542b,0x593019]
function log({rod},i,x,y,z,angle,length,r){
 const a=cos(angle),b=sin(angle)
 const at=(d,h=0)=>[x+a*d,y+h,z+b*d]
 rod(bark[i%4],...at(-length),...at(length),r,10)
 for(const s of [-1,1]){
  rod(0xe4b979,...at(s*length),...at(s*(length+.002)),.85*r,10)
  rod(0xc49655,...at(s*(length+.002)),...at(s*(length+.004)),.49*r)
 }
 rod(0x51341d,...at(-length*.76,r*.81),...at(length*.86,r*.81),.21*r,5)
 rod(bark[(i+2)%4],...at(-length*.28),...at(-length*.44,1.52*r),r*.27,5)
}
export function woodPile(held=false){
 return piece(held?'Haz de leña':'Leñera',k=>{
  const n=held?3:5,r=held?.054:.063
  for(let j=0;j<(held?n:2);j++)for(let i=0;i<n-j;i++){
   log(k,i+j*5,.011*cos(15*i+j),r+j*1.76*r,(i-(n-j-1)/2)*2.1*r,.035*sin(i*7+j),.376+.055*sin(i*4+j*9),r)
  }
  if(!held)for(const x of [-.26,.26])k.box(0x603417,x,.033,0,.065,.09,.75)
 })
}
function stove({rod,oval,part,ring}){
 for(let i=0;i<15;i++){
  const a=i*PI/7.5
  part(new T.DodecahedronGeometry(1).scale(.108,.076,.087).rotateY(-a),
   [0x62584f,0x867969,0xb4a896,0x776656][i%4],.515*sin(a),.041+.015*cos(i*19),.515*cos(a))
 }
 ring(black,0,.396,0,.324,.015,PI/2)
 for(let i=0;i<3;i++){
  const a=i*PI*2/3,x=sin(a),z=cos(a)
  rod(black,.38*x,.007,.38*z,.321*x,.397,.321*z,.018)
  rod(black,.285*x,.393,.285*z,.36*x,.393,.36*z,.018)
 }
 oval(0x352d2b,0,.009,0,.464,.036,.465,0,0,18)
}
export function cookingFire(root){
 const pit=attach(root,piece('Trébede y cantos',stove))
 const wood=attach(pit,piece('Leños cruzados',k=>{
  for(let i=0;i<3;i++)log(k,i,0,.071,(i-1)*.134,.043*i,.328,.061)
  for(const s of [-1,1])log(k,s+1,.137*s,.179,0,1.49+.12*s,.312,.046)
 }))
 const embers=attach(pit,piece('Ascua',({oval})=>{
  for(let i=0;i<44;i++)oval(i%3?0xff5322:0xffb11e,.286*sin(i*2.39),.057,.267*cos(i*33),.036,.025,.039,0,0,0)
 },new T.MeshBasicMaterial({vertexColors:true})))
 const material=plumeMaterial(),plume=billboards(material,104)
 attach(pit,plume.mesh)
 function animate(t,logs,fire,cooking){
  wood.visible=logs>0
  wood.scale.y=logs
  embers.visible=fire>.04
  embers.scale.setScalar(fire)
  if(fire>0){
   for(let i=0;i<26;i++){
    const a=2.4*i,r=(.17+.185*sin(21*i)**2)*fire,u=(i*.373+t*1.76)%1
    const x=r*cos(a)-.224*(1-fire),z=r*sin(a)-.29*(1-fire),y=.115+.198*u*fire
    const h=(.13+.14*sin(i*2.87+10*t)**2)*(1-.36*u)
    plume.add(x,y,z,.197*fire,1,.142,.019,(1-u*u)*.94,.27*sin(5*t+i),h*6,1,1)
    plume.add(x,y-.025,z,.115*fire,1,.58,.08,1-u,.08,1.37,0,1)
    if(i<14){
     const d=(i*.127+t*.88)%1
     plume.add(x*1.4+.12*d,.16+.56*d,z*1.46,.019*fire,1,.53,.1,(1-d)**2,0,2,0,1)
    }
   }
   for(let i=0;i<19;i++){
    const u=(t*.63+i*.217)%1,steam=i%2&&cooking
    const h=steam?.53:.27
    plume.add((steam?.18:.36)*cos(i*13.4)+u*.28,h+.73*u,.28*sin(i*17.9),(.25+u*.36)*fire,
     .94,.89,.83,(1-u)**2*(steam?.43:.15),u*2.3+i,1.58,1,0)
   }
  }
  plume.flush()
 }
 function dispose(){
  plume.mesh.geometry.dispose()
  material.uniforms.pattern.value.dispose()
  material.dispose()
  embers.material.dispose()
 }
 return {pit,animate,dispose}
}

function bottle({rod,oval,box}){
 rod(0x77832e,0,0,0,0,.213,0,.061,18)
 oval(0x647929,0,.21,0,.061,.041,.061)
 rod(0x7d9137,0,.21,0,0,.325,0,.022,14)
 rod(0xc5a43a,0,.282,0,0,.32,0,.026,14)
 rod(0xf1df9d,0,.041,0,0,.151,0,.062,18)
 for(const s of [-1,1]){
  oval(0x4a732b,.015*s,.105,s*.059,.014,.028,.005,0,-s*.55)
  box(0xa36718,0,.068,s*.062,.048,.009,.004)
 }
}
// Mismo vidrio, cápsula y papel que las botellas de la arroba de Echato.
function redWine(){
 const flask=piece('Vino Tio Boquije',({rod,part})=>{
  const profile=[[0,0],[.039,0],[.043,.005],[.043,.214],[.041,.225],[.023,.246],[.017,.257],[.016,.356],[.012,.356],[.012,.33],[0,.33]]
  part(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),24),0x193523,0,0,0)
  rod(0x7d1928,0,.28,0,0,.35,0,.017,16)
  rod(0x7d1928,0,.338,0,0,.35,0,.019,16)
  for(const y of [.286,.34])rod(0xcf9348,0,y,0,0,y+.004,0,.0195,16)
 })
 const map=texture(canvas(384,480,(g,w,h)=>{
  g.fillStyle='#ffefc6';g.fillRect(0,0,w,h)
  g.strokeStyle='#701b28';g.lineWidth=7;g.strokeRect(9,9,w-18,h-18)
  g.strokeStyle='#b78845';g.lineWidth=3;g.strokeRect(20,20,w-40,h-40)
  g.textAlign='center'
  g.fillStyle='#61111f'
  g.font='italic bold 60px Georgia,serif';g.fillText('Vino',w/2,93)
  g.font='bold 76px Georgia,serif';g.fillText('Tio Boquije',w/2,178,w-66)
  g.fillStyle='#b78845';g.fillRect(67,212,w-134,5)
  g.fillStyle='#61111f';g.font='bold 56px Georgia,serif'
  g.fillText('Finca',w/2,286)
  g.fillText('Fuente',w/2,351)
  g.fillText('Miranda',w/2,415)
 }),false)
 const paper=new T.CylinderGeometry(.0435,.0435,.126,20,1,true,-1.23,2.46)
 const label=attach(flask,new T.Mesh(paper,new T.MeshBasicMaterial({map,toneMapped:false})),0,.133)
 flask.userData.dispose=()=>{paper.dispose();label.material.dispose();map.dispose()}
 return flask
}
function salt({rod,oval}){
 rod(0xe9ebea,0,0,0,0,.132,0,.042,12)
 rod(blue,0,.027,0,0,.081,0,.043,12)
 rod(steel,0,.132,0,0,.165,0,.045,12)
 for(let i=0;i<8;i++)oval(black,.024*sin(i*.785),.165,.024*cos(i*.785),.003,.002,.003,0,0,0)
}
function bowl({rod,ring,part}){
 const section=[[0,0],[.083,0],[.15,.095],[.14,.097],[.079,.012],[0,.012]]
 part(new T.LatheGeometry(section.map(([x,y])=>new T.Vector2(x,y)),26),0xf8f2de,0,0,0)
 ring(blue,0,.095,0,.144,.006,PI/2)
 rod(blue,0,.04,0,0,.052,0,.114,24)
}
function spoon({rod,oval}){
 rod(0xb67537,0,.1,0,0,.956,0,.021)
 oval(0xda9352,0,.073,0,.063,.136,.018,.13)
 oval(0xc18340,0,.946,0,.026,.038,.026)
}
export const tools={
 fire:()=>piece('Cerilla larga',({rod,oval})=>{
  rod(0xffe6b8,0,0,0,0,.235,0,.006)
  oval(0xc52c18,0,.236,0,.009,.015,.009)
 }),
 oil:()=>piece('Garrafa de aceite',bottle),
 salt:()=>piece('Salero',salt),
 garlic:()=>piece('Cuenco de cerámica',bowl),
 meat:()=>piece('Cuenco de cerámica',bowl),
 stir1:()=>piece('Paleta de madera',spoon)
}
tools.stir2=tools.stir3=tools.stir4=tools.stir1
export function ingredient(phase){
 const meat=phase==='meat'
 if(phase==='salt')return piece('Pizca de sal',({oval})=>{
  for(let i=0;i<13;i++)oval(0xffffff,.027*cos(i*7),.018*sin(i*8),.025*sin(i*9),.004,.003,.004,0,0,0)
 })
 return piece(meat?'Tajo de carne':'Gajo de ajo',({oval,part})=>{
  if(meat){
   part(new T.DodecahedronGeometry(1).scale(.045,.037,.048),0xc96355,0,0,0)
   oval(0xf4c6a9,.018,.025,0,.014,.008,.036,.16,-.25)
  }else{
   oval(0xffedb5,0,0,0,.016,.013,.028)
   oval(0xffe6a8,.007,.005,-.018,.011,.008,.018)
  }
 })
}
export function kindling(){
 return piece('Llama',({part,oval})=>{
  part(new T.ConeGeometry(.019,.074,8),0xff8a15,0,.039,0)
  oval(0xffe259,0,.023,.009,.016,.026,.016)
 },new T.MeshBasicMaterial({vertexColors:true}))
}
export function cookingTools(root){
 const kit=attach(root,baseGroup('Utensilios'))
 const props={},pieces={}
 for(const phase of Object.keys(tools)){
  // Las cuatro vueltas comparten la misma paleta.
  props[phase]=phase.startsWith('stir')&&props.stir1?props.stir1:attach(kit,tools[phase]())
 }
 for(const key of ['meat','garlic','salt'])pieces[key]=Array.from({length:13},()=>attach(kit,ingredient(key)))
 const match=attach(kit,kindling())
 const oil=attach(kit,piece('Hilo de aceite',({rod})=>rod(0xe7be38,0,0,0,0,1,0,.008)))
 // El chorro sale hacia delante y se curva bajo su propio peso.
 const stream=attach(kit,piece('Chorro de tinto',({part})=>{
  const path=new T.QuadraticBezierCurve3(new T.Vector3(),new T.Vector3(.05,-.036,0),new T.Vector3(.095,-.3,0))
  part(new T.TubeGeometry(path,12,.008,8,false),0xb3183b,0,0,0)
 }))
 function wine(){return props.wine??=attach(kit,redWine())}
 function reset(){for(const child of kit.children)child.visible=false}
 return {props,pieces,match,oil,stream,wine,reset,dispose(){
  match.material.dispose()
  props.wine?.userData.dispose()
 }}
}

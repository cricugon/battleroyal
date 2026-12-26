import * as T from 'three'
import {attach,baseGroup,piece} from './corderoModel.js'

const {sin,cos,PI}=Math
const black=0x303235,iron=0x56595d,steel=0x9ea0a1
const oilSurface=new T.MeshStandardMaterial({vertexColors:true,roughness:.14,transparent:true,opacity:.76})
const browned=0xb96232
function pan({part,rod,ring,box,oval}){
 const section=[[0,0],[.32,0],[.353,.016],[.41,.128],[.398,.133],[.342,.027],[.316,.015],[0,.015]]
 part(new T.LatheGeometry(section.map(([x,y])=>new T.Vector2(x,y)),48),black,0,0,0)
 ring(iron,0,.129,0,.407,.009,PI/2)
 ring(0x161719,0,.035,0,.357,.006,PI/2)
 for(const s of [-1,1]){
  rod(0x862d21,s*.48,.16,-.122,s*.48,.16,.122,.016)
  for(const z of [-.119,.119]){
   box(iron,s*.368,.09,z,.024,.055,.044,.004)
   oval(steel,.356*s,.09,z,.011,.014,.014)
   rod(0xae3926,s*.367,.102,z,s*.48,.16,z,.013)
  }
 }
}
function meat({oval,part},salted){
 for(let i=0;i<55;i++){
  const a=i*2.39996,r=.318*Math.sqrt(i/55),x=r*cos(a),z=r*sin(a)
  const y=.061+.022*sin(73*i)**2+.037*(1-r/.32),h=.041+.013*cos(i*24)
  const w=.054+.017*sin(4*i),d=.055+.011*cos(6*i)
  if(salted){
   for(let j=0;j<3;j++)
    oval(0xffefd8,x+.025*sin(i+j),y+h*.88,z+.02*cos(j*32),.004,.003,.004,0,0,0)
   continue
  }
  const shape=new T.DodecahedronGeometry(1).scale(w,h,d).rotateY(a).rotateZ(.33*sin(i))
  part(shape,[0xcf9580,0xffdb9f,0xeab393,0xffead0][i%4],x,y,z)
  oval(i%3?0xffead3:0xf8efe2,x+.014,y+h*.768,z+.012,.018,.009,.033,.12,.42,6)
  if(i%4===0)oval(0x99422d,x-.021,y+h*.71,z-.017,.018,.01,.021,.3,0,0)
 }
}
function cloves({oval},top){
 for(let i=0;i<24;i++){
  const angle=i*2.4,r=Math.sqrt(i/24)*.327,x=r*cos(angle),z=r*sin(angle)
  const y=top?.109+.02*(1-r/.33):.04
  oval(top?0xf5c076:0xffe6bc,x,y,z,.017,.013,.028,.53*sin(i),.48*cos(i),7)
  oval(top?0xe8a950:0xfff0cc,x+.004,y+.004,z-.017,.013,.009,.017,.28,.21,6)
 }
}
export function skillet(){
 const g=baseGroup('Sartén de la comida popular')
 attach(g,piece('Sartén con dos asas',pan))
 const oil=attach(g,piece('Aceite de oliva',({rod,oval})=>{
  rod(0xcb8913,0,.016,0,0,.025,0,.336,48)
  for(let i=0;i<56;i++){
   const a=i*2.63,r=.313*(.74+.27*cos(i*17))
   oval(0xf6cb67,r*cos(a),.024,r*sin(a),.007,.003,.008,0,0,0)
  }
 },oilSurface))
 const sauce=attach(g,piece('Salsa al vino tinto',({rod,oval})=>{
  rod(0x971c26,0,.03,0,0,.038,0,.346,48)
  for(let i=0;i<42;i++){
   const a=i*2.39,r=.287+.046*sin(i*7)
   oval(0xce6842,r*cos(a),.038,r*sin(a),.011,.005,.01,0,0,0)
  }
 },oilSurface))
 const garlic=attach(g,piece('Dientes de ajo',k=>cloves(k,false)))
 const food=attach(g,piece('Tacos de cordero',k=>meat(k,false)))
 const salt=attach(food,piece('Sal gruesa',k=>meat(k,true)))
 const garnish=attach(food,piece('Ajos dorados',k=>cloves(k,true)))
 food.material=food.material.clone()
 food.geometry=food.geometry.clone()
 const raw=new T.Color(0xea7770),cooked=new T.Color(browned),braised=new T.Color(0x952936)
 g.userData.pose=(t,{oilLevel=1,cloves=1,chunks=1,season=1,roast=1,spin=0,wine=0}={})=>{
  if(g.userData.board)g.userData.board.visible=false
  oil.visible=oilLevel>0
  oil.scale.set(Math.sqrt(oilLevel),1,Math.sqrt(oilLevel))
  oil.position.x=-.13*(1-oilLevel)
  sauce.visible=wine>0
  sauce.scale.setScalar(Math.sqrt(wine))
  sauce.position.y=.027+.018*wine+.002*sin(17*t)
  sauce.rotation.y=1.6*spin
  garlic.visible=cloves>0
  garlic.scale.setScalar(Math.sqrt(cloves))
  garlic.rotation.y=1.6*spin
  food.visible=chunks>0
  food.material.color.copy(raw).lerp(cooked,roast).lerp(braised,.62*wine)
  food.geometry.setDrawRange(0,3*Math.floor(food.geometry.attributes.position.count*chunks/3))
  food.rotation.y=spin
  garnish.visible=roast>.33
  salt.visible=season>0
  salt.scale.setScalar(.78+.22*season)
 }
 g.userData.pose(0)
 g.userData.dispose=()=>{food.material.dispose();food.geometry.dispose()}
 return g
}
// Un travesaño entre ambos asientos mantiene plana la sartén durante el viaje.
export function panBoard(){
 const board=piece('Tablón para el reparto',({box,rod,ring})=>{
  for(let i=-2;i<=2;i++){
   const z=.187*i
   box(i%2?0xa46636:0xc38d51,0,-.013,z,1.396,.026,.186)
   for(const s of [-1,1])rod(0x5b594b,.575*s,.001,z,.575*s,.004,z,.012)
  }
  for(const s of [-1,1])box(0x69391c,s*.38,-.037,0,.068,.052,.917)
  ring(0x3c3934,0,.013,0,.368,.013,Math.PI/2)
 })
 board.position.set(0,1.27,-1.34)
 return board
}
export function seatPan(pan,t){
 pan.userData.board??=attach(pan,panBoard())
 pan.position.set(0,1.27,-1.34)
 pan.rotation.set(0,0,0)
 pan.userData.pose(t)
 pan.userData.board.visible=true
}

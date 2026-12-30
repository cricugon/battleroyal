import * as T from 'three'
import {attach,baseGroup,hold,piece} from './corderoModel.js'
import {face,narrow,pulse,setAt,shot,stand} from './fiestaMotion.js'

const {PI,sin,cos}=Math
const {smoothstep:step}=T.MathUtils
const steel=0x9eabb0,dark=0x314047,wood=0xb58449

// El recipiente pivota entre las dos manos. El chorro parte del borde
// inclinado y llega al comedero por gravedad, sin acompañar el giro.
function pail(water){
 const paint=water?0x2778ae:0xc96028
 const bucket=piece(water?'Cubo de agua':'Cubo de pienso',({part,rod,ring})=>{
  part(new T.CylinderGeometry(.173,.127,.306,24,1,true),paint,0,0,0)
  part(new T.CylinderGeometry(.169,.122,.303,24,1,true).scale(-1,1,1),dark,0,0,0)
  part(new T.CylinderGeometry(.128,.128,.012,24),paint,0,-.153,0)
  ring(steel,0,.151,0,.171,.011,PI/2)
  ring(paint,0,-.141,0,.128,.01,PI/2)
  for(const s of [-1,1]){
   rod(steel,s*.151,.086,0,s*.188,.086,0,.026)
   rod(dark,s*.188,.086,0,s*.201,.086,0,.033)
  }
 })
 const contents=attach(bucket,piece(water?'Agua fresca':'Pienso de cereal',({part,oval})=>{
  part(new T.CylinderGeometry(.164,.164,.01,24),water?0x61bce9:0xe9b35d,0,0,0)
  if(!water)for(let i=0;i<38;i++){
   const r=.135*Math.sqrt(i/39)
   oval([0xcea24a,0xeac079,0xd99047][i%3],r*sin(2.4*i),.004,r*cos(2.4*i),.021,.013,.022,0,0,0)
  }
 }),0,.112,0)
 bucket.userData.contents=contents
 return bucket
}
function spill(water){
 const count=water?18:31
 const {geometry,material}=piece(water?'Gota de agua':'Grano de pienso',({oval})=>
  oval(0xffffff,0,0,0,water?.021:.014,water?.089:.017,water?.023:.012,0,0,0))
 const flow=new T.InstancedMesh(geometry,material,count)
 flow.name='Vertido'
 flow.frustumCulled=false
 flow.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const color=water?[0x87d5ef,0x6ab7e6]:[0xecc977,0xd69c46]
 for(let i=0;i<count;i++)flow.setColorAt(i,new T.Color(color[i%2]))
 return flow
}
const rim=new T.Vector3(),drop=new T.Object3D()
function pour(root,b,t,water,coop){
 const key=water?'agua':'comida'
 const bucket=root.get(key,()=>pail(water))
 const flow=root.get(key+' vertido',()=>spill(water))
 // Subir el nivel dentro de la pila hasta que tome el relevo el
 // estado del corral confirmado por el servidor.
 const level=root.get(key+' nivel',()=>piece(water?'Bebedero · llenado':'Pesebre · llenado',({box,oval})=>{
  box(water?0x62b8cb:0xe6b45e,0,.1,0,2.29,.2,.55)
  if(water){
   for(const x of [-.9,-.84,.5,.75])box(0xc3eeec,x,.204,0,.027,.006,.42)
  }else{
   for(let i=0;i<7;i++)oval(0xecc56a,-.9+i*.3,.19,0,.29,.069,.256)
  }
 }))
 // Los recipientes del gallinero son más cortos y de menor altura.
 level.position.set(0,coop?.244:.211,coop?.96:1.05)
 level.scale.set(coop?.46:1,(water?1.12:1)*(coop?.32:1)*step(t,1.23,2.81),coop?.68:1)
 level.visible=level.scale.y>.001
 const lift=pulse(t,0,.71,2.77,3.46),tilt=pulse(t,.57,1.27,2.32,3.14)
 const arc=.21+tilt*1.43+.06*sin(9*t)*tilt
 bucket.rotation.x=arc
 bucket.position.set(0,.852+.259*lift-.128*tilt,.335+.178*lift+.174*tilt)
 const fill=1-step(t,.88,2.43)
 const surface=bucket.userData.contents
 surface.position.y=.211*fill-.112
 surface.scale.setScalar(.78+.22*fill)
 surface.visible=fill>.06
 for(const s of [-1,1])hold(b,s,bucket,.19*s,.086,0)
 rim.set(0,.153,.17).applyQuaternion(bucket.quaternion).add(bucket.position)
 flow.count=0
 for(let i=0;i<flow.instanceMatrix.count;i++){
  const w=(t*2.7+.618*i)%1
  if(t-w/2.7<.94||t-w/2.7>2.32)continue
  const spread=water?.013:.049
  drop.position.set(sin(i*12.23)*spread,rim.y-(rim.y-level.position.y-level.scale.y*.199)*w*w,rim.z+w*.13+spread*cos(i*27.4))
  drop.rotation.x=water?-.46+.38*w:t*15+i
  drop.updateMatrix()
  flow.setMatrixAt(flow.count++,drop.matrix)
 }
 flow.instanceMatrix.needsUpdate=true
}
function shovel(){
 const tool=piece('Pala de cuadra',({box,rod})=>{
  box(steel,0,.026,.067,.315,.026,.279,.009,.093)
  for(const s of [-1,1]){
   box(dark,.152*s,.046,.054,.013,.057,.232,0,.12)
   rod(dark,0,1.08,-.469,.087*s,1.217,-.526,.015)
  }
  rod(wood,0,.102,-.043,0,1.1,-.478,.023)
  rod(dark,0,.055,-.015,0,.247,-.109,.032)
  rod(wood,-.088,1.217,-.526,.088,1.217,-.526,.022)
 })
 tool.userData.load=attach(tool,piece('Estiércol en la pala',({oval})=>{
  for(let i=0;i<11;i++)oval([0x694426,0x935e33,0x80552d][i%3],sin(i*4.74)*.093,.043+(i%3)*.016,.046+cos(i*3.1)*.056,.059,.046,.076,0,0,0)
 }))
 return tool
}
function broom(){
 return piece('Cepillo de raíces',({box,rod})=>{
  box(wood,0,.117,0,.491,.049,.119,.012)
  for(let i=0;i<19;i++)box(i%2?0xb89c5b:0x9a7744,(i-9)*.025,.057,0,.023,.102,.107,0,.062)
  rod(wood,0,.126,0,0,1.361,-.609,.023)
  rod(dark,0,.137,0,0,.278,-.072,.035)
  rod(0xcb5425,0,1.229,-.543,0,1.371,-.613,.027)
 })
}
function rake(root,b,t,brush){
 const tool=brush?root.get('cepillo',broom):root.get('pala',shovel)
 const sweep=sin(7.21*t)*pulse(t,0,.29,3.13,3.5)
 const lift=pulse(t,1.11,1.91,2.74,3.47),twist=pulse(t,1.39,2.24,2.62,3.26)
 const dig=pulse(t,.36,1.13,1.21,1.96)
 if(brush){
  tool.scale.set(1,.89,.78)
  tool.position.set(.13*sin(3.64*t),.013,.984+.186*sweep)
  tool.rotation.set(-.018-.13*sweep,.14*cos(3.6*t),.078*sin(3.6*t))
  hold(b,1,tool,0,1.29,-.575)
  hold(b,-1,tool,0,.943,-.403)
 }else{
  tool.scale.setScalar(.874)
  tool.position.set(-.235*twist,.016+.39*lift,.901+.156*dig+.165*lift)
  tool.rotation.set(.01-.135*dig-.214*lift,-.364*twist,.046*lift,'YXZ')
  const load=tool.userData.load
  load.visible=t>1&&t<2.71
  load.scale.setScalar(pulse(t,1,1.45,2.43,2.71))
  load.position.y=-.396*step(t,2.3,2.7)
  hold(b,1,tool,.044,1.217,-.526)
  hold(b,-1,tool,0,.963,-.419)
 }
}
export function equipment(cast){
 const box=cast.get('útiles',()=>baseGroup('Útiles de Josua'))
 const items=new Map()
 function get(id,make){
  if(!items.has(id))items.set(id,attach(box,make()))
  const item=items.get(id)
  item.visible=true
  return item
 }
 return {get,hide(){for(const item of items.values())item.visible=false}}
}
export function doChore(root,player,base,index,t,coop=false){
 const pouring=index===0||index===3,brush=index===2
 const effort=pulse(t,.05,.92,2.61,3.44)
 const bend=pouring?.08+.395*effort:brush?.326+.137*effort+.05*sin(t*7.21):.38+.16*pulse(t,0,.81,1.16,1.88)-.26*pulse(t,1.31,1.96,2.52,3.31)
 setAt(player,0,coop?.087:.007,0,0)
 const b=stand(player,t)
 b.Spine.rotateX(bend)
 b.Spine1.rotateX(bend*.45)
 b.Spine2.rotateX(.06)
 face(b,t,0,.21)
 b.Head.rotateX(.47-.44*bend)
 if(pouring)pour(root,b,t,index===3,coop)
 else rake(root,b,t,brush)
 const p=narrow(),side=index===0||index===2?-1:1
 // Vistas desde el centro del corral, dejando libre la medianera.
 return shot(base,side*(2.45+1.12*p-.23*effort),1.85+.22*effort,.21-.66*p,0,.865,.46+.1*p)
}

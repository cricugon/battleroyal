import {MathUtils,Vector3} from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {beacon} from './mowingField.js'
import {makeCast} from './fiestaScene.js'
import {createWorkVan} from './fiestaVehicles.js'
import {frame,narrow,pulse,setAt,shot,stand,talk} from './fiestaMotion.js'
import {hold,piece} from './corderoModel.js'
import {ground,meshHeight} from './world.js'
import {TITLE,RADIUS,builderEntry,atBuilder,builderLines,quarryShot} from './shared/builder.js'
import {quarry,stoneCart} from './shared/quarry.js'
import {CHOP_MS,HIT_MS} from './shared/poplar.js'
import {pickaxeModel} from './quarryModel.js'

const {PI,sin,cos}=Math
const step=MathUtils.smoothstep
const pit={...quarry,yaw:0}
const up=new Vector3(0,1,0),normal=new Vector3()

function worker(master){
 const person=makeAvatar(master?
  {body:0,skin:2,hair:'echato',hairColor:5,outfit:'builder',glasses:3}:
  {body:0,skin:1,hair:1,hairColor:1,outfit:'labourer'})
 person.name=master?'Albañil':'Peón'
 person.children[0].scale.multiply(new Vector3(master?1.06:.92,master?.899:.924,master?1.071:.92))
 person.userData.joints.Head.scale.set(master?1.09:1.04,1.05,1.04)
 return person
}

function door(){
 return piece('Puerta de muestra',({box,oval})=>{
  box(0x885230,0,1,0,.91,2,.07)
  for(const s of [-1,1]){
   for(const y of [.53,1.47]){
    box(0xc18049,s*.2,y,.039,.334,.833,.029)
    box(0x985e39,s*.2,y,.058,.268,.757,.021)
   }
  }
  oval(0xffbc47,.391,.969,.099,.042,.042,.048)
 })
}

function show(node){
 node.visible=true
 return node
}
function floor(base,x,z){
 const c=cos(base.yaw),s=sin(base.yaw)
 return meshHeight(base.x+x*c+z*s,base.z-x*s+z*c)-base.y
}

// El furgón aparca dentro de la linde, paralelo a la acera. La puerta
// apoyada junto a la trasera es de muestra, incluso en una casa ya hecha.
function atPlot(cast,base,host,helper,me,t,row,i){
 const [a,b,name]=row,age=t-a,pan=step(t,a,b)
 const speech=pulse(t,a,a+.26,b-2.67,b-2.4)
 const gesture=pulse(age,.18,.96,2.24,3.54)
 const welcome=i===0,finish=i===builderLines.length-1
 const van=show(cast.get('van',createWorkVan)),sample=show(cast.get('door',door))
 const x=-2.69,z=-2.38
 setAt(van,x,floor(base,x,z),z,-PI/2)
 van.rotation.order='YXZ'
 van.rotation.x=Math.atan((floor(base,x+1.73,z)-floor(base,x-1.73,z))/3.46)
 van.rotation.z=Math.atan((floor(base,x,z+.82)-floor(base,x,z-.82))/1.64)
 setAt(sample,.62,floor(base,.62,-2.16),-2.16,.41)
 sample.rotation.order='YXZ'
 sample.rotation.x=-.19
 const walk=welcome?1-step(age,0,1.88):0
 const hx=-.16-.91*walk,hz=-.59-.49*walk
 setAt(host,hx,floor(base,hx,hz),hz,-.42+.69*walk)
 setAt(helper,1.17,floor(base,1.17,-.87),-.87,-.92-1.02*(finish?gesture:0))
 setAt(me,-.87,floor(base,-.87,.69),.69,2.35)
 const master=stand(host,t,Math.sin(PI*walk)),boy=stand(helper,t+1.54),guest=stand(me,t+.76)
 const lead=name==='Albañil',young=name==='Peón',player=name==='Tú'
 talk(master,t,lead?speech:0,{wave:welcome?gesture:0,show:i===5?gesture:0,
  open:lead&&!welcome&&i!==5?gesture*.83:0,smile:finish?1:.49})
 talk(boy,t+.14,young?speech:0,{open:young&&!finish?gesture:.03,smile:young?.88:.51})
 if(finish)hold(boy,-1,sample,0,1.21,.08,gesture)
 talk(guest,t,player?speech:0,{open:player?gesture:.1})
 master.Head.rotateX(-.086)
 master.Head.rotateY(young?.8:.02)
 guest.Head.rotateX(.146)
 boy.Head.rotateX(i===12?-.27*gesture:0)
 if(welcome&&age<4.2){
  const approach=step(age,0,4.2)
  return shot(base,1.76-1.21*approach,2.91-1.43*approach,4.66+2.35*narrow()-2.53*approach,
   hx-.53*(1-approach),1.01+.15*approach,hz)
 }
 if(finish)return shot(base,1.92-.85*pan,1.57,1.61+2.12*narrow(),.54,1.1,-1.14)
 if(player)return frame(base,me,1.27+.24*pan,-.91)
 if(young)return frame(base,helper,1.4-.17*pan,.73-.19*pan)
 if((i===3||i===10)&&age<4.2)return shot(base,1.14-.84*pan,1.67,2.69+narrow()*2,.12,1.18,-.49)
 return frame(base,host,1.42-.24*pan,.67+.25*pan,.045)
}

// La herramienta gira en el plano del golpe. Las dos muñecas siguen
// puntos distintos del mango y las esquirlas solo salen al tocar la roca.
function strike(cast,b,t){
 const axe=show(cast.get('pick',pickaxeModel))
 const beat=(t*1000)%CHOP_MS,impact=HIT_MS/CHOP_MS,phase=beat/CHOP_MS
 const down=step(phase,.23,impact)-step(phase,impact+.08,1)
 const lift=step(phase,0,.24)-step(phase,.24,impact)
 b.Spine.rotateX(.32*down-.1*lift)
 b.Head.rotateX(.15+.14*down)
 axe.position.set(-.36-.064*down,.928+.46*lift+.04*down,.048)
 axe.rotation.set(0,PI/2,.61-.58*lift+1.02*down,'ZXY')
 hold(b,-1,axe,0,.01,0)
 hold(b,1,axe,0,.183+.115*lift,0)
 const age=(beat-HIT_MS)/1000
 for(let i=0;i<8;i++){
  const chip=cast.get('chip'+i,()=>piece('Esquirla de caliza',({oval})=>oval(0xcabda4,0,0,0,.041,.03,.021,0,0,0)))
  if(age<0)continue
  chip.visible=true
  chip.position.set(-.98+age*(.52+i*.26),1.05+age*(i%3*.53-5.3*age),.045+age*sin(2.4*i))
  chip.rotation.x=i+age*7
  chip.scale.setScalar(1-step(age,.27,.54))
 }
}

function atQuarry(cast,host,helper,me,t,row,i){
 const [a,b,name]=row,pan=step(t,a,b),speech=pulse(t,a,a+.23,b-2.64,b-2.4)
 const x=stoneCart.x-quarry.x,z=stoneCart.z-quarry.z
 setAt(helper,0,0,0,-PI/2)
 setAt(host,x-.57,0,z-1.71,-1.27)
 setAt(me,x-2.26,0,z-.53,2.16)
 const boy=stand(helper,t),master=stand(host,t),guest=stand(me,t)
 talk(master,t,name==='Albañil'?speech:0,{open:.86*pulse(t-a,.14,.81,2.19,3.46)})
 talk(guest,t,name==='Tú'?speech:0)
 talk(boy,t,name==='Peón'?speech:0)
 strike(cast,boy,t)
 if(name==='Peón')return shot(pit,x+2.29-1.18*pan,2.22,z-2.79-2*narrow(),x,.78,z)
 if(name==='Tú')return frame(pit,me,1.32-.21*pan,.53)
 if(i>0&&quarryShot(i-1))return frame(pit,host,1.37+.17*pan,-.68)
 const wide=1-step(t-a,0,4.58)
 return shot(pit,.54+2.16*wide,1.37+1.15*wide,-1.72-1.62*wide-1.23*narrow(),-.46,1.13,.11)
}

export function createBuilderView(scene,driverModel){
 const light=beacon()
 scene.add(light.group,light.diamond)
 let cast,cart,owner
 function restoreCart(){
  if(!cart)return
  cart.userData.load(owner.stone??0)
  cart=owner=null
 }
 function hide(){
  light.group.visible=light.diamond.visible=false
  restoreCart()
  cast?.dispose()
  cast=null
 }
 function paint(p,m,playing,now){
  p.builderMarker=null
  light.group.visible=light.diamond.visible=false
  const run=m?.kind==='builder'
  if(!run&&cast)hide()
  if(p.team||p.dead||p.builderDone||p.builderSaving||m&&!run)return
  const id=run?m.plot:p.homePlot,entry=builderEntry(id)
  if(!entry)return
  const {x,z}=entry,base={...entry,y:ground(x,z)}
  if(!run){
   p.builderMarker={x,z,kind:'start',mission:'builder',label:TITLE+' · '+id}
   const distance=Math.hypot(p.x-x,p.z-z)
   if(!playing||distance>150)return
   light.update({...entry,y:meshHeight(x,z)},'start',now,RADIUS)
   normal.set(meshHeight(x-1,z)-meshHeight(x+1,z),2,meshHeight(x,z-1)-meshHeight(x,z+1))
   light.group.quaternion.setFromUnitVectors(up,normal.normalize())
   light.group.visible=true
   light.diamond.visible=distance>2.7
   if(!light.diamond.visible)light.group.scale.y=.25
   if(atBuilder(p,base))return {near:true,title:TITLE,line:'Solar '+id+' · Consulta los planos y el presupuesto de tu casa.',
    action:'builderStart',prompt:'Hablar con el albañil'}
   return
  }
  const t=Math.max(0,(now-m.since)/1000)
  const row=builderLines.find(r=>t<r[1])??builderLines.at(-1),i=builderLines.indexOf(row)
  const demo=quarryShot(i),site=demo?pit:base
  // Solo cambia la carga visible. Al saltar, salir o volver al solar,
  // recuperar la piedra real sin tocar la cuenta ni el vehículo de leña.
  if(demo){
   cart??=scene.getObjectByName('Remolque de piedra')
   owner=p
   cart?.userData.load(row[2]==='Peón'?(t-row[0])*15:quarryShot(i-1)?60:0)
  }else restoreCart()
  cast??=makeCast(scene,site,driverModel)
  cast.root.name=TITLE
  setAt(cast.root,site.x,site.y,site.z,site.yaw)
  for(const obj of cast.root.children)obj.visible=false
  const host=show(cast.get('host',()=>cast.shade(worker(true))))
  const helper=show(cast.get('helper',()=>cast.shade(worker(false))))
  const me=show(cast.actor('driver'))
  const view=demo?atQuarry(cast,host,helper,me,t,row,i):atPlot(cast,base,host,helper,me,t,row,i)
  return {title:TITLE,where:demo?'Cantera · Camino de Alcaraz':'La Bolea · Solar '+id,film:true,row,view}
 }
 hide()
 return {paint,hide}
}

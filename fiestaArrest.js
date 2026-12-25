import * as T from 'three'
import {roadCheck} from './shared/cementerio.js'
import {ground,houses,prng} from './world.js'
import {machineParts} from './machineParts.js'
import {createPatrol} from './fiestaVehicles.js'
import {holdGuitar} from './fiestaActors.js'
import {face,narrow,policeReaction,pulse,reach,setAt,shot,stand,talk,turn} from './fiestaMotion.js'

const {PI,sin,cos}=Math
const {smoothstep:step,lerp}=T.MathUtils
export const checkpoint={...roadCheck,y:ground(roadCheck.x,roadCheck.z)}
const {x,z,y,yaw}=checkpoint
const height=(a,b)=>ground(x+a*cos(yaw)+b*sin(yaw),z+b*cos(yaw)-a*sin(yaw))-y

// Ajustar la inclinación a las dos huellas de la pista, también en el
// plano de aproximación en el que el jugador conduce la pickup real.
function parked(node,u,v,angle){
 const s=sin(angle),c=cos(angle)
 const h=height(u,v)
 const front=height(u+s,v+c)-height(u-s,v-c)
 const right=height(u+c,v-s)-height(u-c,v+s)
 node.position.set(u,h+.025,v)
 node.rotation.set(-Math.atan(front/2),angle,Math.atan(right/2),'YXZ')
}

export function secondControl(cast,t,voice,wait=false){
 const patrol=cast.get('patrol',createPatrol)
 parked(patrol,.09,6.12,-1.47)
 patrol.userData.animate(t)
 const guard=cast.actor('guard'),red=cast.actor('red')
 const age=wait?0:t
 const advance=step(age,1.73,5.08),walk=step(age,6.43,11.02)
 const check=step(age,10.36,13.07),open=step(age,18.64,22.17)
 const a=lerp(.14,1.758,advance)+.22*open+.24*sin(advance*PI)
 const b=lerp(3.887,.611,advance)-1.96*open
 const u=lerp(-1.43,-1.841,walk)-.163*sin(walk*PI)
 const v=lerp(4.244,-.963,walk)-.91*open
 setAt(guard,a,height(a,b)+.012,b,turn(-3.04,-1.66,advance)-.68*open)
 setAt(red,u,height(u,v)+.012,v,turn(2.84,1.502,walk)+.311*check+.65*open)
 const dark=stand(guard,t,Math.max(sin(advance*PI),sin(open*PI)))
 const ginger=stand(red,t+.47,Math.max(sin(walk*PI),sin(open*PI)))
 talk(dark,t,age<7?voice:0,{smile:0,open:pulse(age,3.8,4.59,5.99,6.77)})
 dark.Head.rotateY(.63*check-.42*open)
 const stop=wait?.78:pulse(age,-.48,.3,1.86,2.77)
 if(stop)reach(dark,-1,-.265,.427,.407,stop)
 policeReaction(dark,age-7.03,false)
 talk(ginger,t+.47,age>=14?voice:0,{smile:0,show:pulse(age,16.75,17.74,19.41,20.35)})
 ginger.Head.rotateY(-.74*pulse(age,13.38,14.18,16.78,17.94))
 if(wait)return
 parked(cast.pickup(t,0,1,age>=7&&age<14?voice:0),0,0,0)
 const phone=narrow()
 if(t<2.33){
  const k=step(t,0,2.33)
  return shot(checkpoint,.38-.27*k,1.56,1.15+.68*k,.006,1.23,4.67)
 }
 if(t<4.64)return shot(checkpoint,1.24,1.51,b-1.42-.43*phone,a,1.36,b)
 if(t<7)return shot(checkpoint,1.021,1.526,.128-.182*step(t,4.64,7)-.21*phone,a,1.402,b)
 if(t<10.75){
  const k=step(t,7,10.75)
  return shot(checkpoint,1.382-.196*k,1.554-.044*k,.677-.18*k,.45,1.45,.113)
 }
 if(t<14)return shot(checkpoint,3.26+.54*phone,2.236,-2.678-.68*step(t,10.75,14),.52,1.704,-.65)
 if(t<17.45)return shot(checkpoint,-1.116,1.734,-.473-.31*step(t,14,17.45)+.128*phone,u,1.684,v)
 if(t<20.42)return shot(checkpoint,-3.23-.61*phone,2.162,-2.381+.57*step(t,17.45,20.42),-1.081,1.41,-1.158)
 const k=step(t,20.42,23)
 return shot(checkpoint,.72-.77*k,3.19+1.6*k,-5.22-2*k-3*phone,0,1.27,.263)
}

// Decorado cerrado, bajo la planta del cuartel y solo durante esta toma.
// No añade geometría a las calles ni altera su iluminación o sus colisiones.
const [cx,cz]=houses[32].ctr
export const station={x:cx,z:cz,y:ground(cx,cz)-14,yaw:0}
const spacing=.282
function cellSurface(){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 canvas.width=1024;canvas.height=512
 const rand=prng(7278)
 const shade=g.createLinearGradient(0,0,0,512)
 for(const [a,c] of [[0,'#908f84'],[.11,'#ebead6'],[.5,'#e1ddc8'],[.53,'#cbc6b4'],
  [.531,'#254847'],[.538,'#254847'],[.539,'#6e9488'],[.94,'#506c62'],[1,'#213536']])shade.addColorStop(a,c)
 g.fillStyle=shade;g.fillRect(0,0,1024,512)
 for(let i=0;i<7500;i++){
  g.fillStyle=i%2?'#fff9e414':'#25201211'
  g.fillRect(rand()*1024,rand()*512,rand()*5+.5,1+rand()*2)
 }
 // Luz rasante bajo la ventana y roces en la pintura baja del calabozo.
 for(let j=0;j<2;j++){
  g.save();g.translate(5+720*j,0);g.transform(1,0,-.44,1,0,0)
  g.fillStyle='#feffd63d'
  for(let i=0;i<6;i++)g.fillRect(46*i,115,41,270)
  g.restore()
 }
 for(let i=0;i<4;i++){
  g.save();g.translate(136+53*i,304)
  g.strokeStyle='#32504d';g.lineWidth=2
  for(let k=0;k<4;k++){
   g.beginPath();g.moveTo(8*k+3*rand(),0);g.lineTo(8*k,27+rand()*5);g.stroke()
  }
  g.beginPath();g.moveTo(-2,24);g.lineTo(32,5);g.stroke();g.restore()
 }
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 return texture
}

function makeCell(){
 const room=new T.Group(),gate=new T.Group()
 room.name='Cuartel · calabozo'
 room.userData.gate=gate
 room.add(gate)
 const {box,rod,part,join}=machineParts()
 const iron=0x283941,metal=0x536569,trim=0x375850
 const walls=cellSurface()
 const paint=new T.MeshStandardMaterial({map:walls,roughness:.96,emissiveMap:walls,emissive:0x5b5b54})
 const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.67,metalness:.09})
 const light=new T.MeshBasicMaterial({color:0xfff9d8})
 const add=(parent,geometry,material,x=0,y=0,z=0,angle=0)=>{
  const item=new T.Mesh(geometry,material)
  setAt(item,x,y,z,angle);parent.add(item)
 }
 const depth=11
 add(room,new T.PlaneGeometry(4.8,2.98),paint,0,1.49,-2.83)
 for(const s of [-1,1]){
  add(room,new T.PlaneGeometry(depth,2.98),paint,2.4*s,1.49,2.67,-PI/2*s)
  box(trim,2.388*s,.056,2.67,.022,.112,depth)
  box(metal,2.365*s,2.79,2.67,.07,.08,depth)
  box(trim,2.358*s,1.46,0,.115,2.92,.17)
  box(iron,2.312*s,1.165,.005,.12,2.33,.16)
  for(let j=0;j<3;j++)box(metal,2.30*s,.173+.988*j,.092,.154,.038,.045)
  // Banco corrido anclado al muro.
  box(iron,1.52*s,.209,-2.559,.064,.418,.482)
  box(iron,1.52*s,.439,-2.558,.099,.063,.527)
 }
 for(let i=0;i<3;i++)box(i%2?0x987049:0x875b36,0,.488,-2.725+.17*i,4.63,.068,.157)
 box(0xb9bbae,0,3.035,2.67,4.8,.11,depth)
 box(0x515e58,0,-.066,2.67,4.8,.117,depth)
 for(let i=0;i<8;i++)for(let j=0;j<18;j++)box((j+i)%2?0x90897e:0x979487,-2.1+.6*i,-.028,-2.53+.6*j,.595,.056,.595)
 for(const x of [-1.22,1.22]){
  box(trim,x,2.198,-2.803,1.515,.615,.066)
  add(room,new T.PlaneGeometry(1.43,.53),light,x,2.198,-2.759)
  for(let i=-4;i<=4;i++)rod(metal,x+.15*i,1.899,-2.742,x+.15*i,2.505,-2.742,.014)
  box(metal,x,2.14,-2.741,1.48,.036,.031)
  box(0xcecbb8,x,1.892,-2.726,1.612,.057,.225)
 }
 for(const z of [-1.452,1.6,4.61]){
  box(metal,0,2.925,z,1.42,.109,.336)
  add(room,new T.BoxGeometry(1.34,.056,.27),light,0,2.854,z)
 }
 // Carril, rodillos y paño fijo por encima de la puerta corredera.
 box(iron,0,2.352,0,4.8,.14,.204)
 box(metal,0,2.283,.078,4.72,.044,.056)
 box(trim,0,2.70,0,4.77,.582,.126)
 box(iron,0,.013,.028,4.8,.026,.057)
 add(room,join(),finish)
 const plaque=document.createElement('canvas')
 plaque.width=768;plaque.height=112
 const g=plaque.getContext('2d')
 g.fillStyle='#16483a';g.fillRect(0,0,768,112)
 g.strokeStyle='#ead6a4';g.lineWidth=4;g.strokeRect(4,4,760,104)
 g.fillStyle='#fff9e5';g.font='bold 59px Arial';g.textAlign='center'
 g.fillText('GUARDIA CIVIL  ·  ROBLEDO',384,77,715)
 const map=new T.CanvasTexture(plaque)
 map.colorSpace=T.SRGBColorSpace
 const enamel=new T.MeshBasicMaterial({map})
 add(room,new T.PlaneGeometry(2.12,.31),enamel,0,2.644,.075)
 for(let i=-8;i<=8;i++)rod(iron,spacing*i,.049,0,spacing*i,2.21,0,.022,10)
 for(const x of [-2.25,2.25])box(iron,x,1.142,0,.084,2.228,.098)
 for(const h of [.079,.891,2.185]){
  box(iron,0,h,0,4.53,.084,.093)
  for(let i=-8;i<=8;i++)rod(metal,i*spacing,h,.046,i*spacing,h,.053,.013,6)
 }
 box(iron,-2.116,1.147,0,.312,.472,.142)
 box(metal,-2.116,1.147,.074,.283,.44,.03)
 rod(0xe4b558,-2.115,1.053,.091,-2.115,1.053,.128,.045,12)
 box(iron,-2.115,1.053,.13,.01,.049,.008)
 for(const y of [1.207,1.287])rod(iron,-2.19,y,.085,-2.19,y,.183,.017)
 rod(iron,-2.19,1.189,.183,-2.19,1.304,.183,.021)
 add(gate,join(),finish)
 // El origen del cerrojo es el borde de la puerta.
 const bolt=new T.Group()
 gate.add(bolt);room.userData.bolt=bolt
 box(metal,-2.245,1.14,.11,.214,.047,.049)
 part(new T.BoxGeometry(.044,.094,.035).rotateZ(.73),iron,-2.174,1.179,.147)
 add(bolt,join(),finish)
 room.userData.dispose=()=>{
  room.traverse(q=>q.geometry?.dispose())
  for(const item of [map,enamel,paint,finish,light,walls])item.dispose()
 }
 return room
}

const hand=new T.Vector3()
function grab(b,root,s,x,y,k){
 if(k<=0)return
 // La mano se ancla al barrote en el espacio del pecho, incluso al girarse.
 hand.set(x,y,-.021)
 root.localToWorld(hand)
 b.Spine2.worldToLocal(hand)
 reach(b,s,hand.x,hand.y,hand.z,k)
}

export function behindBars(cast,t,voice){
 const decor=cast.get('cell',makeCell),{gate,bolt}=decor.userData
 gate.position.x=1.639*(1-step(t,-.12,1.15))+.019*pulse(t,1.15,1.23,1.25,1.32)
 bolt.position.x=-.11*step(t,1.33,1.51)
 const groupDistance=Math.max(2.819,3.54*innerHeight/innerWidth-.49)
 const santi=cast.actor('slim'),driver=cast.actor('driver'),curro=cast.actor('violet'),rafa=cast.actor('guitar')
 const asking=pulse(t,2.77,3.57,8.52,10.36),reply=step(t,9.1,10.27)
 // Centrar los rostros en los huecos al encuadrar al grupo, en ambos
 // formatos. El guitarrista necesita más fondo para el mástil.
 const seat=(person,i,d,yaw)=>setAt(person,i*spacing*(1+d/groupDistance),.014,-d,yaw)
 seat(santi,-4.5,.513,.088+.311*asking)
 seat(driver,-1.5,.70,-.26*asking+.26*reply)
 seat(curro,1.5,.609,-.176-.163*reply)
 seat(rafa,4.5,.769,-.39-.106*reply)
 const b=stand(santi,t)
 talk(b,t,t>=3&&t<10?voice:0,{smile:0,open:pulse(t,5.25,6.11,7.77,8.72)})
 b.Head.rotateY(.343*asking+.53*reply)
 grab(b,cast.root,-1,-6*spacing,1.314,step(t,1.28,2.02))
 grab(b,cast.root,1,-4*spacing,1.16,pulse(t,1.37,2.26,4.92,5.68))

 const you=stand(driver,t+.8)
 face(you,t,0,-.17)
 you.Head.rotateY(-.414*asking+.342*reply)
 you.Head.rotateX(.21*pulse(t,1,1.53,2.44,3.15)+.25*step(t,14.6,15.7))
 // Al oír a Curro, el conductor se lleva la mano a la frente.
 policeReaction(you,t-11.24,false)
 const c=stand(curro,t+1.17)
 talk(c,t,t>=10?voice:0,{smile:.23,open:pulse(t,10.61,11.38,12.79,13.61)})
 c.Head.rotateY(-.542*asking-.316*reply)
 grab(c,cast.root,1,3*spacing,1.24,step(t,13.68,14.43))
 const r=stand(rafa,t+1.67)
 r.Head.rotateY(-.35+.19*sin(t*1.63))
 r.Head.rotateX(.12+.08*sin(t*1.76)-.26*step(t,14.89,15.26))
 face(r,t,0,step(t,12.93,15.38))
 holdGuitar(rafa,t)

 if(t<1.75){
  const k=step(t,0,1.58),lock=gate.position.x-2.116
  return shot(station,lock+.176,1.22+.055*k,.92-.39*k+.33*narrow(),lock,1.17,0)
 }
 if(t>=3.64&&t<8.03){
  const k=step(t,3.64,8.03)
  // Apuntar por el hueco entre dos hierros al cambiar el ancho del plano.
  const gap=(groupDistance>4.45?-4.5:-5.5)*spacing,x=santi.position.x+.07,d=.642+.102*k+.184*narrow()
  return shot(station,gap+(gap-x)*d/.431,1.53+.102*k,d,x,1.416,-.431)
 }
 if(t>=8.03&&t<10.15){
  const k=step(t,8.03,10.15)
  return shot(station,-1.5*spacing,1.566,.412+.15*k,driver.position.x,1.462,driver.position.z)
 }
 if(t>=10.15&&t<15.23){
  const k=step(t,10.15,15.23)
  return shot(station,1.5*spacing-.066*k,1.536,.68-.216*k+.38*narrow(),curro.position.x-.024,1.476,-.609)
 }
 const end=step(t,15.23,18)
 return shot(station,0,1.374+.16*end,groupDistance+.143*end,0,1.256,-.42)
}

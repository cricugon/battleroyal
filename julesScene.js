import * as T from 'three'
import {makeCast} from './fiestaScene.js'
import {narrow,turn,setAt,stand,talk,pulse,shot,frame,reach} from './fiestaMotion.js'
import {shadow} from './corderoModel.js'
import {createJules,createJulesSon} from './julesActors.js'
import {tractorModel,miniMotoModel} from './julesMachinery.js'
import {lesson,spread,line,furrow} from './julesField.js'
import {ground,blocked} from './world.js'
import {navaDemo} from './shared/nava.js'
import {julesFence,julesParking} from './shared/julesYard.js'
import {julesFilms,julesLines,TITLE} from './shared/jules.js'

export {createFieldTractor} from './julesField.js'
const {sin,cos,hypot,PI,atan2,min,max}=Math
const {smoothstep:step,lerp:mix}=T.MathUtils
const yard={...julesFence,y:ground(julesFence.x,julesFence.z)+.018,yaw:0}
const field={x:navaDemo.gate.x,z:navaDemo.gate.z-22,y:0,yaw:0}
const inYard=(x,z)=>ground(x+yard.x,z+yard.z)-yard.y+.023

function castFor(cast){
 const player=cast.actor('driver')
 const jules=cast.get('Jules',()=>cast.shade(createJules()))
 const tractor=cast.get('tractor',()=>{
  const node=tractorModel()
  shadow(node,1.81,2.833)
  return node
 })
 const bike=cast.get('bike',()=>{
  const node=miniMotoModel()
  shadow(node,.53,1.06)
  return node
 })
 return {player,jules,tractor,bike}
}

function introduction(cast,t,speech,park){
 const {player,jules,tractor,bike}=castFor(cast)
 const p=narrow(),rows=julesLines.intro
 const angle=park.yaw,x=park.x-yard.x,z=park.z-yard.z
 setAt(tractor,x,inYard(x,z),z,angle)
 setAt(bike,5.531,inYard(5.531,2.899),2.899,-.76)
 bike.userData.pose(0,t,-.16)
 const approach=step(t,.161,2.46),[mount,end]=rows[7]
 const open=pulse(t,rows[1][0],rows[1][0]+1.3,rows[1][1]-2,rows[1][1])
 const show=pulse(t,rows[4][0],rows[4][0]+1,rows[4][1]-2,rows[4][1])
 const call=pulse(t,mount,mount+.6,mount+1.5,mount+2.7)
 const walk=step(t,mount+1.18,end-.12)
 const destinationX=x-1.42*cos(angle),destinationZ=z+1.42*sin(angle)
 const jx=walk*destinationX,jz=walk*destinationZ
 const bearing=turn(-.317,atan2(destinationX,destinationZ),step(t,mount+.45,mount+1.56))
 setAt(jules,jx,inYard(jx,jz),jz,bearing)
 const b=stand(jules,t,1.21*sin(walk*PI))
 talk(b,t,speech('Jules'),{wave:call,show,open,smile:.41})
 b.Head.rotateY(.39*show+.148*sin(.54*t))
 // Jules señala el tractor y, al final, se acerca por el estribo del acompañante.
 reach(b,1,.566,.121,.394,show)
 const px=-1.047+.451*approach,pz=3.12-1.38*approach
 setAt(player,px,inYard(px,pz),pz,atan2(jx-px,jz-pz))
 const you=stand(player,t+.4,sin(approach*PI))
 talk(you,t,speech('Tú'),{smile:.32,open:pulse(t,rows[3][0],rows[3][0]+.7,rows[3][1]-1,rows[3][1])})
 you.Head.rotateY(-.74*show)
 if(t<4.2)return shot(yard,3.8+1.31*p-1.15*approach,1.937,3.144+1.08*p,-.193,1.13,.683+.99*p*(1-approach))
 if(t<rows[1][0])return frame(yard,jules,1.59-.31*step(t,4.2,rows[1][0]),.41)
 if(t<rows[2][0])return shot(yard,2.29+1.54*p,1.476,.978,-.351,1.362,.873)
 if(t<rows[3][0])return frame(yard,jules,1.376,.45,-.03)
 if(t<rows[4][0])return frame(yard,player,1.489,-.386,.047)
 if(t<rows[5][0])return shot(yard,x-4.52-p,2.044,z+2.997+p,x,1.267,z)
 if(t<rows[6][0])return frame(yard,jules,1.55-.24*step(t,rows[5][0],rows[6][0]),.58)
 if(t<mount)return frame(yard,player,1.28,-.473,.067)
 if(t<mount+1.4)return frame(yard,jules,1.681,.267)
 return shot(yard,7.914+1.7*p,2.278+.68*walk,.84+p,mix(.37,x-.62,walk),1.248,mix(.819,z-.43,walk))
}

// La primera pasada acaba junto al estribo del tractor, donde aparca la
// minimoto. La réplica sobre los precios deja tiempo para cambiar de máquina.
function arrival(cast,t,speech){
 const {player,jules,tractor,bike}=castFor(cast)
 const p=narrow(),rows=julesLines.arrival
 const [first,stop]=rows[2],[second,brake]=rows[5]
 const ride=step(t,first-5.22,stop+.4)
 const skid=step(t,first-1.449,first+1.753)
 const slip=pulse(t,first-1.486,first-.434,first+.959,first+1.859)
 const bx=-14+24*ride,bz=4.26+sin(ride*PI)*.416+.31*skid
 const jump=step(t,stop+.5,stop+1.43)
 setAt(bike,bx,.023,bz,1.51-.617*slip+.48*jump)
 bike.userData.pose(24*ride,t,-.646*slip,t<stop+1.3,22*skid)
 const dirt=cast.get('skid',()=>spread('bike'))
 dirt.visible=slip>.03
 if(dirt.visible){
  setAt(dirt,bx,.048,bz,bike.rotation.y)
  dirt.userData.pose(t)
 }
 const track=cast.get('scrape',()=>furrow('plow'))
 line(track,-4.25,4.78,max(-4.25,min(4.39,bx-.317)))
 track.scale.set(track.scale.x,.218,.094)
 track.position.y=.019
 // Rumbo sesgado respecto de los surcos rectos de referencia. El apero
 // se clava antes del grito y sube cuando el pequeño frena.
 const drive=step(t,second-4.491,brake-.58)
 const length=29*drive,yaw=-1.361
 const tx=11.2+sin(yaw)*length,tz=2.58+cos(yaw)*length
 const start=second-2.49,end=brake-2.417
 const plowing=t>start&&t<end
 setAt(tractor,tx,.021,tz,yaw)
 tractor.userData.pose(length/.76,0,0,{time:t,driver:t>stop+3.68?'niño':null,driverModel:createJulesSon,
  tool:'plow',working:plowing,steer:.13*sin(length*.52)})
 const trail=cast.get('plow',()=>spread('plow'))
 trail.visible=plowing
 if(plowing){
  setAt(trail,tx,.018,tz,yaw)
  trail.userData.pose(t)
 }
 const from=29*step(start,second-4.491,brake-.58)-3.06
 const to=29*step(min(end,t),second-4.491,brake-.58)-3.06
 const crooked=cast.get('crooked',()=>furrow('plow'))
 crooked.visible=t>start
 const mid=.5*(from+to)
 setAt(crooked,11.2+mid*sin(yaw),.012,2.58+mid*cos(yaw),yaw+PI*.5)
 crooked.scale.x=max(.001,to-from)
 const path=cast.get('straight',()=>furrow('plow'))
 line(path,-23,0,25)
 // Gesto de enseñar la tierra, dos interrupciones y el giro de los dos
 // adultos al oír la moto y después los araos.
 const sweep=pulse(t,.63,1.82,4.94,6.11)
 const bend=pulse(t,rows[1][0]+.67,rows[1][0]+1.61,first-2.61,first-1.484)
 const one=pulse(t,first-1.529,first-.481,stop-.96,stop+.54)
 const two=pulse(t,second-1.597,second-.379,brake-.921,brake+.661)
 const look=one+two,kx=one?bx:tx,kz=one?bz:tz
 const jx=-.964,jz=10.692
 setAt(jules,jx,.066,jz,turn(1.217,atan2(kx-jx,kz-jz),look))
 const b=stand(jules,t)
 talk(b,t,speech('Jules'),{show:sweep,wave:look,smile:.42-.51*look,
  open:pulse(t,rows[4][0],rows[4][0]+1.1,second-3.68,second-2.77)})
 b.Spine.rotateX(.513*bend)
 b.Head.rotateX(.276*bend-.114*look)
 reach(b,-1,-.314,-.497,.289,bend)
 reach(b,1,.46,.115+.099*sin(t*5.7),.423,look)
 const px=.878,pz=10.999
 setAt(player,px,.066,pz,turn(-1.466,atan2(kx-px,kz-pz),look))
 const you=stand(player,t+.37)
 talk(you,t,speech('Tú'),{open:pulse(t,stop+.298,stop+1.11,rows[4][0]-1.4,rows[4][0]),smile:.32+.54*look})
 you.Head.rotateX(.32*bend)
 if(t<4.821)return shot(field,7.38-3.41*step(t,0,4.821),4.691-2.62*step(t,0,4.821),17.16+p,0,1.47,9.67)
 if(t<first-4.338)return frame(field,jules,1.629,.45)
 if(t<first-1.497)return shot(field,-.216,1.293,15.87+4*p,bx*.29,1.093,9.497)
 if(t<first+1.914)return shot(field,bx+1.14,.783+slip*.27,bz+2.819+p,bx-.19,.775,bz)
 if(t<stop)return shot(field,-2.14,1.952,12.337+p,1.44,.946,8.35)
 if(t<rows[4][0])return frame(field,player,1.921,-.42)
 if(t<second-3.658)return frame(field,jules,1.633,.391)
 if(t<second-.559)return shot(field,.473,1.428,15.742+3.87*p,tx*.261,1.17,9.61)
 if(t<second+3.144)return shot(field,tx-4.693,2.616,tz+6.477+3*p,tx+.947,1.299,tz)
 if(t<end)return shot(field,tx+5.416,1.2,tz+3.17+p,tx+2.471,.69,tz-.478)
 if(t<brake)return shot(field,-2.714,1.762,13.07+p,-5.684,1.262,10.22)
 return frame(field,jules,1.653-.42*step(t,brake,rows[6][1]),.41)
}

function goodbye(cast,t,speech){
 const {player,jules,tractor,bike}=castFor(cast)
 const p=narrow(),rows=julesLines.outro,[ask]=rows.at(-2),[answer,end]=rows.at(-1)
 const i=rows.findIndex(r=>t<r[1]),row=rows[i]??rows.at(-1)
 const gesture=pulse(t,row[0],row[0]+.73,row[1]-1.51,row[1]-.23)
 const explain=t>=rows[5][0]&&t<ask
 const machine=explain&&[7,8,9,10,11,18,19].includes(i)?gesture:0
 const point=pulse(t,rows[1][0],rows[1][0]+1.411,rows[2][1]-1.929,rows[2][1]-.12)
 const grin=step(t,ask,ask+.861)
 const go=step(t,answer+.61,end-.018)
 setAt(tractor,-7.11,.023,4.931,1.976)
 tractor.userData.pose(0,0,0,{time:t,tool:'feed'})
 for(let i=0;i<2;i++)line(cast.get('furrow'+i,()=>furrow('feed')),-21.6,-3.16*i,21.6)
 const bx=3.831+12.84*go,bz=6.125-.657*sin(go*PI)
 setAt(bike,bx,.023,bz,1.423+.437*cos(go*PI))
 bike.userData.pose(12.84*go,t,.162*sin(go*PI))
 setAt(jules,-.914,.049,9.862,1.346+.451*grin)
 const b=stand(jules,t)
 talk(b,t,speech('Jules'),{show:point+machine,wave:pulse(t,answer,answer+.461,answer+1.79,answer+2.67),
  smile:.516+.458*grin,open:explain?(i%2===0&&row[2]==='Jules'?gesture:0):pulse(t,.32,1.248,rows[0][1]-1.45,rows[0][1]-.23)})
 b.Head.rotateY(.39*machine)
 setAt(player,.786,.049,10.177,turn(-1.377,2.088,grin))
 const you=stand(player,t+.27)
 talk(you,t,speech('Tú'),{smile:.71,show:grin,open:explain&&row[2]==='Tú'?gesture:0})
 you.Head.rotateY(-.51*machine)
 if(t<rows[1][0])return shot(field,1.26,1.77,14.334+3*p,-.248,1.325,9.349)
 if(t<rows[2][1])return shot(field,1.73-p,2.19+1.196*point,7.53-2*p,-.824,1.449,12.919)
 if(t<rows[4][0])return frame(field,jules,1.656,.443)
 if(explain){
  if(row[2]==='Tú')return frame(field,player,1.53-.11*gesture,-.42)
  if(i===7||i===18)return shot(field,-3.22+p,1.82+.31*gesture,8.35+p,-7.11,1.15,4.93)
  if(i%3===0)return shot(field,1.26,1.77,14.334+3*p,-.248,1.325,9.349)
  return frame(field,jules,1.62-.16*gesture,i%2?.4:-.38)
 }
 if(t<ask)return frame(field,jules,1.191,-.541)
 if(t<answer)return shot(field,1.57,1.88,12.954+3.1*p,1.334,1.183,9.675)
 if(t<answer+2)return frame(field,jules,1.431,-.29)
 return shot(field,bx+1.142,1.134,bz+3.474+1.72*p,bx,.693,bz)
}

export function createJulesScene(scene,driverModel){
 let cast,phase
 function hide(){
  cast?.dispose()
  cast=phase=null
 }
 function update(m,t,row){
  if(phase!==m.phase){
   hide()
   phase=m.phase
   cast=makeCast(scene,phase==='intro'?yard:field,driverModel)
   cast.root.name=TITLE
  }
  const speech=name=>row?.[2]===name?pulse(t-row[0],0,.18,row[3].length/10,row[3].length/10+.28):0
  if(phase==='intro')return introduction(cast,t,speech,m.park??julesParking)
  if(phase==='arrival')return arrival(cast,t,speech)
  if(phase==='outro')return goodbye(cast,t,speech)
  return lesson(cast,field,phase,t,julesFilms[phase]/1000)
 }
 return {update,hide}
}

// Seguir la huella recorrida por el tractor evita cortar las esquinas de
// las casas. En la transición a la Nava se vuelve a iniciar la huella.
export function createJulesEscort(scene,height=ground){
 let bike,time=0,travel=0
 const trail=[]
 function hide(){
  if(!bike)return
  bike.removeFromParent()
  bike.userData.dispose()
  bike=null;trail.length=0
  time=travel=0
 }
 function update(car,dt=0){
  if(!car)return hide()
  if(!bike){
   bike=miniMotoModel()
   shadow(bike,.571,.939)
   scene.add(bike)
  }
  time+=dt
  const {x,z,yaw}=car,prev=trail.at(-1)
  if(prev&&hypot(prev.x-x,prev.z-z)>9)trail.length=0
  if(!trail.length){
   for(let i=19;i>=0;i--)trail.push({x:x-.194*i*sin(yaw),z:z-.194*i*cos(yaw),yaw})
  }else if(hypot(prev.x-x,prev.z-z)>.158){
   trail.push({x,z,yaw})
  }
  let back=hypot(trail.at(-1).x-x,trail.at(-1).z-z),target=trail[0]
  for(let i=trail.length-2;i>=0;i--){
   const a=trail[i+1],b=trail[i]
   const span=hypot(a.x-b.x,a.z-b.z)
   if(back+span<3.343){back+=span;continue}
   const k=(3.343-back)/span
   target={x:mix(a.x,b.x,k),z:mix(a.z,b.z,k),yaw:turn(a.yaw,b.yaw,k)}
   trail.splice(0,i)
   break
  }
  const angle=target.yaw
  const u=sin(angle),v=cos(angle)
  let bx=target.x+.69*v,bz=target.z-.69*u
  if(blocked(bx,bz,.331)){bx=target.x;bz=target.z}
  const dist=hypot(bx-x,bz-z)
  // Si el jugador retrocede, el niño cede el paso y acompaña la marcha.
  if(dist<2.917||car.speed<-.1){
   bx=x-3.23*sin(yaw);bz=z-3.23*cos(yaw)
  }
  const moved=hypot(bike.position.x-bx,bike.position.z-bz)
  if(moved<2.7)travel+=moved
  const front=height(bx+u*.44,bz+v*.44),rear=height(bx-u*.44,bz-v*.44)
  const pitch=-Math.atan((front-rear)/.88)
  bike.position.set(bx,(front+rear)*.5+.013,bz)
  bike.rotation.set(pitch,angle,0,'YXZ')
  const steering=turn(angle,yaw,1)-angle
  bike.userData.pose(travel,time,min(.46,max(-.46,steering)))
 }
 return {update,hide}
}

import * as T from 'three'
import {makeCast} from './fiestaScene.js'
import {face,frame,lips,narrow,pulse,reach,setAt,shot,stand,talk} from './fiestaMotion.js'
import {attach,hold,piece,shadow} from './corderoModel.js'
import {createAxel,seatAxel} from './crayfishModels.js'
import {makeBirdCage,makeBirdStick,makeSongbird,stickHeight,handle,perch} from './birdModels.js'
import {ground} from './world.js'
import {START,LESSON,AXEL_WAIT} from './shared/birdSite.js'
import {BIRD_FLIGHT_MS,FLIGHT,TITLE} from './shared/birds.js'
import {lines} from './shared/birdDialogue.js'

const {sin,cos,PI,atan2,hypot}=Math
const {smoothstep:step,lerp:mix,clamp}=T.MathUtils
const width=()=>1+.62*narrow()
const local=(node,base)=>setAt(node,base.x,base.y,base.z,base.yaw)
const floor=(base,x,z)=>{
 const {yaw}=base
 return ground(base.x+cos(yaw)*x+sin(yaw)*z,base.z+cos(yaw)*z-sin(yaw)*x)-base.y
}
const call=new T.Vector3()

// Prolongación del tronco en U=-1.30 V=-8.25. Esta rama baja se conserva
// en ambos niveles de detalle del árbol y al cortar a la película.
function bough(){
 return piece('La rama de Axel',({rod,oval})=>{
  rod(0x594531,0,.92,-1.49,.28,1.207,-1.28,.074)
  rod(0x5c4936,.24,1.18,-1.3,.73,1.264,-1.151,.066)
  rod(0x604634,.7,1.26,-1.16,1.18,1.47,-1.49,.043)
  for(let i=0;i<6;i++){
   const y=.046*sin(i+1),z=.046*cos(i+1)
   rod(0x493726,.024,.92+y,-1.49+z,.27,1.19+y,-1.28+z,.031,5)
   rod(0x4a392a,.26,1.198+y,-1.29+z,.73,1.26+y,-1.153+z,.022,5)
  }
  for(let i=0;i<5;i++){
   const a=i*1.72,x=1.26+sin(a)*.28,y=1.56+i*.089,z=-1.65+cos(a)*.23
   rod(0x76513a,1.14,1.45,-1.46,x,y,z,.014,6)
   for(let j=0;j<7;j++){
    const h=j*2.83
    oval([0x668039,0x939d41,0x52632d][j%3],x+.061*cos(h),y+.052*sin(h),z+.061*sin(2*h),
     .078,.014,.042,.4*sin(h),h,6)
   }
  }
 })
}
function perchAxel(kid,t,jump=0){
 const land=step(jump,.27,.87),sit=1-step(jump,0,.38)
 setAt(kid,.55-.17*land,1.3-.67*(1-sit)+.088*sin(PI*jump)-.64*land,-1.179+.723*step(jump,.02,.84),-.57-.33*land)
 if(jump>.38)stand(kid,t,0,.57*pulse(jump,.69,.86,.92,1))
 else seatAxel(kid,t,sit)
 const b=kid.userData.joints
 b.Head.rotateX(.42*sit-.24)
 for(const s of [-1,1]){
  const k=s===1?'L_':'R_'
  b[k+'UpperArm'].rotateZ(s*.83*sin(PI*jump))
  b[k+'Calf'].rotateX(.14*s*sin(t*3.6)*sit)
 }
 return b
}

function waitAxel(kid,t,lesson){
 const age=t-(lesson?.since??0)/1000,arrival=lesson?.readyAt==null?-5:t-lesson.readyAt/1000
 const scan=pulse(age%13,1.7,2.6,4.7,5.6)*(1-step(arrival,-4,-3.3))
 const flying=pulse(arrival,-3.5,-2.4,-1.6,-.05)
 const point=pulse(arrival,-1.2,-.18,1.6,2.52)+pulse(arrival%11,6,6.9,8.2,9.1)
 const b=stand(kid,t)
 face(b,t,0,.28+.62*point)
 b.Spine.rotateZ(.039*sin(age*1.25))
 b.Spine2.rotateY(-.1*sin(age*.94)-.21*flying)
 b.Head.rotateY(.2*sin(age*1.26)*scan-.54*flying)
 b.Head.rotateX(-.12-.25*scan-.55*flying+.048*sin(age*1.57))
 // Se hace visera con la mano y, al posarse, señala el jilguero.
 if(scan){
  lips(b,call)
  reach(b,1,call.x+.068,call.y+.12,call.z+.049,scan)
 }
 if(point)reach(b,-1,-.13,.207,.59,point)
}

function arrangement(pole,cage,base){
 setAt(pole,0,0,0,0)
 pole.rotation.x=pole.rotation.z=0
 setAt(cage,-.465,floor(base,-.465,.074),.074,PI/2)
 cage.rotation.z=0
 cage.userData.open(0)
}

// Un mismo reloj de sala sitúa en la misma trayectoria a todos los que
// se acercan tarde al puesto. El último aleteo coincide con el apoyo.
function arrive(node,t,u){
 const d=1-u,brake=step(u,.77,1),flap=1-step(u,.895,1)
 const x=2.14*sin(PI*u)*d-3.42*d*d,z=-7.63*d*d-1.6*d
 const dx=2.14*(PI*cos(PI*u)*d-sin(PI*u))+6.84*d
 setAt(node,x,stickHeight+3.1*d*d+.22*d+.22*sin(PI*u)+.033*flap*sin(t*9),z,
  mix(atan2(dx,15.26*d+1.6),.48,brake))
 node.rotation.x=flap*(.21-.48*brake)
 node.rotation.z=.31*sin(PI*2*u)
 node.userData.pose(t,flap)
}

// El pico del modelo mira a +Z. Desde el palo gira al despegar y desde
// la jaula sale ya encarado hacia delante (-Z en la cámara del jugador).
function depart(node,f,t,age){
 const cage=f.source==='cage',low=f.bird.species==='perdiz'
 const dove=f.bird.species==='torcaz'||f.bird.species==='palomo'
 const speed=low?13:dove?10:8.5,climb=low?.12:dove?.31:.38
 const launch=Math.max(0,age-.045),push=1-Math.exp(-4*launch)
 const d=speed*(launch-push/4),turn=step(age,.02,.28),spread=step(age,.025,.17)
 const bank=f.id.charCodeAt(f.id.length-1)%2?1:-1
 const lift=.425*push+climb*d+.033*spread*sin(age*11)
 node.position.set((cage?.05:0)+.105*push+bank*.008*d*d,(cage?1.31:stickHeight)+lift,-(cage?.9:0)-d)
 node.rotation.set(-spread*(climb+.23*(1-push)),mix(cage?PI-.68:.48,PI-atan2(bank*.016*d,1),turn),
  -.28*sin(PI*turn)-bank*.21*push,'YXZ')
 node.userData.pose(t,spread)
}

export function createBirdField(scene){
 const stands=new Map(),flights=new Map(),groups=[stands,flights]
 let tree,axel,shade,tick=0
 function hide(){
  tree?.removeFromParent()
  axel?.userData.dispose()
  tree=axel=shade=null
  for(const group of groups){
   for(const a of group.values())a.root.removeFromParent()
   group.clear()
  }
 }
 function update(p,sticks,now,showAxel=false,waiting=false){
  const t=now/1000
  const target=waiting?LESSON:START
  if((waiting||showAxel)&&hypot(p.x-target.x,p.z-target.z)<105){
   if(!tree){
    tree=local(new T.Group(),START)
    axel=attach(tree,createAxel())
    shade=shadow(axel,.28,.24)
    tree.add(bough())
    scene.add(tree)
   }
   tree.visible=true
   shade.visible=waiting
   if(waiting){
    tree.worldToLocal(axel.position.copy(AXEL_WAIT))
    axel.rotation.y=AXEL_WAIT.yaw-START.yaw
    waitAxel(axel,t,sticks.find(s=>s.id==='lesson'))
   }else{
    const b=perchAxel(axel,t)
    face(b,t,0,.45)
    reach(b,-1,-.22,.16,.29,pulse(t%7,0,.84,1.67,2.4))
   }
  }else if(tree)tree.visible=false
  tick++
  for(const s of sticks){
   const distance=hypot(p.x-s.x,p.z-s.z)
   if(distance>68)continue
   let a=stands.get(s.id)
   if(!a){
    const root=local(new T.Group(),s),pole=attach(root,makeBirdStick()),cage=attach(root,makeBirdCage())
    arrangement(pole,cage,s)
    shadow(root,.12,.12)
    shadow(cage,.306,.306)
    scene.add(root)
    a={root}
    stands.set(s.id,a)
   }
   a.tick=tick
   if(s.bird&&now>=s.readyAt-FLIGHT){
    if(!a.bird)a.bird=attach(a.root,makeSongbird(s.bird))
    a.bird.visible=true
    arrive(a.bird,t,clamp(1+(now-s.readyAt)/FLIGHT,0,1))
   }else if(a.bird)a.bird.visible=false
  }
  if(p.birdFlights)for(const f of p.birdFlights){
   const age=now-f.since
   if(age<0||age>=BIRD_FLIGHT_MS||hypot(p.x-f.x,p.z-f.z)>68)continue
   let a=flights.get(f.id)
   if(!a){
    const root=local(new T.Group(),f)
    a={root,bird:attach(root,makeSongbird(f.bird))}
    flights.set(f.id,a)
    scene.add(root)
   }
   a.tick=tick
   depart(a.bird,f,t,age/1000)
  }
  for(const group of groups)for(const [id,a] of group)if(a.tick!==tick){
   a.root.removeFromParent()
   group.delete(id)
  }
 }
 return {update,hide}
}

function show(cast,key,create){
 const item=cast.get(key,create)
 item.visible=true
 return item
}
function introduction(cast,t,kid,player,him,me){
 const w=width(),jump=step(t,16.89,18.43),lean=pulse(t,.25,.88,2.7,3.8)+pulse(t,11,11.51,13.3,14)
 const a=perchAxel(kid,t,jump)
 kid.userData.groundShadow.visible=jump>.92
 setAt(player,-.52,floor(START,-.52,.187),.187,2.55-.33*jump)
 talk(a,t,him,{wave:pulse(t,3.4,4.2,5.23,6),show:pulse(t,19.5,20.5,24.4,26.8),
  open:pulse(t,33,34.3,36.2,37.7)+pulse(t,41,42,44.6,46)})
 if(lean){
  lips(a,call)
  reach(a,1,call.x+.056,call.y-.046,call.z+.037,lean)
 }
 const b=stand(player,t+.76)
 talk(b,t,me,{open:me*.55})
 b.Head.rotateX(-.32+.54*jump)
 const cage=show(cast,'jaula',makeBirdCage),pole=show(cast,'palo',makeBirdStick)
 const give=step(t,50,53),point=pulse(t,55,56.5,58.5,59.86)
 setAt(cage,.719-.23*give,floor(START,.719,-.186)+give*.334,-.186+.136*give,.24)
 setAt(pole,1.067,floor(START,1.067,-.579),-.579,-.27)
 pole.rotation.z=-.131
 if(t>48){
  kid.rotation.y+=1.38*pulse(t,48,49.94,51.57,54.32)
  a.Spine.rotateX(.58*pulse(t,49,50,51,52.4))
  hold(a,1,cage,0,handle,0,step(t,49,50))
  reach(a,-1,-.54,.04,.3,point)
  a.Head.rotateY(-.74*point)
 }
 if(t<5)return shot(START,-.29+.17*step(t,0,5),1.3+.11*step(t,0,5),-1.14+.99*w,.53,1.735,-1.17)
 if(t<11)return shot(START,.172,1.89,-.97*w,-.52,1.39,.18)
 if(t<16.6)return shot(START,.58-.44*step(t,11,16.6),1.49,-1.17+.77*w,.557,1.823,-1.17)
 if(t<19.1)return shot(START,-1.88*w,1.05,-1.67,.04,1.019,-.47)
 if(t<24.8)return shot(START,1.93*w,1.64,.77*w,.02,1.07,-.18)
 if(t<28.6)return frame(START,kid,1.12,-.49,-.05,1.74)
 if(t<32.5)return frame(START,player,1.07,-.56,.024)
 if(t<39.6)return frame(START,kid,.872+.071*sin(t*.71),.61,.045,1.79)
 if(t<44)return shot(START,-1.87*w,1.37,-1.38*w,-.03,1,-.12)
 if(t<49)return frame(START,kid,.94,-.44,-.055,1.87)
 if(t<55)return shot(START,.85+.66*(w-1),1.2+.22*(w-1),1.174,.547,.63,-.09)
 return shot(START,-1.62*w,1.43+.46*point,-1.05,.26,.84,-.044)
}

function practice(cast,t,kid,player,him,me,m){
 const collecting=m.phase==='collect',w=width()
 const pole=show(cast,'palo',makeBirdStick),cage=show(cast,'jaula',makeBirdCage)
 arrangement(pole,cage,LESSON)
 const down=collecting?pulse(t,1.53,3.98,5.15,7.18)+pulse(t,7.18,9.56,11.28,13.23):pulse(t,6,9.25,12.88,16.3)
 const toBird=collecting?pulse(t,3.84,5.58,8.72,10.13):pulse(t,.24,2.1,13.29,17.4)
 const turnToKid=collecting?step(t,11.83,14):step(t,15.87,18.48)
 const pos=-.483+.063*down
 setAt(player,-.19,floor(LESSON,-.19,pos),pos,.16+turnToKid*.98)
 setAt(kid,.731,floor(LESSON,.731,.085),.085,-1.96)
 const a=stand(kid,t+.38),b=stand(player,t,0,down*.86)
 talk(a,t,him,{show:collecting?0:pulse(t,7.37,8.16,10.9,12.08),open:him*.23})
 talk(b,t,me,{open:me*.38})
 a.Head.rotateX(-.27*turnToKid+.47*down)
 b.Head.rotateX(.21+.37*down)
 b.Head.rotateY(-.17*down)
 if(!collecting){
  const place=step(t,4.78,10.42),push=pulse(t,10.36,11.11,11.38,12)
  pole.position.set(.03*(1-place),.258*(1-place)-.035*push,.044*(1-place))
  pole.rotation.z=.38*(1-place)+.026*sin(2*t)*(1-place)
  pole.rotation.x=-.14*(1-place)
  hold(b,1,pole,0,.865,0,1-step(t,13.47,15.61))
  hold(b,-1,pole,0,.676,0,toBird)
  reach(a,-1,-.26,.019,.499,pulse(t,1.31,2.89,5,6.51))
  if(t<6.12)return shot(LESSON,.098*w,1.562,.317*w,-.37+.158*place,1.294,-.114)
  if(t<9.5)return shot(LESSON,.78*w,1.29,1.59*w,.062,.76,-.044)
  if(t<12.83)return shot(LESSON,.429*w,.38,.753*w,0,.2,.04)
  if(t<18.2)return shot(LESSON,-1.639*w,1.21,.893*w,.141,.948,-.166)
  if(t<24.3)return frame(LESSON,player,1.084,-.58,.054)
  if(t<28)return shot(LESSON,-1.47*w,1.47,.84*w,.179,.94,-.115)
  return frame(LESSON,kid,.92,-.55,-.043,1.8)
 }
 // Una mano eleva la jaula mientras la otra lleva el ave al posadero.
 const bird=show(cast,'ave',()=>makeSongbird(m.bird))
 const lift=step(t,3.84,6.87),over=step(t,6.72,8.79),lower=step(t,8.35,10.25),carry=step(t,11.14,13.46)
 cage.position.y+=lift*(.588-.21*lower+.235*carry)
 cage.position.z-=lift*.117
 cage.userData.open(pulse(t,2.34,4.73,10.26,11.87))
 setAt(bird,cage.position.x*over,mix(stickHeight+.094*sin(PI*over),cage.position.y+perch,lower),
  over*cage.position.z,.48+.41*over)
 bird.userData.pose(t,.44*pulse(t,6.35,6.95,7.13,7.66)+.85*pulse(t,8.65,9.07,9.66,10.25))
 hold(b,1,bird,0,.027,0,toBird)
 hold(b,-1,cage,.19,.069,0,pulse(t,2.09,3.68,11,12))
 hold(b,-1,cage,0,handle,0,step(t,11.45,12.49))
 if(t<3.96)return shot(LESSON,.293*w,1.307,.197*w,0,1.23,.019)
 if(t<6.46)return shot(LESSON,-1.183*w,1.21,1.25*w,.085,.917,.01)
 if(t<10.62)return shot(LESSON,bird.position.x+(.29-.36*step(t,7.77,9.23))*w,bird.position.y+.33,.632*w,
  bird.position.x,bird.position.y+.014,bird.position.z)
 if(t<12.64)return shot(LESSON,-1.054*w,1.152,.608*w,-.456,cage.position.y+.16,.035)
 return shot(LESSON,-.661*w,1.37,1.879*w,.09,.914,-.034)
}

function payment(){
 return piece('El pago de Axel',({oval,rod})=>{
  oval(0x865331,0,-.039,0,.061,.061,.051)
  rod(0x4c3522,0,-.012,0,0,.008,0,.046)
  rod(0xe4b546,0,-.038,0,0,.052,.082,.007)
  for(let i=0;i<5;i++){
   const x=.033*sin(2.4*i),z=.025*cos(2.4*i)
   rod(0xffc33b,x,.012,z,x,.023+sin(i)*.005,z,.023,12)
  }
 })
}

function handover(cast,t,kid,player,him,me,m,rows){
 const sale=m.phase==='sale',w=width(),priceAt=rows[1][0]
 const offer=step(t,.53,3.69),trade=step(t,3.38,6.46),take=step(t,priceAt,priceAt+3.44)
 const farewell=step(t,rows.at(-1)[0],rows.at(-1)[0]+3)
 const cage=show(cast,'jaula',makeBirdCage),bird=show(cast,'ave',()=>makeSongbird(m.bird))
 cage.userData.open(0)
 setAt(player,-.44,floor(START,-.44,-.416),-.416,1.35)
 setAt(kid,.426,floor(START,.426,-.416),-.416,-1.38)
 const a=stand(kid,t+.091),b=stand(player,t)
 talk(a,t,him,{show:sale?0:pulse(t,10,11,13,14),wave:sale?0:farewell,open:.28*him})
 talk(b,t,me,{open:me*.58})
 a.Head.rotateX(.36-.62*trade-.38*farewell)
 b.Head.rotateX(.47-.23*trade)
 const sway=.028*sin(t*3.1)
 setAt(cage,-.335+.366*offer+.342*trade,.542+.012*offer-.26*trade+.016*cos(t*2.7),
  -.084+.042*trade+sway,.364+.24*sin(t*1.38))
 cage.rotation.z=sway
 cage.localToWorld(bird.position.set(0,perch,0))
 cast.root.worldToLocal(bird.position)
 bird.rotation.set(0,.71+.36*sin(t*.71),sway)
 bird.userData.pose(t)
 hold(b,-1,cage,-.037,handle-.013,0,1-step(t,3.49,4.2))
 hold(a,1,cage,.029,handle-.009,0,step(t,1.54,3.15))
 if(sale){
  const empty=show(cast,'cambio',makeBirdCage)
  const pass=step(t,priceAt-1.6,priceAt+1.18)
  setAt(empty,.381-.361*pass-.253*take,.294+.198*pass+.075*take,-.756+sway,.24)
  hold(a,-1,empty,.025,handle-.014,0,1-step(t,priceAt+.63,priceAt+1.73))
  hold(b,1,empty,-.022,handle-.015,0,step(t,priceAt-.93,priceAt+.66))
  if(!m.solo){
   const bag=show(cast,'pago',payment)
   bag.position.copy(empty.position)
   bag.position.y+=handle-.065
   bag.position.z-=.082
  }
  if(t<2.77)return shot(START,cage.position.x+.43*w,.914,.421*w,cage.position.x,cage.position.y+.182,-.034)
  if(t<5.53)return shot(START,.239+.18*sin(t*.76),1.396+.83*(w-1),1.353,.007,.938,-.218)
  if(t<priceAt-.32)return shot(START,-.18,1.31,.298*w,.407,1.075,-.406)
  if(t<priceAt+3.68)return shot(START,-.03-.65*(w-1),1.292+.38*(w-1),-1.21,.045-.287*take,.944,-.743)
  return shot(START,-1.092*w,1.59,1.123,.081,.874,-.353)
 }
 if(t<3.81)return shot(START,-.871*w,1.289+.612*(w-1),1.258,-.021,.949,-.177)
 if(t<7.36)return shot(START,cage.position.x+.38*w,cage.position.y+.428,.475*w,cage.position.x,cage.position.y+.146,.016)
 // El plano sigue al interlocutor, incluso cuando deja de mover
 // los labios y la frase permanece dos segundos para leerla.
 const current=rows.findIndex(([,end])=>t<end),i=current<0?rows.length-1:current
 if(rows[i][2]==='Tú')return frame(START,player,1.14,-.502,.047)
 if(i===rows.length-1)return shot(START,-.871*w,1.189,1.218,.221,1.087,-.416)
 if(t-rows[i][0]>6)return shot(START,-1.343*w,1.334,1.248,.04,.867,-.329)
 if(i%2===0)return shot(START,-.387*w,1.57,.156*w,.502,1,-.396)
 return shot(START,-.227+.103*sin(t*.73),1.338,.446*w,.421,1.04,-.388)
}

export function createBirdScene(scene,driverModel){
 let cast,birdId
 function hide(){
  cast?.dispose()
  cast=null
 }
 function update(m,t){
  const rows=lines(m)
  if(!rows.length)return hide()
  const demo=m.phase==='place'||m.phase==='collect',base=demo?LESSON:START
  if(cast&&birdId!==m.bird?.id)hide()
  if(!cast){
   birdId=m.bird?.id
   cast=makeCast(scene,base,driverModel)
   cast.root.name=TITLE
  }
  local(cast.root,base)
  for(const node of cast.root.children)node.visible=false
  const kid=show(cast,'axel',()=>cast.shade(createAxel())),player=cast.actor('driver')
  player.visible=true
  kid.userData.groundShadow.visible=true
  const row=rows.find(([start,end])=>t>=start&&t<end)
  const speech=row?step(t,row[0],row[0]+.22)*step(row[1]-2-t,0,.28):0
  const me=row?.[2]==='Tú'?speech:0,him=me?0:speech
  if(demo)return practice(cast,t,kid,player,him,me,m)
  show(cast,'rama',bough)
  if(m.phase==='intro')return introduction(cast,t,kid,player,him,me)
  return handover(cast,t,kid,player,him,me,m,rows)
 }
 return {update,hide}
}

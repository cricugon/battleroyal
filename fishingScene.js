import * as T from 'three'
import {makeInvestor} from './online/avatarModel.js'
import {makeCast} from './fiestaScene.js'
import {face,frame,narrow,pulse,reach,setAt,shot,stand,talk} from './fiestaMotion.js'
import {hold} from './corderoModel.js'
import {START as door} from './shared/housing.js'
import {START as pond,PAN_SECONDS,LAND_MS,HOLD_MS,onShore} from './shared/fishing.js'
import {inWater,lakeCenter,pedalSeatX} from './shared/arquillo.js'
import {ground} from './world.js'
import {makePedalo,makeBait,makeRod,makeFloat,makeFish,makeString,rodTip,pilot,posePedaller,seatPedaller} from './fishingModels.js'

export {pilot,posePedaller}

const {PI,sin,cos,min,max}=Math
const {lerp:mix,smoothstep:step,clamp}=T.MathUtils
// Misma posición del Inversor que en la conversación original de la vivienda.
const house={...door,x:door.x+1,z:door.z+1.85}

function investor(cast){
 return cast.get('investor',()=>cast.shade(makeInvestor()))
}

// Anillos de espuma que se expanden con la caída del aparejo o la picada.
function makeWaterRings(){
 const obj=new T.Group(),geo=new T.RingGeometry(.942,1,40).rotateX(-PI/2)
 for(let i=0;i<3;i++){
  const mat=new T.MeshBasicMaterial({color:0xe9ffff,transparent:true,depthWrite:false,side:T.DoubleSide})
  const ring=new T.Mesh(geo,mat)
  obj.add(ring)
 }
 obj.userData.ripple=(x,y,z,t,freq,size,strength)=>{
  obj.position.set(x,y+.018,z)
  obj.children.forEach((ring,i)=>{
   const r=(freq*t+i/3)%1
   ring.scale.setScalar(.05+r*size)
   ring.material.opacity=(1-r)*strength
  })
 }
 obj.userData.dispose=()=>{geo.dispose();obj.children.forEach(r=>r.material.dispose())}
 return obj
}

function setupBoat(cast,player,friend,m,t,moving){
 const boat=cast.get('boat'+m.dock,()=>makePedalo(m.dock??0))
 cast.boat=boat
 boat.visible=true
 boat.userData.pedal(t,moving)
 function aboard(actor,x){
  actor.userData.groundShadow.visible=false
  return seatPedaller(boat,actor,t,moving,x)
 }
 const b=aboard(player,pedalSeatX(m))
 const a=friend&&aboard(friend,-pilot.x)
 if(moving){
  for(const s of [-1,1]){
   const foam=cast.get('wake'+s,makeWaterRings)
   foam.visible=true
   foam.scale.set(.57,1,1.24)
   foam.userData.ripple(.66*s,0,-1.64,t+s*.08+1,1.1,1.07,.42)
   for(const ring of foam.children)ring.position.z=-ring.scale.x*.88
  }
 }
 return {a,b}
}

// Sobrevolamos el agua hacia la playeta. Las barcas siguen amarradas
// hasta el corte al primer plano de los dos pescadores.
function panorama(t){
 const u=step(t,0,PAN_SECONDS)
 return shot({...lakeCenter,y:0},-119+70*u,88-66*u,21-81*u,-32*u,.4,6-100*u)
}

// Cámara a bordo. Las tomas largas alternan vista del paisaje, pedales y
// conversación, con la misma orientación de la barca al saltarse una toma.
function tour(base,a,b,t,k,him,me,back){
 const p=narrow(),look=step(him+me,.01,.45)
 b.Head.rotateY(.59*look+.08*sin(1.53*t))
 b.Spine2.rotateY(.16*look)
 face(b,t,me,.72)
 a.Head.rotateY(-.55*look-.08*sin(2*t))
 a.Spine2.rotateY(-.2*look)
 face(a,t,him,.83)
 const point=pulse(k,.28,.3,.34,.36)+pulse(k,.78,.8,.82,.86)
 const gesture=him*(.55+.45*sin(2.6*t))
 reach(a,1,.29+.06*gesture,.035+.21*gesture,.32+.1*point,max(point,him*.91))
 reach(a,-1,-.24,-.05+.14*gesture,.34,him*.71)
 const w=1+.64*p,pan=sin(k*PI)
 if(back){
  if(k<.34)return shot(base,-3.6*w,1.9+.3*pan,1+2*pan,0,.86,0)
  if(k<.7)return shot(base,-.37*w,1.47,1.19*w,.28,1.23,-.33)
  return shot(base,1.47,1.8+9*step(k,.7,1),-5*w,0,.04,2)
 }
 if(k<.135){
  const u=step(k,0,.135)
  return shot(base,(-3.2+4*u)*w,4.7-3*u,(6.8-3.63*u)*w,0,.74,-.08)
 }
 if(k<.25){
  const u=step(k,.135,.25)
  return shot(base,(2.26-.26*u)*w,1.52-.12*u,(1.55-.86*u)*w,.25,.7,.03)
 }
 if(k<.312){
  const u=step(k,.25,.312)
  return shot(base,1.24*w,.99+.51*u,1.15*w,.34,.38+.8*u,.08-.3*u)
 }
 if(k<.438)return shot(base,.25,1.93,-1.8*w,1,1.06,5+1.6*pan)
 if(k<.58)return shot(base,(2.3+2.6*pan)*w,1.3,2.4-3*step(k,.438,.58),0,.86,.44)
 if(k<.695)return shot(base,.27*w,1.51,1.17*w,-.19,1.19,-.25)
 if(k<.815)return shot(base,-1.1*w,1.27,1.69*w,.23,1.14,-.27)
 const u=step(k,.815,1)
 return shot(base,(-4.56+4.4*u)*w,2.9+5.4*u,-5.64*w,0,.46,1.61+u*2)
}

function farewell(player,man,t,k,him,me){
 setAt(man,0,ground(house.x,house.z)-door.y+.018,0,.08+.029*sin(t))
 setAt(player,0,.018,2.1,PI+.05)
 const a=stand(man,t),b=stand(player,t)
 talk(a,t,him,{wave:pulse(k,.81,.865,.93,.99),open:pulse(k,.1,.16,.24,.31),show:pulse(k,.44,.49,.59,.65)})
 talk(b,t,me,{open:pulse(k,.32,.4,.42,.49)})
 if(k<.2)return shot(house,-1.95-1.6*narrow(),1.77,1.1+.77*step(k,0,.2),0,1.27,1)
 if(k<.39)return frame(house,man,1.23,-.25+.08*sin(.45*t),-.08)
 if(k>.82)return frame(house,player,1.09,.49,.05)
 if(k<.71)return shot(house,1.15+.36*narrow(),1.6,1.17+.54*step(k,.39,.71),0,1.28,.14)
 return frame(house,man,1.1+.64*step(k,.71,1),-.56+.18*step(k,.71,1),-.09)
}

function loan(base,player,man,rod,t,k,him,me,invite){
 const approach=invite?0:1-step(k,0,.081)
 const turn=invite?0:step(k,.627,.714)
 setAt(man,.99+.52*approach,0,.066,-1.24+.09*sin(.84*t)+.96*turn)
 setAt(player,0,0,0,.99*(1-turn))
 const a=stand(man,t,approach),b=stand(player,t)
 talk(a,t,him,{open:pulse(k,.34,.4,.45,.52),wave:invite?pulse(k,.71,.76,.83,.88):0})
 talk(b,t,me,{open:pulse(k,.14,.18,.24,.29)})
 if(invite){
  setAt(rod,.23,1.07+.025*sin(2*t),.36,.1)
  rod.rotation.x=-.57+.042*sin(t)
  hold(b,-1,rod,0,0,0)
  hold(b,1,rod,0,0,.15)
 }else{
  const give=step(k,.523,.602)
  setAt(rod,.67+approach*.55-.18*give-.58*turn,1.07+.15*give-.09*turn+.014*sin(2*t),.09+.13*give+.14*turn,-.27+.25*turn)
  rod.rotation.x=-1.24+.66*give+.29*turn+.028*sin(2*t)
  hold(a,-1,rod,0,0,0,1-step(k,.6,.655))
  hold(b,1,rod,.04,0,.083,step(k,.533,.59))
  hold(b,-1,rod,0,0,-.013,turn)
  a.Head.rotateX(.3*pulse(k,.5,.544,.62,.68))
  b.Head.rotateX(.34*pulse(k,.54,.595,.75,.81))
  reach(a,-1,-.28,.05,.51,pulse(k,.71,.76,.86,.898))
 }
 const w=1+.68*narrow()
 if(k<.19){
  const u=step(k,0,.19)
  return shot(base,(-1.27+1.33*u)*w,2.31-.82*u,(3.47-1.6*u)*w,.54,1.09,.11)
 }
 if(!invite&&k>.523){
  if(k<.666)return shot(base,.98+.11*sin(t*.71),1.47,.94*w,.46,1.29,.16)
  if(k<.854)return shot(base,-1.76*w,1.89,-1.69*w,.38,1.18,.66)
  return frame(base,man,1.24,.39-.06*sin(.74*t),-.083)
 }
 if(k>(invite?.44:.27)&&k<(invite?.66:.45))return frame(base,player,1.04,-.64+.06*sin(.8*t),-.056)
 if(k<.38||k>.62)return frame(base,man,1.08+.07*sin(.46*t),.47+.09*sin(.41*t),.06)
 return shot(base,(.32+sin(t*.37)*.48)*w,1.61,1.96*w,.51,1.26,.04)
}

// Al lanzar junto a una orilla acortamos el sedal. La veleta nunca debe
// acabar clavada en las piedras aunque la proa esté mirando hacia tierra.
function castRange(base,offset){
 const s=sin(base.yaw),c=cos(base.yaw)
 for(let d=2;d<9.5;d+=.42){
  if(!inWater(base.x+offset*c+s*d,base.z-offset*s+c*d,.27))return max(1.71,d-.42)
 }
 return 9.5
}

function fishing(cast,base,m,t,k,a,b,rod,him,me){
 const {phase,lake}=m
 const bait=phase==='bait',ready=phase==='cast',fly=phase==='wait',bite=phase==='bite'
 const reel=phase==='reel',catching=phase==='catch'||phase==='space',dry=phase==='dry'
 const w=1+.64*narrow(),x=lake?pedalSeatX(m):0,y=lake?.95:1.13,z=lake?.044:.361
 // Abrir los dos sedales hacia fuera. La cámara sigue el hombro libre.
 const side=m.passenger?1:-1,floatX=x+side*.17
 const water=lake?0:.082
 const d=lake?castRange(base,floatX):6.84
 // Cada pulsación confirmada por el servidor hace girar el carrete y
 // arrastra la veleta durante unas décimas, sin saltos entre posiciones.
 if(!reel)cast.reel=null
 if(reel&&(!cast.reel||cast.reel.to!==(m.progress??0))){
  cast.reel={from:cast.reel?.to||0,to:m.progress??0,start:t}
 }
 const progress=catching?1:reel?mix(cast.reel.from,cast.reel.to,step(t-cast.reel.start,0,.23)):dry?step(t,.12,2.1):0
 const arc=fly?step(t,.48,1.52):1
 const wind=fly?pulse(t,0,.4,.42,.67):0
 const tug=bite?.045+.07*sin(t*19):reel?.17*sin(t*7):0
 const lift=catching?pulse(k,0,.19,.56,1):0
 const poleUp=bait?.31:ready?.51:fly?.51+wind*1.23-.32*step(t,.45,.69)+.05*step(t,.69,1.35)
  :dry?.24+.26*progress+.21*sin(progress*PI):.24+tug+.5*progress+.39*lift
 const grip=y+.018*sin(2*t)+.18*wind+.049*lift+.04*progress
 setAt(rod,x-.099-.071*wind-.074*lift,grip,z-.18*wind,(m.passenger?.09:-.03)-.099*wind-.153*lift)
 rod.rotation.x=-max(lake?.06:.18,poleUp)
 const handle=rod.userData.handle
 handle.rotation.x=reel||dry?8*PI*progress+.66*sin(7*t):0
 const line=cast.get('line',makeString),float=cast.get('float',makeFloat),baited=cast.get('hook',makeBait)
 line.visible=true
 hold(b,-1,rod,0,0,0)
 const prep=bait?1:ready?1-step(t,0,.9):0
 const hands=catching?pulse(k,.23,.39,.84,1):0
 b.Head.rotateX(.39*prep+.04*sin(t*3)-.22*wind+.28*hands)
 b.Spine.rotateX(-.09*wind+.048*prep)
 face(b,t,me,catching?1:.1)
 if(a){
  if(lake){
   face(a,t,him,.83)
   reach(a,1,.34,-.03+.086*sin(t*1.87),.31,dry?pulse(t,.21,.76,3.8,4.4):.25)
  }else talk(a,t,him,{open:catching?pulse(t,.38,.8,2.58,3.4):0})
  a.Head.rotateY((lake?-.55:-.28)*(.35+prep*.65+hands))
  a.Head.rotateX(.06+.31*prep+.15*hands)
 }
 const rings=cast.get('rings',makeWaterRings)
 const end=float.position
 float.visible=true
 float.rotation.set(0,0,bite?.42*sin(t*16):.056*sin(t*3))
 if(bait||ready){
  // El cebo pasa de la mano al aparejo antes del lance.
  baited.visible=true
  const u=bait?0:step(t,.29,.88)
  const loose=bait?1:1-step(t,0,.274)
  setAt(baited,x+.056,grip+.08+.019*sin(2*t),z+.108,0)
  const crumb=baited.userData.crumb
  crumb.position.set((.081+.012*sin(3*t))*loose,.012*loose,-.021*loose)
  crumb.scale.setScalar(1+.26*loose)
  const tipPos=rodTip(rod)
  baited.position.lerp(tipPos,.8*u)
  hold(b,1,crumb,.02,.004,-.023,prep)
  hold(b,1,handle,.056,.069,0,1-prep)
  line.userData.draw(rod,baited.position,.018,end,.64)
  if(bait||u<.15)return shot(base,x+.384*w,y+.29,z+.39*w,x+.022,y+.036,z+.104)
  return shot(base,x+side*1.42*w,y+1.12,-1.34*w,x,y+.31,z+.64)
 }
 if(catching){
  const species=m.fish?.species??'carp'
  const fish=cast.get('fish'+species,()=>makeFish(species))
  fish.visible=true
  const release=!lake||m.released
  const up=step(k,0,.25),take=step(k,.21,.4),away=step(k,.71,.98)
  const size=clamp(.65+.44*Math.cbrt(m.fish?.weight??1),.68,1.69)
  fish.scale.x=fish.scale.z=size
  fish.scale.y=size*(species==='carp'||species==='bass'?1:.72)
  fish.userData.tail.rotation.y=.56*sin(28*t)+.13*sin(46*t)
  // En la charca hay que salvar el pretil y la verja a 1,25 m del suelo
  // tanto al levantar la carpa con el sedal como al devolverla al agua.
  const mouth=fish.position,reachZ=lake?min(d,2.1):3.14
  const raise=lake?up:step(k,0,.147),pull=lake?up:step(k,.098,.26)
  mouth.set(x-.12+.08*sin(t*8)*(1-take),mix(water,grip+.13,raise),mix(reachZ,z+.47,pull))
  if(!lake)mouth.y+=.58*pulse(k,.074,.139,.184,.259)
  mouth.x+=.256*take
  mouth.z-=.44*take
  mouth.y+=.033*sin(t*12)+.096*take
  if(release){
   mouth.z+=away*(reachZ+.28-z)
   mouth.y=mix(mouth.y,water-.48,away)+(lake?.37:1.04)*sin(PI*away)
  }else{
   mouth.z-=.23*away
   mouth.x+=.15*away
   mouth.y-=.53*away
   fish.visible=k<.964
  }
  fish.rotation.set(-1.47+.16*sin(t*13)+away*1.83,-.26+.16*sin(t*9),-.58*take,'ZXY')
  fish.rotateZ(1.34+.23*sin(t*9))
  const unhook=step(k,.61,.72)
  baited.position.copy(mouth).lerp(rodTip(rod),.77*unhook)
  hold(b,1,handle,.056,.069,0,1-hands)
  hold(b,1,fish,0,0,-.099,hands*(1-away))
  line.userData.draw(rod,baited.position,.055,end,.74)
  rings.visible=k<.21||(release&&k>.92)
  rings.userData.ripple(mouth.x,water,mouth.z,t,1.05,.74,.87)
  if(k<.22)return shot(base,x+side*1.68*w,water+(lake?.99:2.35),reachZ+.72*w,x,mouth.y-.12,mouth.z)
  if(k<.74||!release){
   if(m.mate)return shot(base,x*.3,y+.4,z+1.36*w,x*.4,y+.07,z-.04)
   return shot(base,x+.36*w,y+.32,z+.76*w,x+.034,y+.186,z-.014)
  }
  return shot(base,x+side*1.78*w,y+(lake?.3:1.09),z+(lake?1.55:2.81)*w,x,mouth.y-.09,mouth.z)
 }
 hold(b,1,handle,.056,.069,0)
 const motion=sin(t*16)
 const disturbance=bite?.078*motion-.071:reel?.053*motion:.012*sin(3*t)
 end.set(floatX+(bite||reel?.04*motion:.012*sin(t)),water+disturbance,mix(d,min(d,lake?1.82:2.08),progress))
 if(fly&&arc<1){
  const start=rodTip(rod)
  end.lerp(start,1-arc)
  end.y+=1.46*sin(PI*arc)-.38*(1-arc)
 }
 if(dry){
  const u=step(t,1.46,2.26)
  end.lerp(rodTip(rod),u)
  end.y-=.52*u
 }
 line.userData.draw(rod,end,fly?.39*(1-arc)+.087:bite?.007:.054)
 rings.visible=arc===1&&(!dry||t<1.6)
 const splash=fly?1-step(t,1.52,2.31):0
 rings.userData.ripple(end.x,water,end.z,t,bite||reel?1.96:.59,bite||reel?.46:.28+splash*.48,bite||reel?.81:.37+.41*splash)
 if(dry)return shot(base,.54*w,1.38,.99*w,.14,1.15,-.2)
 if(fly&&t<1.84){
  const pan=step(t,.56,1.65)
  return shot(base,x+side*1.9*w,2.12,(m.mate?-2.54:-1.82)*w,x,mix(y+.53,.59,pan),mix(.84,d,pan))
 }
 if(reel)return shot(base,x+side*1.76*w,y+.99,-1.57*w,x,.63,mix(2.84,.93,progress))
 // Plano del flotador para poder leer el tirón sin taparlo con el avatar.
 return shot(base,x+side*.78*w,water+.69,d-1.26*w,floatX,water+.053,d)
}

export function createFishingScene(scene,driverModel){
 let cast
 const fleet=new Map()
 function update(m,t,row){
  const {phase,lake}=m
  if(onShore(m)){
   if(cast)cast.root.visible=false
   return panorama(t)
  }
  const home=phase==='outro'
  const base=home?house:{x:m.x??pond.x,y:m.y??(lake?0:pond.y),z:m.z??pond.z,yaw:(m.yaw??pond.yaw)+PI}
  if(!cast){
   cast=makeCast(scene,base,driverModel)
   cast.root.name='El negocio del sedal'
  }
  cast.root.visible=true
  setAt(cast.root,base.x,base.y,base.z,base.yaw)
  for(const node of cast.root.children)node.visible=false
  // El pez sigue moviéndose en la mano hasta decidir si guardarlo o soltarlo.
  const k=phase==='space'?min(t*1000,HOLD_MS)/LAND_MS:clamp(t*1000/(m.duration||4200),0,1)
  const speaking=row?step(t,row[0],row[0]+.31)*step(row[1]-t,0,.32):0
  const me=row?.[2]==='Tú'?speaking:0,him=me?0:speaking
  const player=cast.actor('driver'),man=m.kind==='fishing'?investor(cast):null
  for(const actor of [player,man]){
   if(!actor)continue
   actor.visible=true
   actor.userData.groundShadow.visible=!lake
   actor.userData.groundShadow.position.y=home?.013:.027
   actor.rotation.set(0,0,0)
  }
  if(home)return farewell(player,man,t,k,him,me)
  let a,b
  if(lake){
   const travel=phase==='ride'||phase==='return'
   const moving=travel||(m.speed<-.09?-1:m.speed>.09)
   const lead=phase==='ride'?PAN_SECONDS:0
   const age=max(0,t-lead)
   ;({a,b}=setupBoat(cast,player,man,m,age,moving))
   if(travel)return tour(base,a,b,age,clamp(age/(m.duration*.001-lead),0,1),him,me,phase==='return')
   if(phase==='boat'){
    const w=1+.56*narrow()
    return shot(base,0,2.38*w,-4.58*w,0,.82,1.34)
   }
  }
  const rod=cast.get('rod',makeRod)
  rod.visible=true
  if(phase==='intro'||phase==='invite')return loan(base,player,man,rod,t,k,him,me,phase==='invite')
  if(!lake){
   setAt(player,0,0,0,0)
   setAt(man,.99,0,.066,-.35+.061*sin(t*1.6))
   b=stand(player,t)
   a=stand(man,t)
  }
  return fishing(cast,base,m,t,k,a,b,rod,him,me)
 }
 // Las ocupadas viajan con el avatar remoto en online/entities.js.
 // Reutilizar las libres por color evita recrear cada malla al atracar.
 function paint(p,now,boats){
  for(const v of fleet.values())v.visible=false
  for(const item of boats){
   const dock=item.dock??0
   let boat=fleet.get(dock)
   if(!boat){
    boat=makePedalo(dock)
    scene.add(boat)
    fleet.set(dock,boat)
   }
   boat.visible=true
   setAt(boat,item.x,item.y??0,item.z,item.yaw+PI)
   boat.userData.pedal(now*.001,false)
  }
 }
 function hide(){
  cast?.dispose()
  cast=null
 }
 function dispose(){
  hide()
  for(const boat of fleet.values())boat.removeFromParent()
  fleet.clear()
 }
 return {update,paint,hide,dispose,get boat(){return cast?.boat}}
}

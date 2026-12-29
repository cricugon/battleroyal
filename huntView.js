import {Vector3,Quaternion} from 'three'
import {inVega,vegaHeight,vegaNormal} from './shared/vega.js'
import {wildlifePose,pickupRange,speciesCodes,fallMs} from './shared/wildlife.js'
import {cargoVehicle,cargoPiece,condition,gameCount,gameParts,huntProgress,huntSaleNote,huntShare,huntWarning,
 illegalGame,poachingLocked,poachingNotice,smallGame,speciesName,trophyName} from './shared/hunting.js'
import {makeWildlife,createHuntHands} from './vegaWildlife.js'
import {atHunter} from './shared/montero.js'
import {canStartHunt} from './shared/huntTutorial.js'
import {huntingTrip} from './shared/poaching.js'
import {createBaitView} from './huntBaitView.js'

const commands={pickup:'E',reload:'R',holster:'H'}
const up=new Vector3(0,1,0),normal=new Vector3(),slope=new Quaternion()
function pose(a,time,alpha){
 const {model,target}=a
 // Avanzar como máximo un envío entre instantáneas de la sala.
 const lead=a.speed*Math.min(.15,Math.max(0,(time-target.time)/1000))
 a.x+=(target.x+Math.sin(target.yaw)*lead-a.x)*alpha
 a.z+=(target.z+Math.cos(target.yaw)*lead-a.z)*alpha
 const turn=target.yaw-a.yaw
 a.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*alpha
 a.head+=(target.head-a.head)*alpha
 const {x,z,yaw}=a
 model.quaternion.setFromAxisAngle(up,yaw)
 const bird=['vulture','partridge','pigeon'].includes(a.species)
 if(bird&&inVega(x,z)){
  const floor=vegaHeight(x,z)
  if(a.dead){
   const seconds=Math.max(0,(time-a.deadAt)/1000)
   a.y=floor+Math.max(0,(a.value.fallHeight||0)-4.905*seconds*seconds)
  }else a.y=Math.max(floor,a.y+(target.y-a.y)*alpha)
  a.altitude=a.y-floor
  a.groundNormal=a.altitude>=.06&&a.altitude<2?vegaNormal(x,z):null
 }
 if(inVega(x,z)&&(!bird||a.altitude<.06)){
  wildlifePose(a)
  if(a.dead&&a.lastLeap){
   const fall=Math.min(1,Math.max(0,(time-a.deadAt)/430))
   a.leap=a.lastLeap*(1-fall*fall)
   a.y+=1.17*a.leap
  }
  normal.copy(vegaNormal(x,z))
  model.quaternion.premultiply(slope.setFromUnitVectors(up,normal))
 }
 model.position.set(x,a.y,z)
 model.userData.pose(time/1000,a,'field',a.dead?Math.min(1,Math.max(0,(time-a.deadAt)/700)):1)
}

export function createHuntView(p,{scene,camera,cars,label,dispatch,touch}){
 const hands=createHuntHands(camera),animals=new Map()
 const baits=createBaitView(scene,p)
 const panel=document.createElement('section')
 panel.id='huntPanel'
 panel.hidden=true
 panel.innerHTML='<header><b></b><small></small></header><div></div><footer></footer><progress max="1"></progress>'
 document.getElementById('hud').append(panel)
 const [title,detail,prices,actions,progress]=panel.querySelectorAll('b,small,div,footer,progress')
 let bindings={},last=''
 panel.onpointerdown=panel.onmousedown=e=>e.stopPropagation()
 function sync(rows,time=0,moving=false){
  const present=new Set()
  for(const [id,code,size,points,x,y,z,yaw,state,speed,head,damage,deadAt,value] of rows){
   present.add(id)
   let a=animals.get(id)
   if(!a){
    a={id,species:speciesCodes[code],size,points,x,y,z,yaw,head}
    a.model=makeWildlife(a)
    scene.add(a.model)
    animals.set(id,a)
   }
   if(!a.dead&&state==='dead')a.lastLeap=a.leap
   if(!inVega(x,z))a.y=y
   Object.assign(a,{target:{x,y,z,yaw,head,time},state,speed,damage,deadAt,value,coto:value?.coto,dead:state==='dead'})
  }
  if(moving)return
  for(const [id,a] of animals)if(!present.has(id)){
   a.model.removeFromParent()
   animals.delete(id)
  }
 }
 function control(k){
  if(panel.hidden)return false
  const entry=bindings[k]
  if(!entry)return false
  dispatch(entry)
  return true
 }
 function clear(){
  panel.hidden=true
  p.huntFocus=false
  last=''
 }
 function hide(){
  baits.hide()
  clear()
  hands(0,null)
  for(const a of animals.values())a.model.visible=false
 }
 function paint(dt,now,me,enabled){
  const h=me.hunt,alpha=1-Math.exp(-dt*17)
  const lesson=huntingTrip(me.mission)?me.mission:null
  p.huntTarget=lesson?animals.get(lesson.deerId):null
  if(lesson?.phase==='watch')return hide()
  baits.paint(now,enabled&&!me.dead&&!me.mission&&!me.vehicle)
  let near,remains,restricted,range=Infinity,restrictedRange=Infinity
  for(const a of animals.values()){
   a.model.visible=h?.animal.id!==a.id&&inVega(p.x,p.z)===inVega(a.x,a.z)
   if(!a.model.visible)continue
   pose(a,now,alpha)
   if(!a.dead||h||a.value.fallHeight&&now-a.deadAt<fallMs(a.value.fallHeight))continue
   if(lesson&&a.id!==lesson.deerId)continue
   const d=Math.hypot(p.x-a.x,p.z-a.z,p.y-a.y)
   if(d<range&&d<=pickupRange(a)){
    if(a.value.eaten)remains=a
    else if(poachingLocked(me,a)){
     if(d<restrictedRange){restricted=a;restrictedRange=d}
    }
    else{near=a;range=d}
   }
  }
  const done=h?huntProgress(h,now):1
  if(h&&!camera.parent)scene.add(camera)
  hands(now/1000,h?.animal,h?.mode,done,Math.hypot(p.vx||0,p.vz||0))
  if(!enabled||me.dead||me.vehicle||me.jump||me.vault||
     me.mission&&!(lesson&&['take','load'].includes(lesson.phase)))return clear()
  const skin=h?.mode==='skin'
  const buyer=!lesson&&h?.mode==='carry'&&atHunter(p)
  const lot=!lesson&&!h&&!near&&me.huntUnlocked&&atHunter(p)&&me.gameBag?.find(l=>l.part==='small')
  // El maletero del Montero aparcado alcanza el halo. Allí E confirma
  // la misión y R sigue disponible para vender los lotes de caza menor.
  if(!lesson&&!lot&&!near&&!h&&!p.huntBusy&&!p.blessedUntil&&canStartHunt(p,p.huntUnlocked?'poaching':'hunt'))return clear()
  const car=buyer||lot||skin||near||lesson&&!h?null:cargoVehicle(cars,p,!h,me)
  const a=h?.animal??near??(car&&cargoPiece(car,me))??restricted??remains
  const truck=!a&&!me.huntUnlocked&&!me.huntPermit&&cars.find(c=>c.montero&&c.expiresAt==null&&Math.hypot(c.x-p.x,c.z-p.z)<3.5)
  if(!a&&!truck&&!lot)return clear()
  const locked=!lesson&&(!me.huntUnlocked||a?.value.reserved||poachingLocked(me,a))
  p.huntFocus=!locked&&!!(near||car||skin||buyer)
  if(skin)progress.value=done
  const key=[a?.id,a?.value.eaten,lot?.id,h?.mode,car?.id,car&&gameCount(car),buyer,locked,me.huntUnlocked,me.huntEligible,lesson?.phase,label('pickup'),label('reload'),label('holster')].join('|')
  if(last===key)return
  last=key
  panel.hidden=false
  panel.classList.toggle('inHands',!!lot||!!h&&!lesson)
  panel.classList.toggle('illegal',illegalGame(a))
  actions.replaceChildren()
  bindings={}
  progress.hidden=!skin
  if(lot){
   title.textContent=lot.name
   detail.textContent=lot.detail
   prices.textContent='Caza menor · Sin límite de venta'
   add('reload','sellSmall','Vender al Cazador · '+lot.price+' monedas',lot.id)
   return
  }
  if(a?.value.eaten){
   title.textContent=speciesName(a)+' · Restos'
   detail.textContent=''
   prices.textContent='Los buitres han comido de la pieza. Ya no se puede aprovechar.'
   return
  }
  title.textContent=truck?'Montero del Cazador':speciesName(a)+' · '+condition(a)
  detail.textContent=truck?'':car?.montero?'Montero · '+gameCount(car)+'/3':trophyName(a)
  if(locked){
   prices.textContent=a?.value.reserved?'Pieza reservada para el Cazador':
    me.huntUnlocked&&poachingLocked(me,a)?poachingNotice:
    me.huntEligible?'Completa «Doce puntas» frente al cuartel':'Completa las otras siete misiones para desbloquear «Doce puntas»'
   if(h)add('holster','drop','Soltar')
   return
  }
  if(skin){
   prices.textContent='Despellejando y troceando… Quédate quieto'
   return
  }
  const fee=huntShare(a.value.whole,a.coto,me.id),whole=a.value.whole-fee
  // En las tiendas cada lote se vende y se redondea por separado.
  const total=gameParts(a).reduce((sum,t)=>sum+t.price-huntShare(t.price,a.coto,me.id),0)
  prices.textContent=lesson?'Pieza del Cazador · Entrega entera':smallGame(a)?
   whole+' monedas · Sin límite de venta':illegalGame(a)?
   'Solo al Cazador · '+whole+' monedas':'Entera al Cazador '+whole+' monedas · Despiece en tiendas '+total+' monedas'
  if(illegalGame(a))prices.append(document.createElement('br'),huntWarning)
  if(fee&&!lesson)prices.append(document.createElement('br'),'Coto '+a.coto.plot+' · Ya se ha descontado el 30 % para el dueño')
  if(buyer)prices.append(document.createElement('br'),huntSaleNote)
  function add(input,action,caption,id=a.id){
   const key=commands[input],shortcut=label(input)||(touch?'':key)
   bindings[input]=bindings['Key'+key]={type:'hunt',action,id}
   const el=document.createElement('button')
   el.type='button'
   el.dataset.action=action
   el.textContent=(shortcut?shortcut+' · ':'')+caption
   el.onclick=e=>{e.stopPropagation();control(input)}
   actions.append(el)
  }
  if(buyer)add('pickup','sell','Vender al Cazador · '+whole+' monedas')
  if(near)add('pickup','take',smallGame(a)?'Guardar en la mochila':'Recoger')
  if(car)add('pickup',h?'load':'unload',h?(car.vespino?'Atar al Vespino':'Al maletero'):car.vespino&&car.owner!==p.id?'Robar pieza':'Descargar',car.id)
  if(lesson)return
  if(!illegalGame(a)&&!smallGame(a)&&(near||h))add('reload','skin','Despiece')
  if(h)add('holster','drop','Soltar')
 }
 return {sync,syncBaits:baits.sync,paint,hide,control,get animals(){return [...animals.values()]}}
}

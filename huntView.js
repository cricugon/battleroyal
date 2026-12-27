import {Vector3,Quaternion} from 'three'
import {inVega,vegaNormal} from './shared/vega.js'
import {wildlifePose,pickupRange} from './shared/wildlife.js'
import {cargoVehicle,condition,gameCount,gameParts,huntProgress,huntSaleNote,huntShare,speciesName,trophyName} from './shared/hunting.js'
import {makeWildlife,createHuntHands} from './vegaWildlife.js'
import {atHunter} from './shared/montero.js'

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
 if(inVega(x,z)){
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
  for(const [id,deer,size,points,x,y,z,yaw,state,speed,head,damage,deadAt,value] of rows){
   present.add(id)
   let a=animals.get(id)
   if(!a){
    a={id,species:deer?'deer':'boar',size,points,x,y,z,yaw,head}
    a.model=makeWildlife(a)
    scene.add(a.model)
    animals.set(id,a)
   }
   if(!a.dead&&state==='dead')a.lastLeap=a.leap
   Object.assign(a,{target:{x,z,yaw,head,time},y,state,speed,damage,deadAt,value,coto:value?.coto,dead:state==='dead'})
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
  clear()
  hands(0,null)
  for(const a of animals.values())a.model.visible=false
 }
 function paint(dt,now,me,enabled){
  const h=me.hunt,alpha=1-Math.exp(-dt*17)
  const lesson=me.mission?.kind==='hunt'?me.mission:null
  p.huntTarget=lesson?animals.get(lesson.deerId):null
  let near,range=Infinity
  for(const a of animals.values()){
   a.model.visible=h?.animal.id!==a.id&&inVega(p.x,p.z)===inVega(a.x,a.z)
   if(!a.model.visible)continue
   pose(a,now,alpha)
   if(!a.dead||h)continue
   if(lesson&&a.id!==lesson.deerId)continue
   const d=Math.hypot(p.x-a.x,p.z-a.z,p.y-a.y)
   if(d<range&&d<=pickupRange(a)){near=a;range=d}
  }
  const done=h?huntProgress(h,now):1
  if(h&&!camera.parent)scene.add(camera)
  hands(now/1000,h?.animal,h?.mode,done,Math.hypot(p.vx||0,p.vz||0))
  if(!enabled||me.dead||me.vehicle||me.jump||me.vault||
     me.mission&&!(lesson&&['take','load'].includes(lesson.phase)))return clear()
  const skin=h?.mode==='skin'
  const buyer=!lesson&&h?.mode==='carry'&&atHunter(p)
  const car=buyer||skin||near||lesson&&!h?null:cargoVehicle(cars,p,!h)
  const a=h?.animal??near??car?.cargo
  const truck=!a&&!me.huntUnlocked&&!me.huntPermit&&cars.find(c=>c.montero&&Math.hypot(c.x-p.x,c.z-p.z)<3.5)
  if(!a&&!truck)return clear()
  const locked=!lesson&&(!me.huntUnlocked||a?.value.reserved)
  p.huntFocus=!locked&&!!(near||car||skin||buyer)
  if(skin)progress.value=done
  const key=[a?.id,h?.mode,car?.id,car&&gameCount(car),buyer,locked,me.huntEligible,lesson?.phase,label('pickup'),label('reload'),label('holster')].join('|')
  if(last===key)return
  last=key
  panel.hidden=false
  panel.classList.toggle('inHands',!!h&&!lesson)
  title.textContent=truck?'Montero del Cazador':speciesName(a)+' · '+condition(a)
  detail.textContent=truck?'':car?.montero?'Montero · '+gameCount(car)+'/3':trophyName(a)
  actions.replaceChildren()
  bindings={}
  progress.hidden=!skin
  if(locked){
   prices.textContent=a?.value.reserved?'Ciervo reservado para el Cazador':
    me.huntEligible?'Completa «Doce puntas» frente al cuartel':'Completa las otras siete misiones para desbloquear «Doce puntas»'
   return
  }
  if(skin){
   prices.textContent='Despellejando y troceando… Quédate quieto'
   return
  }
  const fee=huntShare(a.value.whole,a.coto,me.id),whole=a.value.whole-fee
  // En las tiendas cada lote se vende y se redondea por separado.
  const total=gameParts(a).reduce((sum,t)=>sum+t.price-huntShare(t.price,a.coto,me.id),0)
  prices.textContent=lesson?'Pieza del Cazador · Entrega entera':'Entera al Cazador '+whole+' monedas · Despiece en tiendas '+total+' monedas'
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
  if(near)add('pickup','take','Recoger')
  if(car)add('pickup',h?'load':'unload',h?(car.vespino?'Atar al Vespino':'Al maletero'):car.vespino&&car.owner!==p.id?'Robar pieza':'Descargar',car.id)
  if(lesson)return
  if(near||h)add('reload','skin','Despiece')
  if(h)add('holster','drop','Soltar')
 }
 return {sync,paint,hide,control,get animals(){return [...animals.values()]}}
}

import {Vector3,Quaternion} from 'three'
import {inVega,vegaHeight,vegaNormal} from './shared/vega.js'
import {cargoVehicle,condition,gameParts,huntProgress,speciesName,trophyName} from './shared/hunting.js'
import {makeWildlife,createHuntHands} from './vegaWildlife.js'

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
  a.y=vegaHeight(x,z)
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
   Object.assign(a,{target:{x,z,yaw,head,time},y,state,speed,damage,deadAt,value,dead:state==='dead'})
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
  let near,range=3
  for(const a of animals.values()){
   a.model.visible=h?.animal.id!==a.id&&inVega(p.x,p.z)===inVega(a.x,a.z)
   if(!a.model.visible)continue
   pose(a,now,alpha)
   if(!a.dead||h)continue
   const d=Math.hypot(p.x-a.x,p.z-a.z,p.y-a.y)
   if(d<range){near=a;range=d}
  }
  const done=h?huntProgress(h,now):1
  if(h&&!camera.parent)scene.add(camera)
  hands(now/1000,h?.animal,h?.mode,done,Math.hypot(p.vx||0,p.vz||0))
  if(!enabled||me.dead||me.vehicle||me.mission||me.jump||me.vault)return clear()
  const skin=h?.mode==='skin'
  const car=skin||near?null:cargoVehicle(cars,p,!h)
  const a=h?.animal??near??car?.cargo
  if(!a)return clear()
  p.huntFocus=!!(near||car||skin)
  if(skin)progress.value=done
  const key=[a.id,h?.mode,car?.id,label('pickup'),label('reload'),label('holster')].join('|')
  if(last===key)return
  last=key
  panel.hidden=false
  panel.classList.toggle('inHands',!!h)
  title.textContent=speciesName(a)+' · '+condition(a)
  detail.textContent=trophyName(a)
  actions.replaceChildren()
  bindings={}
  progress.hidden=!skin
  if(skin){
   prices.textContent='Despellejando y troceando… Quédate quieto'
   return
  }
  const total=gameParts(a).reduce((sum,t)=>sum+t.price,0)
  prices.textContent='Entero '+a.value.whole+' monedas  ·  Despiece '+total+' monedas'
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
  if(near)add('pickup','take','Recoger')
  if(car)add('pickup',h?'load':'unload',h?(car.vespino?'Atar al Vespino':'Al maletero'):'Descargar',car.id)
  if(near||h)add('reload','skin','Despiece')
  if(h)add('holster','drop','Soltar')
 }
 return {sync,paint,hide,control,get animals(){return [...animals.values()]}}
}

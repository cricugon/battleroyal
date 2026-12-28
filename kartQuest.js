import * as T from 'three'
import {atMechanic,counter,films,kartTitle} from './shared/kartLesson.js'
import {mechanic,kartStand,inCubillo} from './shared/cubillo.js'
import {tracks} from './shared/kartDrive.js'
import {driveView} from './kartRace.js'
import {kartModel} from './kartModel.js'
import {mechanicGesture} from './kartGesture.js'
import {createKartTrack} from './kartTrack.js'
import {openGarage} from './kartGarage.js'
import {kartRequest,openTimes} from './kartTimes.js'

function showcase(scene){
 const kart=kartModel()
 kart.position.set(kartStand.x,.01,kartStand.z)
 kart.rotation.y=kartStand.yaw
 const glow=new T.Group()
 glow.position.set(counter.x,.038,counter.z)
 const ring=new T.Mesh(new T.RingGeometry(.87,.97,54),
  new T.MeshBasicMaterial({color:0xffcb49,transparent:true,opacity:.85,depthWrite:false}))
 ring.rotation.x=-Math.PI/2
 const halo=new T.Mesh(new T.CylinderGeometry(.96,.96,.62,48,1,true),
  new T.MeshBasicMaterial({color:0xffc124,transparent:true,side:T.DoubleSide,depthWrite:false}))
 halo.position.y=.31
 glow.add(ring,halo)
 scene.add(kart,glow)
 const actor=scene.getObjectByName('cubilloMechanic')
 return (here,available,now,film,caption)=>{
  kart.visible=here
  glow.visible=here&&available
  halo.material.opacity=.16+Math.sin(now*.004)*.064
  if(film)return shot(film.phase,Math.max(0,now-film.since),caption,actor)
 }
}

function shot(phase,age,caption,actor){
 const film=films[phase]
 const beat=film.beats.find(b=>b.until>age)??film.beats.at(-1)
 const elapsed=age-beat.at,t=Math.min(1,elapsed/(beat.until-beat.at))
 const index=film.beats.indexOf(beat)
 if(actor)mechanicGesture(actor.userData.joints,phase,index,beat,elapsed*.001)
 const line=beat.text.slice(0,Math.max(1,1+Math.floor(elapsed/94)))
 if(caption.lastElementChild.textContent!==line){
  caption.firstElementChild.textContent=beat.speaker
  caption.lastElementChild.textContent=line
 }
 // Entre el plano de los dos y el primer plano, recorrer el morro y el volante.
 const close=index===film.beats.length-1||index===0&&phase==='outro'
 const detail=index===1&&phase==='outro'||phase==='intro'&&index===3
 let x=mechanic.x-1.6+t,z=mechanic.z+3.46-.38*t,y=1.28
 let tx=mechanic.x-.91,tz=mechanic.z,ty=.92
 if(detail){
  x=kartStand.x-1.35+1.6*t;z=kartStand.z+1.67;y=.66+.48*t
  tx=kartStand.x;tz=kartStand.z;ty=.39
 }else if(close||index===2){
  x=mechanic.x+(index===2?-.58:.56)*(1-t*.53);z=mechanic.z+1.54-.24*t;y=1.55
  tx=mechanic.x;ty=1.43
 }
 return {x,y,z,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(ty-y,Math.hypot(x-tx,z-tz)),fov:51}
}

export function kartQuest(core,{controls,dispatch,enter,resume,onDrive,message}){
 let trial,driver,show,track,garage,opening=false,canAct=false,unlocked=false
 const prompt=document.createElement('button'),film=document.createElement('div')
 prompt.className='kqPrompt'
 film.className='kqFilm'
 prompt.hidden=film.hidden=true
 film.innerHTML='<button></button><div><b></b><span></span></div>'
 const caption=film.lastElementChild
 document.body.append(prompt,film)
 function skip(){
  if(!trial)return false
  if(trial.phase!=='drive')dispatch({type:'missionSkip',phase:trial.phase})
  return true
 }
 async function shop(){
  try{
   opening=true
   const profile=await kartRequest({op:'profile'})
   if(!opening||!canAct)return
   if(!profile.unlocked)return message(profile.error||'Esperando la confirmación del taller')
   enter()
   garage=openGarage({profile,trade:q=>kartRequest({...q,op:'part'}),onTimes:()=>openTimes(),
    onDrive,onClose(){garage=null;resume()}})
  }catch(e){if(opening){resume();message('Taller no disponible. '+e.message)}}
  finally{opening=false}
 }
 function act(){
  if(!canAct)return false
  if(!opening){
   if(unlocked)shop()
   else dispatch({type:'kartStart'})
  }
  return true
 }
 prompt.onclick=act
 film.firstElementChild.onclick=skip
 function end(){
  opening=canAct=false
  if(garage){
   garage()
   garage=null
   document.querySelector('dialog.ktTimes[open]')?.close()
  }
  driver?.dispose()
  driver=trial=null
  film.hidden=prompt.hidden=true
  if(track)track.visible=false
  document.body.classList.remove('kartLesson')
 }
 function paint(dt,me,playing,now,enabled,others){
  const here=inCubillo(me.x,me.z)
  if(!here&&!show&&!trial)return
  if(here)show??=showcase(core.scene)
  const next=me.kartTrial
  if(next?.since!==trial?.since||next?.phase!==trial?.phase){
   driver?.dispose()
   driver=null
   trial=next
   if(trial?.phase==='drive'){
    driver=driveView(core,{trial,dispatch,controls,exit:()=>dispatch({type:'missionCancel'})})
   }
  }
  const driving=!!driver||here&&others.some(p=>p.karting)
  if(driving)track??=createKartTrack(tracks.trial)
  if(track){
   if(!track.parent)core.scene.add(track)
   track.visible=driving
  }
  const filming=!!trial&&!driver&&playing
  const camera=show?.(here,!me.kartDone&&!trial&&!me.mission,now,filming?trial:null,caption)
  document.body.classList.toggle('kartLesson',!!trial&&playing)
  canAct=enabled&&!trial&&!me.mission&&!me.hunt&&!me.crossing&&!me.smoke&&atMechanic(me)
  prompt.hidden=!canAct
  unlocked=me.kartDone
  if(canAct){
   const label=(controls.label('pickup')||'E')+' · '+(unlocked?'Taller · Personalizar kart':kartTitle+' · Hablar con el mecánico')
   if(prompt.textContent!==label)prompt.textContent=label
  }
  film.hidden=!filming
  if(filming){
   const label=(controls.label('skip')||'Espacio')+' · Saltar'
   if(film.firstElementChild.textContent!==label)film.firstElementChild.textContent=label
   return camera
  }
  return driver?.paint(dt,playing,now)
 }
 return {paint,act,end,skip,sync:data=>driver?.sync(data),action:a=>driver?.action(a)}
}

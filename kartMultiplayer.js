import * as T from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {remoteKart} from './online/kartPilot.js'
import {createBarVoice} from './online/barVoice.js'
import {touchDevice} from './touchDevice.js'
import {mute} from './sound.js'
import {kartModel} from './kartModel.js'
import {formatTime} from './kartTimes.js'
import {raceTick,realign} from './shared/kartStart.js'
import {raceLaps} from './shared/kartGrid.js'
import {KartPrediction} from './shared/kartPrediction.js'

// El mismo kart y el mismo piloto que en la explanada, en ejes locales
// para que cuerpo y ruedas acompañen el desnivel de la calle Mayor.
function opponent(scene,player,slot,k){
 const group=new T.Group(),body=makeAvatar(player.avatar,slot),kart=kartModel(player.equipped)
 const label=document.createElement('span')
 label.className='krRival'
 label.textContent=player.name
 const actor={group,body,mesh:body.children[0],kart,kartTurn:0,yaw:0,target:k}
 body.rotation.y=Math.PI
 group.position.set(k.x,k.y,k.z)
 group.rotation.set(k.pitch,k.yaw,k.roll,'YXZ')
 group.add(kart,body)
 scene.add(group)
 const point=new T.Vector3()
 return {slot,label,k,render(core,dt,me){
  const dist=Math.hypot(me.x-k.x,me.z-k.z)
  const t=dist<5||Math.hypot(group.position.x-k.x,group.position.z-k.z)>3?1:1-Math.exp(-dt*28)
  const r=group.rotation
  const gap=k.yaw-r.y
  group.position.lerp(point.set(k.x,k.y,k.z),t)
  r.set(k.pitch,r.y+t*Math.atan2(Math.sin(gap),Math.cos(gap)),k.roll,'YXZ')
  group.visible=!k.out&&dist<105
  if(group.visible)remoteKart(actor,performance.now()/1000,dt)
  if(group.visible&&dist<42&&dist>3){
   point.copy(group.position)
   point.y+=1.55
   point.project(core.camera)
   if(Math.abs(point.x)<1&&Math.abs(point.y)<1&&Math.abs(point.z)<1){
    label.style.left=(50+50*point.x)+'%'
    label.style.top=(50-50*point.y)+'%'
    label.hidden=false
    return
   }
  }
  label.hidden=true
 }}
}

function change(el,s){
 s=String(s)
 if(el.textContent!==s)el.textContent=s
}

const seconds=new Intl.NumberFormat('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})
function interval(el,rival,ms){
 const hide=!rival||!!(rival.left&&!rival.finished)
 if(el.hidden!==hide)el.hidden=hide
 if(!hide)change(el.lastElementChild,ms==null?'—':seconds.format(ms/1000)+' s')
}

export function competition(socket){
 let closed=false,delta=0,latency=Infinity,screen,grid,signals,result,complete=false
 let sim,frame,reset=false,receipt=null,lastSent=0,nextSync=0
 let reconnecting=false,retry,expiry,voice
 const others=[],rows=[]
 const now=()=>performance.now()+delta
 function exit(message){
  if(closed)return
  closed=true
  voice?.leave()
  clearTimeout(retry)
  clearTimeout(expiry)
  if(message)sessionStorage.setItem('robledo-message',message)
  if(socket.connected)socket.emit('leave')
  socket.disconnect()
  location.reload()
 }
 socket.on('end',reason=>exit(reason))
 const lost='Has salido de la carrera por pérdida de conexión.'
 function reconnect(){
  if(!reconnecting||closed||complete)return
  clearTimeout(retry)
  retry=setTimeout(()=>socket.connect(),650)
 }
 socket.on('disconnect',reason=>{
  if(complete||closed)return
  if(!grid||now()<grid.start||!['transport close','transport error','ping timeout'].includes(reason))return exit(lost)
  socket.auth={...socket.auth,replace:grid.ticket,raceTicket:grid.ticket,activity:false}
  reconnecting=true
  expiry=setTimeout(()=>exit(lost),15000)
  reconnect()
 })
 socket.on('connect_error',error=>error.data?.code==='ACCOUNT_SUSPENDED'?exit(error.message):reconnect())
 socket.on('connect',()=>{
  clearTimeout(retry)
  clearTimeout(expiry)
  reconnecting=false
  latency=Infinity
  if(document.hidden)socket.emit('background',true)
  measure()
 })
 // La cuenta atrás empieza cuando todos han cargado el escenario. Se usa
 // la muestra de reloj de menor latencia, independiente del reloj del PC.
 function measure(){
  if(!socket.connected)return
  const start=performance.now()
  socket.emit('clock',stamp=>{
   const round=performance.now()-start
   if(round<latency){latency=round;delta=stamp-start-round*.5}
  })
 }
 measure()
 document.addEventListener('visibilitychange',()=>{
  if(closed||complete)return
  if(document.hidden)voice?.suspend()
  else{latency=Infinity;measure()}
  if(socket.connected)socket.emit('background',document.hidden)
 })
 function ready(){
  if(!socket.connected)throw Error('Se ha cerrado la cola de carrera.')
  measure()
  return new Promise(resolve=>{
   socket.once('race:grid',data=>{
    grid=data
    if(!isFinite(latency))delta=data.now-performance.now()
    const {slot,players}=grid
    sim=new KartPrediction(players,slot)
    // Escuchar ya en la parrilla, antes de que llegue la primera lista de
    // voces. Se conserva el mismo panel al reanudar la carrera.
    screen=document.createElement('div')
    screen.className='krLive'
    screen.innerHTML=`<div class="krStart"></div>
     <div class="krPosition">
      <strong></strong>
      <span><small>Delante</small><b></b></span>
      <span><small>Detrás</small><b></b></span>
     </div>
     <div class="krOrder"></div><div class="krFinish" hidden></div>`
    voice=createBarVoice(socket,players[slot],{
     race:true,host:screen,players:()=>players,touch:touchDevice(),unmute:mute,
     enter:()=>voice.setMode('voice'),resume:()=>voice.setMode('play')
    })
    voice.setMode('play')
    resolve({equipped:players[slot].equipped})
   })
   if(document.hidden)socket.emit('background',true)
   socket.emit('race:ready')
  })
 }
 function mount(core,panel,stopMotor){
  const {players,slot}=grid
  panel.classList.add('krRace')
  panel.append(screen)
  signals=screen.querySelector('.krStart')
  const [rank,ahead,behind]=screen.querySelector('.krPosition').children
  result=screen.querySelector('.krFinish')
  for(const [i,p] of players.entries()){
   if(i!==slot){
    const rival=opponent(core.scene,p,i,sim.drivers[i].k)
    rival.label.hidden=true
    others.push(rival)
    screen.append(rival.label)
   }
   const row=document.createElement('div')
   row.innerHTML='<b></b><span></span><em></em>'
   row.children[1].textContent=p.name
   if(i===slot)row.className='me'
   screen.querySelector('.krOrder').append(row)
   rows.push(row)
  }
  function showOrder(data){
   data.forEach((v,pos)=>{
    const {slot:i,k,finished:ms,left}=v,row=rows[i]
    row.classList.toggle('speaking',players[slot].barSpeakers.has(players[i].id))
    change(row.firstChild,pos+1)
    change(row.lastChild,ms?formatTime(ms):left?'Fuera':'V'+Math.min(k.lap+1,raceLaps))
    row.style.order=pos
    if(i===slot){
     change(rank,(pos+1)+'º / '+players.length)
     // Cada fila lleva la diferencia con el piloto que la precede.
     interval(ahead,data[pos-1],v.intervalMs)
     interval(behind,data[pos+1],data[pos+1]?.intervalMs)
     if(ms>0&&!receipt)change(signals,'¡Meta!')
    }
   })
  }
  showOrder(sim.drivers)
  socket.on('race:frame',receive)
  function receive(data){
   if(!frame||data.now>=frame.now)frame=data
  }
  processFrame=()=>{
   if(!frame)return
   if(sim.accept(frame))showOrder(frame.rows)
   frame=null
  }
  socket.on('race:prize',data=>{
   receipt=data
   stopMotor()
   const award=data.error?'No se pudo guardar el resultado':data.coins?'+'+data.coins+' monedas':'Carrera completada'
   change(signals,data.position+'º  ·  '+award)
   signals.classList.add('finished')
   panel.classList.add('arrived')
  })
  socket.on('race:result',data=>{
   processFrame()
   complete=true
   voice.leave()
   stopMotor()
   panel.classList.add('arrived')
   result.innerHTML='<section><small>ROBLEDO  /  '+raceLaps+' VUELTAS</small><h2>Clasificación final</h2><div class="krResults"><header><b>#</b><span>Piloto</span><span>Mejor vuelta</span><span>Tiempo</span><span>Premio</span></header></div><button data-act="exit">Volver al menú</button></section>'
   data.forEach(({slot:i,ms,lap,best,coins,error},place)=>{
    const line=document.createElement('div')
    if(i===slot)line.className='me'
    for(const text of [ms?place+1:'–',players[i].name,formatTime(best||undefined),ms?formatTime(ms):lap+' / '+raceLaps,error?'Error':coins?'+'+coins+' 🪙':'–']){
     const item=document.createElement('span')
     item.textContent=text
     line.append(item)
    }
    result.querySelector('.krResults').append(line)
   })
   result.hidden=false
   result.querySelector('button').focus()
  })
 }
 let processFrame
 function drive(input,dt,core){
  processFrame()
  const stamp=now(),elapsed=stamp-grid.start
  const due=raceTick(stamp,grid.start)
  const behind=due-sim.confirmed>90||due<sim.confirmed
  if(!receipt&&!complete){
   if(reconnecting)change(signals,'Reconectando…')
   else if(behind)change(signals,'Sincronizando…')
   else if(sim.arrived)change(signals,'¡Meta!')
   else change(signals,elapsed<0?Math.ceil(-elapsed/1000):elapsed<900?'¡YA!':'')
  }
  if(behind&&socket.connected&&performance.now()>=nextSync){
   nextSync=performance.now()+1200
   latency=Infinity
   measure()
   socket.timeout(1200).emit('race:resume',(err,data)=>{
    if(!err&&data&&(!frame||data.now>=frame.now))frame=data
   })
  }
  const k=sim.drive(due,()=>{
   if(!reset)return input
   reset=false
   return realign
  })
  if(socket.connected&&!receipt&&!behind&&sim.tick-lastSent>=3){
   const packet=sim.packet()
   if(packet)socket.volatile.emit('race:input',packet)
   lastSent=sim.tick
  }
  for(const r of others)r.render(core,dt,k)
  return k
 }
 return {ready,mount,others,drive,voiceKey:e=>voice.key(e),exit:()=>exit(),recover(){if(sim?.tick&&!receipt&&!sim.arrived)reset=true},
  get finished(){return complete},get arrived(){return !!receipt||complete}}
}

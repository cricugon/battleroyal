import * as T from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {remoteKart} from './online/kartPilot.js'
import {kartModel} from './kartModel.js'
import {formatTime} from './kartTimes.js'
import {gridKart,raceTick,raceStep,realign} from './shared/kartStart.js'
import {raceLaps} from './shared/kartGrid.js'
import {kartStats} from './shared/kartParts.js'

// El mismo kart y el mismo piloto que en la explanada, en ejes locales
// para que cuerpo y ruedas acompañen el desnivel de la calle Mayor.
function opponent(scene,player,slot){
 const group=new T.Group(),body=makeAvatar(player.avatar,slot),kart=kartModel(player.equipped)
 const label=document.createElement('span')
 label.className='krRival'
 label.textContent=player.name
 const k=gridKart(slot)
 const actor={group,body,mesh:body.children[0],kart,kartTurn:0,yaw:0,target:k}
 body.rotation.y=Math.PI
 group.position.set(k.x,k.y,k.z)
 group.rotation.set(k.pitch,k.yaw,k.roll,'YXZ')
 group.add(kart,body)
 scene.add(group)
 const point=new T.Vector3()
 return {slot,label,k,render(core,dt,me){
  const dist=Math.hypot(me.x-k.x,me.z-k.z)
  const t=1-Math.exp(-dt*20)
  const r=group.rotation
  const gap=k.yaw-r.y
  group.position.lerp(point.set(k.x,k.y,k.z),t)
  r.set(k.pitch,r.y+t*Math.atan2(Math.sin(gap),Math.cos(gap)),k.roll,'YXZ')
  // Ocultar un rival superpuesto evita meter el casco de otro en la cámara.
  group.visible=!k.out&&dist>1.38&&dist<105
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

export function competition(socket){
 let closed=false,delta=0,latency=Infinity,screen,rank,grid,signals,result,complete=false
 let k,stats,correction,reset=false,packet=[],receipt=null
 const history=new Map(),others=[],rows=[]
 const now=()=>performance.now()+delta
 function exit(message){
  if(closed)return
  closed=true
  if(message)sessionStorage.setItem('robledo-message',message)
  if(socket.connected){socket.emit('leave');socket.disconnect()}
  location.reload()
 }
 socket.on('end',reason=>exit(reason))
 socket.on('disconnect',()=>{if(!complete)exit('Has salido de la carrera por pérdida de conexión.')})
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
 function ready(){
  if(!socket.connected)throw Error('Se ha cerrado la cola de carrera.')
  measure()
  return new Promise(resolve=>{
   socket.once('race:grid',data=>{
    grid=data
    if(!isFinite(latency))delta=data.now-performance.now()
    const {slot,players}=grid
    k=gridKart(slot)
    stats=kartStats(players[slot].equipped)
    resolve({equipped:players[slot].equipped})
   })
   socket.emit('race:ready')
  })
 }
 function mount(core,panel,stopMotor){
  const {players,slot}=grid
  panel.classList.add('krRace')
  screen=document.createElement('div')
  screen.className='krLive'
  screen.innerHTML='<div class="krStart"></div><div class="krPosition"></div><div class="krOrder"></div><div class="krFinish" hidden></div>'
  panel.append(screen)
  signals=screen.querySelector('.krStart')
  rank=screen.querySelector('.krPosition')
  result=screen.querySelector('.krFinish')
  for(const [i,p] of players.entries()){
   if(i!==slot){
    const rival=opponent(core.scene,p,i)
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
    const [i,x,y,z,yaw,steer,speed,lap=0,ms,pitch,roll]=v,row=rows[i]
    change(row.firstChild,pos+1)
    change(row.lastChild,ms<0?'Fuera':ms?formatTime(ms):'V'+Math.min(lap+1,raceLaps))
    row.style.order=pos
    if(i===slot){
     change(rank,(pos+1)+'º / '+players.length)
     if(ms>0&&!receipt)change(signals,'¡Meta!')
    }else if(x!=null){
     Object.assign(others.find(r=>r.slot===i).k,{x:x/100,y:y/100,z:z/100,yaw:yaw/1000,
      steer:steer/100,speed:speed/10,pitch:pitch/1000,roll:roll/1000,out:!!ms})
    }
   })
  }
  showOrder(players.map((_,i)=>[i]))
  socket.on('race:frame',showOrder)
  socket.on('race:prize',data=>{
   receipt=data
   stopMotor()
   const award=data.error?'No se pudo guardar el resultado':data.coins?'+'+data.coins+' monedas':'Carrera completada'
   change(signals,data.position+'º  ·  '+award)
   signals.classList.add('finished')
   panel.classList.add('arrived')
  })
  socket.on('race:result',data=>{
   complete=true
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
  socket.on('race:sync',state=>{correction=state})
 }
 function drive(input,dt,core){
  const elapsed=now()-grid.start
  const due=raceTick(now(),grid.start)
  if(!receipt&&!complete){
   if(elapsed<900)change(signals,elapsed<0?Math.ceil(-elapsed/1000):'¡YA!')
   else if(k.lap<raceLaps)change(signals,'')
   if(correction){
    const end=k.ticks
    k=correction
    while(k.ticks<end&&k.lap<raceLaps)raceStep(k,stats,history.get(k.ticks)??0)
    correction=null
   }
   // Al volver de segundo plano el servidor ya ha avanzado con gas cero.
   // Evitar enviar una ráfaga de acciones de varios minutos.
   if(due-k.ticks>90&&k.lap<raceLaps){
    packet=[]
    if(!resetPending){
     resetPending=true
     socket.timeout(2500).emit('race:resume',(err,state)=>{
      resetPending=false
      if(!err&&state)correction=state
     })
    }
   }else while(k.ticks<due&&k.lap<raceLaps){
    const command=reset?realign:input
    reset=false
    if(!packet.length)packet.push(k.ticks)
    history.set(k.ticks,command)
    history.delete(k.ticks-120)
    packet.push(command)
    raceStep(k,stats,command)
    if(packet.length>=5||k.lap===raceLaps){
     socket.emit('race:input',packet)
     packet=[]
    }
   }
  }
  for(const r of others)r.render(core,dt,k)
  return k
 }
 let resetPending=false
 return {ready,mount,others,drive,exit:()=>exit(),recover(){if(k?.ticks&&!receipt)reset=true},
  get finished(){return complete},get arrived(){return !!receipt||complete}}
}

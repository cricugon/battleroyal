import * as T from 'three'
import {start} from './preview.js'
import {ready as texturesReady} from './surfaces.js'
import {actorsReady} from './models.js'
import {audio,kartMotor,mute} from './sound.js'
import {frameLimiter} from './quality.js'
import {bindGamepad} from './gamepad.js'
import {kartEye,kartModel} from './kartModel.js'
import {kartStats} from './shared/kartParts.js'
import {driveHz,resetKart,tracks,driveKart,packDrive} from './shared/kartDrive.js'
import {trialLaps} from './shared/kartLesson.js'
import {raceLaps} from './shared/kartGrid.js'
import {competition} from './kartMultiplayer.js'
import {createKartTrack} from './kartTrack.js'
import {formatTime,openTimes,kartRequest} from './kartTimes.js'

function set(el,s){
 s=String(s)
 if(el.textContent!==s)el.textContent=s
}

function route(track,canvas){
 const xs=track.points.map(p=>p.x),zs=track.points.map(p=>p.z)
 const left=Math.min(...xs),top=Math.min(...zs),w=Math.max(...xs)-left,h=Math.max(...zs)-top
 const scale=238/Math.max(w,h),X=x=>140+scale*(x-left-w/2),Z=z=>140+scale*(z-top-h/2)
 const path=new Path2D()
 for(const p of track.points)path.lineTo(X(p.x),Z(p.z))
 path.closePath()
 const ctx=canvas.getContext('2d')
 return (k,rivals=[])=>{
  ctx.clearRect(0,0,280,280)
  ctx.strokeStyle='#c4d2da';ctx.lineWidth=7;ctx.lineJoin='round';ctx.stroke(path)
  const gate=track.gates[k.next%track.gates.length]
  ctx.fillStyle='#ffcb31';ctx.beginPath();ctx.arc(X(gate.x),Z(gate.z),10,0,2*Math.PI);ctx.fill()
  ctx.fillStyle='#fb704c'
  for(const {k:r} of rivals)if(!r.out){
   ctx.beginPath();ctx.arc(X(r.x),Z(r.z),8,0,2*Math.PI);ctx.fill()
  }
  ctx.save()
  ctx.translate(X(k.x),Z(k.z));ctx.rotate(-k.yaw)
  ctx.fillStyle='white';ctx.lineWidth=4;ctx.strokeStyle='#062b40'
  ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(13,13);ctx.lineTo(0,8);ctx.lineTo(-13,13)
  ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
 }
}

function packLap(samples){
 let data=''
 for(const s of samples)data+=String.fromCharCode(s&255,s>>8)
 return btoa(data)
}

// La prueba en la Vega y la contrarreloj tienen exactamente los mismos mandos.
// En la primera se envían lotes en vivo. En la segunda se verifica cada vuelta al cruzar.
export function driveView(core,{trial,multi,dispatch,controls,session,equipped={},exit}){
 const track=trial?tracks.trial:tracks.town,stats=kartStats(equipped)
 let k=resetKart(track),samples=[],accumulator=0,running=false,blocked=false,done=false,disposed=false
 let yaw=0,pitch=0,lookAt=0,reportUntil=0,motor,queue=Promise.resolve()
 const eye=new T.Vector3(),kart=kartModel(equipped,true),events=new AbortController()
 const keys=new Set(),holds=new Map(),swipes=new Map()
 const panel=document.createElement('div')
 panel.className='kr'
 panel.innerHTML=`
 <div class="krDash"><section><small>${trial?'EL CUBILLO':'ROBLEDO'} · VUELTA <b></b></small>
 <strong>0:00.000</strong><span>Preparado</span></section>
 <div class="krSpeed"><em>0</em><small>KM/H</small></div></div>
 <div class="krTools"><button data-act="reset">↺ &nbsp; ${multi?'Recolocar':'Meta'}</button>
 ${trial||multi?'':'<button data-act="times">Tiempos</button>'}
 <button data-act="fullscreen" title="Pantalla completa (F)" aria-label="Pantalla completa" aria-pressed="false"><svg><use href="#expandicon"/></svg></button>
 <button data-act="exit">${trial?'Cancelar prueba':'Salir'}</button></div>
 <canvas width="280" height="280"></canvas>
 <div class="krMsg" role="status"></div>
 <div class="krPads"><button data-key="left" aria-label="Izquierda">◀</button><button data-key="right" aria-label="Derecha">▶</button>
 <button data-key="brake">Freno</button><button data-key="gas">Gas</button></div>`
 document.body.append(panel)
 function stopMotor(){motor?.();motor=null}
 multi?.mount(core,panel,stopMotor)
 core.scene.add(kart)
 const el=s=>panel.querySelector(s),map=route(track,el('canvas'))
 const lap=el('b'),speed=el('em'),timer=el('strong'),partial=el('span'),tip=el('.krMsg')
 const listen=(target,type,fn)=>target.addEventListener(type,fn,{capture:true,signal:events.signal})
 if(!trial&&!multi){
  // La contrarreloj no usa el socket de carrera y una vuelta puede durar
  // varios minutos. Avisar también al cerrar o restaurar la pestaña.
  let seq=0
  const presence=active=>fetch('/api/kart',{method:'POST',keepalive:!active,
   headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'presence',session,seq:++seq,active})
  }).catch(()=>{})
  const timer=setInterval(()=>presence(true),15000)
  listen(window,'pagehide',()=>presence(false))
  listen(window,'pageshow',e=>{if(e.persisted)presence(true)})
  events.signal.addEventListener('abort',()=>{clearInterval(timer);presence(false)})
 }
 const full=el('[data-act=fullscreen]')
 const reflect=()=>{
  full.setAttribute('aria-pressed',String(!!document.fullscreenElement))
  full.title=full.ariaLabel=document.fullscreenElement?'Salir de pantalla completa (F)':'Pantalla completa (F)'
 }
 reflect()
 listen(document,'fullscreenchange',reflect)
 async function fullscreen(){
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
  }catch{report('Pantalla completa no disponible')}
 }
 const clear=()=>{keys.clear();holds.clear();swipes.clear();for(const b of panel.querySelectorAll('.down'))b.classList.remove('down')}
 const held=(s,a,b)=>Number(keys.has(a)||keys.has(b)||[...holds.values()].includes(s))
 function report(text,ms=4300){set(tip,text);reportUntil=performance.now()+ms}
 function send(){
  dispatch({type:'kartInput',since:trial.since,start:k.ticks-samples.length,samples})
  samples=[]
 }
 async function reset(){
  if(blocked||disposed)return
  clear()
  if(trial)return dispatch({type:'kartReset'})
  if(multi)return multi.recover()
  blocked=true
  try{
   await queue
   const resp=await kartRequest({op:'start'})
   if(resp.error)throw Error(resp.error)
   session=resp.session
   k=resetKart(track)
   samples=[]
   yaw=pitch=accumulator=reportUntil=0
   running=done=false
  }catch(e){report(e.message)}
  finally{blocked=false}
 }
 function action(name){
  if(blocked||disposed)return
  if(name==='reset')reset()
  if(name==='fullscreen')fullscreen()
  if(name==='center')yaw=pitch=0
  if(name==='sound')report(mute()?'Sonido desactivado':'Sonido activado',1600)
  if(name==='exit'){
   if(trial)exit()
   else{blocked=true;queue.finally(exit)}
  }
  if(name==='times'&&!trial&&!multi){
   clear()
   if(document.pointerLockElement)document.exitPointerLock()
   queue.then(()=>{if(!document.getElementById('kartTimes'))openTimes()})
  }
 }
 const turn=(dx,dy)=>{
  yaw=T.MathUtils.clamp(yaw-dx,-2.36,2.36)
  pitch=T.MathUtils.clamp(pitch-dy,-.78,.76)
  lookAt=performance.now()
 }
 const shortcuts={KeyR:'reset',KeyC:'center',Escape:'exit',KeyT:'times',KeyF:'fullscreen'}
 if(!trial)shortcuts.KeyV='sound'
 listen(window,'keydown',e=>{
  if(document.querySelector('dialog[open]')||panel.hidden||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.code==='Escape'&&document.fullscreenElement)return
  if(!['KeyW','KeyS','KeyA','KeyD','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&!shortcuts[e.code])return
  e.preventDefault();e.stopPropagation()
  if(!e.repeat&&shortcuts[e.code])action(shortcuts[e.code])
  else keys.add(e.code)
 })
 listen(window,'keyup',e=>keys.delete(e.code))
 listen(window,'blur',clear)
 panel.onclick=e=>action(e.target.dataset.act)
 panel.onpointerdown=e=>{
  const key=e.target.dataset.key
  if(e.target.dataset.act)return
  if(key){holds.set(e.pointerId,key);e.target.classList.add('down')}
  else swipes.set(e.pointerId,e)
  e.target.setPointerCapture(e.pointerId)
 }
 panel.onlostpointercapture=e=>{
  holds.delete(e.pointerId);swipes.delete(e.pointerId)
  e.target.classList.remove('down')
 }
 listen(window,'pointermove',e=>{
  if(panel.hidden||document.querySelector('dialog[open]'))return
  const last=swipes.get(e.pointerId)
  const sens=Number(document.getElementById('sens').value)*.000205
  if(document.pointerLockElement)turn(e.movementX*sens,e.movementY*sens)
  else if(last){
   const ratio=e.pointerType==='mouse'?sens:2.36*sens
   turn((e.clientX-last.clientX)*ratio,(e.clientY-last.clientY)*ratio)
   swipes.set(e.pointerId,e)
  }else if(!trial&&e.pointerType==='mouse'&&e.target===panel&&!e.buttons)turn(e.movementX*sens,e.movementY*sens)
 })
 async function save(op){
  try{
   const r=await kartRequest(op)
   if(r.error)throw Error(r.error)
   if(!disposed)report((r.record?'Récord personal  ':'Vuelta '+r.seq+'  ')+formatTime(r.ms)+'  ·  Mejor '+formatTime(r.best))
  }catch(e){
   done=true
   report('Sin registrar · '+e.message+' Pulsa Meta.',Infinity)
  }
 }
 function advance(input){
  if(!running&&!(input&255))return
  if(input&255)running=true
  samples.push(input)
  const ms=driveKart(k,track,stats,input)
  if(trial){
   if(samples.length>=6||ms)send()
   if(ms&&k.lap===trialLaps)done=true
   else if(ms)report('¡Una más!   '+formatTime(ms))
  }else if(ms){
   const op={op:'lap',session,seq:k.lap,inputs:packLap(samples)}
   samples=[]
   queue=queue.then(()=>save(op))
  }else if(samples.length>=driveHz*600){
   done=true
   report('Tanda agotada. Pulsa Meta para volver a salir.',Infinity)
  }
 }
 function paint(dt,visible=true,serverNow){
  panel.hidden=!visible
  const now=performance.now(),pad=controls.value
  const idle=!visible||document.querySelector('dialog[open]')
  if(idle)clear()
  const [dx,dy]=controls.look(dt)
  if(!idle&&(dx||dy))turn(-dx,-dy)
  if(now-lookAt>1450&&Math.abs(k.speed)>1){yaw*=Math.exp(-dt*3);pitch*=Math.exp(-dt*3)}
  const input=idle?0:packDrive(
   Math.max(held('gas','KeyW','ArrowUp'),pad('accelerate')),
   held('right','KeyD','ArrowRight')-held('left','KeyA','ArrowLeft')+pad('steerRight')-pad('steerLeft'),
   Math.max(held('brake','KeyS','ArrowDown'),Number(keys.has('Space')),pad('reverse'),pad('brake')))
  if(multi){
   const previousLap=k.lap
   const next=multi.drive(input,dt,core)
   if(next.lap>previousLap&&next.lap<raceLaps)report('Vuelta '+next.lap+'  ·  '+formatTime(next.lastMs),2200)
   k=next
   running=k.ticks>0
  }else accumulator+=Math.min(.25,dt)*driveHz
  while(accumulator>=1){
   if(!blocked&&!done)advance(input)
   accumulator--
  }
  if(!multi?.arrived){motor??=kartMotor();motor?.(k)}
  set(speed,Math.round(Math.abs(k.speed)*3.6))
  set(timer,formatTime(k.elapsedMs))
  const laps=trial?trialLaps:multi?raceLaps:0
  set(lap,laps?Math.min(laps,k.lap+1)+' / '+laps:k.lap+1)
  const gate='Control '+(k.next-1)+' / '+(track.gates.length-1)
  if(trial){
   const remaining=Math.max(0,Math.ceil((trial.deadline-serverNow)/1000))
   set(partial,gate+'  ·  '+formatTime(remaining*1000).slice(0,5))
  }else if(multi)set(partial,'Total  '+formatTime(k.startMs+k.elapsedMs))
  else set(partial,k.lastMs?'Anterior   '+formatTime(k.lastMs):gate)
  if(multi&&(!running||multi.arrived))set(tip,multi.arrived?'Puedes salir o esperar a los demás pilotos':'Mantén el acelerador para salir')
  else if(now>reportUntil)set(tip,k.wrongWay?'Sentido contrario':running?trial&&k.ticks<340?'Sigue las flechas y completa dos vueltas':'':controls.label('accelerate')?
   controls.label('accelerate')+' Gas · '+controls.label('reverse')+' Freno · '+controls.label('recover')+' Meta':
   matchMedia('(pointer:coarse)').matches?'Desliza para mirar · Mantén Freno para dar marcha atrás':'WASD  Conducir   ·   Ratón  Mirar   ·   C  Centrar   ·   R  Meta')
  map(k,multi?.others)
  kart.position.set(k.x,k.y,k.z)
  kart.rotation.set(k.pitch,k.yaw,k.roll,'YXZ')
  kart.userData.update(k.steer,k.speed*dt,Math.abs(k.speed)*3.6/(76*stats.speed))
  eye.copy(kartEye)
  kart.localToWorld(eye)
  return {x:eye.x,y:eye.y,z:eye.z,yaw:k.yaw+yaw,pitch:k.pitch-.24+pitch,roll:k.roll,fov:72}
 }
 return {paint,action,sync:data=>{
  if(trial?.since!==data.since)return
  k=data.kart;samples=[];done=false;accumulator=0
 },dispose(){
  disposed=true
  events.abort();panel.remove();kart.userData.dispose();stopMotor()
 }}
}

export async function circuit({socket}={}){
 const multi=socket&&competition(socket)
 await Promise.all([document.fonts.ready,texturesReady(),actorsReady()])
 const solo=multi?null:await kartRequest({op:'start'})
 if(solo?.error)throw Error(solo.error)
 const core=start(null)
 core.scene.add(createKartTrack(tracks.town))
 if(multi){
  const view={...resetKart(),fov:72}
  view.y+=.9
  Object.assign(core.player,view)
  core.render(.016,0,0,0,0,0,0,0,true,view)
 }
 const entry=multi?await multi.ready():solo
 const controls=bindGamepad({
  context:()=>document.querySelector('dialog[open]')?'menu':'kart',
  press(action){
   if(action==='sound')mute()
   else race.action(({pause:'exit',recover:'reset',map:'times',scores:'times',car:'center',fullscreen:'fullscreen'})[action])
  }
 })
 const race=driveView(core,{...entry,controls,multi,exit:()=>multi?multi.exit():location.reload()})
 const due=frameLimiter()
 let previous=performance.now()
 const resume=()=>audio()
 for(const type of ['keydown','pointerdown'])window.addEventListener(type,resume,{once:true})
 audio()
 function frame(time){
  if(multi?.finished)return
  requestAnimationFrame(frame)
  if(document.hidden||!due(time))return
  const dt=Math.max(0,(time-previous)/1000)
  previous=time
  const view=race.paint(dt)
  Object.assign(core.player,view)
  core.render(Math.min(.1,dt),0,0,0,0,0,0,0,true,view)
  core.adapt(dt)
 }
 frame(previous)
 document.body.classList.remove('login','loading')
}

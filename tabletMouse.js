// Android can send three copies of a movement with unrelated origins.
// Never subtract positions from different events or coordinate systems.
const events=['pointermove','mousemove','pointerrawupdate']
const coordinates=['client','screen','movement']
const sources=coordinates.flatMap(axis=>events.map(type=>({type,axis,id:type+'-'+axis,xKey:axis+'X',yKey:axis+'Y'})))
const lockedCoordinates=['movement','client','screen']

function readings(){
 const tracks=sources.map(s=>({...s,dx:0,dy:0,time:-Infinity}))
 function sample(e){
  for(const s of tracks){
   if(s.type!==e.type||s.time>e.timeStamp)continue
   const x=e[s.xKey],y=e[s.yKey]
   const relative=s.axis==='movement'
   const dx=relative?x??0:x-s.x,dy=relative?y??0:y-s.y
   s.x=x;s.y=y;s.time=e.timeStamp
   if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.abs(dx)>650||Math.abs(dy)>600)continue
   s.dx+=dx;s.dy+=dy
  }
 }
 return {tracks,sample}
}

export function tabletMouse(turn){
 let input=readings(),lastTime=-Infinity,locked=false,dragging=false,dirty=false,mode='auto',calibrated
 let prevX=0,prevY=0,reversals=0,travelX=0,travelY=0,confirmed=false
 function clear(origin){
  input=readings()
  lastTime=-Infinity
  dirty=confirmed=false
  prevX=prevY=reversals=travelX=travelY=0
  if(origin){
   // Anchor a drag to the press even if there were no hover events.
   const {clientX,clientY,screenX,screenY,timeStamp}=origin
   for(const type of events)input.sample({type,clientX,clientY,screenX,screenY,timeStamp})
  }
 }
 function sample(e,captured,down){
  if(e.timeStamp<=lastTime||mode==='drag'&&!down&&!captured)return
  if(calibrated&&!down&&!captured&&e.type!==calibrated.type)return
  locked=captured
  dragging=!!down
  input.sample(e)
  dirty=true
 }
 function choose(){
  // When calibrated, wait for that exact signal. No other stream can
  // counteract it, including a delayed compatibility event.
  if(calibrated&&!locked){
   const chosen=input.tracks.find(s=>s.id===mode)
   // Some devices stop sending raw updates when dragging.
   if(!dragging||chosen.dx||chosen.dy)return chosen
  }
  // Prefer movement within the page. A real lock normally freezes the
  // cursor, so use relative movement there. Raw events are a fallback.
  let fallback
  for(const axis of locked?lockedCoordinates:coordinates){
   for(const s of input.tracks){
    if(s.axis!==axis||!s.dx&&!s.dy)continue
    if(Math.hypot(s.dx,s.dy)>=2)return s
    fallback??=s
   }
   if(fallback)return fallback
  }
 }
 function flush(){
  if(!dirty)return
  dirty=false
  const best=choose()
  const dx=best?.dx||0,dy=best?.dy||0
  for(const s of input.tracks)lastTime=Math.max(lastTime,s.time)
  for(const s of input.tracks){
   // If a source missed a frame, its next position includes the turn
   // already applied. Advance only that source's stale baseline.
   if(s.axis!=='movement'&&s.time<lastTime&&s.time!==-Infinity&&!s.dx&&!s.dy){
    s.x+=dx;s.y+=dy
   }
   s.dx=s.dy=0
  }
  if(!dx&&!dy)return
  reversals=dx===-prevX&&dy===-prevY?reversals+1:0
  prevX=dx;prevY=dy
  if(reversals>=2){
   confirmed=false
   travelX=travelY=0
   return
  }
  // Do not validate a broken pointer lock on a single jittering pixel.
  if(locked&&!confirmed){
   travelX+=dx;travelY+=dy
   if(Math.hypot(travelX,travelY)<2)return
   if(Math.hypot(travelX,travelY)>=8)confirmed=true
  }
  turn(dx,dy,confirmed)
 }
 return {sample,flush,clear,discard(){if(dirty)clear()},get oscillating(){return reversals>=2},
  setMode(value){mode=value;calibrated=sources.find(s=>s.id===mode);clear()}}
}

// Test a deliberate right-and-left sweep in the pause menu. Store only
// the name of the channel that followed both directions, never positions.
export function mouseCalibration(){
 const input=readings()
 let returning=false,received=false
 function sample(e){
  if(e.buttons)return
  received=true
  input.sample(e)
  for(const s of input.tracks){
   const dx=s.dx
   s.dx=s.dy=0
   if(!dx||Math.abs(dx)<.5)continue
   const sign=Math.sign(dx)
   if(s.sign!==sign){
    s.sign=sign
    s.length=0
    s.count=0
   }
   s.length+=Math.abs(dx)
   if(++s.count<3||s.length<42)continue
   if(sign===1){
    s.right=true
    returning=true
   }else if(s.right)return s.id
  }
 }
 return {sample,get returning(){return returning},get received(){return received}}
}

export function setupMouseSettings(doc,mouse,activate){
 const row=doc.getElementById('mouseMode')
 const capture=row.querySelector('#captureMouse'),calibrate=row.querySelector('#calibrateMouse')
 const select=row.querySelector('select'),calibrated=select.querySelector('[value=calibrated]')
 const status=row.querySelector('output')
 const key='robledo.mouse.v1'
 let calibration,timer,source=''
 row.hidden=false
 capture.hidden=!activate
 capture.onclick=activate
 try{
  const saved=JSON.parse(doc.defaultView.localStorage.getItem(key))
  if(sources.some(s=>s.id===saved?.source))source=saved.source
  if(saved?.mode==='drag'||saved?.mode==='calibrated'&&source)select.value=saved.mode
 }catch{}
 function apply(){
  calibrated.disabled=!source
  mouse.setMode(select.value==='calibrated'?source:select.value)
  capture.disabled=select.value!=='auto'
  status.textContent=select.value==='drag'?'Mantén pulsado el botón de apuntar o disparar para girar.':
   select.value==='calibrated'?'Ratón calibrado. Pulsa Continuar para jugar.':'Gira sin pulsar. Si la cámara tiembla, calibra el ratón.'
 }
 function save(){
  apply()
  try{doc.defaultView.localStorage.setItem(key,JSON.stringify({mode:select.value,source}))}catch{}
 }
 function cancel(){
  if(!calibration)return
  clearTimeout(timer)
  calibration=null
  calibrate.textContent='Calibrar ratón'
  apply()
 }
 select.onchange=()=>{cancel();save()}
 calibrate.onclick=()=>{
  if(calibration)return cancel()
  calibration=mouseCalibration()
  calibrate.textContent='Cancelar'
  capture.disabled=true
  status.textContent='Sin pulsar botones, mueve el ratón hacia la derecha →'
  timer=setTimeout(()=>{
   const received=calibration.received
   cancel()
   status.textContent=received?'Sin señal estable. Repite el recorrido o elige «Solo al pulsar».':
    'No se detectó movimiento sin pulsar. Prueba «Solo al pulsar».'
  },10000)
 }
 function sample(e){
  const wasReturning=calibration.returning
  const result=calibration.sample(e)
  if(result){
   source=result
   cancel()
   select.value='calibrated'
   save()
  }else if(!wasReturning&&calibration.returning){
   status.textContent='Ahora muévelo hacia la izquierda sin pulsar ←'
  }
 }
 apply()
 return {sample,cancel,get calibrating(){return !!calibration}}
}

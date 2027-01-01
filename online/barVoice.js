import {createProximityVoice} from './proximityVoice.js'
import {barVoiceOutput,isMuted} from '../audioMix.js'
import {insideBar} from '../shared/barNuevo.js'
import {voiceRadius} from '../shared/voiceRange.js'
import {voiceZone} from '../shared/voiceZones.js'
import {createBarMicrophone} from './barMicrophone.js'
import {createBarVoiceMix} from './barVoiceMix.js'
import {navigate} from '../gamepadMenu.js'

export function setupVoiceVolume(slider,output,apply){
 const key='robledo.voiceVolume.v1'
 let saved
 try{saved=JSON.parse(localStorage.getItem(key))}catch{}
 slider.min=0
 slider.max=200
 slider.step=5
 slider.valueAsNumber=Number.isInteger(saved)&&saved>=0&&saved<=slider.max&&saved%slider.step===0?saved:100
 function update(){
  output.value=slider.valueAsNumber+' %'
  slider.setAttribute('aria-valuetext',output.value)
  apply(slider.valueAsNumber/100)
 }
 slider.oninput=update
 slider.onchange=()=>{
  try{localStorage.setItem(key,String(slider.valueAsNumber))}catch{}
 }
 update()
}

const micIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6"/><path class="voiceSlash" d="M2 2l20 20"/></svg>'
const phones='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16v-4a9 9 0 0 1 18 0v4"/><rect x="3" y="12" width="5" height="9" rx="2"/><rect x="16" y="12" width="5" height="9" rx="2"/></svg>'

export function createBarVoice(socket,p,{players,enter,resume,label,touch,duel,race,host,unmute}){
 const hud=host??document.getElementById('hud')
 const channel=duel?'duel':race?'race':undefined
 const dock=document.createElement('div')
 dock.id='barVoiceDock'
 dock.hidden=true
 dock.innerHTML='<button id="voiceToggle">'+micIcon+'<span>Micro</span><kbd>J</kbd></button>'+
  '<button id="voiceList" aria-haspopup="dialog">'+phones+'<span>Voces</span><kbd>B</kbd></button>'
 hud.append(dock)
 const panel=document.createElement('dialog')
 panel.id='voicePanel'
 panel.setAttribute('aria-labelledby','voiceTitle')
 panel.innerHTML=`
  <header><div><small></small><h2 id="voiceTitle"></h2></div>
   <button class="close" aria-label="Cerrar voces">×</button></header>
  <button id="voiceSelf" autofocus>${micIcon}<span></span></button>
  <p id="voiceNotice" role="status"></p>
  <label>${phones} Volumen de voces <input type="range" aria-label="Volumen de voces"><output></output></label>
  <button id="voiceEnable" hidden>Activar sonido</button>
  <h3></h3>
  <div id="voiceGuests"></div>
  <p><span id="voiceScope"></span> El micro sigue activo en los menús y las animaciones hasta que lo apagues o salgas de la partida. Si falla la conexión directa, el servidor reenvía la voz sin guardarla.</p>`
 document.body.append(panel)
 const [toggle,list]=dock.querySelectorAll('button')
 const state=toggle.querySelector('span'),hint=list.querySelector('kbd')
 const self=panel.querySelector('#voiceSelf'),notice=panel.querySelector('#voiceNotice')
 const slider=panel.querySelector('input'),guests=panel.querySelector('#voiceGuests')
 const muted=new Set(),rows=new Map()
 const pauseButton=!race&&document.getElementById('voiceSettings'),enable=panel.querySelector('#voiceEnable')
 const supported=!!window.AudioContext
 const mix=createBarVoiceMix(p)
 const keyPanel=duel?'K':'B'
 let mode,inside=false,timer,level,zone
 function setRange(here){
  if(zone===here)return
  zone=here
  const title=duel?'Voces del duelo':race?'Voces de la carrera':zone?'Voces en '+zone:'Voz de proximidad'
  panel.querySelector('header small').textContent='Robledo Royale · '+(channel?'Toda la partida':zone?'Toda la zona':voiceRadius+' m')
  panel.querySelector('h2').textContent=title
  panel.querySelector('h3').textContent=duel?'Ambos equipos':race?'Pilotos':zone?'Jugadores en la zona':'Jugadores cercanos'
  panel.querySelector('#voiceScope').textContent=duel?'Los dos equipos pueden oírte en todo el mapa, incluso mientras reapareces.':
   race?'Pueden oírte todos los pilotos de esta carrera, incluso después de cruzar la meta.':
   zone?'Solo pueden oírte quienes estén en '+zone+', a cualquier distancia.':
   'Te oyen los jugadores de Robledo a menos de '+voiceRadius+' metros.'
  list.title=title
  list.setAttribute('aria-label',title)
 }
 const voice=createProximityVoice(socket,p,mix,error=>notice.textContent=error)
 const mic=createBarMicrophone((media,pending,error)=>{
  voice.mic(media)
  micStatus(error)
  if(error&&!panel.open)open()
 })
 function micStatus(error=''){
  const action=mic.pending?'Cancelar solicitud':mic.on?'Apagar micrófono':'Activar micrófono'
  for(const button of [toggle,self]){
   button.setAttribute('aria-pressed',String(mic.on))
   button.title=action
   button.disabled=!supported
  }
  toggle.setAttribute('aria-label',action)
  if(pauseButton)pauseButton.firstChild.textContent=mic.on?'Voces · Micro activo ':'Voces '
  state.textContent=mic.pending?'Permiso…':mic.on?'Micro activo':'Micro'
  self.querySelector('span').textContent=action
  notice.textContent=!supported?'Este navegador no admite el chat de voz.':mic.pending?
   'Acepta el permiso de micrófono en tu navegador.':error
 }
 function row(id){
  const item=document.createElement('div')
  item.innerHTML=micIcon+'<div><b></b><small></small></div><button></button>'
  const button=item.querySelector('button')
  button.onclick=()=>{
   if(muted.has(id))muted.delete(id)
   else muted.add(id)
   tick()
  }
  return {item,button,name:item.querySelector('b'),state:item.querySelector('small')}
 }
 function updateGuests(){
  const others=players(),now=performance.now()
  enable.hidden=!isMuted()&&barVoiceOutput()?.ctx.state==='running'
  for(const [id,r] of rows){
   const n=voice.nearby.get(id)
   if(!n)continue
   const player=others.find(t=>t.id===id)
   const name=p.hiddenNames?.includes(id)?'Jugador':player?.name||'Jugador'
   const silent=muted.has(id),talking=p.barSpeakers.has(id)
   let status=silent?'Silenciado':talking?'Hablando':!n.mic?'Micro apagado':
    n.backup?'Voz de respaldo':n.media?'Micro abierto':'Conectando…'
   if(n.heard&&now-n.heard<4500)status+=' · Recibió tu voz'
   else if(n.listener)status+=' · Envío de respaldo'
   else if(n.lastSpoke&&now-n.lastSpoke<4500)status+=' · Sin confirmar'
   if(r.name.textContent===name&&r.state.textContent===status)continue
   r.name.textContent=name
   r.state.textContent=status
   r.item.classList.toggle('speaking',talking)
   r.item.classList.toggle('listening',!silent&&!!n.mic)
   r.button.textContent=silent?'Escuchar':'Silenciar'
   r.button.setAttribute('aria-label',r.button.textContent+' a '+name)
  }
 }
 function tick(){
  if(!inside)return
  setRange(channel??voiceZone(p))
  voice.tick(players(),muted,level,channel)
  const speaking=p.barSpeakers.has(p.id)
  toggle.classList.toggle('speaking',speaking)
  if(mic.on){
   const now=performance.now()
   let count=0,pending=false
   for(const n of voice.nearby.values()){
    if(n.heard&&now-n.heard<4500)count++
    else if(n.lastSpoke&&now-n.lastSpoke<4500)pending=true
   }
   const text=!rows.size?(zone?'Sin oyentes':'Sin nadie cerca'):count?'Recibido · '+count:pending?'Sin confirmar':'Micro activo'
   if(state.textContent!==text)state.textContent=text
   toggle.classList.toggle('received',!!count)
  }else toggle.classList.remove('received')
  if(panel.open){
   self.classList.toggle('speaking',speaking)
   updateGuests()
  }
  const inBar=!channel&&insideBar(p),pad=inBar?label('prev'):''
  dock.classList.toggle('outside',!inBar)
  dock.classList.toggle('finger',touch&&!pad)
  dock.classList.toggle('padVoice',!!pad)
  if(hint.textContent!==(pad||keyPanel))hint.textContent=pad||keyPanel
 }
 function open(){
  if(!inside||panel.open||dock.hidden&&mode!=='pausemenu')return false
  if(mode==='play'||mode==='pausemenu')enter()
  mix.resume()
  updateGuests()
  panel.showModal()
  return true
 }
 function close(){
  if(!panel.open)return
  if(mic.pending)mic.stop()
  panel.close()
  if(mode==='voice')resume()
 }
 panel.querySelector('.close').onclick=close
 panel.oncancel=e=>{e.preventDefault();close()}
 panel.onkeydown=e=>{
  e.stopPropagation()
  if(key(e))return
  const dir={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'west',ArrowRight:'east'}[e.code]
  if(dir&&!(e.target===slider&&(dir==='west'||dir==='east'))){e.preventDefault();navigate(panel,dir)}
  if(e.repeat&&['Enter','Space'].includes(e.code))e.preventDefault()
 }
 setupVoiceVolume(slider,panel.querySelector('output'),gain=>{
  level=gain
  tick()
 })
 if(pauseButton)pauseButton.onclick=open
 list.onclick=open
 enable.onclick=()=>{
  if(isMuted())unmute()
  mix.resume()
 }
 function toggleMic(){
  mix.resume()
  mic.toggle()
  tick()
 }
 toggle.onclick=self.onclick=toggleMic
 function key(e){
  if(!inside||(dock.hidden&&mode!=='pausemenu')||e.altKey||e.ctrlKey||e.metaKey||!['KeyJ','Key'+keyPanel].includes(e.code))return false
  e.preventDefault()
  if(!e.repeat){
   if(e.code==='Key'+keyPanel)panel.open?close():open()
   else if(supported)toggleMic()
  }
  return true
 }
 // Los diálogos nativos vuelven inerte todo lo que hay detrás. Los dos
 // controles viajan con el jugador a la carta y al tapete.
 function setMode(next){
  mode=next
  if(pauseButton)pauseButton.disabled=!inside
  if(!inside)return
  const dining=mode==='store'&&p.barSeat!=null
  const host=dining?document.querySelector('#barCarta header'):mode==='boardgame'?document.getElementById('barGames'):hud
  if(dock.parentElement!==host)host.insertBefore(dock,dining?host.lastElementChild:null)
  dock.hidden=host===hud&&mode!=='play'&&mode!=='voice'
  if(dock.hidden)close()
  tick()
 }
 function suspend(returnToGame=true){
  if(!inside)return
  inside=false
  mic.suspend()
  clearInterval(timer)
  if(pauseButton)pauseButton.disabled=true
  dock.hidden=true
  if(returnToGame)close()
  else panel.close()
  voice.clear()
  rows.clear()
  guests.replaceChildren()
 }
 function leave(){
  suspend(false)
  mic.stop()
 }
 socket.on('voiceRange',data=>{
  if(!data.inside||document.hidden)return suspend()
  if(!inside){
   inside=true
   mic.resume()
   mix.resume()
   micStatus()
   timer=setInterval(tick,85)
  }
  for(const [id,r] of rows)if(!data.peers.includes(id)){
   r.item.remove()
   rows.delete(id)
  }
  for(const id of data.peers)if(!rows.has(id)){
   const r=row(id)
   rows.set(id,r)
   guests.append(r.item)
  }
  voice.sync(data)
  setMode(mode)
 })
 socket.on('disconnect',()=>suspend(false))
 addEventListener('pagehide',leave)
 return {open,key,setMode,leave,suspend,get pending(){return mic.pending}}
}

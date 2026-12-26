import {createBarPeers} from './barPeers.js'
import {createBarMicrophone} from './barMicrophone.js'
import {createBarVoiceMix} from './barVoiceMix.js'
import {navigate} from '../gamepadMenu.js'

const micIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6"/><path class="voiceSlash" d="M2 2l20 20"/></svg>'
const phones='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16v-4a9 9 0 0 1 18 0v4"/><rect x="3" y="12" width="5" height="9" rx="2"/><rect x="16" y="12" width="5" height="9" rx="2"/></svg>'

export function createBarVoice(socket,p,{players,enter,resume,label,touch}){
 const hud=document.getElementById('hud')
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
  <header><div><small>Bar Nuevo</small><h2 id="voiceTitle">Voz de proximidad</h2></div>
   <button class="close" aria-label="Cerrar voces">×</button></header>
  <button id="voiceSelf" autofocus>${micIcon}<span></span></button>
  <p id="voiceNotice" role="status"></p>
  <label>${phones} Volumen de voces <input type="range" min="0" max="100" step="5" value="100"><output>100 %</output></label>
  <h3>En el bar contigo</h3>
  <div id="voiceGuests"></div>
  <p>Cuanto más cerca estés, mejor os oiréis. La voz se comparte por conexión directa entre jugadores. El micro se apaga al salir del bar.</p>`
 document.body.append(panel)
 const [toggle,list]=dock.querySelectorAll('button')
 const self=panel.querySelector('#voiceSelf'),notice=panel.querySelector('#voiceNotice')
 const slider=panel.querySelector('input'),guests=panel.querySelector('#voiceGuests')
 const muted=new Set(),rows=new Map(),live=new Set(),failed=new Set()
 const supported=typeof RTCPeerConnection==='function'
 const mix=createBarVoiceMix(p)
 let mode,inside=false,timer,level=1
 const peers=createBarPeers({
  send(packet){if(inside&&socket.connected)socket.emit('barSignal',packet)},
  stream(id,media){
   if(media)failed.delete(id)
   mix.stream(id,media)
  },
  remoteMic(id,on){
   if(on){live.add(id);failed.delete(id)}
   else live.delete(id)
  },
  disconnected:id=>failed.add(id)
 })
 const mic=createBarMicrophone((media,pending,error)=>{
  peers.mic(media)
  mix.stream(p.id,media,true)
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
  toggle.querySelector('span').textContent=mic.pending?'Permiso…':mic.on?'En directo':'Micro'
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
  const others=players()
  for(const [id,r] of rows){
   const name=others.find(t=>t.id===id)?.name||'Jugador'
   const silent=muted.has(id),talking=p.barSpeakers.has(id)
   const status=silent?'Silenciado':failed.has(id)?'Sin conexión':talking?'Hablando':live.has(id)?'Micro abierto':'Micro apagado'
   if(r.name.textContent===name&&r.state.textContent===status)continue
   r.name.textContent=name
   r.state.textContent=status
   r.item.classList.toggle('speaking',talking)
   r.item.classList.toggle('listening',!silent&&live.has(id))
   r.button.textContent=silent?'Escuchar':'Silenciar'
   r.button.setAttribute('aria-label',r.button.textContent+' a '+name)
  }
 }
 function tick(){
  if(!inside)return
  mix.tick(players(),muted,dock.hidden?0:level)
  const speaking=p.barSpeakers.has(p.id)
  toggle.classList.toggle('speaking',speaking)
  if(panel.open){
   self.classList.toggle('speaking',speaking)
   updateGuests()
  }
  const pad=label('prev')
  const hint=list.querySelector('kbd')
  dock.classList.toggle('finger',touch&&!pad)
  dock.classList.toggle('padVoice',!!pad)
  if(hint.textContent!==(pad||'B'))hint.textContent=pad||'B'
 }
 function open(){
  if(!inside||dock.hidden||panel.open)return false
  if(mode==='play')enter()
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
 slider.oninput=()=>{
  level=slider.valueAsNumber/100
  panel.querySelector('output').textContent=slider.value+' %'
  tick()
 }
 list.onclick=open
 toggle.onclick=self.onclick=mic.toggle
 function key(e){
  if(!inside||dock.hidden||e.altKey||e.ctrlKey||e.metaKey||!['KeyJ','KeyB'].includes(e.code))return false
  e.preventDefault()
  if(!e.repeat){
   if(e.code==='KeyB')panel.open?close():open()
   else if(supported)mic.toggle()
  }
  return true
 }
 // Los diálogos nativos vuelven inerte todo lo que hay detrás. Los dos
 // controles viajan con el jugador a la carta y al tapete.
 function setMode(next){
  mode=next
  if(!inside)return
  const dining=mode==='store'&&p.barSeat!=null
  const host=dining?document.querySelector('#barCarta header'):mode==='boardgame'?document.getElementById('barGames'):hud
  if(dock.parentElement!==host)host.insertBefore(dock,dining?host.lastElementChild:null)
  dock.hidden=host===hud&&mode!=='play'&&mode!=='voice'
  if(dock.hidden){
   close()
   if(mic.on||mic.pending)mic.stop()
  }
  tick()
 }
 function leave(returnToGame=true){
  if(!inside)return
  inside=false
  clearInterval(timer)
  dock.hidden=true
  if(returnToGame)close()
  else panel.close()
  peers.clear()
  mic.stop()
  mix.clear()
  rows.clear()
  live.clear()
  failed.clear()
  guests.replaceChildren()
 }
 socket.on('barVoice',data=>{
  if(!data.inside||document.hidden)return leave()
  if(!inside){
   inside=true
   micStatus()
   timer=setInterval(tick,85)
  }
  for(const [id,r] of rows)if(!data.peers.includes(id)){
   r.item.remove()
   rows.delete(id)
   failed.delete(id)
  }
  for(const id of data.peers)if(!rows.has(id)){
   const r=row(id)
   rows.set(id,r)
   guests.append(r.item)
  }
  if(supported)peers.sync(p.id,data.peers,data.iceServers)
  setMode(mode)
 })
 socket.on('barSignal',packet=>{if(inside&&supported)peers.receive(packet)})
 socket.on('disconnect',()=>leave(false))
 addEventListener('pagehide',()=>leave(false))
 return {open,key,setMode,leave,get pending(){return mic.pending}}
}

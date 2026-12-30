import {setupGraphics} from '../graphics.js'
import {setupSound} from '../soundSettings.js'
import {bindGamepad} from '../gamepad.js'
import {touchDevice} from '../touchDevice.js'
import {openRoster} from './roster.js'
import {FRAME_VERSION} from '../shared/stateFrames.js'
import {io} from 'socket.io-client'
import {createDuelUI} from './duel.js'
import {waitForRace} from './raceQueue.js'
import {receivePersonalInvites} from './personalInvite.js'
import {raceLaps} from '../shared/kartGrid.js'
import {portrait} from './portrait.js'
import {outfits} from './avatarCatalog.js'
import {openWardrobe} from './wardrobe.js'
import {openHistory} from './history.js'
import {openWallet} from './wallet.js'
import {openCaptures} from '../captureHistory.js'
import {openMissions} from '../missionHistory.js'
import {missionNotice,updateNotice} from '../missionNotice.js'
import {openProgress,showLevel} from './progress.js'
import {openShop} from './shop.js'
import {coinIcon} from './coinIcon.js'
import {choosePlotReturn} from './plotReturn.js'
import {watchRestartNotice} from '../restartNotice.js'
watchRestartNotice()
const el=id=>document.getElementById(id)
let current=null,register=false,pending=false,savedTimer
setupGraphics(el('homeGraphics'))
setupSound(el('homeSound'))
const homePad=bindGamepad({
 button:el('homeGamepad'),
 context:()=>el('home').hidden||pending?'blocked':'home'
})
el('guideGamepad').onclick=()=>el('homeGamepad').click()
let waitingCount=0,duelUntil=0
function showDuelEntry(){
 el('duelWaiting').textContent=performance.now()<duelUntil?'Reanudar partida en curso':
  '10 min · '+(waitingCount?waitingCount+' en cola':'Entrar en cola')
}
const displayError=text=>{el('loginError').textContent=text;el('loginError').hidden=!text}
function select(isNew){
 register=isNew
 for(const [id,b] of [['signIn',!isNew],['signUp',isNew]]){
  el(id).classList.toggle('selected',b);el(id).setAttribute('aria-pressed',String(b))
 }
 el('password').autocomplete=isNew?'new-password':'current-password'
 el('password').placeholder=isNew?'Mínimo 8 caracteres':'Tu contraseña'
 el('setupAvatar').querySelector('span').textContent=isNew?'Crear cuenta y personalizar avatar':'Avatar y armas'
 el('setupAvatar').title=isNew?'Crear cuenta y personalizar avatar':'Entrar y personalizar avatar'
 el('loginHistory').hidden=isNew
 el('username').placeholder=isNew?'Elige tu nombre':'Tu nombre'
 displayError('')
}
function profile(data){
 clearTimeout(savedTimer)
 if(current?.id!==data?.id){
  duelUntil=0
  showDuelEntry()
 }
 current=data
 el('homePlayers').disabled=!data
 el('homePlayers').title=data?'Ver jugadores en línea y sus modos de juego':'Inicia sesión para ver los jugadores'
 el('authwrap').hidden=!!data
 el('identity').hidden=!data
 el('accountTools').hidden=!!data
 el('authform').noValidate=!!data
 if(data){
  el('password').value=''
  el('nickname').textContent=data.name
  showLevel(el('progressBtn'),data)
  showBalance(data.coins||0)
  portrait(el('editAvatar').querySelector('.portrait'),data)
  el('currentOutfit').title=el('currentOutfit').textContent=data.avatar?outfits[data.avatar.outfit]:'Aspecto inicial'
  el('kills').textContent=data.kills
  el('deaths').textContent=data.deaths
  el('kd').textContent=(data.kills/Math.max(1,data.deaths)).toLocaleString('es-ES',{maximumFractionDigits:2})
  select(false)
 }
}
function showBalance(coins){
 const button=el('shopBalance')
 button.innerHTML=coinIcon+'<b></b>'
 button.lastChild.textContent=coins.toLocaleString('es-ES',{useGrouping:'always'})
 button.setAttribute('aria-label','Ver extracto · '+coins+(coins===1?' moneda':' monedas'))
}
async function request(path,data,signal){
 const res=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal}:{cache:'no-store',signal})
 if(!res.headers.get('content-type')?.includes('application/json'))throw new Error('Servidor no disponible. Vuelve a intentarlo.')
 const value=await res.json()
 if(!res.ok)throw Object.assign(new Error(value.error||'No se ha podido acceder.'),{status:res.status,code:value.code})
 return value
}
async function status(){
 try{
  const {players,archive,waiting,raceWaiting}=await request('status')
  el('presence').textContent=players+' en línea'
  waitingCount=waiting
  showDuelEntry()
  el('raceWaiting').textContent=raceWaiting?raceLaps+' v. · '+raceWaiting+' en cola':raceLaps+' vueltas · Unirse'
  el('presence').parentElement.classList.add('live')
  el('package').hidden=!archive
 }catch{
  el('presence').textContent='Sin conexión'
  el('presence').parentElement.classList.remove('live')
 }
}
const missionGuide=user=>openMissions(user,user?request:undefined,{online:true})
const inviteToMissions=user=>missionNotice(user,()=>missionGuide(user))
async function refresh(){
 const {user}=await request('me')
 profile(user)
 if(!user)return inviteToMissions(null)
 // Es solo el aviso de portada. La reserva se consulta de nuevo al pulsar.
 request('playing').then(({remaining})=>{
  if(current?.id!==user.id||!remaining)return
  duelUntil=performance.now()+remaining
  showDuelEntry()
 }).catch(()=>{})
 // No gastar el tiempo de una reserva mientras se lee la explicación.
 if(!activity&&!returnToCircuit){
  await inviteToMissions(user)
  await updateNotice(user)
 }
}
el('homePlayers').onclick=()=>{
 if(!current)return
 const view=openRoster(current.id,()=>{clearInterval(timer);view.close()})
 let loading=false
 async function update(){
  if(loading||document.hidden)return
  loading=true
  try{
   const data=await request('players')
   el('presence').textContent=data.players.length+' en línea'
   view.update(data)
  }catch(e){view.error(e.message)}
  finally{loading=false}
 }
 const timer=setInterval(update,5000)
 update()
}
function busy(value){
 pending=value
 for(let id of ['connect','joinDuel','joinCircuit','joinRace','signIn','signUp','logout','editAvatar','setupAvatar','loginHistory','historyBtn','missionsBtn','guestMissions','capturesBtn','shopBtn','shopBalance','progressBtn'])el(id).disabled=value
}
el('progressBtn').onclick=()=>{
 if(current&&!pending)openProgress(current)
}
el('historyBtn').onclick=()=>{
 if(current&&!pending)openHistory(current.name,request)
}
el('capturesBtn').onclick=()=>{
 if(current&&!pending)openCaptures(current,request)
}
el('pauseCaptures').onclick=()=>openCaptures(current,request)
el('shopBalance').onclick=()=>{
 if(!current||pending)return
 const user=current
 openWallet(user,request,{onBalance:coins=>{
  if(user!==current||coins===current.coins)return
  current.coins=coins
  showBalance(coins)
 }})
}
el('missionsBtn').onclick=()=>{
 if(current&&!pending)missionGuide(current)
}
el('guestMissions').onclick=()=>missionGuide(null)
el('shopBtn').onclick=()=>{
 if(current&&!pending)openShop(current,request,profile,wardrobe)
}
el('editAvatar').onclick=()=>wardrobe()
function wardrobe(skinId){
 if(!current||pending)return
 openWardrobe(current,async (avatar,equippedSkins,disabledUpgrades)=>{
  const {user}=await request('avatar',{avatar,equippedSkins,disabledUpgrades})
  profile(user)
  const label=el('currentOutfit')
  label.textContent='Cambios guardados'
  savedTimer=setTimeout(()=>{label.textContent=user.avatar?outfits[user.avatar.outfit]:'Aspecto inicial'},2200)
 },skinId)
}
el('signIn').onclick=()=>select(false)
el('signUp').onclick=()=>select(true)
el('visiblePass').onclick=()=>{
 const visible=el('password').type==='password'
 el('password').type=visible?'text':'password'
 el('visiblePass').classList.toggle('exposed',visible)
 el('visiblePass').setAttribute('aria-label',visible?'Ocultar contraseña':'Mostrar contraseña')
}
el('guidekeys').innerHTML=el('keylist').innerHTML
el('guideBtn').onclick=()=>{el('guide').hidden=false;el('guideClose').focus()}
el('guideClose').onclick=()=>{el('guide').hidden=true;el('guideBtn').focus()}
el('guide').onclick=e=>{if(e.target===el('guide'))el('guideClose').click()}
addEventListener('keydown',e=>{if(e.code==='Escape'&&!el('guide').hidden)el('guideClose').click()})
el('homefull').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{displayError('Usa la opción de pantalla completa de tu navegador.')}
}
el('logout').onclick=async()=>{
 try{await request('logout',{});profile(null);el('authform').reset();select(false)}
 catch(e){displayError(e.message)}
}
function confirmSwitch(active,teams,race){
 const dialog=el('switchGame')
 const here=active.sameSession?'otra pestaña':'otro dispositivo'
 const action=active.mode==='race'?
  'Abandonarás la cola o la carrera que tienes abierta.':
  race?'Dejarás tu partida actual para entrar en la cola de la carrera.':
  active.mode==='queue'?
  (teams?'Conservarás tu puesto en la cola del duelo.':'Saldrás de la cola del duelo para entrar en Todos contra todos.'):
  active.mode==='duel'?
  (teams?'Continuarás el duelo con tu equipo y tu puntuación.':'Abandonarás el duelo en curso para entrar en Todos contra todos.'):
  (teams?'Saldrás de Todos contra todos para entrar en la cola del duelo.':'Continuarás tu partida de Todos contra todos.')
 el('switchDetail').textContent='Tu cuenta está en uso en '+here+'. '+action
 el('switchEffect').textContent=active.sameSession?
  'Si confirmas, se cerrará la partida en la otra pestaña.':
  'Si confirmas, se cerrará tu sesión en el otro dispositivo.'
 dialog.returnValue='cancel'
 return new Promise(resolve=>{
  dialog.addEventListener('close',()=>resolve(dialog.returnValue==='switch'),{once:true})
  dialog.showModal()
 })
}
async function enterRace(active){
 const auth={mode:'race',touchDevice:touchDevice(),frames:FRAME_VERSION}
 if(active)auth.replace=active.ticket
 if(active?.activity)auth.activity=true
 const socket=io({autoConnect:false,reconnection:false,auth})
 receivePersonalInvites(socket,current.id)
 let circuit
 try{
  circuit=await waitForRace(socket)
 }finally{
  if(!circuit){
   socket.disconnect()
   document.body.classList.remove('loading')
   el('home').hidden=false
   busy(false)
   el('joinRace').focus()
   status()
  }
 }
 if(!circuit)return
 homePad.dispose()
 try{await circuit({socket})}
 catch(error){
  console.error(error)
  socket.disconnect()
  sessionStorage.setItem('robledo-message','No se pudo cargar la carrera. Vuelve a intentarlo.')
  location.reload()
 }
}
async function enterGame(teams,active,duelId){
 const auth={mode:teams?'duel':'public',touchDevice:touchDevice(),frames:FRAME_VERSION}
 if(active)auth.replace=active.ticket
 if(active?.activity)auth.activity=true
 if(teams&&duelId)auth.duelId=duelId
 const socket=io({autoConnect:false,auth})
 if(teams)receivePersonalInvites(socket,current.id)
 socket.once('connect',()=>{delete auth.replace;delete auth.activity})
 const home=()=>location.reload()
 const duel=teams?createDuelUI({
  socket,
  start:()=>{if(socket.connected)socket.emit('duel:start')},
  leave:()=>{socket.off('disconnect',failed);socket.emit('leave');home()},home
 }):null
 const waiting=data=>{
  document.body.classList.remove('loading','login')
  duel.queue(data,data.myId)
 }
 const failed=e=>{
  socket.off('disconnect',failed)
  sessionStorage.setItem('robledo-message',e.message||'Se ha perdido la conexión con la cola.')
  home()
 }
 const ended=reason=>failed(new Error(reason))
 // Reserve the place before downloading the 3D game. The same socket
 // remains authenticated through loading, the match and the final board.
 // En un traslado, dejar la otra partida activa hasta que este dispositivo
 // pueda recibir el estado del juego, incluso si el duelo ya ha empezado.
 if(duel&&(!active||active.activity)&&!duelId){
  auth.queueOnly=true
  socket.on('duel:queue',waiting)
  socket.once('connect_error',failed)
  socket.once('end',ended)
  socket.once('disconnect',failed)
  socket.connect()
 }
 try{
  const {game}=await import('./game.js')
  socket.off('duel:queue',waiting)
  socket.off('connect_error',failed)
  socket.off('end',ended)
  socket.off('disconnect',failed)
  // Desde aquí la partida se ocupa también de la cola y del resultado.
  homePad.dispose()
  const user=current
  await game(socket,duel,user.id,options=>openWallet(user,request,options))
 }catch(e){
  console.error(e)
  socket.off('disconnect',failed)
  socket.disconnect()
  failed(new Error('No se pudo cargar el juego. Vuelve a intentarlo.'))
 }
}
el('authform').onsubmit=async e=>{
 e.preventDefault()
 if(pending)return
 const duel=e.submitter===el('joinDuel'),race=e.submitter===el('joinRace')
 busy(true);displayError('')
 try{
  if(!current){
   const data=await request(register?'register':'login',{name:el('username').value.trim(),password:el('password').value})
   profile(data.user)
   await inviteToMissions(data.user)
   await updateNotice(data.user)
  }
  if(e.submitter===el('setupAvatar')||e.submitter===el('loginHistory')){
   busy(false)
   const button=el(e.submitter===el('setupAvatar')?'editAvatar':'historyBtn')
   button.focus()
   button.click()
   return
  }
  if(race||e.submitter===el('joinCircuit')){
   const kart=await request('kart',{op:'profile'})
   if(!kart.unlocked)throw Error('Completa «A ras de suelo» en Todos contra todos. Ve al taller de El Cubillo desde el final de la Vega o por la N-322 después de Venta Bonanza.')
  }
  if(e.submitter===el('joinCircuit')){
   el('message').textContent='Cerrando las calles para la contrarreloj…'
   el('home').hidden=true
   document.body.classList.add('loading')
   try{
    const {circuit}=await import('./game.js')
    await circuit()
    homePad.dispose()
   }catch(error){
    document.body.classList.remove('loading')
    el('home').hidden=false
    throw error
   }
   return
  }
  const {active,duelId,plotReturn}=await request('playing')
  if(active&&!await confirmSwitch(active,duel,race)){
   busy(false)
   e.submitter?.focus()
   return
  }
  if(!duel&&!race&&plotReturn){
   // El mando navega el diálogo modal mientras la portada sigue bloqueada.
   const receipt=await choosePlotReturn(plotReturn,request)
   if(!receipt){
    busy(false)
    el('connect').focus()
    return
   }
   profile({...current,coins:receipt.coins})
  }
  const resume=duel&&(duelId||active?.duelId)
  el('message').textContent=resume?'Volviendo a tu duelo…':race||duel&&!active?'Entrando en la cola…':'Cargando el pueblo…'
  el('home').hidden=true
  document.body.classList.add('loading')
  if(race)await enterRace(active)
  else await enterGame(duel,active,resume)
 }catch(e){
  if(current&&(e.status===401||e.code==='ACCOUNT_SUSPENDED'))profile(null)
  displayError(e.message==='Failed to fetch'?'No hay conexión con el servidor.':e.message)
  busy(false)
 }
}
// El jugador ya aceptó el cambio desde el pueblo o desde otra cola.
// Recuperar solo ese puesto, sin iniciar otra cola si ha caducado.
async function resumeActivity(value){
 try{
  const {kind,ticket,accountId}=JSON.parse(value)
  if(current.id!==accountId||!ticket||!['duel','race'].includes(kind))return
  busy(true)
  el('message').textContent='Entrando en la cola…'
  el('home').hidden=true
  document.body.classList.add('loading')
  const active={ticket,activity:true}
  if(kind==='duel')await enterGame(true,active)
  else await enterRace(active)
 }catch(e){
  document.body.classList.remove('loading')
  el('home').hidden=false
  busy(false)
  displayError(e.message||'La reserva ya no está disponible.')
 }
}
const activity=sessionStorage.getItem('rr-activity')
const returnToCircuit=sessionStorage.getItem('rr-circuit')
sessionStorage.removeItem('rr-activity')
let reason=sessionStorage.getItem('robledo-message')
sessionStorage.removeItem('robledo-message')
if(!document.fullscreenEnabled)el('homefull').hidden=true
status();setInterval(()=>{if(!el('home').hidden)status()},6000)
busy(true)
refresh().catch(e=>{
 if(e.code==='ACCOUNT_SUSPENDED'){
  reason=e.message
  return
 }
 displayError('No se pudo consultar la sesión.')
 return inviteToMissions(null)
}).finally(()=>{
 busy(false)
 sessionStorage.removeItem('rr-circuit')
 if(reason)displayError(reason)
 else if(current&&activity)resumeActivity(activity)
 else if(current&&returnToCircuit)el('authform').requestSubmit(el('joinCircuit'))
})

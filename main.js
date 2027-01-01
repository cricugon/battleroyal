export {circuit} from './kartRace.js'
import {kartQuest} from './kartQuest.js'
import {createTraffic} from './traffic.js'
import {decodeFrame} from './shared/stateFrames.js'
import {markHit} from './hitMarker.js'
import {ready as texturesReady} from './surfaces.js'
import {actorsReady} from './models.js'
import {clamp,mix,ground} from './world.js'
import {createCarView} from './carView.js'
import {bindLookControls} from './lookControls.js'
import {bindGamepad} from './gamepad.js'
import {touchDevice} from './touchDevice.js'
import {carHud} from './carHud.js'
import {handsBusy as carryingLamb} from './shared/cordero.js'
import {nearCar} from './shared/driving.js'
import {canResetWoodTruck,truckFor} from './shared/woodTruck.js'
import {copilotEye,copilotYaw,copilotPitch} from './shared/montero.js'
import {createBarVoice} from './online/barVoice.js'
import {aviaryCalls} from './online/aviaryCalls.js'
import {createActivityNotices} from './online/activityNotices.js'
import {receivePersonalInvites} from './online/personalInvite.js'
import {onlineCars,stationClock} from './online/cars.js'
import {hash} from './online/appearance.js'
import {makeAvatar} from './online/avatarModel.js'
import {start} from './preview.js'
import {frameLimiter,startupMessage} from './quality.js'
import {setupGraphics} from './graphics.js'
import {setupSound,syncSoundIcon} from './soundSettings.js'
import {attachHUD,by} from './hud.js'
import {audio,quiet,mute,bang,bump,distant,mag,foot,ambience,carAudio,carExplosion,stopCarAudio,swingSound,chopSound,sawSound,knockSound} from './sound.js'
import {createBag} from './online/bag.js'
import {createSales} from './online/sales.js'
import {createStatus,workNotice} from './online/status.js'
import {createStreaks} from './online/streaks.js'
import {report,showKiller} from './online/feed.js'
import {openRoster} from './online/roster.js'
import {createEntities} from './online/entities.js'
import {KillReplay,ReplayTransition,followFall} from './online/replay.js'
import {integrate} from './shared/motion.js'
import {posture,stanceLevel,eyeHeight,lowered} from './shared/stance.js'
import {stanceControls} from './stanceControls.js'
import {advanceVault,vaultPose} from './shared/vault.js'
import {landingHint} from './shared/ledges.js'
import {moveStep} from './shared/physics.js'
import {inBounds} from './shared/perimeter.js'
import {ITEMS,REACH,distance,EYE_HEIGHT,pickupPlan,bestArmor} from './shared/catalog.js'
import {decodeAvatar} from './shared/avatar.js'
import {createMissionView} from './missionView.js'
import {createHousingView} from './housingView.js'
import {createWineView} from './wineView.js'
import {updateSuperM} from './superM.js'
import {safeZone,blockedInSafeZone} from './shared/shops.js'
import {blessingMessage} from './shared/blessing.js'
import {createBlessingHud} from './blessingHud.js'
import {updateEstanco} from './estancoInterior.js'
import {updateTownHall} from './townHallInterior.js'
import {gunSpec} from './shared/store.js'
import {createStoreView} from './storeView.js'
import {createHuntView} from './huntView.js'
import {createWoodView} from './woodView.js'
import {createBuilderView} from './builderView.js'
import {createAxeView} from './poplarView.js'
import {CHOP_MS,SAW_MS,woodTrees,treeLimit,visiblePoplars} from './shared/poplar.js'
import {HUNT_DEER} from './shared/huntTutorial.js'
import {HUNT_BOAR,huntingTrip} from './shared/poaching.js'
import {createHenChores} from './henChores.js'
import {createVegaView} from './vegaView.js'
import {syncBolea,soldBolea} from './boleaEstate.js'
import {createHomes} from './boleaHomes.js'
import {roadChoice} from './roadChoice.js'
import {beach} from './shared/arquillo.js'
import {atGate as atRiver} from './shared/crayfish.js'
import {atQuarryGate,quarry} from './shared/quarry.js'
import {quarryEffects} from './quarryModel.js'
import {pickaxeSound} from './sound.js'
import {fishingPose,drivingLesson,atGate} from './shared/fishing.js'
import {createFishSpace} from './fishSpace.js'
import {inCubillo} from './shared/cubillo.js'
import {inVega} from './shared/vega.js'
import {inNava} from './shared/nava.js'
import {paintFarmWork} from './navaGuide.js'
import {atTurn,navaReturn} from './shared/vegaTravel.js'
import {createBarGames} from './barGames.js'
import {insideBar} from './shared/barNuevo.js'
import {boardSeats,boardStandPoint} from './shared/boardTable.js'
import {createBarDining} from './barDining.js'
import {seats,standPoint} from './shared/barMenu.js'

const touch=touchDevice(),canvas=by('game')
const ease=(a,b,k,dt)=>mix(a,b,1-Math.exp(-dt*k))
const frame=()=>new Promise(resolve=>document.hidden?setTimeout(resolve,50):requestAnimationFrame(resolve))
const handsBusy=m=>carryingLamb(m)||huntingTrip(m)&&m.phase==='wait'

export async function game(socket,duel,accountId,openWallet){
 let core,p,traffic,entities,ui,status,bag,axePose,stoneEffects,loaded=false,finished=false
 const keys=new Set(),pauseTitle=by('pausetitle').textContent
 const blessing=createBlessingHud()
 let cotoShown=0,cotoAckAt=0
 function showCoto({amount,total}){
  if(cotoShown!==total){
   cotoShown=total
   const notice=document.createElement('span')
   notice.className='cotoNotice'
   notice.setAttribute('role','status')
   notice.textContent='Coto de caza · Has cobrado '+amount+(amount===1?' moneda':' monedas')
   by('netstats').append(notice)
   setTimeout(()=>notice.remove(),8000)
   cotoAckAt=0
  }
  if(Date.now()>=cotoAckAt){
   socket.emit('seenCoto',total)
   cotoAckAt=Date.now()+3000
  }
 }
 const remaining=()=>me?.blessedUntil?Math.max(0,me.blessedUntil-clock.now()):0
 let me,players=[],loot=[],secretCoin=null,near=null,connected=false,leaving=false
 let homesView
 const visibleLoot=()=>secretCoin?[...loot,secretCoin]:loot
 let roster,scores,wallet,streaks,crowd,support,playback,sales,atSalesBoard=false
 let henChores,vehicles,driving,windowCar,rideYaw,audible,job,store,dining,games,voice,vega,hunt,workshop,road
 const fleet=onlineCars(!!duel),clock=stationClock(socket),dash=carHud(toggleCar,send,()=>{
  if(active())dispatch({type:'missionRecover'})
 },()=>{
  if(active())dispatch({type:'resetWoodTruck'})
 })
 const replay=new KillReplay(),cut=new ReplayTransition(by('replayCut'))
 let mode='initial',wasPlaying=false,mapFromPause=false,awaitingClick=false,trigger=false,padTrigger=false,ads=false,jx=0,jy=0
 let aim=0,sprint=0,hit=0,kick=0,walk=0,phase=0,nextStep=0
 let tipTimer,messageTimer,inputTimer,lastTick=0,first=true,lastPanel=0,received=0,lastSent=0
 const choosing=()=>me?.mission?.phase==='choice'||me?.mission?.phase==='space'
 const fishSpace=createFishSpace(details=>{
  dispatch({type:'fishingAct',...details})
  pointer.start(!controls.clicking&&!touch)
 })
 const active=()=>mode==='play'&&connected&&!me?.dead&&!me?.cinematic&&!me?.kartTrial&&!choosing()
 const invitations=duel?null:createActivityNotices(joinActivity,id=>socket.emit('activity:dismiss',id))
 if(!duel)receivePersonalInvites(socket,accountId)
 const showWork=duel?null:workNotice(socket)
 function syncNotices(){
  const visible=active()&&!leaving&&me.boardSeat==null
  invitations?.setVisible(visible)
  showWork?.(visible)
 }
 if(invitations)socket.on('activity:notices',offers=>{
  if(!connected||leaving)return
  syncNotices()
  invitations.sync(offers)
 })
 async function joinActivity({id}){
  if(!active()||leaving||!socket.connected)return false
  try{
   const result=await socket.timeout(6000).emitWithAck('activity:join',id)
   if(result.error){message(result.error);return false}
   // En el bar, el siguiente estado confirma la silla y abre el tapete.
   // Duelo y Carrera ya tienen un puesto reservado en su propia cola.
   if(result.ticket){
    sessionStorage.setItem('rr-activity',JSON.stringify({...result,accountId}))
    leaving=true
    voice?.leave()
    location.reload()
   }
   return true
  }catch{
   message('No se pudo confirmar la entrada en la actividad.')
   return false
  }
 }
 const pressed=(a,b)=>Number(keys.has(a)||keys.has(b))
 function input(){
  const ready=active()&&me.barSeat==null&&me.boardSeat==null
  const move=ready&&!me.copilot&&!p.fishing?.passenger&&!p.fishing?.mateFishing,car=me.vehicle&&!me.copilot
  const armed=ready&&!p.fishing&&!car&&(!me.copilot||!!ITEMS[me.weapon]?.ammo)&&!vega?.working&&!(!!me.hunt||handsBusy(me.mission))&&!me.smoke&&!safeZone(p)&&!remaining()
  // Prediction and the server must see the same analog input, including
  // combinations with a keyboard, mouse or the on-screen joystick.
  const x=controls.value(car?'steerRight':'right')-controls.value(car?'steerLeft':'left')
  const y=controls.value(car?'accelerate':'forward')-controls.value(car?'reverse':'back')
  return {right:move?clamp(jx+x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),-1,1):0,
   forward:move?clamp(-jy+y+pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown'),-1,1):0,
   yaw:p.vault?.yaw??p.yaw,pitch:p.pitch,run:move&&!lowered(p)&&(pressed('ShiftLeft','ShiftRight')===1||jy<-.92||controls.down('run')),
   aim:armed&&(ads||controls.down('aim'))&&ITEMS[me.weapon]?.type==='weapon',firing:armed&&(trigger||padTrigger),
   ...(car&&{brake:!move||keys.has('Space')||dash.braking||controls.down('brake')})}
 }
 function send(reliable=false){
  if(!me||!connected||!socket.connected||me.dead)return
  const channel=reliable===true?socket:socket.volatile
  channel.emit('input',input());lastSent=performance.now()
 }
 function dispatch(action){
  if(blockedInSafeZone(p,action.type))return
  if(connected&&socket.connected&&!me.dead&&!me.crossing)socket.emit('action',action)
 }
 function toggleCar(){
  if(!active()||me.crossing||p.lakeTrip||p.fishing||(!!me.hunt||handsBusy(me.mission)))return
  if(me.vehicle)return dispatch({type:'exit'})
  if(remaining())return message(blessingMessage(remaining()))
  const c=nearCar(fleet.cars,p)
  if(c)dispatch({type:'enter',id:c.id})
  else if(fleet.cars.some(q=>q.mini&&q.owner!=null&&q.owner!==p.id&&!q.destroyed&&distance(p,q)<3.7))
   message('Mini reservada hasta que suba quien hace la misión')
  else message('Acércate a un coche aparcado')
 }
 function moveAction(type){
  if(!active()||me.crossing||!socket.connected)return
  // The server needs the current view direction to check space for
  // the legs when lying down and to choose a landing when jumping.
  send(true)
  dispatch({type})
 }
 const jump=()=>moveAction('jump')
 const stance=stanceControls(moveAction,()=>active()&&!me.vehicle&&!me.crossing)
 function clear(){
  if(p?.swing?.pickaxe)dispatch({type:'quarryStop'})
  const wasFiring=trigger||padTrigger
  stance.cancel()
  keys.clear();trigger=padTrigger=ads=false;pointer.reset();controls.reset();jx=jy=0
  dash.release()
  by('joystick').firstElementChild.style.transform=''
  // Al abrir un menú, soltar los mandos y frenar aunque no se envíen
  // más entradas periódicas hasta volver a jugar.
  send(wasFiring||!active())
 }
 function tip(s=''){
  clearTimeout(tipTimer);by('tip').textContent=s;by('tip').style.opacity=s?1:0
  tipTimer=setTimeout(()=>by('tip').style.opacity=0,4100)
 }
 function message(s,duration=1750){
  games?.announce(s)
  clearTimeout(messageTimer);by('status').textContent=s;by('status').style.opacity=1
  messageTimer=setTimeout(()=>by('status').style.opacity=0,duration)
 }
 function show(id){
  if(id!=='play')fishSpace.close()
  if(id==='mapmenu'&&vega&&(inVega(p.x,p.z)||inCubillo(p.x,p.z))&&!me?.dead)return vega.showMap()
  const previous=mode
  if(id==='mapmenu')mapFromPause=previous==='pausemenu'
  if(id!=='play'&&id!=='initial'){
   cut.reset()
   if(replay.active)stopReplay()
  }
  if(previous==='mapmenu'&&id!=='mapmenu')streaks?.cancel()
  if(scores){scores.close();scores=null}
  if(wallet){wallet.close();wallet=null}
  if(previous==='sales'&&id!=='sales')sales.hide()
  if(id==='play'&&mode!=='play')lastTick=performance.now()
  mode=id
  syncNotices()
  voice?.setMode(id)
  const playing=id==='play'
  clearInterval(inputTimer)
  if(playing)inputTimer=setInterval(()=>{
   if(active()&&!document.hidden&&performance.now()-lastSent>38)send()
  },25)
  document.body.classList.toggle('playing',playing)
  by('hud').hidden=!playing&&id!=='initial'
  by('enter').hidden=id!=='initial'
  by('bag').hidden=id!=='bag'
  by('lost').hidden=id!=='lost'
  by('modal').hidden=!['pausemenu','mapmenu','about'].includes(id)
  for(const key of ['pausemenu','mapmenu','about'])by(key).hidden=key!==id
  if(id==='pausemenu'){
   by('pausetitle').textContent=pauseTitle
   by('quickRobledo').hidden=!!duel||!navaReturn(me)
   by('quickCircuit').textContent=me?.kartDone?'Ir al circuito':'Circuito · Cómo conseguir el kart'
  }
  if(!playing){
   clear();tip()
   if(id!=='boardgame'&&id!=='voice'&&!(id==='store'&&me?.barSeat!=null))quiet(connected&&!document.hidden)
   if(document.pointerLockElement)document.exitPointerLock()
  }
  if(id==='mapmenu')ui.showMap()
  if(id==='scores'){
   scores=openRoster(me.id,()=>previous==='pausemenu'?show('pausemenu'):dismiss())
   if(roster)scores.update(roster)
  }
  if(id==='wallet'){
   wallet=openWallet({carried:duel?me.coins:null,dismiss:event=>{
    if(previous==='pausemenu'||document.hidden){
     show('pausemenu')
     by('pauseWallet').focus({preventScroll:true})
    }else if(previous==='initial')show('initial')
    else play(event)
   }})
  }
  if(id==='bag')bag.paint(me,near)
 }
 function openSales(view,bird){
  if(!sales||!connected||me.dead||me.crossing||me.cinematic||me.vehicle)return
  atSalesBoard=view==='board'||view==='market'
  show('sales')
  sales.open(view,bird)
 }
 function play(event){
  if(!connected||mode==='play')return
  const gamepad=controls.clicking||event?.pointerType==='gamepad'
  clear();show('play');audio(clock.now)
  // A socket event can start the match, but only a local gesture can
  // capture the mouse. The first click must not also fire the weapon.
  const mouse=!gamepad&&(event?.pointerType?event.pointerType==='mouse':!touch)
  awaitingClick=event===true&&mouse
  if(awaitingClick)tip('Clic para activar el ratón · WASD para moverte')
  else if(gamepad&&!wasPlaying)tip('Mando activo · Configura los botones en el menú de partida')
  else if(!wasPlaying)tip(mouse?'WASD  Moverse   ·   I  Inventario   ·   M  Mapa   ·   Esc  Menú':'Desliza para mirar · Pulsa ◎ para disparar')
  wasPlaying=true
  pointer.start(mouse&&!awaitingClick&&!choosing())
 }
 function dismiss(){
  if(mode==='about')show('pausemenu')
  else if(wasPlaying)play()
  else show('initial')
 }
 const zoom=()=>1+aim*((gunSpec(me.weapon,me.storeUpgrades)?.zoom||1)-1)
 function turn(yaw,pitch){
  if(windowCar){
   p.yaw=copilotYaw(windowCar,p.yaw+yaw)
   p.pitch=copilotPitch(p.pitch+pitch)
   return
  }
  p.yaw=(p.yaw+yaw)%(2*Math.PI);p.pitch=clamp(p.pitch+pitch,-1.45,1.45)
 }
 function look(dx,dy,finger){
  if((finger||!touch)&&(Math.abs(dx)>680||Math.abs(dy)>600))return
  const v=Number(by('sens').value)*.000205*(finger?2.36:1)/zoom()
  turn(-dx*v,-dy*v)
 }
 function shoot(gamepad=false){
  if(active()&&vega?.control('fire'))return
  if(!active()||me.crossing||p.fishing||me.vehicle&&(!me.copilot||!ITEMS[me.weapon]?.ammo)||me.smoke||(!!me.hunt||handsBusy(me.mission))||safeZone(p))return
  if(remaining())return message(blessingMessage(remaining()))
  if(ITEMS[me.weapon]?.ammo&&!me.weapons[me.slot].mag){dispatch({type:'reload'});return}
  dispatch({type:'fire',yaw:p.yaw,pitch:p.pitch})
  if(gamepad)padTrigger=true
  else trigger=true
  send()
 }
 function holster(){
  trigger=padTrigger=ads=false
  dispatch({type:'holster'})
  send(true)
 }
 function cycleWeapon(step){
  const slots=me.weapons.flatMap((w,i)=>w&&(!me.copilot||ITEMS[w.id]?.ammo)?[i]:[])
  if(!slots.length)return
  slots.push(-1)
  const current=slots.indexOf(me.holstered?-1:me.slot)
  const slot=slots[(current+slots.length+step)%slots.length]
  if(slot===-1)holster()
  else dispatch({type:'equip',slot})
 }
 const nearButton=by('near')
 const fishingTrip=()=>me.lakeTrip||me.mission?.kind==='river'
 function pickup(){if(near)dispatch({type:'pickup',id:near.id});else message('Acércate a un objeto')}
 const armorButton=by('equipArmor')
 function equipArmor(){
  if(active()&&!me.vehicle)dispatch({type:'armor'})
 }
 function showArmor(){
  const id=bestArmor(me.bag)
  const ready=id&&ITEMS[id].value>me.armor
  const label=ready?'Equipar '+ITEMS[id].name:id?'Ya tienes esa protección o una mejor':'Sin blindaje en la mochila'
  if(armorButton.getAttribute('aria-label')===label)return
  armorButton.setAttribute('aria-label',label)
  armorButton.classList.toggle('ready',!!ready)
  armorButton.classList.toggle('reinforced',ready&&id==='plate')
 }
 function heal(){
  const item=me.bag.bandage&&(me.hp>=70||!me.bag.medkit)?'bandage':'medkit'
  if(me.bag[item])dispatch({type:'use',item})
  else message('No tienes curas')
 }
 function full(){
  try{
   if(document.fullscreenElement)document.exitFullscreen()
   else document.documentElement.requestFullscreen().catch(()=>message('Pantalla completa no disponible'))
  }catch{message('Pantalla completa no disponible')}
 }
 function volume(){
  const off=mute()
  syncSoundIcon()
  message(off?'Sonido desactivado':'Sonido activado')
 }
 function back(quit=false){
  if(leaving)return
  leaving=true
  voice?.leave()
  if(!socket.connected)return location.reload()
  socket.once('disconnect',()=>location.reload())
  socket.emit(quit?'leave':'switchMode')
  setTimeout(()=>location.reload(),600)
 }
 function toCircuit(){
  if(!me?.kartDone){
   by('quickCircuit').textContent='Ve al taller de El Cubillo por la N-322 o desde la Vega'
   return
  }
  sessionStorage.setItem('rr-circuit','1')
  back()
 }
 by('quickCircuit').hidden=!!duel
 by('quickCircuit').onclick=toCircuit
 by('quickRobledo').onclick=event=>{
  if(mode!=='pausemenu'||duel||!navaReturn(me))return
  play(event)
  vega.travel('town')
 }
 by('begin').onclick=by('resume').onclick=play
 by('mapbtn').onclick=by('atlas').onclick=()=>show('mapmenu')
 by('mykills').onclick=by('board').onclick=by('rank').onclick=()=>show('scores')
 by('pauseWallet').onclick=()=>show('wallet')
 by('info').onclick=()=>show('about')
 by('pause').onclick=()=>show('pausemenu')
 by('leave').onclick=()=>back(true)
 by('switchMode').hidden=!!duel
 by('switchMode').onclick=by('return').onclick=()=>back()
 by('replaySkip').onclick=()=>stopReplay()
 by('audio').onclick=volume;by('fullscreen').onclick=full
 by('bagBtn').onclick=()=>show('bag');nearButton.onclick=pickup
 armorButton.onclick=equipArmor
 for(const e of document.querySelectorAll('#modal .close'))e.onclick=dismiss
 by('modal').onclick=e=>{if(e.target===by('modal'))dismiss()}
 if(touch)by('call').textContent='Toca para jugar'
 document.addEventListener('contextmenu',e=>e.preventDefault())
 function leaveView(){
  if(voice?.pending&&!document.hidden)return
  if(document.hidden){
   voice?.suspend(false)
   quiet()
  }
  if(mode==='voice')return show('pausemenu')
  if(mode==='boardgame'){games.finish(false);show('pausemenu');return}
  if(mode==='store'){road?.close(false);vega?.finish(false);dining?.finish(false);store.finish(null,false);show('pausemenu');return}
  if(mode==='play')show('pausemenu')
  else if(mode==='initial'){
   cut.reset()
   if(replay.active)stopReplay()
  }
 }
 addEventListener('blur',leaveView)
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)leaveView()
  if(socket.connected)socket.emit('background',document.hidden)
 })
 socket.on('connect',()=>{if(document.hidden)socket.emit('background',true)})
 document.addEventListener('keydown',e=>{
  if(mode==='wallet')return
  if(mode==='sales'){
   if(['Escape','KeyI','KeyP'].includes(e.code)&&!e.repeat)sales.back()
   return
  }
  if(mode==='pausemenu'&&['Enter','Space'].includes(e.code)&&e.target.closest?.('#pausemenu button,#pausemenu a'))return
  if(connected&&voice?.key(e))return
  if(!connected||mode==='store'||mode==='boardgame'||e.altKey||e.ctrlKey||e.metaKey||by('vegaBook')?.open)return
  const k=e.code
  if(mode==='scores'){
   if(k==='Tab'||k==='KeyP'){
    e.preventDefault()
    if(!e.repeat)scores.dismiss()
   }
   return
  }
  if(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault()
  if(e.repeat)return
  if(k==='KeyY'&&invitations&&active()){
   if(e.shiftKey)invitations.next()
   else invitations.press()
   return
  }
  if(k==='Space'&&replay.active){stopReplay();return}
  if(k==='Escape'||k==='KeyP'){
   if(mode==='play'||mode==='initial')show('pausemenu')
   else if(!pointer.locked)dismiss()
   return
  }
  if(me.dead)return
  if(mode==='play'&&choosing())return job.choiceKey(e)
  if(mode==='play'&&me.cinematic){
   if(k==='Space'&&!workshop?.skip())job.skip()
   return
  }
  if(k==='KeyL'&&['play','initial','pausemenu'].includes(mode))return show('wallet')
  if(!me.vehicle&&streaks&&(mode==='play'||mode==='mapmenu')){
   if(k==='KeyU')return streaks.activate()
   if(k==='KeyB')return streaks.aim()
  }
  if(mode==='bag'&&k==='KeyT')return bag.workbench()
  const panel={KeyM:'mapmenu',KeyI:me.vehicle?null:'bag',Tab:'scores'}[k]
  if(panel){if(mode===panel)dismiss();else show(panel);return}
  if(k==='KeyV'){volume();return}
  if(k==='KeyF'){full();return}
  if(mode==='initial'&&['KeyW','KeyS','KeyA','KeyD','Enter','KeyE','Space'].includes(k)||mode==='pausemenu'&&k==='Enter')play()
  if(!active())return
  if(k==='KeyK')return dash.resetTruck()
  if(hunt?.control(k)||vega?.control(k))return
  if(k==='KeyN'&&job?.freeBird())return
  if(k==='KeyT'&&games?.toggle())return
  if(k==='KeyZ'&&near&&(fishingTrip()||job?.birdPrompt))return pickup()
  if(k==='KeyE'&&(workshop?.act()||vega?.act()||job?.act()||games?.act()||dining?.act()||store.act()))return
  if(me.boardSeat!=null){
   if(k==='KeyR')games.stand()
   if(k==='KeyQ')games.drink()
   return
  }
  if(me.barSeat!=null){if(k==='KeyR')dining.stand();return}
  if(k==='KeyC')return toggleCar()
  if(me.copilot&&!/^(Key[RH]|Digit[1-3])$/.test(k))return
  if(k==='KeyR'&&me.vehicle&&!me.copilot)return dash.recover()
  keys.add(k)
  if(me.vehicle&&!me.copilot)return send()
  if(k==='KeyX')return stance.press('keyboard')
  if(k==='KeyG')return equipArmor()
  if(k==='KeyE')pickup()
  if(k==='KeyQ')heal()
  if(k==='KeyH')return holster()
  if(k==='KeyR')dispatch({type:'reload'})
  if(k==='Space')return jump()
  if(/^Digit[1-3]$/.test(k))dispatch({type:'equip',slot:Number(k.at(-1))-1})
  send()
 })
 document.addEventListener('wheel',e=>{
  if(active()&&!e.ctrlKey&&e.deltaY)vega?.control(e.deltaY>0?'next':'prev')
 })
 document.addEventListener('keyup',e=>{
  if(e.code==='KeyX')stance.release('keyboard')
  if(keys.delete(e.code))send()
 })
 const controls=bindGamepad({
  context(){
   if(!loaded||!connected||!me||leaving||finished)return 'blocked'
   if(replay.active)return 'replay'
   if(me.dead)return 'blocked'
   if(mode==='play'&&me.karting)return 'kart'
   if(mode==='play')return choosing()?'housing':me.cinematic?'cinematic':me.vehicle&&!me.copilot?'car':'foot'
   if(mode==='initial')return 'initial'
   return mode==='pausemenu'?'pause':'menu'
  },
  press(action){
   if(mode==='play'&&me?.karting){
    if(action==='recover')workshop.action('reset')
    if(action==='car')workshop.action('center')
    if(action==='pause')show('pausemenu')
    return
   }
   if(action==='skip'&&replay.active)return stopReplay()
   if(action==='accept'&&mode==='initial')return play({pointerType:'gamepad'})
   if(action==='pause'||action==='cancel'){
    if(mode==='sales')return sales.back()
    if(mode==='play'||mode==='initial')return show('pausemenu')
    if(mode==='scores'){
     if(action==='cancel'&&by('profileBack').offsetWidth)return by('profileBack').click()
     return scores.dismiss()
    }
    if(action==='cancel'&&streaks?.targeting)return streaks.cancel()
    if(action==='cancel'&&mode==='mapmenu'&&mapFromPause)return show('pausemenu')
    return dismiss()
   }
   if(mode==='play'&&me.cinematic){
    if(action==='skip'&&!workshop?.skip())job.skip()
    return
   }
   const panel={map:'mapmenu',inventory:me.vehicle?null:'bag',scores:'scores'}[action]
   if(panel){
    if(mode!==panel)return show(panel)
    if(mode==='scores')return scores.dismiss()
    return dismiss()
   }
   if(!active())return
   if(awaitingClick)tip()
   if(action==='sound')return volume()
   if(action==='fullscreen')return full()
   if(action==='resetWoodTruck')return dash.resetTruck()
   if(action==='next'&&controls.down('aim')&&dash.resetTruck())return
   if(hunt?.control(action)||vega?.control(action))return
  if(action==='holster'&&job?.freeBird())return
   if(action==='prev'&&insideBar(p)&&voice?.open())return
   if(action==='holster'&&games?.toggle())return
   if(action==='pickup'&&workshop?.act())return
   if((me.vehicle?action==='recover':action==='pickup')&&vega?.act())return
   if(action==='pickup'&&near&&(fishingTrip()||job?.birdPrompt))return pickup()
   if((action==='car'||action==='pickup')&&(job?.act()||games?.act()||dining?.act()||store.act()))return
   if(me.boardSeat!=null){
    if(action==='reload')games.stand()
    if(action==='heal')games.drink()
    return
   }
   if(me.barSeat!=null){if(action==='reload')dining.stand();return}
   if(action==='car')return toggleCar()
   if(action==='recover')return dash.recover()
   if(me.copilot&&!['fire','aim','holster','reload','next','prev','slot1','slot2','slot3'].includes(action))return
   if(me.vehicle&&!me.copilot||me.crossing)return send()
   switch(action){
    case 'crouch':return stance.press('gamepad')
    case 'armor':return equipArmor()
    case 'jump':return jump()
    case 'fire':return shoot(true)
    case 'pickup':return pickup()
    case 'heal':return heal()
    case 'holster':return holster()
    case 'reload':return dispatch({type:'reload'})
    case 'next':case 'prev':return cycleWeapon(action==='next'?1:-1)
    case 'slot1':case 'slot2':case 'slot3':return dispatch({type:'equip',slot:Number(action.at(-1))-1})
    case 'uav':return streaks?.activate()
    case 'airstrike':return streaks?.aim()
    default:send()
   }
  },
  release(action,cancelled){
   if(action==='crouch')return stance.release('gamepad',cancelled)
   if(action==='fire'&&padTrigger){padTrigger=false;send(true)}
   else if(active()&&(action==='aim'||action==='run'||action==='brake'))send()
  },
  disconnect(){
   if(!active())return
   show('pausemenu')
   by('pausetitle').textContent='Mando desconectado'
  }
 })
 const pointer=bindLookControls(canvas,{
  touch,playing:()=>mode==='play',enabled:()=>active()&&(!me.vehicle||me.copilot)&&!me.crossing,
  look,message,resume:play,pause:()=>{
   if(voice?.pending){awaitingClick=true;return}
   if(!choosing())show('pausemenu')
  },
  enter(e){
   if(replay.active){
    if(pointer.locked&&e.button===0)stopReplay()
    return true
   }
   if(mode==='initial'){play(e);return true}
   if(mode==='play'&&me?.cinematic){
    if(pointer.locked&&e.button===0&&!workshop?.skip())job.skip()
    return true
   }
   if(awaitingClick&&active()&&e.pointerType==='mouse'){
    awaitingClick=false;tip();pointer.capture()
    return true
   }
  },
  button(which,down){
   if(which===2){ads=down;send()}
   else if(down)shoot()
   else if(trigger){trigger=false;send(true)}
  }
 })
 const pad=by('joystick')
 function stick(e){
  if(!pad.hasPointerCapture(e.pointerId))return
  const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
  const scale=1/Math.max(31,Math.hypot(x,y))
  jx=x*scale;jy=y*scale
  pad.firstElementChild.style.transform='translate('+jx*32+'px,'+jy*32+'px)'
 }
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);stick(e)};pad.onpointermove=stick
 pad.onlostpointercapture=()=>{jx=jy=0;pad.firstElementChild.style.transform='';send()}
 by('trigger').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);shoot()}
 by('trigger').onlostpointercapture=()=>{trigger=false;send(true)}
 by('zoom').onclick=()=>{ads=!ads;send()}
 by('reload').onclick=()=>dispatch({type:'reload'})
 by('jump').onclick=jump
 by('swap').onclick=()=>cycleWeapon(1)
 function closest(){
  if(me.vehicle||me.smoke||me.cinematic||safeZone(p)||p.fishing&&p.fishing.phase!=='boat')return null
  const fishing=fishingTrip()
  let best=null,score=Infinity
  for(const l of loot){
   // Coin drops are collected by walking over them. Keep E and the
   // inventory's pickup button available for nearby gear.
   if(l.item==='coin')continue
   const d=distance(l,me)
   if(d>REACH||Math.abs(l.y-me.y+me.jump)>1.3)continue
   const blocked=!pickupPlan(me,l,me.weight).amount
   // Evitar que una pareja de armas intercambiables oculte las capturas.
   const catchFirst=fishing&&(l.item==='fish'||l.item==='crayfish')
   const priority=d+(blocked?8:0)-(catchFirst?4:0)
   if(priority<score){score=priority;best=l}
  }
  return best
 }
 function startReplay(now){
  job?.hide()
  cut.reset()
  if(document.hidden||!replay.begin(me,players,now)){
   replay.reset()
   return
  }
  vehicles.reset()
  playback={kick:0,walk:0,phase:0,aim:0,follow:!matchMedia('(prefers-reduced-motion: reduce)').matches}
  traffic?.reset()
  streaks?.reset()
  core.weapon.setWeapon(null)
  by('replayWeapon').textContent=replay.weapon==='vehicle'?'Atropello':ITEMS[replay.weapon].name
  by('fallen').classList.toggle('vehicleReplay',replay.weapon==='vehicle')
  by('fallen').style.setProperty('--replay-progress',0)
  document.body.classList.add('replaying')
  if(playback.follow)cut.begin()
 }
 function stopReplay(restore=true){
  if(!restore||document.hidden)cut.reset()
  else cut.reveal(!me.dead)
  if(!replay.active){replay.reset();return}
  stopCarAudio()
  replay.reset()
  playback=null
  document.body.classList.remove('replaying')
  by('optic').hidden=true
  entities.endReplay()
  traffic?.reset()
  streaks?.reset()
  core.weapon.setWeapon(null)
  core.weapon.setOutfit((me.avatar??decodeAvatar(me.avatarCode))?.outfit)
  if(restore){
   vehicles.reset()
   fleet.reset(fleet.parked)
   fleet.sync(players,me)
   entities.sync(sameFloor(),visibleLoot(),me.id)
   traffic?.sync(crowd)
   if(support)streaks?.sync({me,support})
  }
 }
 let publicPoplars={}
 function update(data){
  const old=me
  me=data.me;support=data.support
  syncNotices()
  p.team=me.team
  p.housingReserved=!!me.housingReserved
  p.sphinxReady=!!me.sphinxReady
  p.housingBusy=!!me.housingBusy
  p.corderoEligible=!!me.corderoEligible&&!duel
  p.corderoBusy=!!me.corderoBusy
  p.harinaBusy=!!me.harinaBusy
  p.harinaRoute=!duel&&(me.mission?.quarry?'quarry':['crayfish','river'].includes(me.mission?.kind)?'river':me.mission?.kind==='harina')
  p.quarryAccess=!duel
  p.stone=me.stone??0
  if(old?.stone!==me.stone)stoneEffects?.load(p.stone)
  p.pickaxe=!!me.pickaxe
  p.crayfishDone=!!me.crayfishDone
  p.savingCrayfish=!!me.savingCrayfish
  p.crayfishBusy=!!me.crayfishBusy
  p.birdsDone=!!me.birdsDone
  p.wood=me.wood
  p.woodRun=['wood','hens'].includes(me.mission?.kind)?me.mission:null
  p.poplars=visiblePoplars(publicPoplars,p.woodRun)
  const practice=me.chop&&p.woodRun?.practice?.[me.chop.id]
  if(practice&&practice.at===me.chop.at&&old?.chop?.at!==me.chop.at&&active()){
   const tree=woodTrees[me.chop.id]
   if(tree)chopSound(distance(p,tree),practice.hits===treeLimit(tree))
  }
  p.woodDone=!!me.woodDone
  p.builderDone=!!me.builderDone
  p.builderSaving=!!me.builderSaving
  p.hensDone=!!me.hensDone
  p.henStock=me.henStock
  p.axe=!!me.axe
  p.chainsaw=!!me.chainsaw
  p.woodTool=me.woodTool
  p.woodToolPending=!!me.woodToolPending
  p.woodSaving=!!me.woodSaving
  p.woodPending=!!me.woodPending
  p.chop=me.chop
  p.swing=me.swing
  if(p.swing?.pickaxe&&!old?.swing?.pickaxe&&!active())dispatch({type:'quarryStop'})
  p.birdsBusy=!!me.birdsBusy
  p.birdsPending=!!me.birdsPending
  p.birdGear=me.birdGear
  p.birdSellAt=me.birdSellAt
  p.birdSticks=me.birdSticks
  p.traps=me.traps
  p.wineEligible=!!me.wineEligible&&!duel
  p.wineBusy=!!me.wineBusy
  p.barAccess=!!me.barAccess&&!duel
  p.barTrapped=!!me.barTrapped
  p.storeBusy=!!me.storeBusy
  p.marketSeen=!!me.marketSeen
  p.marketTalking=me.mission?.kind==='marketIntro'
  p.wallet=me.wallet
  p.vegaOwned=me.vegaOwned
  p.homePlot=me.homePlot
  p.homeVisit=me.homeVisit
  p.homeWaiting=me.homeWaiting
  p.homeBell=me.homeBell
  if(me.homeBell&&me.homeBell.id!==old?.homeBell?.id||me.homeWaiting&&!old?.homeWaiting){
   knockSound(1)
   setTimeout(()=>knockSound(1),175)
  }
  p.homeFloor=me.homeFloor??0
  p.vegaRented=me.vegaRented
  p.vegaLeased=me.vegaLeased
  p.hasVespino=!!me.hasVespino
  p.vegaVisited=!!me.vegaVisited
  p.navaUnlocked=!!me.navaUnlocked
  p.navaOwned=me.navaOwned??[]
  p.navaRented=me.navaRented
  p.navaLeased=me.navaLeased
  p.pigPen=me.pigPen??0
  p.pigFarm=me.pigFarm
  p.farmWork=me.farmWork
  p.farmPass=me.farmPass
  if(mode==='pausemenu')by('quickRobledo').hidden=!!duel||!navaReturn(me)
  p.fishingDone=!!me.fishingDone
  p.fishingRod=!!me.fishingRod
  p.bigBag=!!me.bigBag
  p.bag=me.bag
  p.weight=me.weight
  p.lakeTrip=!!me.lakeTrip
  p.lakePlayers=me.lakeTrip?players:null
  p.lakeFromCubillo=!!me.lakeFromCubillo
  p.fishing=fishingPose(me.mission)?me.mission:null
  p.investorCarId=drivingLesson(me.mission)||me.mission?.kind==='sphinx'?me.mission.carId:null
  p.hunt=me.hunt
  p.huntEligible=!!me.huntEligible&&!duel
  p.huntUnlocked=me.huntUnlocked
  p.poachingUnlocked=me.poachingUnlocked
  p.ambushUnlocked=me.ambushUnlocked
  p.huntPermit=me.huntPermit
  p.huntBusy=me.huntBusy
  p.monteroNotice=me.monteroNotice
  p.huntMission=huntingTrip(me.mission)?me.mission:null
  if(me.mission?.phase==='choice'&&(old?.mission?.phase!=='choice'||me.mission.error)&&document.pointerLockElement)document.exitPointerLock()
  if(mode==='play'){
   if(me.mission?.phase==='space'&&old?.mission?.phase!=='space')clear()
   fishSpace.sync(me,me.dead?null:me.mission)
  }
  p.id=me.id
  p.vehicle=me.vehicle
  p.copilot=!!me.copilot
  // El radar tiene su propia señal de Echato incluso cuando está lejos.
  // Solo integramos su modelo en las físicas y la cámara de cerca.
  players=data.echato?[...data.players,data.echato]:data.players
  if(!duel)sawSound(active()?me:null,players,clock.now())
  dining?.sync(me,players)
  games?.sync(me)
  const newLife=!old||me.life!==old.life
  const restoring=newLife&&replay.active
  if(newLife)stopReplay()
  if(!replay.active&&(!old||old.avatarCode!==me.avatarCode)){
   core.weapon.setOutfit((me.avatar??decodeAvatar(me.avatarCode))?.outfit)
  }
  received=performance.now()
  ui.radar.sync(data,received)
  if(!replay.active)fleet.sync(players,me)
  if(!me.dead)replay.state(players,received,{crowd,support,parked:fleet.parked})
  p.hiddenNames=me.hiddenNames
  p.stance=me.stance??'stand'
  // Avanza con las instantáneas sin retroceder un fotograma al recibir
  // una postura intermedia después de haber alcanzado la final.
  const level=posture(me),target=stanceLevel(p.stance)
  if(newLife||me.dead||me.crossing||old?.vehicle!==me.vehicle||old?.barSeat!==me.barSeat||old?.boardSeat!==me.boardSeat)p.posture=level
  else p.posture=clamp(p.posture,Math.min(level,target),Math.max(level,target))
  stance.show(me.dead?'stand':p.stance)
  showArmor()
  if(me.crossing)stance.cancel()
  const retryShot=p.huntMission?.retries&&p.huntMission.retries!==old?.mission?.retries
  const fieldExit=old?.farmPass&&!me.farmPass||old?.homeChange!==me.homeChange
  if(newLife||fieldExit||old?.kartTrial?.since!==me.kartTrial?.since||!!p.fishing!==fishingPose(old.mission)||old.lakeTrip!==me.lakeTrip||!!old?.copilot!==p.copilot||retryShot||inNava(old.x,old.z)!==inNava(me.x,me.z)||inCubillo(old.x,old.z)!==inCubillo(me.x,me.z)||inVega(old.x,old.z)!==inVega(me.x,me.z)||inVega(me.x,me.z)&&Math.abs(me.z-old.z)>10||old?.vehicle!==me.vehicle||old?.barSeat!==me.barSeat||old?.boardSeat!==me.boardSeat||old?.cinematic!==me.cinematic||old?.recoveredAt!==me.recoveredAt){
   const seat=me.vehicle?fleet.cars.find(c=>c.id===me.vehicle):null
   driving=me.copilot?null:seat
   windowCar=me.copilot?seat:null
   rideYaw=windowCar?.yaw
   dash.paint(driving,false,controls.label,false,me.mission,clock.now(),!!windowCar)
   const {x,y,z,yaw,pitch,vx,vz,vy,jump,tunnel}=me
   Object.assign(p,{x,y,z,yaw,pitch,vx,vz,vy,jump,tunnel,deck:me.deck??null,vault:null})
   // Las últimas muestras del timón todavía pueden llegar al servidor
   // después de atracar. Enfocar la salida al recuperar el control a pie.
   if(me.lakeTrip&&!p.fishing&&old?.mission?.kind==='angling')p.yaw=0
   if(me.lakeTrip&&!old?.lakeTrip)p.yaw=beach.yaw
   // Evitar que el último movimiento a pie deje la cámara mirando atrás.
   if(windowCar&&!old?.copilot){
    p.yaw=copilotYaw(windowCar)+Math.PI/3
    p.pitch=-.055
   }
   // En móvil puede entrar un último giro antes de recibir el nuevo intento.
   // Encuadrar el claro una vez. El jugador elige dónde apuntar.
   if(retryShot&&p.huntMission.phase==='shoot'){
    const boar=p.huntMission.kind==='poaching',a=boar?HUNT_BOAR:HUNT_DEER
    const dx=x-a.x,dz=z-a.z
    p.yaw=Math.atan2(dx,dz)
    p.pitch=Math.atan2(a.y+(boar?.6:1.12)-y-eyeHeight(p),Math.hypot(dx,dz))
   }
   // Puede haber llegado al servidor un último giro de pie antes de
   // confirmar la silla. Encuadrar el plato solo al cambiar de asiento.
   if(old?.barSeat!==me.barSeat||old?.boardSeat!==me.boardSeat){
    const view=boardSeats[me.boardSeat]??seats[me.barSeat]??(old?.boardSeat!=null?(me.board?boardStandPoint():me):standPoint())
    p.yaw=view.yaw
    p.pitch=view.pitch
   }
   aim=kick=walk=sprint=hit=phase=nextStep=0
   if(me.cinematic){
    if(me.mission?.kind!=='crayfish'||me.mission.phase==='intro')stopCarAudio()
    tip()
   }
   clear()
  }
  // Follow the accepted trajectory between snapshots. Walking corrections
  // would otherwise push the camera back against the wall halfway over.
  if(me.crossing){
   if(!old?.crossing||newLife||old.crossing.elapsed>me.crossing.elapsed){
    p.vault={...me.crossing}
    p.pitch=me.pitch;trigger=padTrigger=ads=false
    advanceVault(p,0)
   }else if(p.vault&&Math.abs(p.vault.elapsed-me.crossing.elapsed)>.11){
    p.vault.elapsed=me.crossing.elapsed
   }
  }else if(old?.crossing&&!newLife){
   const {x,y,z,yaw,pitch,vx,vz,vy,jump,tunnel}=me
   Object.assign(p,{x,y,z,yaw,pitch,vx,vz,vy,jump,tunnel,deck:me.deck??null,vault:null})
   if(old.crossing.climb&&!me.dead)tip(landingHint(p.deck))
  }
  if(newLife||me.dead||me.weapon!==old?.weapon||me.vehicle!==old?.vehicle){
   p.recoil=p.melee=null
   ads=false
   kick=0
  }
  if(newLife||!!old?.smoke!==!!me.smoke)document.body.classList.toggle('smoking',!!me.smoke)
  p.weapon=me.weapon
  p.weaponSkin=me.weaponSkin
  if(me.mission?.kind==='pigs'&&me.mission.phase==='offer'&&old?.mission?.phase==='finish'&&mode==='play')vega?.shopAtPig(true)
  if(old?.mission?.kind==='bikeIntro'&&!me.mission&&!me.dead&&mode==='play')vega?.shopAtBike()
  if(old?.mission?.kind==='marketIntro'&&!me.mission&&me.marketSeen&&mode==='play')openSales('market')
  if(old?.mission?.kind==='woodSale'&&old.mission.phase==='offer'&&!me.mission&&!me.dead&&mode==='play')vega?.sellWood()
  if(old&&!old.reload&&me.reload&&active())mag()
  if(me.dead&&!old?.dead){
   road?.close(false)
   workshop?.end()
   vega?.finish(false)
   blessing.paint(0,false)
   stopCarAudio()
   clear();showKiller(by('who'),me)
   by('fallen').classList.toggle('wreck',!!me.wreck)
   if(!['play','initial'].includes(mode))show('initial')
   if(me.by&&!document.hidden)startReplay(received)
  }
  by('fallen').hidden=!me.dead
  if(me.dead)by('delay').textContent='Reapareces en '+Math.ceil(me.respawn/1000)+' s'
  if(!replay.active&&!restoring){
   streaks?.sync(data)
   entities.sync(sameFloor(),null,me.id,me.board?.visit&&me.board.queue.includes(me.boardSeat))
  }
  near=closest();status.paint(me,near)
  if(me.cotoNotice&&active()&&!document.hidden)showCoto(me.cotoNotice)
  if(mode==='bag')bag.paint(me,near)
  if(mode==='mapmenu'&&received-lastPanel>550){ui.showMap();lastPanel=received}
 }
 function sameFloor(){
  if(!me.homeFloor&&!players.some(a=>a.homeFloor))return players
  return players.filter(a=>(a.homeFloor??0)===(me.homeFloor??0))
 }
 function groundLoot(list){
  loot=list;ui.setLoot(list)
  if(!replay.active)entities.sync(null,visibleLoot(),me.id)
  near=closest();status.paint(me,near)
  if(mode==='bag')bag.paint(me,near)
 }
 function lost(reason,fatal=false){
  if(leaving||finished)return
  invitations?.clear()
  road?.close(false)
  workshop?.end()
  if(fatal)voice?.leave()
  else voice?.suspend(false)
  store?.finish(null,false)
  vega?.finish(false)
  dining?.finish(false)
  games?.finish(false)
  if(fatal)for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close()
  stopReplay(false)
  duel?.hide()
  streaks?.reset()
  connected=false;show('lost')
  document.body.classList.remove('loading','login')
  by('fallen').hidden=true
  by('lostTitle').textContent=fatal?'Partida no disponible':'Reconectando…'
  by('lostText').textContent=reason
  if(fatal)socket.disconnect()
 }
 socket.on('disconnect',why=>{
  if(mode!=='lost')lost(why==='io server disconnect'?'Se ha cerrado la conexión.':'Intentando recuperar la conexión con el servidor.',why==='io server disconnect')
 })
 socket.on('end',reason=>lost(reason,true))
 socket.on('connect_error',e=>lost(socket.active?'No se ha podido contactar con el servidor. Se volverá a intentar.':e.message,!socket.active))
 if(duel){
  socket.on('connect',()=>{
   if(loaded&&!socket.auth.duelId)socket.emit('duel:ready')
  })
  socket.on('duel:queue',data=>{
   if(mode!=='queue')show('queue')
   document.body.classList.remove('loading','login')
   duel.queue(data,data.myId)
  })
  socket.on('duel:score',duel.score)
  socket.on('duel:result',data=>{
   if(leaving||finished)return
   finished=true;connected=false
   voice?.leave()
   stopReplay(false)
   streaks?.reset()
   show('results')
   for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close()
   by('fallen').hidden=by('optic').hidden=true
   // El duelo puede terminar mientras el nuevo dispositivo carga el mapa.
   document.body.classList.remove('loading','login')
   duel.finish(data,me?.id??accountId)
   socket.disconnect()
  })
 }
 const frameBases=[]
 socket.on('navaMarket',()=>vega?.navaChanged())
 socket.on('boleaHome',({plot,home})=>{
  p.homes={...p.homes,[plot]:home}
  homesView?.sync(p.homes)
 })
 socket.on('navaField',({plot,field})=>{(p.navaFields??={})[plot]=field})
 socket.on('boleaMarket',({plot,owner,price})=>{
  soldBolea(plot,owner,price)
  vega?.lotsChanged()
 })
 socket.on('welcome',data=>{
  // La conexión anterior puede seguir figurando en la sala cuando el
  // navegador recupera la red. Solo sustituir esa misma plaza.
  socket.auth.replace=data.ticket
  frameBases.length=0
  stopReplay(false)
  core.weather.sync(data.serverTime)
  clock.sync(data.serverTime)
  vehicles.reset()
  hunt?.sync([])
  hunt?.syncBaits([])
  fleet.reset(data.cars)
  publicPoplars=data.poplars??{}
  p.trailRevision=(p.trailRevision??0)+1
  syncBolea(data.boleaOwners,data.boleaListings)
  p.homes=data.homes??{}
  homesView?.sync(p.homes)
  p.cabins=data.cabins??{}
  p.birdFlights=[]
  by('feed').replaceChildren()
  me=null;roster=null;secretCoin=null;connected=true
  crowd=data.crowd
  traffic?.reset();traffic?.sync(crowd)
  if(data.duel){
   socket.auth.duelId=data.duel.id
   by('allyKey').hidden=false
   duel.play(data.me.team)
   duel.score(data.duel)
  }
  show('initial')
  update(data);groundLoot(data.loot)
  render(0,true)
  document.body.classList.remove('loading','login')
  if(data.duel||wasPlaying&&data.me.mission?.kind==='wine'){
   if(document.hidden)show('pausemenu')
   else play(true)
  }
  window.ready=true
  if(first){first=false;requestAnimationFrame(loop)}
 })
 socket.on('state',data=>{if(connected)update(decodeFrame(frameBases,data))})
 socket.on('parked',fleet.park)
 socket.on('wildlife',(rows,now,moving)=>hunt?.sync(rows,now,moving))
 socket.on('huntBaits',points=>hunt?.syncBaits(points))
 socket.on('missionResult',result=>job?.finish(result))
 socket.on('crash',v=>{
  if(active()&&!replay.active)bump(distance(v,p),75)
 })
 socket.on('carExplosion',v=>{
  if(!connected||replay.active||document.hidden)return
  vehicles.explode(v)
  if(active())carExplosion(me.vehicle===v.id?0:distance(v,p))
 })
 socket.on('roster',data=>{
  if(!connected)return
  roster=data
  by('onlineCount').textContent=data.players.length
  scores?.update(data)
 })
 socket.on('loot',list=>{if(connected)groundLoot(list)})
 socket.on('secretCoin',coin=>{
  if(!connected)return
  secretCoin=coin
  if(!replay.active)entities.sync(null,visibleLoot(),me.id)
 })
 socket.on('crowd',v=>{crowd=v;if(!replay.active)traffic?.sync(v)})
 socket.on('notice',message)
 socket.on('feed',v=>{
  if(!connected)return
  replay.feed(v,me.id,performance.now())
  report(by('feed'),v,me.id)
 })
 socket.on('wound',v=>{
  if(!v.damage&&v.absorbed)return message('Chaleco · −'+v.absorbed+' de protección'+(v.by?' · '+v.by:''))
  by('blood').animate([{opacity:1},{opacity:0}],{duration:790})
  if(v.damage<100)message((v.weapon==='vehicle'?'Atropello de ':v.weapon==='dogs'?'Mordisco · Perros de ':'Te ha alcanzado ')+v.by+' · −'+v.damage)
 })
 socket.on('impact',v=>{
  if(!active())return
  bump(v.id===me.id?0:distance(v,p),v.damage)
  if(v.id===me.id)message(v.dead?'Atropello mortal':'Atropello · −'+v.damage)
 })
 socket.on('shot',v=>{
  if(!connected||document.hidden)return
  if(!me.dead)replay.shot(v,performance.now())
  if(replay.active)return
  entities.shot(v)
  if(v.vehicle)vehicles.shot(v)
  if(ITEMS[v.weapon]?.type==='melee'){
   if(active())swingSound(v.weapon,v.hit,v.id===me.id?0:distance(v,p))
   if(v.id===me.id){
    p.melee={weapon:v.weapon,age:0,left:v.left,kill:v.kill}
    if(v.hit)hit=markHit(by('hit'),v.zone)
   }
   return
  }
  if(v.id===me.id){
   p.recoil=v.recoil?{...v.recoil,at:performance.now()}:null
   if(active())bang()
   kick=gunSpec(v.weapon,me.storeUpgrades)?.kick??1
   if(v.hit)hit=markHit(by('hit'),v.zone)
  }else{
   ui.radar.shot(v,performance.now())
   if(active())distant(distance(v,p))
  }
 })
 function predict(dt){
  if(me.kartTrial){
   Object.assign(p,{x:me.x,y:me.y,z:me.z,yaw:me.yaw,pitch:me.pitch})
   return
  }
  if(active()&&!p.fishing&&(!me.vehicle||me.copilot)&&!me.crossing){
   const [yaw,pitch]=controls.look(dt,zoom())
   if(yaw||pitch)turn(yaw,pitch)
  }
  const command=input(),age=Math.max(0,(performance.now()-received)*.001)
  driving=fleet.update(dt,age,me,command,players,traffic?.agents,p.homes)
  if(p.fishing){
   const f=p.fishing
   const smooth=f.phase==='boat'&&Math.hypot(p.x-f.x,p.z-f.z)<3
   const u=smooth?1-Math.exp(-22*dt):1
   p.x+=(f.x-p.x)*u
   p.z+=(f.z-p.z)*u
   p.y=f.y
   p.yaw+=(f.yaw-p.yaw)*u
   return
  }
  if(me.cinematic||choosing()||me.barSeat!=null||me.boardSeat!=null)return
  if(windowCar){
   // Mantener la puntería relativa a la ventanilla al tomar una curva.
   const {x,y,z,yaw}=windowCar
   Object.assign(p,{x,y,z,yaw:copilotYaw(windowCar,p.yaw+yaw-rideYaw)})
   rideYaw=yaw
   aim=ease(aim,command.aim&&!me.reload?1:0,17,dt)
   return
  }
  if(driving){
   const {x,y,z,yaw}=driving
   Object.assign(p,{x,y,z,yaw:yaw-Math.PI})
   return
  }
  if(me.crossing){
   if(p.vault)advanceVault(p,dt)
   aim=ease(aim,0,20,dt);sprint=ease(sprint,0,16,dt);walk=ease(walk,0,16,dt)
   return
  }
  const x=p.x,z=p.z
  if(!me.dead&&age<.34){
   const steps=Math.ceil(dt/.025)
   for(let i=0;i<steps;i++)integrate(p,command,dt/steps,p.tunnel||p.homeFloor?null:fleet.blocked)
  }
  // Corrections follow the same collision rules as walking. A large
  // discrepancy (e.g. after a suspended tab) resets the local prediction.
  const ahead=Math.min(.09,age+.027)
  const dx=me.x+me.vx*ahead-p.x,dz=me.z+me.vz*ahead-p.z
  const error=Math.hypot(dx,dz)
  // Al salir de un forjado, jump cambia de referencia varios metros
  // de golpe. Compara la altura absoluta antes de corregir la caída.
  const elevated=p.deck!=null||me.deck!=null||p.jump>1||me.jump>1
  const wrongLevel=elevated&&Math.abs(p.y-me.y)>1.3+Math.abs(me.vy)*ahead
  if(error>1.3||p.tunnel!==me.tunnel||me.dead||wrongLevel){
   p.x=me.x;p.z=me.z;p.vx=me.vx;p.vz=me.vz;p.tunnel=me.tunnel
   p.y=me.y;p.deck=me.deck??null;p.jump=me.jump;p.vy=me.vy
  }else if(error>.22||(!command.right&&!command.forward&&error>.014)){
   const t=1-Math.exp(-11*dt)
   moveStep(p,dx*t,dz*t,p.tunnel||p.homeFloor?null:fleet.blocked)
  }
  const syncJump=elevated
   ?me.vy>0&&!p.vy&&Math.abs(p.y-me.y)<.8
   :Math.abs(me.jump-p.jump)>.16||(!p.vy&&me.vy)||(!me.vy&&me.jump===0)
  if(syncJump){
   p.jump=me.jump;p.vy=me.vy
  }
  const moving=active()&&dt>0
  sprint=ease(sprint,command.run&&command.forward>0&&!command.aim?1:0,10,dt)
  aim=ease(aim,command.aim&&!me.reload?1:0,17,dt)
  const meters=Math.min(Math.hypot(p.x-x,p.z-z),7*dt)
  walk=ease(walk,moving&&p.jump===0?clamp(meters/dt/3.3):0,9,dt)
  phase+=meters*(2.88-.56*sprint)
  if(moving&&phase>nextStep&&p.jump===0){foot();nextStep=phase+Math.PI}
 }
 function renderReplay(now){
  const {view:shooter,players:actors,dt,extras={},shots,progress,after}=replay.frame(now)
  const r=playback
  if(r.impact&&cut.finish(after,me.respawn-Math.max(0,now-received))){
   stopReplay()
   return false
  }
  const view=r.follow&&r.impact?followFall(shooter,actors.find(a=>a.id===me.id)):shooter
  if(!r.prev||r.prev.avatarCode!==view.avatarCode){
   core.weapon.setOutfit(view.bot?'echato':(view.avatar??decodeAvatar(view.avatarCode))?.outfit)
  }
  const meters=r.prev?Math.min(7*dt,Math.hypot(view.x-r.prev.x,view.z-r.prev.z)):0
  const speed=meters/Math.max(.001,dt)
  r.walk=ease(r.walk,view.jump?0:clamp(speed/3.3),9,dt)
  r.phase+=meters*2.88
  const zoom=view.aim&&view.weapon?1:0
  r.aim=r.prev?ease(r.aim,zoom,17,dt):zoom
  view.zoom=1+r.aim*((ITEMS[view.weapon]?.zoom||1)-1)
  r.prev=view
  if(extras.crowd!==r.crowd){
   r.crowd=extras.crowd
   traffic?.sync(r.crowd)
  }
  if(extras.support!==r.support){
   r.support=extras.support
   streaks?.effects(r.support,view)
  }
  entities.replay(actors,view.id,me.id)
  fleet.sync(actors,null,extras.parked,true)
  if(progress===1&&me.wreck){
   const car=fleet.cars.find(c=>c.id===me.wreck)
   if(car){
    car.destroyed=true
    if(!r.impact){
     vehicles.explode(car)
     if(mode==='play')carExplosion(distance(car,view))
    }
   }
  }
  vehicles.update(fleet.cars,view,dt,view.vehicle,traffic?.agents)
  r.kick=Math.max(0,r.kick-dt*4.86)
  for(const shot of shots){
   entities.shot(shot)
   if(shot.vehicle)vehicles.shot(shot)
   if(ITEMS[shot.weapon]?.type==='melee'){
    if(mode==='play')swingSound(shot.weapon,shot.hit,distance(shot,view))
   }else if(shot.id===view.id){
    r.kick=1
    if(mode==='play')bang()
   }else if(mode==='play')distant(distance(shot,view))
  }
  if(progress===1&&!r.impact){
   r.impact=true
   if(view.vehicle&&!view.copilot&&mode==='play')bump(0,100)
  }
  traffic?.update(dt,view);entities.update(dt,view);streaks?.update(dt,view)
  const scoped=r.aim>.79&&['sniper','marksman'].includes(view.weapon)
  by('optic').hidden=!scoped
  by('fallen').style.setProperty('--replay-progress',progress)
  const pose=view.vault==null?null:{progress:view.vault,grille:view.grille,correos:view.correos,top:view.y+view.ledge,distance:view.gap,
   nx:-Math.sin(view.yaw),nz:-Math.cos(view.yaw)}
  if(view.vehicle){
   const car=fleet.cars.find(c=>c.id===view.vehicle)
   if(view.copilot){
    const eye=progress===1||!car?{...view,y:view.y+eyeHeight(view)}:{...view,...copilotEye(car)}
    core.render(dt,0,0,r.kick,0,r.aim,0,0,scoped,eye)
   }else core.render(dt,0,0,0,0,0,0,0,true,vehicles.camera(core.camera,car,dt))
   if(mode==='play')carAudio(fleet.cars,view,view.vehicle,clock.now())
  }else core.render(dt,r.phase,r.walk,r.kick,0,r.aim,0,eyeHeight(view),scoped,view,pose)
  cut.drawn(true)
  return true
 }
 function render(dt,force=false){
  const now=clock.now()
  const duration=p.swing?.chainsaw?SAW_MS:CHOP_MS
  stoneEffects?.update(now)
  const chopping=!!(p.swing&&!me.dead&&mode==='play'&&!me.cinematic&&!p.vehicle&&now-p.swing.since<duration)
  axePose?.(chopping?clamp((now-p.swing.since)/duration,0,1):null,p)
  p.smoke=me.smoke?{kind:me.smoke.kind,elapsed:Math.max(0,now-me.smoke.started)}:null
  const safe=store.paint(p,active()&&!me.crossing&&!me.smoke,!!me.storeBusy,me.mission)
  const talking=me.storeBusy||store.speaking
  updateSuperM(dt,p,players,!!duel,talking)
  updateEstanco(dt,p,players,!!duel,talking)
  updateTownHall(dt,p,players,!!duel)
  homesView?.update(p)
  const outdoors=active()&&!me.crossing&&!me.smoke
  hunt?.paint(dt,now,me,outdoors&&!vega?.working&&!safe)
  vega?.paint(outdoors&&!me.copilot,me.mission,me,inVega(p.x,p.z)?players.concat(hunt?.animals??[]):[])
  let henShot
  if(me.henChore&&!me.dead&&mode==='play'){
   henChores??=createHenChores(core.scene,()=>makeAvatar(me.avatar??decodeAvatar(me.avatarCode),hash(me.id)))
   const {center,index,since,eggs}=me.henChore
   henShot=henChores.paint(center,index,Math.max(0,now-since),eggs)
  }else henChores?.hide()
  const kartShot=workshop?.paint(dt,me,mode==='play'&&!me.dead,now,outdoors,players)
  const carrying=!!p.fishing||(!!me.hunt||handsBusy(me.mission)),left=remaining()
  p.blessedUntil=left?me.blessedUntil:0
  blessing.paint(left,active())
  if(safe||chopping||p.smoke||carrying||left||vega?.working){trigger=padTrigger=ads=false;aim=0;p.melee=null}
  p.zoom=zoom()
  const jobVehicle=me.mission&&fleet.cars.find(c=>c.id===me.mission.carId)
  p.birdBlocked=!!(p.huntFocus||vega?.working||vega?.prompted||near||safe||me.kartTrial)
  const shot=job?.paint(p,me.mission,jobVehicle,me.missionBusy,mode==='play'&&!me.dead,clock.now(),me.forageBusy,me.fiestaBusy)
  // La acción de pesca o aves conserva E. El botín tiene su propio botón.
  if(near){
   const both=(fishingTrip()||job?.birdPrompt)&&job?.prompted
   const key=controls.label('pickup')||(both?'Z':'E')
   nearButton.classList.toggle('waterLoot',!!both||!!p.fishing)
   if(nearButton.firstElementChild.textContent!==key)nearButton.firstElementChild.textContent=key
  }
  const keeperShot=games?.paint(active()&&!me.crossing&&!me.smoke&&!job?.prompted)
  dining?.paint(active()&&!me.crossing&&!me.smoke&&!job?.prompted)
  // El seguimiento del hidropedal también usa una cámara de escena.
  // Mientras pescas por libre deben seguir visibles los demás y el botín.
  traffic?.update(dt,p);entities.update(dt,p,!!henShot||!!shot&&p.fishing?.kind!=='angling',now);streaks?.update(dt,p)
  vehicles.update(fleet.cars,p,dt,me.vehicle,traffic?.agents,!!shot&&me.mission.phase!=='carryPan',job?.loadingId)
  paintFarmWork(p,driving,now)
  // El dueño puede estar junto al remolque aunque la puerta haya quedado bloqueada.
  const truck=outdoors&&!me.mission&&!me.swing&&!vega?.working&&inVega(me.x,me.z)&&(driving||truckFor(fleet.cars,me.id))
  const available=active()&&!left&&!carrying&&!p.lakeTrip&&!me.vehicle&&!me.crossing&&nearCar(fleet.cars,p)
  dash.paint(driving,available,controls.label,job?.prompted,me.mission,now,!!windowCar&&!me.dead,
   truck&&canResetWoodTruck(me,truck)?truck:null)
  const upgraded=me.storeUpgrades?.includes(me.weapon+'-scope')
  const scoped=aim>.79&&(upgraded||['sniper','marksman'].includes(me.weapon))
  by('optic').classList.toggle('upgraded',!!upgraded)
  by('optic').hidden=!scoped
  by('warn').hidden=!!p.lakeTrip||!!p.fishing?.lake||!duel&&(atGate(p)||atRiver(p)||atQuarryGate(p))||inNava(p.x,p.z)||inVega(p.x,p.z)||inCubillo(p.x,p.z)||(!duel&&(!me.mission||p.huntMission||me.mission.kind==='nava')&&atTurn(p))||inBounds(p.x,p.z,5,!!duel,p.harinaRoute)
  const progress=me.reload&&p.weapon?clamp(1-me.reload/gunSpec(p.weapon,me.storeUpgrades).reload):0
  const hidden=!!left||carrying||!!job?.loadingId||safe||!!p.smoke||scoped||me.dead||!!driving||!!vega?.working||chopping
  const cameraCar=driving||(me.wreck&&fleet.cars.find(c=>c.id===me.wreck&&c.destroyed))
  if(kartShot||henShot||shot||keeperShot)core.render(dt,0,0,0,0,0,0,0,true,kartShot||henShot||shot||keeperShot)
  else if(cameraCar)core.render(dt,0,0,0,0,0,0,0,true,vehicles.camera(core.camera,cameraCar,dt,job?.focus))
  else if(windowCar)core.render(dt,0,0,kick,progress,aim,0,0,hidden||!ITEMS[me.weapon]?.ammo,{...p,...copilotEye(windowCar)})
  else core.render(dt,phase,walk,kick,progress,aim,sprint,p.boardSeat!=null?1.37:p.barSeat!=null?1.26:eyeHeight(p)+p.jump,hidden,p,vaultPose(p))
  games?.portrait(core.renderer)
  if(p.melee&&(p.melee.age+=dt)>1)p.melee=null
  cut.drawn(false)
  ui.paint(performance.now(),me.reload,kick,aim,sprint,hit,hidden,force)
  if(active()){
   ambience(inVega(p.x,p.z)?p:null,aviaryCalls)
   carAudio(fleet.cars.concat(audible),p,me.vehicle,clock.now())
  }else if(mode==='play'&&connected&&!me.dead&&me.cinematic&&me.mission?.kind==='crayfish'){
   // Junto a la orilla seguimos oyendo el Ribera entre planos de la cangrejera.
   carAudio(jobVehicle?[jobVehicle]:[],p,me.vehicle,now)
  }
  hit-=dt;kick=Math.max(0,kick-dt*4.86)
 }
 let steps=0,lastMapFrame=0
 const due=frameLimiter()
 function loop(t){
  requestAnimationFrame(loop)
  if(!connected||document.hidden)return
  if(mode==='mapmenu'){
   // The map stays responsive while the 3D view behind it is throttled.
   if(streaks?.targeting){
    const dx=controls.value('lookRight')-controls.value('lookLeft')
    const dz=controls.value('lookDown')-controls.value('lookUp')
    if(dx||dz)streaks.moveTarget(me,dx,dz,Math.min(.05,(t-lastMapFrame)*.001))
   }
   lastMapFrame=t
   ui.mapSignals(t)
  }
  if(mode==='play'||mode==='boardgame'||replay.active){
   if(!due(t))return
  }else if(t-lastTick<(mode==='initial'?(touch?100:33):(touch?1000:360)))return
  const elapsed=Math.max(.001,(t-lastTick)*.001)
  lastTick=t
  const dt=Math.min(.145,elapsed)
  pointer.flush()
  if(replay.active&&renderReplay(t)){hunt?.hide();return}
  if(active()||me.karting){
   if(++steps>3)core.adapt(elapsed)
  }
  predict(dt);render(dt)
 }
 // The clock starts only once every participant has prepared WebGL.
 try{
  await document.fonts.ready
  await frame()
  await Promise.all([texturesReady(),actorsReady()])
  by('message').textContent='Preparando las calles…'
  core=start(duel?null:createTraffic)
  p=core.player;traffic=core.traffic
  audible=traffic?.agents.filter(a=>a.car)||[]
  vehicles=createCarView(core.scene,ground,id=>{
   const driver=players.find(q=>q.id===id)
   return makeAvatar(driver?.avatar??decodeAvatar(driver?.avatarCode),hash(id))
  },!!duel)
  setupGraphics(by('graphics'),core.applyGraphics)
  setupSound(by('soundSettings'))
  entities=createEntities(core.scene,core.soft,!!duel)
  ui=attachHUD(p,fleet.cars,!!duel);status=createStatus(()=>show('wallet'))
  store=createStoreView({duel:!!duel,account:()=>accountId,label:controls.label,message,
   enter:()=>show('store'),resume:dismiss,
   exchange:order=>socket.timeout(20000).emitWithAck('store',order?'trade':'open',order??null),
   release:()=>{if(socket.connected)socket.emit('store','close')}
  })
  socket.on('storeClosed',notice=>store.finish(notice))
  if(!duel)hunt=createHuntView(p,{scene:core.scene,camera:core.camera,cars:fleet.cars,label:controls.label,dispatch,touch})
  if(!duel){
   if(!core.camera.parent)core.scene.add(core.camera)
   axePose=createAxeView(core.camera)
   stoneEffects=quarryEffects(core.scene)
   socket.on('quarryHit',({z})=>{
    const gap=distance(p,quarry)
    if(!active()||gap>38)return
    pickaxeSound(gap)
    stoneEffects.strike(z,clock.now())
   })
   homesView=createHomes(core.scene,ground)
   socket.on('poplar',({id,...state})=>{
    const tree=woodTrees[id]
    if(!p||!tree||publicPoplars[id]?.seq>=state.seq)return
    publicPoplars[id]=state
    if(tree.limit!=null)p.trailRevision=(p.trailRevision??0)+1
    if(active()&&!p.woodRun?.practice?.[id])chopSound(distance(p,tree),state.hits===treeLimit(tree),state.chainsaw)
   })
  }
  if(!duel)vega=createVegaView(p,{dispatch,scene:core.scene,camera:core.camera,cars:fleet.cars,label:controls.label,message,account:()=>accountId,
   enter:()=>show('store'),resume:dismiss,send:q=>socket.timeout(15000).emitWithAck('vega',q)})
  if(!duel)road=roadChoice(p,()=>show('store'),dismiss,to=>to==='cubillo'?vega.travel(to):dispatch({type:to+'Travel'}))
  if(!duel){
   workshop=kartQuest(core,{controls,dispatch,enter:()=>show('store'),resume:dismiss,onDrive:toCircuit,message})
   socket.on('kartSync',workshop.sync)
  }
  if(!duel)socket.on('plotMarket',change=>vega.marketChanged(change))
  if(!duel)socket.on('birdFlight',flight=>(p.birdFlights??=[]).push(flight))
  if(!duel)socket.on('cabins',({plot,buildings})=>{
   // Cambiar la referencia invalida también la superficie de lluvia.
   p.cabins={...p.cabins,[plot]:buildings}
   if(!buildings.length)delete p.cabins[plot]
  })
  if(!duel)games=createBarGames(p,{socket,send:dispatch,label:controls.label,now:clock.now,active,scene:core.scene,knockSound,
   enter:()=>show('boardgame'),resume:dismiss})
  if(!duel)dining=createBarDining(p,{send:dispatch,account:()=>accountId,label:controls.label,message,openSales,
   enter:()=>show('store'),resume:dismiss})
  voice=createBarVoice(socket,p,{players:()=>players,enter:()=>{show('voice');audio(clock.now)},
   resume:dismiss,label:controls.label,touch,duel:!!duel,unmute:volume})
  if(!duel)job=createMissionView(core.scene,(type,details)=>{
   if(type==='quarryMine')send(true)
   if(type==='woodBag'||type==='ambushBag')return show('bag')
   if(type==='roadChoice')return road.open()
   if(type==='roadHome')return vega.travel('bonanza')
   if(type==='julesShop')return vega.shopAtJules()
   if(type==='bikeShop')return vega.shopAtBike()
   if(type==='marketShop')return openSales('market')
   if(type==='henShop')return vega.shopAtHen()
   if(type==='pigTrade')return vega.shopAtPig(details?.offer)
   dispatch({type,...details})
   if(['housingPay','housingReject','sphinxPay','sphinxReject','fiestaPay','fiestaReturn','wineAnswer','harinaAnswer'].includes(type))pointer.start(!controls.clicking&&!touch)
  },()=>{dispatch({type:'missionCancel'});dismiss()},controls.label,createHousingView,
   ()=>makeAvatar(me.avatar??decodeAvatar(me.avatarCode),hash(me.id)),createWineView,createWoodView,createBuilderView)
  if(duel)streaks=createStreaks({scene:core.scene,ui,dispatch,openMap:()=>show('mapmenu'),resume:dismiss,message})
  if(!duel){
   sales=createSales(by('sales'),async q=>{
    if(!connected||!socket.connected)return {error:'Vuelve a conectarte para consultar las ventas.'}
    try{return await socket.timeout(15000).emitWithAck('sales',q)}
    catch{return {error:'No se pudo confirmar la operación. Actualiza la lista y revisa tu inventario.'}}
   },()=>{
    if(mode!=='sales')return
    if(atSalesBoard)dismiss()
    else show('bag')
   })
   socket.on('salesChanged',()=>{if(mode==='sales')sales.refresh()})
   socket.on('salesBoardChanged',()=>{if(mode==='sales'&&atSalesBoard)sales.refresh()})
  }
  bag=createBag(by('bag'),dispatch,dismiss,(me,section)=>vega?.workbench(me,section),duel?null:openSales)
  core.render(0,0,0,0,0,0,0,EYE_HEIGHT,true)
  await frame()
 }catch(e){
  lost(startupMessage(e),true)
  console.error(e)
  return
 }
 loaded=true
 if(TESTMODE)window.sim={p,core,traffic,socket,entities,ui,play,show,shoot,fleet,clock,stats:()=>({me,near,players,mode,locked:pointer.locked,connected,steps,aim})}
 by('message').textContent='Entrando en la partida…'
 // Una reserva recibe la partida completa en cuanto conecta. Esperar
 // a que WebGL esté listo antes de volver a ocupar la plaza.
 delete socket.auth.queueOnly
 if(!duel||socket.auth.replace||socket.auth.duelId)socket.connect()
 else if(socket.connected)socket.emit('duel:ready')
}

import {createTraffic} from './traffic.js'
import {ready as texturesReady} from '../surfaces.js'
import {actorsReady} from '../models.js'
import {approach,underfoot,passable} from '../underpass.js';
import * as T from 'three';
import {ground,dist,clamp,mix,blocked,places,freePosition as findPosition} from '../world.js';
import {start} from '../preview.js';
import {viewpoint} from '../shared/views.js'
import {inSoloBounds} from '../shared/perimeter.js'
import {inCubillo} from '../shared/cubillo.js'
import {highwayPoint,roadSpaces} from '../shared/n322.js'
import {addCubillo} from '../cubillo.js'
import {roadChoice} from '../roadChoice.js'
import {ITEMS} from '../shared/catalog.js'
import {meleeTarget} from '../shared/melee.js'
import {WEAPONS,validLoadout} from '../shared/skins.js'
import {nextShotAt,shotAim,shotDirection,traceShot,addShotHit,vehicleFallHit} from '../shared/ballistics.js'
import {pavementHeight} from '../shared/crowd.js'
import {markHit} from '../hitMarker.js'
import {planVault,advanceVault,vaultPose,actorBlocks} from '../shared/vault.js'
import {landingHint} from '../shared/ledges.js'
import {frameLimiter,startupMessage} from '../quality.js'
import {setupGraphics} from '../graphics.js'
import {setupSound,syncSoundIcon} from '../soundSettings.js'
import {installObstacles,canMove,moveStep,rayLimit} from '../shared/physics.js'
import {advanceHeight,toggleStance,updateStance} from '../shared/motion.js'
import {eyeHeight,stanceSpeed,lowered,standForJump,resetStance} from '../shared/stance.js'
import {stanceControls} from '../stanceControls.js'
import {attachHUD,by} from './hud.js';
import {audio,quiet,mute,bang,bump,mag,foot,ambience,carAudio,carExplosion,stopCarAudio,swingSound} from '../sound.js';
import {createCars,drive,carBlocks,exitPoint,nearCar,restoreCars,missionVehicle,spawnInvestorCar,recoverySpace} from '../shared/driving.js'
import {recoverVehicle,turnPickup,turnCupra,stationExit} from '../shared/missionRecovery.js'
import {damageCar} from '../shared/carDamage.js'
import {createCarView} from '../carView.js'
import {bindLookControls} from '../lookControls.js'
import {bindGamepad} from '../gamepad.js'
import {touchDevice} from '../touchDevice.js'
import {carHud} from '../carHud.js'
import {START,canStartMowing,beginMowing,advanceMowing,createMower,cinematic as fieldFilm,unloadMowing,skipMowingScene} from '../shared/mowing.js'
import * as forage from '../shared/forage.js'
import * as fair from '../shared/fiesta.js'
import * as lamb from '../shared/cordero.js'
import * as flour from '../shared/harina.js'
import {BLESSING_MS,blessingMessage,needsVehicle} from '../shared/blessing.js'
import {createBlessingHud} from '../blessingHud.js'
import {START as WINE_START,atHome} from '../shared/wine.js'
import {WineRun,leaveWine} from '../shared/wineRun.js'
import {barPoint} from '../shared/barNuevo.js'
import {createWineView} from '../wineView.js'
import {makeAvatar} from '../online/avatarModel.js'
import * as birds from '../shared/birds.js'
import {START as birdTree,LESSON as birdLesson,WAIT_VIEW,TREE_VIEW} from '../shared/birdSite.js'
import {practiceBirds} from './birds.js'
import * as jules from '../shared/jules.js'
import {julesStart} from '../shared/julesYard.js'
import {navaDemo,inNava} from '../shared/nava.js'
import {inVega} from '../shared/vega.js'
import {addVegaSign,createVega} from '../vega.js'
import {atTurn,atEntry,atNavaEnd,travelPoint,navaReturn} from '../shared/vegaTravel.js'
import {destinations} from '../navaPanel.js'
import {atFieldPost} from '../fieldPosts.js'
import {fillGuide,navaManual} from '../fieldGuide.js'
import {manual} from '../vegaField.js'
import {readSoloNava,recordSoloNava,soloNavaKey,soloVegaVisited,visitSoloVega} from './missionStats.js'
const cinematic=m=>m?.kind==='nava'?!!jules.julesFilms[m.phase]:birds.isBirdRun(m)?birds.isFilm(m):m?.kind==='crayfish'||m?.kind==='river'?net.isFilm(m):rod.isFishing(m)?rod.fishingFilm(m):m?.kind==='harina'?flour.isFilm(m.phase):m?.kind==='cordero'?lamb.isFilm(m.phase)||m.actionAt!=null:
 m?.kind==='wine'?m.cinematic:m?.kind==='fiesta'?fair.isFilm(m.phase):fieldFilm(m)
import * as rod from '../shared/fishing.js'
import {beach,docks} from '../shared/arquillo.js'
import {setupFishBag} from './fishBag.js'
import {createFishSpace} from '../fishSpace.js'
import {fishRecord,crayfishRecord,birdRecord} from '../shared/captures.js'
import {recordSoloCapture} from './captures.js'
import * as net from '../shared/crayfish.js'
import {RIVER_RETURN} from '../shared/river.js'
import {tackleOffers,practiceWeight} from '../shared/tackle.js'
import {practiceStock,restorePractice,savePractice,takePractice} from './tackle.js'
import {readSoloFishing,recordSoloFishing,readSoloCrayfish,recordSoloCrayfish,readSoloBirds,recordSoloBirds} from './missionStats.js'
import {createMissionView} from '../missionView.js'
import {recordSoloMowing,recordSoloForage,recordSoloFiesta,recordSoloWine,soloWineProgress} from './missionStats.js'
import {soloCorderoEligible,recordSoloCordero,recordSoloHarina} from './missionStats.js'
import {createSoloActivity} from './activity.js'
import {updateSuperM} from '../superM.js'
import {safeZone} from '../shared/shops.js'
import {updateEstanco} from '../estancoInterior.js'
import {updateTownHall} from '../townHallInterior.js'
import {activeUpgrades,gunSpec} from '../shared/store.js'
import {createStoreView} from '../storeView.js'
import {canSitBoard} from '../shared/boardTable.js'
import {createBarDining} from '../barDining.js'
import {seats,standPoint,canSit,consume} from '../shared/barMenu.js'
import {openCaptures} from '../captureHistory.js'
import {openMissions} from '../missionHistory.js'
import {missionNotice} from '../missionNotice.js'
import {watchRestartNotice} from '../restartNotice.js'
watchRestartNotice()
if(location.protocol==='file:')by('download').href=location.href
const isTouch=touchDevice()
const PI=Math.PI
const sceneCanvas=by('game')
const ease=(a,b,k,dt)=>mix(a,b,1-Math.exp(-dt*k))
const speedScale=()=>Number(by('sens').value)*.000205
const sleepFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
// Check the destination on its own level, even when jumping from below
// the bridge to the road above it. The map grid cannot resolve the rails.
const cars=createCars()
async function game(){
 await document.fonts.ready
 await sleepFrame();await sleepFrame();
 await Promise.all([texturesReady(),actorsReady()])
 const core=start(options=>createTraffic({...options,cars}),true),{camera,renderer,player:p,traffic,spawn,scene}=core;
 const allowed=(x,z)=>inSoloBounds(x,z,0,p.harinaRoute)&&passable({tunnel:approach(x,z)},x,z)
 const freePosition=(x,z,map)=>findPosition(x,z,map,(a,b)=>allowed(a,b)&&!carBlocks(cars,a,b))
 installObstacles({movement:false})
 const vehicles=createCarView(scene,ground,()=>makeAvatar(avatar)),dash=carHud(toggleCar,undefined,()=>missionAction('missionRecover'))
 const audible=cars.concat(traffic.agents.filter(a=>a.car))
 let clock=Date.now()-performance.now()
 let driving=null,wreck=null
 const params=new URLSearchParams(location.search)
 const vista=params.get('vista'),view=viewpoint(vista,params.get('lado'))
 const pondPitch=-.287,calvarioPitch=-.088,bridgePitch=.062
 if(view){
  const [x,z]=freePosition(view.x,view.z)
  const pitch=({charca:pondPitch,calistenia:-.19,'bajada-piscina':-.16,bonanza:.06,itv:.059,'n322-bonanza':.02,
   puente:bridgePitch,aletas:.08,boveda:.04,subida:.109,barra:.035,bidon:.214,reja:.072,'porton-mayor':.049,chapa:.04,mayor2:.06,'giro-huertas':.03,
   'alero-correos':.38,'subida-calvario':.041,calvario:calvarioPitch,mayor50:-.034,mayor40:-.024,
   'bolea-alto':.022,'camino-alto':-.061,cuadras:.026,boxes:.026,horquilla:-.027,'porton-cuadras':.04,'mayor-alto':-.04,
   fragua24:-.021,fragua33:-.031,'solar-fragua':-.11,fragua29:-.045,fragua34:-.106,
   'fragua-cubillico':-.028,fragua21:-.064,fragua20:-.081,
   cubillico21:-.105,'bajada-cubillico':-.14,'explanada-cubillico':-.06,'subida-cubillico':.13,
   'casa-cazador':.15,'portal-cazador':.11,'solar-ayuntamiento':.17,'bajada-barcelona':.075,
   'jardines-iglesia':-.04,sacristia:-.146,parterres:-.08,'paseo-iglesia':-.08,'lorca-iglesia':-.03})[vista]??0
  const tunnel=view.underBridge||approach(x,z)
  Object.assign(p,{x,z,tunnel,yaw:view.yaw,pitch})
 }
 const keys=new Set()
 let mode='initial',running=false,wasPlaying=false,mapFromPause=false,didRun=false
 const guns=[...WEAPONS,'knife'].map(id=>({id,mag:ITEMS[id].mag??0}))
 let leftPunch=false
 let weapon=guns[0],gun=ITEMS[weapon.id],reload=0,aim=0,sprint=0,hit=0,kick=0,walk=0,phase=0,speedX=0,speedZ=0,nextShot=0,trigger=false,ads=false,hidden=false,time=0,nextStep=0
 let padTrigger=false
 const zoom=()=>1+aim*((gun.zoom??1)-1)
 p.id='solo'
 p.jump=p.vy=0
 resetStance(p)
 let jx=0,jy=0,respawn=0
 const ui=attachHUD(p,jumpTo,cars,guns,selectWeapon)
 let mission,jobVehicle,account,avatar,activity,attempt=0,playedMs=0
 const nava=()=>mission?.kind==='nava'
 let valley
 addVegaSign(scene)
 const hauling=()=>mission?.kind==='forage'
 const gig=()=>mission?.kind==='fiesta'
 const feast=()=>mission?.kind==='cordero'
 const cray=()=>mission?.kind==='crayfish'
 const river=()=>mission?.kind==='river'
 const fishing=()=>rod.fishingPose(mission)
 const fishSpace=createFishSpace(details=>{
  fishingAction('fishingAct',details)
  pointer.start(!controls.clicking&&!isTouch)
 })
 const parish=()=>mission?.kind==='harina'
 const wine=()=>mission?.kind==='wine'
 const timed=()=>hauling()||gig()
 const missionClock=()=>nava()||birds.isBirdRun(mission)||cray()||river()||timed()||feast()||parish()?playedMs:time*1000
 const job=createMissionView(scene,missionAction,()=>{endMission();play()},action=>controls.label(action),null,()=>makeAvatar(avatar),createWineView)
 let garage
 const road=roadChoice(p,()=>overlay('store'),dismiss,to=>to==='lake'?missionAction('lakeTravel'):highway(to))
 const blessing=createBlessingHud()
 // El plazo de Individual sigue corriendo en pausa y al cerrar la partida.
 const blessingKey=()=>'robledo-royale-solo-blessing-'+(account||'guest')
 p.blessedUntil=0
 function restoreBlessing(){
  let until
  try{until=Number(localStorage.getItem(blessingKey()))}catch{return}
  const now=Date.now()
  if(!(until>now&&until<=now+BLESSING_MS))return
  p.blessedUntil=until
  // La consulta de la cuenta puede resolverse después de empezar a jugar.
  if(mission&&!wine())endMission()
  if(driving)park()
  reload=kick=aim=0
  p.melee=p.recoil=null
 }
 function bless(){
  p.blessedUntil=Date.now()+BLESSING_MS
  try{localStorage.setItem(blessingKey(),String(p.blessedUntil))}catch{}
 }
 function blessed(){
  return p.blessedUntil&&p.blessedUntil>Date.now()
 }
 function warnBlessed(){
  message(blessingMessage(p.blessedUntil-Date.now()))
 }
 let practiceProfile
 function refreshWine(){
  p.fishingDone=readSoloFishing(account).runs>0
  p.crayfishDone=readSoloCrayfish(account).runs>0
  p.birdsDone=p.crayfishDone&&readSoloBirds(account).runs>0
  p.navaUnlocked=readSoloNava(account).runs>0
  p.vegaVisited=p.navaUnlocked||soloVegaVisited(account)
  // La consulta de la sesión puede terminar después de empezar como invitado.
  if(practiceProfile!==(account??null)){
   restorePractice(p,account)
   practiceProfile=account??null
  }
  Object.assign(p,soloWineProgress(account))
  p.corderoEligible=soloCorderoEligible(account)
 }
 function placeOnFoot(point){
  Object.assign(p,point,{pitch:point.pitch??0,jump:0,vy:0,deck:null,vault:null,tunnel:false})
  p.y=underfoot(p,p.x,p.z)
  resetStance(p)
  speedX=speedZ=walk=aim=kick=sprint=reload=0
 }
 function showJobVehicle(pitch=-.04){
  cars.push(jobVehicle);audible.push(jobVehicle)
  p.yaw=Math.atan2(p.x-jobVehicle.x,p.z-jobVehicle.z);p.pitch=pitch
  clear()
 }
 function removeJobVehicle(){
  if(jobVehicle){
   if(driving===jobVehicle)park()
   if(jobVehicle.investor)delete p.investorCarId
   cars.splice(cars.indexOf(jobVehicle),1)
   audible.splice(audible.indexOf(jobVehicle),1)
   jobVehicle=null
  }
 }
 function roadTrip(car,entering){
  net.onRoad(car,entering)
  if(driving===car)Object.assign(p,{x:car.x,y:car.y,z:car.z,yaw:car.yaw-PI,pitch:0})
  clear()
 }
 function endMission(restarting=false){
  if(river()){
   const c=cars.find(c=>c.id===mission.carId)
   if(c)roadTrip(c,false)
   if(!driving)placeOnFoot({...RIVER_RETURN,x:RIVER_RETURN.x+2.6})
   delete p.harinaRoute
  }
  if(rod.isFishing(mission)&&mission.lake&&!p.lakeTrip)placeOnFoot(rod.START)
  removeJobVehicle()
  if(nava()&&!p.navaUnlocked&&inNava(p.x,p.z))placeOnFoot(julesStart)
  if(cray()||parish()){
   delete p.harinaRoute
   if(!restarting&&!inSoloBounds(p.x,p.z,.35)){
    park()
    placeOnFoot(cray()?net.START:stationExit(cars,traffic.agents))
   }
  }
  if(hauling()||feast())p.hp=undefined
  if(wine()){
   delete p.barSeat
   const exit=leaveWine(p,(x,z)=>canMove(p,x,z,true)&&!occupied(x,z))
   if(exit)placeOnFoot(exit)
  }
  mission=null
 }
 function beginMission(kind,started){
  if(kind==='nava'){
   refreshWine()
   if(p.navaUnlocked){
    if(nava())endMission()
    return
   }
  }
  const paid=kind==='fiesta'&&started!=null&&mission?.paid
  const checkpoint=kind==='harina'&&started!=null&&mission?.checkpoint
  endMission(!!checkpoint)
  if(kind==='harina')p.harinaRoute=true
  if(kind==='crayfish')p.harinaRoute='river'
  if(kind==='forage'||kind==='cordero')p.hp=100
  clear();tip()
  speedX=speedZ=walk=aim=kick=sprint=reload=0
  resetStance(p)
  p.melee=p.recoil=null
  if(kind==='nava'){
   jobVehicle=jules.parkTractor('tractor-'+ ++attempt,cars,traffic.agents)
   if(!jobVehicle)return message('Deja sitio para sacar el tractor de Jules.')
   jobVehicle.owner=p.id
   mission=jules.newTrip(jobVehicle,playedMs,started)
   showJobVehicle()
   if(started==null)activity?.begin('nava')
   return
  }
  mission=kind==='wine'?new WineRun(time*1000,true):
   kind==='fishing'?rod.learn(time*1000,p.housingReserved):
   kind==='birds'?birds.begin(playedMs,true):
   kind==='crayfish'?net.begin(playedMs,'crayfish-'+ ++attempt,started):
   kind==='harina'?flour.beginHarina(playedMs,'cupra-'+ ++attempt,started,checkpoint):
   kind==='cordero'?lamb.beginCordero(playedMs,'pickup-cordero-'+ ++attempt,started):
   kind==='fiesta'?fair.beginFiesta(playedMs,'pickup-'+ ++attempt,started):
   kind==='forage'?forage.beginForage(playedMs,'mini-'+ ++attempt,started):beginMowing(time*1000,'mower-'+ ++attempt)
  if(kind==='fishing')placeOnFoot(rod.START)
  if(kind==='birds')placeOnFoot(birdTree)
  if(feast())mission.individual=true
  if(paid)mission.paid=true
  // Al reanudar con el reloj original, conserva el inicio del intento en el servidor.
  if(started==null||(!timed()&&!parish()&&!cray()))activity?.begin(mission.kind||'mowing')
 }
 async function fine(m){
  if(!account||!activity||!(p.wallet>=fair.PRICE))return
  m.saving=true
  const result=await activity.fine().catch(()=>({error:'connection'}))
  if(result.coins!=null)p.wallet=result.coins
  if(mission!==m)return
  delete m.saving
  if(result.paid)fair.decide(m,playedMs,true)
  else{
   m.error=result.error
   if(document.pointerLockElement)document.exitPointerLock()
  }
 }
 function finishFishing(){
  const elapsed=Math.max(1,Math.round(missionClock()-mission.started))
  const result=recordSoloFishing(account,elapsed)
  mission=null
  refreshWine()
  if(result){activity?.complete('fishing',elapsed);job.finish(result)}
 }
 function fishingStep(skip=false){
  const now=missionClock()
  if(rod.drivingLesson(mission)){
   if(!rod.driveLesson(mission,now,jobVehicle,driving===jobVehicle))return
   // La radio del coche usa la hora del servidor y el hidropedal, el reloj de juego.
   if(jobVehicle.radioStartedAt!=null)mission.radioStartedAt=now-Math.max(0,performance.now()+clock-jobVehicle.radioStartedAt)
   removeJobVehicle()
   stopCarAudio()
   clear()
   return rod.place(p,mission)
  }
  const event=rod.stepFishing(mission,now,p,0,{},skip)
  if(event==='spawn'){
   jobVehicle=spawnInvestorCar('investor-'+ ++attempt,cars,[p,...traffic.agents])
   if(!jobVehicle){
    endMission()
    return message('No hay sitio para el coche del Inversor. Vuelve a intentarlo.')
   }
   jobVehicle.owner=p.id
   mission.carId=p.investorCarId=jobVehicle.id
   return showJobVehicle()
  }
  rod.place(p,mission)
  if(event==='done')finishFishing()
 }
 function fieldTravel(to){
  if(mission&&(!nava()||mission.phase!=='travel'||driving!==jobVehicle||to!=='nava'))return
  const dest=travelPoint({...p,navaRun:mission},to,[])
  if(!dest||!placeTraveller(dest))return
  if(mission)jules.enterPhase(mission,'drive',playedMs)
  if(to==='vega'){
   visitSoloVega(account)
   p.vegaVisited=true
  }
  message(to==='town'?'Robledo · Camino del cementerio':to==='vega'?'La Vega · Camino a Robledo':'La Nava · Secanos de Jules')
 }
 function fieldRoute(guide){
  if(mission)return fieldTravel('nava')
  if(!guide&&(!p.navaUnlocked||!(atTurn(p)||atEntry(p))))return fieldTravel(atTurn(p)||atNavaEnd(p)?'vega':'town')
  overlay('store')
  const box=document.createElement('dialog')
  box.className='vgWindow'
  box.innerHTML='<header><h2>Elige destino</h2><button aria-label="Cerrar">✕</button></header><section></section>'
  document.body.append(box)
  function close(){box.close();box.remove();dismiss()}
  box.oncancel=e=>{e.preventDefault();close()}
  box.querySelector('button').onclick=close
  const body=box.querySelector('section')
  if(guide){
   box.querySelector('h2').textContent='Guía de la '+(guide==='nava'?'Nava':'Vega')
   const note=document.createElement('output')
   note.textContent='Individual · Para comprar, alquilar y cultivar parcelas, juega en Todos contra todos.'
   box.append(note)
   fillGuide(body,guide==='nava'?navaManual():manual())
  }else destinations(body,p,to=>{close();fieldTravel(to)})
  box.showModal()
  if(guide)body.querySelector('article').focus()
 }
 function highway(to){
  if(mission||respawn||!running||p.lakeTrip||driving&&missionVehicle(driving))return
  const dest=highwayPoint(p,to)
  if(!dest)return
  if(placeTraveller(dest))message(to==='cubillo'?'El Cubillo · N-322':'Venta Bonanza · N-322 hacia Robledo')
 }
 function placeTraveller(dest){
  for(const {x,z,yaw} of roadSpaces(dest)){
   const at={x,z,yaw,y:ground(x,z),speed:0,steer:0}
   if(driving){
    if(!recoverySpace({...driving,...at},cars,traffic.agents))continue
    Object.assign(driving,at)
   }else if(!canMove(at,x,z,true)||occupied(x,z))continue
   placeOnFoot({x,z,yaw:dest.yaw})
   clear()
   return true
  }
  message('No hay una salida libre. Inténtalo en un momento.')
 }
 function fishingAction(type,details){
  if(rod.isFishing(mission)){
   if(type==='missionSkip')return fishingStep(true)
   if(type!=='fishingAct')return
   const before=mission.phase
   const result=before==='space'?rod.chooseCatch(mission,missionClock(),p,details):
    rod.fishAction(mission,missionClock(),p,details?.phase)
   if(mission.phase==='space')clear()
   fishSpace.sync(p,mission)
   if((before==='reel'||before==='space')&&mission.phase==='catch'){
    const at=Date.now()
    if(!mission.released){
     // El reloj de la partida vuelve a cero al recargar la página.
     mission.fish.id='fish-'+at+'-solo'
     savePractice(p,account)
    }
    recordSoloCapture(account,fishRecord(mission,at))
   }
   if(result==='launched')savePractice(p,account)
   if(result==='dock'){
    const d=docks[rod.dockAt(mission)]
    mission=null
    placeOnFoot({...beach,x:d.x,yaw:0})
   }
   return
  }
  if(mission||p.vault||p.jump)return
  if(type==='lakeTravel'&&p.fishingDone&&rod.atLakeAccess(p)&&!p.lakeTrip){
   const car=driving
   p.lakeFromCubillo=inCubillo(p.x,p.z)
   park()
   p.lakeTrip=rod.arrive(p,car,3)
   placeOnFoot(beach)
  }else if(p.lakeTrip&&type==='lakeBoard'){
   const dock=rod.nearestDock(p)
   if(dock<0)return
   mission=rod.board(missionClock(),dock)
   resetStance(p)
   rod.place(p,mission)
  }else if(p.lakeTrip&&type==='lakeExit'&&rod.canLeave(p)){
   driving=p.lakeTrip.car
   rod.depart(p,p.lakeTrip)
   delete p.lakeTrip
   delete p.lakeFromCubillo
   if(driving){driving.driver=p.id;p.vehicle=driving.id;p.yaw=driving.yaw-PI}
   resetStance(p)
   speedX=speedZ=0
  }
  clear()
 }
 function missionAction(type,details){
  if(!running||respawn)return
  if(type==='navaRoute')return fieldRoute()
  if(!mission&&type==='fieldGuide'){
   const guide=atFieldPost(p)
   if(guide)return fieldRoute(guide)
   return
  }
  if(!mission&&type==='navaStart'&&p.vegaVisited&&!p.navaUnlocked&&jules.atJules(p)){
   if(blessed())return warnBlessed()
   return beginMission('nava')
  }
  if(nava()&&type!=='missionRecover'){
   if(type==='missionSkip'&&jules.julesFilms[mission.phase])mission.skip=true
   if(type==='navaAct'&&details?.phase===mission.phase&&jules.workSteps[mission.phase]&&
    !driving&&!p.jump&&!p.vault&&jules.near(p,navaDemo.gate,5)){
    clear()
    placeOnFoot(navaDemo.gate)
    jules.enterPhase(mission,jules.workSteps[mission.phase],playedMs)
   }
   return
  }
  if(birds.isBirdRun(mission)){
   if(type==='missionSkip'&&birds.isFilm(mission))mission.skip=true
   if(type==='birdAct'&&details.op==='lesson'&&birds.lessonAct(mission,p,playedMs,details.phase)){
    clear();tip();resetStance(p)
    speedX=speedZ=walk=aim=kick=sprint=reload=0
    p.melee=p.recoil=null
   }
   return
  }
  if(!mission&&type==='birdAct'){
   if(details.op==='start'){
    refreshWine()
    if(!p.birdsDone&&birds.atAxel(p))beginMission('birds')
   }else{
    const visit=practiceBirds(p,account,details,playedMs,message)
    if(visit){
     clear();tip();resetStance(p)
     speedX=speedZ=walk=aim=kick=sprint=reload=0
     p.melee=p.recoil=null
     mission=visit
    }
   }
   return
  }
  if(rod.drivingLesson(mission)&&type!=='missionRecover')return
  if(fishing()||p.lakeTrip||type==='lakeTravel')return fishingAction(type,details)
  if(!mission){
   if(type==='roadChoice')return road.open()
   if(type==='roadHome')return highway('bonanza')
   if(blessed()&&needsVehicle(type))return warnBlessed()
   if(type==='riverTravel'&&net.atGate(p)&&driving&&!missionVehicle(driving)){
    mission=net.free(playedMs,driving.id)
    p.harinaRoute='river'
    roadTrip(driving,true)
    return
   }
   if(type==='fishingStart'&&rod.canLearn(p))beginMission('fishing')
   if(type==='crayfishStart'){
    refreshWine()
    if(net.canStart(p))beginMission('crayfish')
   }
   if(type==='missionStart'&&canStartMowing(p))beginMission()
   if(type==='fiestaStart'&&fair.canStartFiesta(p))beginMission('fiesta')
   if(type==='harinaStart'&&flour.canStartHarina(p))beginMission('harina')
   if(type==='corderoStart'&&lamb.canStartCordero(p)&&soloCorderoEligible(account))beginMission('cordero')
   if(type==='forageStart'&&forage.canStartForage(p))beginMission('forage')
   if(type==='wineStart'&&atHome(p)){
    refreshWine()
    if(p.wineEligible)beginMission('wine')
   }
   return
  }
  if(wine()){
   if(type==='missionSkip')mission.skip()
   if(type==='wineTalk'&&mission.talk(p,missionClock())){
    clear();tip();resetStance(p)
    speedX=speedZ=walk=aim=kick=sprint=reload=0
   }
   if(type==='wineAnswer'&&mission.answer(details.quiz,details.index,missionClock()))pointer.start(!controls.clicking&&!isTouch)
   return
  }
  if(cray()||river()){
   if(type==='missionSkip')return net.skip(mission)
   if(type==='crayfishAct'){
    const event=net.act(mission,p,playedMs,details,practiceWeight(p))
    if(event==='full')return message('Mochila llena · Haz sitio y recoge de nuevo')
    if(event==='film'){
     if(river()&&(details.op==='set'||details.op==='lift'))savePractice(p,account)
     if(river()&&details.op==='lift')recordSoloCapture(account,crayfishRecord(mission.motion.count,false,Date.now()))
     clear();tip();resetStance(p)
     speedX=speedZ=walk=aim=kick=sprint=reload=0
     p.melee=p.recoil=null
    }
    return
   }
  }
  if(parish()){
   if(type==='missionSkip')return flour.skipHarina(mission)
   if(type==='harinaAnswer'&&driving===jobVehicle&&flour.answer(mission,details?.index,playedMs)){
    pointer.start(!controls.clicking&&!isTouch)
    return
   }
  }
  if(feast()){
   if(type==='missionSkip')return lamb.skipCordero(mission)
   if(type==='corderoAct'&&details?.phase===mission.phase&&lamb.act(mission,playedMs,p,jobVehicle)){
    clear();tip()
    speedX=speedZ=walk=aim=kick=sprint=reload=0
    p.melee=p.recoil=null
    if(mission.actionAt!=null)resetStance(p)
    return
   }
  }
  if(gig()&&mission.phase==='choice'){
   if(mission.saving||!['fiestaPay','fiestaReturn'].includes(type))return
   if(type==='fiestaPay')fine(mission)
   else fair.decide(mission,playedMs,false)
   pointer.start(!controls.clicking&&!isTouch)
   return
  }
  if(type==='missionSkip')return gig()?fair.skipFiesta(mission):hauling()?forage.skipForageScene(mission):skipMowingScene(mission)
  if(!jobVehicle||driving!==jobVehicle)return
  if(type==='missionRecover'){
   const error=recoverVehicle(mission,driving,missionClock(),cars,traffic.agents)
   if(error)return message(error)
   Object.assign(p,{x:driving.x,y:driving.y,z:driving.z,yaw:driving.yaw-PI,pitch:0})
   clear()
   return message('Vehículo recolocado')
  }
  if(hauling()){
   if(type==='forageLoad')forage.loadForage(mission,playedMs,jobVehicle)
   if(type==='forageUnload'&&forage.unloadForage(mission,playedMs,jobVehicle))stepMission()
  }else if(type==='missionUnload'&&unloadMowing(mission,time*1000,jobVehicle))message('Cesta vacía')
 }
 function parkMissionCar(id){
  const job=cray()?net:parish()?flour:feast()?lamb:gig()?fair:null
  const radius=job?job.CLEARANCE:forage.MINI_CLEARANCE
  for(const point of job?job.parking(mission.checkpoint):forage.miniSpots()){
   const {x,z}=point
   if(blocked(x,z,radius)||carBlocks(cars,x,z,radius))continue
   if(traffic.agents.some(a=>!a.dead&&dist(a.x,a.z,x,z)<radius+(a.car?2.45:.34)))continue
   const car=cray()?net.createCar(id):parish()?flour.createCupra(id,mission.checkpoint):job?job.createPickup(id):forage.createMini(id)
   return {...car,...point,y:ground(x,z)}
  }
 }
 function stepMission(){
  if(!respawn)for(const stick of p.birdSticks??[]){
   if(!stick.notified&&playedMs>=stick.readyAt){
    stick.notified=true
    message('Ha picado un pájaro · Vuelve al palo marcado.')
   }
  }
  if(!mission)return
  const now=missionClock(),transport=hauling(),music=gig()
  const expired=timed()&&now-mission.started>=(music?fair.LIMIT_MS:forage.LIMIT_MS)
  if(respawn&&!expired)return
  if(nava()){
   const next=jules.nextStep(mission,now,driving===jobVehicle,jobVehicle)
   if(!next)return
   clear()
   if(next==='done'){
    const elapsed=Math.max(1,Math.round(now-mission.started))
    const result=recordSoloNava(account,elapsed)
    if(result)activity?.complete('nava',elapsed)
    refreshWine()
    endMission()
    if(result)job.finish(result)
    return
   }
   if(next==='arrival'){
    park()
    jules.stopAtField(jobVehicle,cars,traffic.agents)
   }
   if(next==='arrival'||jules.workSteps[next])placeOnFoot(navaDemo.gate)
   jules.enterPhase(mission,next,now)
   return
  }
  if(birds.isBirdRun(mission)){
   const event=birds.advance(mission,now)
   if(!event)return
   clear()
   if(event==='finish'){
    if(mission.kind==='birds'){
     const elapsed=Math.max(1,Math.round(now-mission.started))
     const result=recordSoloBirds(account,elapsed)
     if(result){
      recordSoloCapture(account,birdRecord(mission.bird,false,Date.now(),true))
      activity?.complete('birds',elapsed)
      job.finish(result)
     }
     refreshWine()
    }else message('Axel se queda el pájaro · Jaula libre')
    endMission()
    placeOnFoot(TREE_VIEW)
   }else if(mission.phase==='wait'){
    placeOnFoot(WAIT_VIEW)
   }else{
    const goal=mission.phase==='setup'?birdLesson:mission.phase==='return'?birdTree:null
    if(goal){p.yaw=Math.atan2(p.x-goal.x,p.z-goal.z);p.pitch=-.1}
   }
   return
  }
  if(rod.isFishing(mission))return fishingStep()
  if(river()){
   if(net.backInTown(p)){
    if(!driving)return endMission()
    delete driving.harinaRoute
    delete p.harinaRoute
    mission=null
   }else if(net.advance(mission,now)==='resume')clear()
   return
  }
  if(wine()){
   const phase=mission.step(p,now)
   if(!phase)return
   clear();tip()
   if(phase==='panorama')placeOnFoot(barPoint(0,-.8))
   if(phase==='choice'&&document.pointerLockElement)document.exitPointerLock()
   if(phase==='saving'){
    const elapsed=Math.max(1,Math.round(now-mission.started))
    const result=recordSoloWine(account,elapsed)
    refreshWine()
    endMission()
    if(result){
     activity?.complete('wine',elapsed)
     job.finish(result)
    }
   }
   return
  }
  if(jobVehicle?.destroyed&&!expired){
   if(driving)park()
   Object.assign(p,feast()?lamb.START:music?fair.START:transport?forage.START:START,{deck:null,tunnel:false,jump:0,vy:0,vault:null})
   beginMission(mission.kind,mission.started)
   if(music)fair.skipFiesta(mission)
   if(feast())lamb.skipCordero(mission)
   return
  }
  const advance=cray()?net.advance:parish()?flour.advanceHarina:feast()?lamb.advanceCordero:music?fair.advanceFiesta:transport?forage.advanceForage:advanceMowing
  const event=advance(mission,now,jobVehicle,!!jobVehicle&&driving===jobVehicle,p)
  if(event==='spawn'){
   const special=timed()||feast()||parish()||cray()
   const missionKind=mission.kind
   jobVehicle=special?parkMissionCar(mission.carId):createMower(mission.carId)
   if(!jobVehicle){
    endMission()
    return message(missionKind==='crayfish'?'No hay sitio para el Ribera.':missionKind==='harina'?'No hay sitio para el Cupra. Vuelve a intentarlo.':transport?'No hay sitio para la mini. Vuelve a intentarlo.':'No hay sitio para la pickup. Vuelve a intentarlo.')
   }
   if(!special&&carBlocks([jobVehicle],p.x,p.z))Object.assign(p,START)
   showJobVehicle(special?-.04:-.18)
  }else if(event==='bite'){
   p.hp=Math.max(1,p.hp-lamb.BITE_DAMAGE)
  }else if(event==='failed'){
   job.finish({kind:'cordero',failed:true,reason:mission.reason})
   endMission();clear()
  }else if(event==='film'||event==='resume'||event==='turn'){
   if(event==='turn'){
    const turn=parish()?turnCupra:turnPickup
    turn(jobVehicle,cars,traffic.agents)
    Object.assign(p,{x:jobVehicle.x,y:jobVehicle.y,z:jobVehicle.z,yaw:jobVehicle.yaw-PI,pitch:0})
   }
   clear();tip()
   if(mission.phase==='choice'&&document.pointerLockElement)document.exitPointerLock()
  }else if(event==='outro'){
   removeJobVehicle();clear()
  }else if(event==='arrested'){
   endMission();clear()
   Object.assign(p,stationExit(cars,traffic.agents))
   job.finish({kind:'fiesta',arrested:true})
  }else if(event==='timeout'){
   job.finish({kind:mission.kind,timeout:true})
   endMission();clear()
  }else if(event==='complete'){
   if(parish())bless()
   const record=cray()?recordSoloCrayfish:parish()?recordSoloHarina:feast()?recordSoloCordero:music?recordSoloFiesta:transport?recordSoloForage:recordSoloMowing
   const elapsed=Math.round((mission.deliveredAt??now)-mission.started)
   const result=record(account,elapsed)
   if(result){
    if(cray()){
     result.catchCount=mission.catchCount
     net.collect(p,mission.catchCount)
     savePractice(p,account)
     recordSoloCapture(account,crayfishRecord(mission.catchCount,true,Date.now()))
    }
    if(feast())result.fined=!!mission.fined
    job.finish(result)
    activity?.complete(mission.kind||'mowing',elapsed)
   }
   refreshWine()
   endMission();clear()
  }
 }
 function applyUpgrades(profile){
  const upgrades=activeUpgrades(profile)
  p.bigBag=!!profile.bigBag
  p.storeUpgrades=upgrades
  gun=gunSpec(weapon.id,upgrades)
  for(const w of guns){
   const max=gunSpec(w.id,upgrades).mag??0
   w.mag=didRun?Math.min(w.mag,max):max
  }
 }
 // The standalone file has no session. On the game server, use the same
 // account as the lobby without blocking a guest or offline game.
 let session
 if(location.protocol!=='file:'){
  session=fetch('/api/me',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{
   account=data?.user?.id
   p.housingReserved=!!data?.user?.housingReservation
   restoreBlessing()
   // Recupera la capacidad antes de validar el peso del material guardado.
   if(account)applyUpgrades(data.user)
   refreshWine()
   if(account){
    avatar=data.user.avatar
    p.wallet=data.user.coins??0
    activity=createSoloActivity(account)
    if(running)activity.play()
   }
   const skins=data?.user?.equippedSkins,outfit=data?.user?.avatar?.outfit
   if(Number.isInteger(outfit))core.weapon.setOutfit(outfit)
   if(validLoadout(skins))for(const w of guns)w.skin=skins[w.id]
   if(!hidden)p.weaponSkin=weapon.skin
   if(mode==='armory')ui.showWeapons()
   if(!running)draw(0,true)
   return data?.user
  }).catch(()=>{restoreBlessing();refreshWine()})
 }else{restoreBlessing();refreshWine()}
 let prev=performance.now(),tipTimer,statusTimer,drawn=false,steps=0,avg=.017
 function tip(s=''){clearTimeout(tipTimer);by('tip').textContent=s;by('tip').style.opacity=s?1:0;tipTimer=setTimeout(()=>by('tip').style.opacity=0,4300)}
 function message(s){clearTimeout(statusTimer);by('status').textContent=s;by('status').style.opacity=1;statusTimer=setTimeout(()=>by('status').style.opacity=0,1850)}
 function selectWeapon(index){
  if(blessed())return warnBlessed()
  if(index===guns.length&&mode==='armory'){
   if(!hidden)holster()
   return play()
  }
  if(respawn||driving||p.vault||!guns[index])return
  if(weapon!==guns[index]||hidden){
   weapon=guns[index];gun=gunSpec(weapon.id,p.storeUpgrades);p.weapon=weapon.id;p.weaponSkin=weapon.skin
   p.melee=p.recoil=null
   reload=kick=aim=0;hidden=ads=trigger=padTrigger=false
  }
  if(mode==='armory')play()
 }
 function openWeapons(){
  if(mode==='armory')dismiss()
  else if(blessed())warnBlessed()
  else if(running&&!respawn&&!driving&&!p.vault)overlay('armory')
 }
 function cycleWeapon(step){
  selectWeapon((guns.indexOf(weapon)+step+guns.length)%guns.length)
 }
 function holster(){
  if(blessed())return warnBlessed()
  hidden=!hidden;reload=kick=aim=0;trigger=padTrigger=ads=false
  p.weapon=hidden?'fists':weapon.id
  p.weaponSkin=hidden?undefined:weapon.skin
  p.melee=p.recoil=null
  message(hidden?'Puños · Pulsa para golpear':gun.name)
 }
 function clear(){
 stance.cancel()
 keys.clear();trigger=padTrigger=ads=false;pointer.reset();controls.reset();jx=jy=0;by('joystick').firstElementChild.style.transform=''
 dash.release()
 }
 function park(){
  if(!driving)return
  driving.driver=null;driving.speed=driving.steer=0
  if(driving.radioStartedAt==null)stopCarAudio()
  driving=p.vehicle=null
  dash.paint(null,false)
 }
 function toggleCar(){
  if(fishing()||p.lakeTrip)return
  if(!running||respawn||cinematic(mission)||lamb.handsBusy(mission)||p.vault||p.vy||p.jump)return
  if(driving){
   if(Math.abs(driving.speed)>1)return message('Frena antes de bajar')
   const to=exitPoint(driving,cars,traffic.agents)
   if(!to)return message('No hay sitio para bajar · Mueve el vehículo')
   Object.assign(p,to,{pitch:-.08})
   park()
  }else{
   if(blessed())return warnBlessed()
   const c=nearCar(cars,p)
   if(nava()&&(c!==jobVehicle||!['travel','drive'].includes(mission.phase)))return message('Sube al tractor de Jules.')
   if(river()&&c?.id!==mission.carId)return message('Vuelve a tu vehículo para regresar a Robledo')
   if(!c)return message(rod.drivingLesson(mission)?'Acércate al coche del Inversor':'Acércate a un coche aparcado')
   driving=c;p.vehicle=c.id;c.driver=p.id
   if(c.mini)c.owner=null
   if(missionVehicle(c))c.radioStartedAt??=performance.now()+clock
   resetStance(p)
   p.x=c.x;p.z=c.z;p.yaw=c.yaw-PI;p.pitch=0
  }
  speedX=speedZ=walk=aim=sprint=kick=reload=0
  clear();tip()
 }
 function play(event){
 if(running)return
 const fromPad=controls.clicking||event?.pointerType==='gamepad'
 clear();running=true;wasPlaying=true;mode='play';prev=performance.now()
 activity?.play()
 document.body.classList.add('playing')
 by('modal').hidden=true;by('hud').hidden=false;by('enter').hidden=true
 audio(()=>performance.now()+clock)
 const mouse=!fromPad&&(event?.pointerType?event.pointerType==='mouse':!isTouch)
 pointer.start(mouse&&mission?.phase!=='choice'&&mission?.phase!=='space')
 fishSpace.sync(p,mission)
 if(!didRun){
  didRun=true
  if(blessed())tip()
  else if(fromPad)tip('Mando activo · Configura los botones en el menú de pausa')
  else tip(mouse?'WASD  Moverse    ·    Clic  Disparar    ·    I  Armas    ·    Esc  Pausa':'Desliza para mirar · Pulsa ◎ para disparar · Toca el arma para cambiar')
 }
 schedule()
 }
 function initial(){
 running=false;mode='initial';by('modal').hidden=true;by('hud').hidden=false;by('enter').hidden=false
 document.body.classList.remove('playing');draw(0,true)
 }
 function overlay(id){
 if(respawn&&id==='mapmenu')return
 fishSpace.close()
 if(id==='mapmenu')mapFromPause=mode==='pausemenu'
 running=false;mode=id;clear();tip();document.body.classList.remove('playing')
 if(id!=='store'||p.barSeat==null)quiet()
 activity?.pause()
 if(document.pointerLockElement)document.exitPointerLock();
 by('hud').hidden=true;by('modal').hidden=id==='store';by('optic').hidden=true
 for(let pane of ['pausemenu','mapmenu','about','armory'])by(pane).hidden=pane!==id;
 by('pausetitle').textContent=wasPlaying?'Pausa':'Controles';by('resume').textContent=wasPlaying?'Continuar':'Jugar'
 if(id==='pausemenu')by('quickRobledo').hidden=!!(mission||respawn)||!navaReturn(p)
 if(id==='mapmenu')ui.showMap()
 if(id==='armory')ui.showWeapons()
 }
 function dismiss(){
 if(mode==='about')overlay('pausemenu')
 else if(wasPlaying)play()
 else initial()
 }
 function jumpTo(i,x,z,yaw=p.yaw){
 if(cray()||river()){play();return message('Conduce por la N-322 o vuelve desde el menú de pausa.')}
 if(p.lakeTrip||rod.isFishing(mission)){play();return message(p.lakeTrip?'Vuelve por el aparcamiento de la playeta.':'Termina la lección de pesca antes de viajar.')}
 if(nava()){play();return message('Termina el viaje de Jules o abandona la misión desde la pausa.')}
 if(respawn||cinematic(mission))return
 if(p.barTrapped){play();return message('Habla con el tabernero antes de salir.')}
 if(feast()&&(lamb.handsBusy(mission)||mission.escapedAt==null&&(mission.alertAt!=null||mission.dogAttackAt!=null))){
  play()
  return message('Termina de llevar la carga o sal del prado antes de viajar.')
 }
 delete p.barSeat
 park()
 if(i>=0){[x,z,,yaw]=places[i];message(places[i][2])}
 const altar=x===flour.START.x&&z===flour.START.z
 ;[p.x,p.z]=altar?[x,z]:freePosition(x,z,i<0);p.tunnel=approach(p.x,p.z);p.yaw=yaw;p.pitch=({0:.077,1:.295,3:-.11,5:-.076,11:.023,12:-.085,13:-.03,14:-.1,15:-.056,17:pondPitch,18:calvarioPitch,19:bridgePitch})[i]??.012
 p.vault=null;p.deck=null;p.jump=p.vy=0
 p.y=underfoot(p,p.x,p.z)
 resetStance(p)
 speedX=speedZ=kick=walk=aim=sprint=0;traffic.update(0,p);draw(0,true);play()
 }
 function reset(){
 if(p.barPending)return message('Espera a que termine el pedido.')
 delete p.barSeat
 delete p.barItem
 delete p.hp
 delete p.armor
 delete p.plate
 activity?.finish()
 park()
 endMission()
 if(p.lakeTrip){rod.depart(p,p.lakeTrip);delete p.lakeTrip}
 delete p.fishBag
 if(p.bag)delete p.bag.crayfish
 if(practiceProfile!==undefined)savePractice(p,account)
 p.birdSticks=[]
 p.birdFlights=[]
 createCars().forEach((c,i)=>Object.assign(cars[i],c));vehicles.reset()
 Object.assign(p,spawn);p.tunnel=false;p.vault=null;p.deck=null;p.jump=p.vy=0
 resetStance(p)
 respawn=0;wreck=null;by('fall').hidden=true
 speedX=speedZ=walk=aim=kick=sprint=hit=phase=reload=nextStep=nextShot=0
 p.melee=p.recoil=null
 for(const w of guns)w.mag=gunSpec(w.id,p.storeUpgrades).mag??0
 selectWeapon(0)
 for(let b of debris)b.visible=false;
 traffic.reset();wasPlaying=false;draw(0,true);play();message('Partida reiniciada')
 }
 function look(dx,dy,finger){
 if((finger||!isTouch)&&(Math.abs(dx)>650||Math.abs(dy)>600))return;
 let v=speedScale()*(finger?2.36:1)/zoom()
 p.yaw-=dx*v;p.pitch=clamp(p.pitch-dy*v,-1.45,1.45)
 }
 function full(){
 try{
 if(document.fullscreenElement)document.exitFullscreen()
 else if(document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>message('Pantalla completa no disponible'))
 else message('Pantalla completa no disponible')
 }catch{message('Pantalla completa no disponible')}
 }
 function volume(){
  const off=mute()
  syncSoundIcon()
  if(running)message(off?'Sonido desactivado':'Sonido activado')
 }
 function weather(){
  core.weather.next();message('Tiempo · '+core.weather.title)
  if(!running)draw(0,true)
 }
 by('begin').onclick=play;by('resume').onclick=play
 by('quickRobledo').onclick=event=>{
  if(mode!=='pausemenu'||mission||respawn||!navaReturn(p))return
  play(event)
  fieldTravel('town')
 }
 by('gun').onclick=openWeapons
 by('mapbtn').onclick=by('atlas').onclick=()=>overlay('mapmenu')
 by('info').onclick=()=>overlay('about')
 setupFishBag(()=>p,()=>account)
 by('missionsBtn').onclick=()=>openMissions({id:account})
 by('pauseCaptures').onclick=()=>openCaptures({id:account})
 by('pause').onclick=()=>overlay('pausemenu')
 by('reset').onclick=reset
 by('audio').onclick=volume;by('fullscreen').onclick=full
 for(let e of document.querySelectorAll('.close'))e.onclick=dismiss
 by('modal').onclick=e=>{if(e.target===by('modal'))dismiss()}
 if(isTouch){by('call').textContent='Toca para jugar';by('begin').querySelector('svg').hidden=true}
 document.addEventListener('contextmenu',e=>e.preventDefault())
 addEventListener('blur',()=>{clear();if(running)overlay('pausemenu')})
 addEventListener('resize',()=>{if(!running)draw(0,true)})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)overlay('pausemenu')})
 // Si otra pestaña termina el viaje, retirar también aquí el halo y el préstamo.
 addEventListener('storage',e=>{
  if(e.key===soloNavaKey(account)&&!p.navaUnlocked&&readSoloNava(account).runs){
   refreshWine()
   if(nava())endMission()
  }
 })
 document.addEventListener('keydown',e=>{
 if(mode==='store')return
 let k=e.code;
 if(mode==='pausemenu'&&['Enter','Space'].includes(k)&&e.target.closest?.('#pausemenu button,#pausemenu a'))return
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault();
 if(e.repeat)return
 if(k==='Escape'){if(running||mode==='initial')overlay('pausemenu');else if(!pointer.locked)dismiss();return}
 if(running&&mission?.phase==='choice')return job.choiceKey(e)
 if(running&&cinematic(mission)){
  if(k==='KeyP')overlay('pausemenu')
  if(k==='Space')job.skip()
  return
 }
 if(k==='KeyM'&&!respawn){if(mode==='mapmenu')dismiss();else overlay('mapmenu');return}
 if(k==='KeyT'&&!e.altKey&&!e.ctrlKey&&!e.metaKey)return weather()
 if(k==='KeyV'){volume();return}
 if(k==='KeyF'){full();return}
 if(running&&p.barSeat!=null){
  if(k==='KeyE')return dining.act()
  if(k==='KeyR')return dining.stand()
  if(k!=='KeyP'&&!k.startsWith('Arrow'))return
 }
 if(!e.altKey&&!e.ctrlKey&&!e.metaKey){
  if(k==='KeyX')return stance.press('keyboard')
  if(k==='KeyI')return openWeapons()
  if(mode==='armory'&&k==='KeyH')return selectWeapon(guns.length)
  if((running||mode==='armory')&&/^Digit[1-7]$/.test(k))return selectWeapon(Number(k.at(-1))-1)
 }
 if(!running&&(mode==='initial'&&['KeyW','KeyS','KeyA','KeyD','Enter','Space'].includes(k)||mode==='pausemenu'&&k==='Enter'))play()
 if(!running)return
 if(k==='KeyP'){overlay('pausemenu');return}
 if(k==='KeyN'&&job.freeBird())return
 if(k==='KeyE'&&(job.act()||dining.act()||store.act()))return
 if(k==='KeyC')return toggleCar()
 if(k==='KeyR'&&driving)return dash.recover()
 keys.add(k)
 if(driving)return
 if(k==='KeyH')holster()
 if(k==='KeyR')refill()
 if(k==='Space')jump()
 })
 document.addEventListener('wheel',e=>{
  if(!running||cinematic(mission)||e.ctrlKey||!e.deltaY)return
  cycleWeapon(Math.sign(e.deltaY))
 })
 document.addEventListener('keyup',e=>{
  if(e.code==='KeyX')stance.release('keyboard')
  keys.delete(e.code)
 })
 const pointer=bindLookControls(sceneCanvas,{
  touch:isTouch,playing:()=>running,enabled:()=>!respawn&&!cinematic(mission)&&!driving&&!p.vault,
  look,message,resume:play,pause:()=>{if(mission?.phase!=='choice'&&mission?.phase!=='space')overlay('pausemenu')},
  enter(e){
   if(mode==='initial'){play(e);return true}
   if(running&&cinematic(mission)){
    if(pointer.locked&&e.button===0)job.skip()
    return true
   }
  },
  button(which,down){
   if(which===2)ads=down
   else{trigger=down;if(down)shoot()}
  }
 })
 const controls=bindGamepad({
  context(){
   if(!window.ready)return 'blocked'
   if(!running)return mode==='initial'?'initial':mode==='pausemenu'?'pause':'menu'
   return respawn?'blocked':mission?.phase==='choice'?'housing':cinematic(mission)?'cinematic':driving?'car':'foot'
  },
  press(action){
   if(action==='pause')return running||mode==='initial'?overlay('pausemenu'):dismiss()
   if(mode==='initial'&&action==='accept')return play({pointerType:'gamepad'})
   if(action==='cancel'&&!running)return mode==='mapmenu'&&mapFromPause?overlay('pausemenu'):dismiss()
   if(running&&cinematic(mission)){
    if(action==='skip')job.skip()
    return
   }
   if(action==='map'&&!respawn)return mode==='mapmenu'?dismiss():overlay('mapmenu')
   if(action==='inventory')return openWeapons()
   if(!running||respawn)return
   if(action==='weather')return weather()
   if(action==='sound')return volume()
   if(action==='fullscreen')return full()
   if(action==='holster'&&job.freeBird())return
   if(action==='recover'&&driving&&job.act())return
   if((action==='car'||action==='pickup')&&(job.act()||dining.act()||store.act()))return
   if(p.barSeat!=null){if(action==='reload')dining.stand();return}
   if(action==='car')return toggleCar()
   if(action==='recover')return dash.recover()
   if(driving)return
   if(action==='crouch')return stance.press('gamepad')
   if(action==='jump')return jump()
   if(action==='reload')return refill()
   if(action==='holster')return holster()
   if(action==='next'||action==='prev')return cycleWeapon(action==='next'?1:-1)
   if(/^slot[1-7]$/.test(action))return selectWeapon(Number(action.at(-1))-1)
   if(action==='fire'&&!p.vault){padTrigger=true;shoot()}
  },
  release(action,cancelled){
   if(action==='crouch')stance.release('gamepad',cancelled)
   if(action==='fire')padTrigger=false
  },
  disconnect(){
   if(!running)return
   overlay('pausemenu')
   by('pausetitle').textContent='Mando desconectado'
  }
 })
 let lastStore
 const store=createStoreView({solo:true,account:()=>account,label:controls.label,message,
  enter:()=>overlay('store'),resume:dismiss,
  async exchange(order,shop){
   const gear=order&&tackleOffers.find(o=>o.id===order.id)
   if(gear){
    const error=takePractice(p,account,gear)
    return {...lastStore,...practiceStock(p),error}
   }
   if(!account){
    lastStore={guest:true,coins:0}
    return {...lastStore,...practiceStock(p)}
   }
   const response=await fetch('/api/solo/store',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({userId:account,order,shop}),signal:AbortSignal.timeout(20000)})
   const result=await response.json()
   if(response.ok){p.wallet=result.coins;applyUpgrades(result)}
   lastStore=result
   return {...result,...practiceStock(p)}
  }
 })
 const games=document.createElement('div')
 games.id='boardPrompt'
 games.hidden=true
 games.innerHTML='<span>Brisca y dominó · De 2 a 4 jugadores en Todos contra todos</span>'
 by('hud').append(games)
 const dining=createBarDining(p,{send:serveTable,account:()=>account,label:controls.label,message,
  enter:()=>overlay('store'),resume:dismiss})
 async function serveTable({type,seat,item,request}){
  if(!running||p.barPending)return
  if(type==='barSit'){
   if(!p.barAccess||!canSit(p))return
   clear()
   placeOnFoot(seats[seat])
   p.barSeat=seat
   return
  }
  if(p.barSeat==null)return
  if(type==='barStand'){
   clear()
   delete p.barSeat
   placeOnFoot(standPoint())
  }else if(type==='barEat'&&p.barItem){
   consume(p,p.barItem)
   delete p.barItem
  }else if(type==='barOrder'&&account&&!p.barItem){
   p.barPending=true
   const body=JSON.stringify({userId:account,item,token:request})
   try{
    for(let i=0;i<2;i++){
     try{
      const response=await fetch('/api/solo/bar',{method:'POST',headers:{'Content-Type':'application/json'},
       body,signal:AbortSignal.timeout(12000)})
      const result=await response.json()
      if(response.ok)p.wallet=result.coins
      if(!response.ok||result.error)return message(result.error||'No se ha podido pedir.')
      p.barItem=item
      return
     }catch{
      // Si falló la respuesta, se consulta el mismo recibo sin volver a cobrarlo.
      if(i)message('No se pudo confirmar el pedido.')
     }
    }
   }finally{delete p.barPending}
  }
 }
 const aiming=()=>!lamb.handsBusy(mission)&&!safeZone(p)&&!hidden&&gun.type==='weapon'&&(ads||controls.down('aim'))&&!blessed()
 const pad=by('joystick')
 function stick(e){
 if(!pad.hasPointerCapture(e.pointerId))return
 let r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
 let ratio=1/Math.max(31,Math.hypot(x,y));jx=x*ratio;jy=y*ratio;pad.firstElementChild.style.transform='translate('+jx*32+'px,'+jy*32+'px)'
 }
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);stick(e)};pad.onpointermove=stick
 pad.onlostpointercapture=()=>{jx=jy=0;pad.firstElementChild.style.transform=''}
 by('trigger').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);trigger=true;shoot()}
 by('trigger').onlostpointercapture=()=>{trigger=false}
 by('zoom').onclick=()=>ads=!ads;by('reload').onclick=()=>refill()
 by('jump').onclick=jump
 const stance=stanceControls(changeStance,()=>running&&!respawn&&!driving&&!p.vault)
 const forward=new T.Vector3(),probe=new T.Vector3()
 const debris=Array.from({length:18},()=>{
 let m=new T.Mesh(new T.BoxGeometry(.046,.046,.046),new T.MeshBasicMaterial({color:0xf7cd80}));m.visible=false;m.velocity=new T.Vector3();scene.add(m);return m
 })
 function impact(at,car){
 for(let m of debris){
 m.visible=true;m.position.copy(at).addScaledVector(forward,-.085)
 m.velocity.set((Math.random()-.5)*3,Math.random()*2.9,(Math.random()-.5)*3).addScaledVector(forward,-1.21)
 m.rotation.set(Math.random()*6,Math.random()*6,0)
 m.material.color.setHex(car?0xffbe41:Math.random()>.52?0xffe6c1:0x9e8665);m.life=.241+Math.random()*.247
 }}
 function melee(){
  const id=p.weapon,spec=ITEMS[id]
  nextShot=time*1000+spec.interval
  const actors=traffic.agents.filter(a=>!a.dead&&a.group.visible)
  for(const a of actors)a.y=pavementHeight(a.x,a.z,a.car)
  const o={x:p.x,y:underfoot(p,p.x,p.z)+p.jump+eyeHeight(p),z:p.z}
  const {target,fallHit}=meleeTarget(o,p.yaw,p.pitch,id,actors,cars,false)
  if(target){
   target.hp=id==='knife'?0:Math.max(0,target.hp-spec.damage)
   if(!target.hp)traffic.kill(target,fallHit)
   hit=markHit(by('hit'),'torso')
  }
  if(id==='fists')leftPunch=!leftPunch
  p.melee={weapon:id,left:id==='fists'&&leftPunch,age:0,kill:target?.hp===0}
  swingSound(id,!!target)
 }
 function shoot(held=false){
  if(!running||respawn||cinematic(mission)||fishing()||p.lakeTrip||lamb.handsBusy(mission)||driving||p.vault||reload||time*1000<nextShot||safeZone(p))return
  if(blessed()){
   trigger=padTrigger=false
   return warnBlessed()
  }
  if(hidden||gun.type==='melee')return melee()
  if(!weapon.mag){refill();return}
  nextShot=nextShotAt(time*1000,nextShot,gun.interval,held)
  weapon.mag--;kick=gun.kick??1;bang()
  traffic.panic(p.x,p.z)
  const actors=traffic.agents.filter(a=>!a.dead&&a.group.visible)
  for(const a of actors)a.y=pavementHeight(a.x,a.z,a.car)
  const hits=new Map()
  // Walking is simulated before drawing. The camera still contains the
  // previous frame's position when an automatic weapon fires here.
  const o={x:p.x,y:underfoot(p,p.x,p.z)+p.jump+eyeHeight(p),z:p.z}
  const aimed=aiming(),{yaw,pitch}=shotAim(p,weapon.id,time*1000,aimed)
  const dogs=lamb.dogs(mission,playedMs,ground)
  let hitZone
  for(let i=0;i<(gun.pellets||1);i++){
   forward.copy(shotDirection(yaw,pitch,i,aimed,gun.kick))
   const limit=rayLimit(o.x,o.y,o.z,forward.x,forward.y,forward.z,gun.range,false)
   const {target,distance,zone}=traceShot(o,forward,limit,actors,cars,dogs)
   if(zone==='dog'){
    if(lamb.killDog(mission,playedMs))hit=markHit(by('hit'),'body')
    continue
   }
   if(target){
    if(target.car&&!i)impact(probe.copy(o).addScaledVector(forward,distance),true)
    addShotHit(hits,gun,o,forward,target,zone,distance)
    if(!hitZone||zone==='head')hitZone=zone
   }else if(!i&&distance<gun.range)impact(probe.copy(o).addScaledVector(forward,distance),distance<limit)
  }
  for(const [target,{amount,fallHit}] of hits){
   if(target.car){harmCar(target,amount);continue}
   target.hp=Math.max(0,target.hp-amount)
   if(!target.hp)traffic.kill(target,fallHit)
  }
  if(hits.size)hit=markHit(by('hit'),hitZone)
 }
 function refill(){if(gun.ammo&&!respawn&&!driving&&!p.vault&&!hidden&&!reload&&weapon.mag<gun.mag&&!blessed()){reload=.001;mag()}}
 function occupied(x,z,landingY){
 if(p.tunnel||landingY!=null)return false
 if(carBlocks(cars,x,z))return true
 for(let a of traffic.agents){
 if(a.group.visible&&actorBlocks(a,x,z,p.jump))return true
 }
 return false
 }
 const carAt=(x,z)=>carBlocks(cars,x,z)
 function changeStance(type){
  if(fishing()||p.lakeTrip)return
  if(!running||respawn||driving)return
  const reason=toggleStance(p,type,carAt,true)
  if(reason)message(reason)
 }
 function jump(){
 if(fishing()||p.lakeTrip)return
 if(!running||respawn||driving||p.vault||p.jump||p.vy||standForJump(p))return
 const vault=planVault(p,occupied)
 if(!vault){p.vy=4.62;return}
 p.vault=vault;speedX=speedZ=0;ads=trigger=padTrigger=false
 }
 function runOver(target,amount){
  target.hp=Math.max(0,target.hp-amount)
  if(!target.hp)traffic.kill(target,vehicleFallHit(driving,target))
  else traffic.panic(p.x,p.z)
  bump(0,amount)
  message(target.dead?'Atropello mortal':'Atropello · −'+amount)
 }
 function die(car=null){
  wreck=car
  if(car)park()
  if(wine())p.barAccess=false
  clear();speedX=speedZ=walk=aim=kick=sprint=reload=0
  p.melee=p.recoil=null
  respawn=3
  const overlay=by('fall')
  overlay.classList.toggle('wreck',!!car)
  overlay.querySelector('strong').textContent=car?'Tu coche ha explotado':'Caída mortal'
  by('fallDelay').textContent='Reapareces en 3 s'
  overlay.hidden=false
 }
 function harmCar(car,amount){
  if(!damageCar(car,amount))return
  vehicles.explode(car)
  traffic.panic(car.x,car.z)
  if(car===driving)die(car)
  carExplosion(dist(p.x,p.z,car.x,car.z))
 }
 function move(dt){
 if(cinematic(mission))return
 if(cars.some(c=>c.destroyed))restoreCars(cars,driving||respawn?traffic.agents:[p,...traffic.agents],dt)
 if(respawn){
  respawn=Math.max(0,respawn-dt)
  by('fallDelay').textContent='Reapareces en '+Math.ceil(respawn)+' s'
  if(!respawn){
   clear()
   if(river())endMission()
   const gate=nava()?julesStart:birds.isBirdRun(mission)?birdTree:rod.isFishing(mission)?rod.START:cray()?net.START:parish()?(mission.checkpoint?flour.CHECKPOINT:flour.START):feast()?lamb.START:wine()?WINE_START:gig()?fair.START:hauling()?forage.START:mission?START:wreck?spawn:viewpoint('mayor31')
   const lostPickup=(gig()||feast())&&wreck?.pickup
   wreck=null
   const [x,z]=gate===flour.START?[gate.x,gate.z]:freePosition(gate.x,gate.z)
   Object.assign(p,{x,z,yaw:gate.yaw,pitch:0,jump:0,vy:0,deck:null,vault:null})
   resetStance(p)
   p.y=underfoot(p,x,z)
   by('fall').hidden=true
   if(mission)beginMission(mission.kind,mission.started)
   if(lostPickup)(feast()?lamb.skipCordero:fair.skipFiesta)(mission)
  }
  return
 }
 if(p.vault){
  const climb=p.vault.climb
  if(advanceVault(p,dt)){die();return}
  if(climb&&!p.vault)tip(landingHint(p.deck))
  aim=ease(aim,0,20,dt);sprint=ease(sprint,0,16,dt);walk=ease(walk,0,16,dt)
  return
 }
 const key=k=>keys.has(k)?1:0
 const padX=controls.value(driving?'steerRight':'right')-controls.value(driving?'steerLeft':'left')
 const padY=controls.value(driving?'accelerate':'forward')-controls.value(driving?'reverse':'back')
 if(fishing()){
  if(mission.phase==='boat'){
   const forward=clamp(key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')-jy+padY,-1,1)
   const right=clamp(key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft')+jx+padX,-1,1)
   rod.moveBoat(mission,dt,{right,forward})
  }
  return
 }
 if(driving){
  const forward=(key('KeyW')||key('ArrowUp'))-(key('KeyS')||key('ArrowDown'))-jy+padY
  const right=(key('KeyD')||key('ArrowRight'))-(key('KeyA')||key('ArrowLeft'))+jx+padX
  const brake=dash.braking||keys.has('Space')||controls.down('brake')
  const crash=drive(driving,{forward,right,brake},dt,cars,traffic.agents,runOver)
  p.x=driving.x;p.z=driving.z;p.yaw=driving.yaw-PI
  if(crash){
   const {damage,other}=crash
   if(other){other.speed=0;harmCar(other,crash.otherDamage)}
   harmCar(driving,damage)
   if(driving)bump(0,75)
  }
  return
 }
 const [yaw,pitch]=controls.look(dt,zoom())
 p.yaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*1.93+yaw
 p.pitch=clamp(p.pitch+(key('ArrowUp')-key('ArrowDown'))*dt*1.46,-1.46,1.46)
 if(pitch)p.pitch=clamp(p.pitch+pitch,-1.45,1.45)
 if(p.barSeat!=null)return
 let right=key('KeyD')-key('KeyA')+jx+padX,fwd=key('KeyW')-key('KeyS')-jy+padY
 let norm=Math.max(1,Math.hypot(right,fwd))
 const scoped=aiming()
 updateStance(p,dt,carAt,true)
 let run=!lowered(p)&&fwd>.1&&!scoped&&!reload&&!trigger&&!padTrigger&&(key('ShiftLeft')||key('ShiftRight')||jy<-.94||controls.down('run'))
 aim=ease(aim,scoped&&!reload&&!hidden?1:0,16,dt)
 sprint=ease(sprint,run?1:0,9,dt)
 let speed=(3.91+3.1*sprint-1.82*aim)*stanceSpeed(p)/norm
 const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw)
 speedX=ease(speedX,speed*(right*cs-fwd*sn),13,dt)
 speedZ=ease(speedZ,speed*(-fwd*cs-right*sn),13,dt)
 let a=p.x,b=p.z
 moveStep(p,speedX*dt,speedZ*dt,occupied,true)
 let meters=dist(a,b,p.x,p.z)
 const fatal=advanceHeight(p,dt)
 if(fatal){die();return}
 walk=ease(walk,p.jump>0?0:clamp(meters/dt/3.3),9,dt)
 phase+=meters*(2.88-.56*sprint)
 if(phase>nextStep&&p.jump===0){foot();nextStep=phase+PI}
 }
 function draw(dt,force=false){
 if(inCubillo(p.x,p.z)){
  garage??=addCubillo(scene,true)
  garage.update(p,time*1000)
 }else garage?.hide()
 p.barGuards=wine()
 dining.sync(p)
 const safe=store.paint(p,running&&!respawn&&!p.vault&&!cinematic(mission),false,mission)
 updateSuperM(dt,p,undefined,false,store.speaking)
 updateEstanco(dt,p,undefined,false,store.speaking)
 updateTownHall(dt,p,undefined,false,false)
 const remaining=p.blessedUntil&&Math.max(0,p.blessedUntil-Date.now())
 if(p.blessedUntil&&!remaining)p.blessedUntil=0
 blessing.paint(remaining,running&&!respawn&&!cinematic(mission))
 if(remaining||safe||lamb.handsBusy(mission)){ads=trigger=padTrigger=false;aim=0;p.melee=null}
 p.fishing=fishing()?mission:null
  p.birdClock=playedMs
  if(inVega(p.x,p.z)){
   valley??=createVega(scene)
   valley.update(p)
  }else valley?.hide()
 const shot=job.paint(p,mission,jobVehicle,false,running&&!respawn,missionClock())
 const inGames=!!(running&&!respawn&&p.barAccess&&!cinematic(mission)&&!job.prompted&&canSitBoard(p))
 if(games.hidden===inGames)games.hidden=!inGames
 dining.paint(running&&!respawn&&!cinematic(mission)&&!job.prompted)
 stance.show(respawn?'stand':p.stance)
 const handsBusy=!!p.fishing||!!p.lakeTrip||!!remaining||lamb.handsBusy(mission)||!!job.loadingId
 vehicles.update(cars,p,dt,p.vehicle,traffic.agents,!!shot&&mission.phase!=='carryPan',job.loadingId)
 dash.paint(driving,running&&!handsBusy&&!respawn&&!driving&&!p.jump&&!p.vy&&nearCar(cars,p),controls.label,job.prompted,mission,missionClock())
 const upgraded=p.storeUpgrades?.includes(weapon.id+'-scope')
 const scoped=!handsBusy&&aim>.79&&(upgraded||gun.zoom>=3)&&!hidden&&!driving&&!p.vault
 by('optic').classList.toggle('upgraded',!!upgraded)
 p.recoilTime=time*1000
 by('optic').hidden=!scoped
 if(shot)core.render(dt,0,0,0,0,0,0,0,true,shot)
 else if(driving||wreck)core.render(dt,0,0,0,0,0,0,0,true,vehicles.camera(camera,driving||wreck,dt,job.focus))
 else core.render(dt,phase,walk,kick,reload,aim,sprint,p.barSeat!=null?1.26:eyeHeight(p)+p.jump,safe||scoped||respawn>0||handsBusy,p,vaultPose(p))
 if(p.melee&&(p.melee.age+=dt)>1)p.melee=null
 ui.paint(performance.now(),weapon.mag,reload,kick,aim,sprint,hit,!!driving||!!respawn||handsBusy,force)
 }
 setupSound(by('soundSettings'))
 setupGraphics(by('graphics'),()=>{
  core.applyGraphics()
  draw(0,true)
 })
 let framePending=false
 const due=frameLimiter()
 function schedule(){if(!framePending){framePending=true;requestAnimationFrame(loop)}}
 function loop(t){
 framePending=false
 if(!running)return
 if(!due(t)){schedule();return}
 pointer.flush()
 let elapsed=Math.max(.001,(t-prev)*.001);prev=t;let dt=Math.min(.164,elapsed);time+=dt
 // El plazo de entrega cuenta el tiempo jugado, incluso a pocos fotogramas por segundo.
 playedMs+=elapsed*1000
 if(steps>3){
 avg=mix(avg,elapsed,.1)
 core.adapt(elapsed)
 }
 steps++
 let sub=Math.ceil(dt/.029)
 // Step collisions as before, but animate the models only once per frame.
 p.zoom=zoom()
 for(let i=0;i<sub;i++){move(dt/sub);traffic.update(dt/sub,p,i===sub-1?dt:null)}
 stepMission()
 hit-=dt;kick=Math.max(0,kick-dt*4.86)
 if(reload>0){reload+=dt*1000/gun.reload;if(reload>=1){weapon.mag=gun.mag;reload=0}}
 else if(gun.ammo&&!weapon.mag&&time*1000>=nextShot)refill()
 if((trigger||padTrigger)&&(hidden||gun.auto||gun.type==='melee'))shoot(true)
 for(let m of debris)if(m.visible){
 m.velocity.y-=9.8*dt;m.position.addScaledVector(m.velocity,dt);m.life-=dt;m.scale.setScalar(m.life*2.7);if(m.life<=0)m.visible=false
 }
 ambience()
 p.y=underfoot(p,p.x,p.z)+p.jump
 if((gig()||feast()||parish())&&cinematic(mission))stopCarAudio()
 else carAudio(audible,p,p.vehicle,performance.now()+clock)
 draw(dt)
 if(running)schedule()
 }
 draw(0,true)
 await sleepFrame()
 // Medir la ida y vuelta después de preparar la escena. El primer dibujo
 // puede bloquear varios segundos la lectura de la respuesta del servidor.
 async function syncRadioClock(){
  let best=Infinity
  for(let i=0;i<2&&best>300;i++){
   const start=performance.now()
   const response=await fetch('/api/clock',{cache:'no-store'})
   if(!response.ok)return
   const time=await response.json(),rtt=performance.now()-start
   if(Number.isFinite(time)&&rtt<best){
    best=rtt
    clock=time-start-rtt/2
   }
  }
 }
 // Las partidas sin conexión conservan el reloj local.
 if(location.protocol!=='file:')syncRadioClock().catch(()=>{})
 document.body.classList.remove('loading')
 // The opening view is live even before the first click.
 let idleStamp=performance.now()
 function idle(now){
   if(didRun)return
   if(!document.hidden&&mode==='initial'&&now-idleStamp>=(isTouch?100:33)){
    const dt=Math.min(.13,(now-idleStamp)*.001);idleStamp=now
    traffic.update(dt,p);draw(dt)
   }
   requestAnimationFrame(idle)
 }
 requestAnimationFrame(idle)
 window.ready=true
 // Al abrir Individual directamente, nunca interrumpir una partida en marcha.
 Promise.resolve(session).then(user=>{
  if(!didRun&&mode==='initial')return missionNotice(user,()=>openMissions(user,undefined,{online:true}))
 })
 if(TESTMODE)window.sim={freePosition,places,ground,blocked,p,traffic,cars,core,draw,shoot,overlay,jumpTo,play,move,ui,stats:()=>({running,bullets:weapon.mag,mode,locked:pointer.locked,steps,hit,reload,hidden,kick,avg,mission})}
}
game().catch(e=>{console.error(e);by('message').textContent=startupMessage(e)})

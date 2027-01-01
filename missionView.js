import {football as field} from './sportsGround.js'
import {START,MOWER,DUMP,COLS,ROWS,TOTAL,HALF,CELL,INTRO_MS,OUTRO_MS,cells,isCut,cinematic,canStartMowing,atDump} from './shared/mowing.js'
import {createMowingScene} from './mowingScene.js'
import {createMowingField} from './mowingField.js'
import {createCorderoView} from './corderoView.js'
import {createHarinaView} from './harinaView.js'
import {kartTitle} from './shared/kartLesson.js'
import {createCrayfishView} from './crayfishView.js'
import {createBirdView} from './birdView.js'
import {createJulesView} from './julesView.js'
import {createPigVisit} from './pigVisit.js'
import {TITLE as pigTitle} from './shared/josua.js'
import {TITLE as builderTitle} from './shared/builder.js'
import {TITLE as navaTitle,julesAside} from './shared/jules.js'
import {TITLE as birdTitle,isBirdRun} from './shared/birds.js'
import {aside as netAside,TITLE as netTitle} from './shared/crayfish.js'
import {createFishingView} from './fishingView.js'
import {TITLE as fishingTitle,isFishing,drivingLesson,roadAside} from './shared/fishing.js'
import {createHuntMissionView,huntAside} from './huntMissionView.js'
import {TITLE as huntTitle} from './shared/huntTutorial.js'
import {TITLE as poachingTitle,huntingTrip} from './shared/poaching.js'
import {TITLE as ambushTitle} from './shared/ambush.js'
import {TITLE as sphinxTitle} from './shared/sphinx.js'
import {blessingTitle,needsVehicle} from './shared/blessing.js'
import {aside as flourAside,TITLE as flourTitle} from './shared/harina.js'
import {missionAnswers} from './missionAnswers.js'
import {createFiestaView} from './fiestaView.js'
import {createFiestaChat} from './fiestaChat.js'
import * as fair from './shared/fiesta.js'
import {createForageField} from './forageField.js'
import {createForageScene,forageDialogue} from './forageScene.js'
import * as forage from './shared/forage.js'
import {drivingDialogue} from './forageCall.js'
import {createJavier,TAKE_COVER,HIDDEN} from './javier.js'
import {sites} from './shared/forageAmbushSites.js'
import {bang,phoneTone,prepareMissionRadio} from './sound.js'

const readingPause=2
const dialogue={
 intro:[
  [0,10,'Yee, como podrás observar, este campo de fútbol\nse mantiene en perfectas condiciones'],
  [10,19,'gracias a que no dejo que gente\nsin las pelotas negras como tú lo toque.'],
  [19,28,'Pero se ha empeñado el alcalde en que\nvenía uno nuevo y tenía que aprender.'],
  [28,INTRO_MS/1000,'Ahí tienes la cortacésped. Apáñate.']
 ],
 outro:[
  [0,8,'No está mal, pero hay varias calvas\nque antes no estaban.'],
  [8,OUTRO_MS/1000,'Si te dedicas a otra cosa, casi que mejor.']
 ]
}
const clock=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const write=(node,value)=>{if(node.textContent!==value)node.textContent=value}
const title=transport=>transport?'Cuatro alpacas':'La primera siega'
function reveal(node,text,count){
 write(node,text.slice(0,count))
 const rest=text.slice(count)
 if(node.dataset.rest!==rest)node.dataset.rest=rest
}
const layout=`
 <section id="mission" hidden>
  <div class="jobImpact"></div>
  <div class="jobCard" hidden>
   <canvas width="208" height="128" aria-label="Plano del césped que falta por cortar"></canvas>
   <div><h3><span></span><i class="jobHealth" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 12C-3 5 6-1 12 6 18-1 27 5 21 12Z"/></svg><output aria-label="Salud"></output></i><time></time></h3>
   <strong></strong><div class="jobMeter" hidden><span></span><i></i></div></div>
  </div>
  <div class="jobControls">
   <button id="missionAction" type="button" aria-keyshortcuts="E" hidden><kbd>E</kbd><span></span></button>
   <button id="birdRelease" type="button" aria-keyshortcuts="N" aria-label="Soltar el pájaro del palo" hidden><kbd>N</kbd>Soltar</button>
  </div>
  <div class="jobCall" hidden>
   <b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h4l2 5-2 2q2 4 6 6l2-2 5 2v4q0 2-3 1A20 20 0 0 1 3 6q0-3 1-3Z"/></svg><span></span></b>
   <p></p>
  </div>
  <div class="jobFilm" hidden>
   <header><span><em></em><i></i></span><strong></strong><time hidden></time></header>
   <button id="missionSkip" type="button" aria-keyshortcuts="Space">
    <kbd>Espacio</kbd> Saltar <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5l9 7-9 7zm10 0 9 7-9 7z"/></svg>
   </button>
   <div><b>Alguacil</b><p></p></div>
  </div>
  <div class="jobReward" role="status" hidden>
   <small>La primera siega</small>
   <h2>Misión superada</h2><strong></strong><p></p><span></span>
   <div class="jobBlessing" hidden>${blessingTitle}<div></div></div>
  </div>
 </section>`

// El mapa de trabajo tiene el mismo eje largo que el campo. Las franjas
// claras son las que quedan por segar, incluso al volver de la descarga.
function plan(g,p,m){
 const x=p.x-field.x,z=p.z-field.z
 const u=(x*field.dx+z*field.dz)/CELL+COLS/2,v=(z*field.dx-x*field.dz)/CELL+ROWS/2
 g.fillStyle='#284a3b';g.fillRect(0,0,208,128)
 g.fillStyle='#a5d970'
 for(let i=0;i<TOTAL;i++)if(!isCut(m.cut,i))g.fillRect(i%COLS*8,Math.floor(i/COLS)*8,8,8)
 g.strokeStyle='#fffb';g.lineWidth=1.7
 g.strokeRect(1,1,206,126)
 g.beginPath();g.moveTo(104,0);g.lineTo(104,128);g.stroke()
 g.beginPath();g.arc(104,64,22,0,Math.PI*2);g.stroke()
 if(m.phase==='unload'){
  g.fillStyle='#55ffe0';g.strokeStyle='#10212a'
  g.beginPath();g.arc(9,91,9,0,Math.PI*2);g.fill();g.stroke()
 }
 g.save()
 g.translate(Math.max(5,Math.min(203,8*u)),Math.max(5,Math.min(123,8*v)))
 g.rotate(-p.yaw-Math.atan2(field.dz,field.dx))
 g.fillStyle='#ffcb49';g.lineWidth=3;g.strokeStyle='#111e26'
 g.beginPath();g.moveTo(0,-12);g.lineTo(9,9);g.lineTo(0,6);g.lineTo(-9,9);g.closePath();g.fill();g.stroke()
 g.restore()
}

export function createMissionView(scene,send,cancel,label,createHousing,driverModel,createWine,createWood,createBuilder){
 const movie=createMowingScene(scene),fieldView=createMowingField(scene)
 const stableMovie=createForageScene(scene),stableField=createForageField(scene)
 document.getElementById('hud').insertAdjacentHTML('beforeend',layout)
 const root=document.getElementById('mission'),find=s=>root.querySelector(s)
 const housing=createHousing?.(scene,root,send,driverModel)
 const fishing=createFishingView(scene,driverModel)
 const nets=createCrayfishView(scene,driverModel)
 const birds=createBirdView(scene,driverModel)
 const timber=createWood?.(scene,driverModel)
 const builder=createBuilder?.(scene,driverModel)
 const jules=createJulesView(scene,driverModel,!createHousing)
 const pigVisit=createPigVisit(scene,driverModel,!createHousing)
 const hunting=createHousing&&createHuntMissionView(scene,driverModel,label)
 const wine=createWine?.(scene)
 const answers=missionAnswers(root,send)
 const parish=createHarinaView(scene,driverModel)
 const fiesta=createFiestaView(scene,root,send,driverModel)
 const card=find('.jobCard'),film=find('.jobFilm'),button=find('#missionAction'),banner=find('.jobReward')
 const release=find('#birdRelease')
 const skipButton=find('#missionSkip'),subtitle=find('.jobFilm p')
 const instruction=find('.jobCard strong'),timer=find('time'),meter=find('.jobMeter'),bar=find('.jobMeter i')
 const stats=find('.jobMeter span'),map=find('canvas'),g=map.getContext('2d')
 const heading=find('.jobCard h3 span'),filmTimer=find('.jobFilm time'),speaker=find('.jobFilm b')
 const call=find('.jobCall'),voice=find('.jobCall span'),words=find('.jobCall p')
 const health=find('.jobHealth'),impact=find('.jobImpact')
 const feast=createCorderoView(scene,driverModel,impact)
 const javier=createJavier(scene)
 let focus,seenShots=0,flashAt=-Infinity
 function ambush(p,m,car,now){
  focus=null
  const age=(now-m?.ambushAt)/1000
  if(m?.phase!=='return'||m.ambushInterrupted||!(age>=0&&age<HIDDEN)||!car||p.vehicle!==m.carId){
   javier.hide()
   return
  }
  const site=sites[m.ambushSite]
  if(m.ambushShots>seenShots){
   seenShots=m.ambushShots
   // Evitar disparos atrasados al cerrar el mapa o volver a la pestaña.
   if(now-m.ambushAt-forage.AMBUSH_SHOTS[seenShots-1]<450){
    flashAt=now
    bang()
    if(m.ambushHit)impact.animate([{opacity:.95},{opacity:0}],{duration:480})
   }
  }
  javier.update(site,car,age,(now-flashAt)/1000)
  const t=Math.min(1,age/.5,(HIDDEN-age)/(HIDDEN-TAKE_COVER))
  focus={site,weight:t*t*(3-2*t)}
 }
 const passengers=createFiestaChat()
 let lastTone
 function chatter(m,now,car,p){
  const line=m?.kind==='nava'?julesAside(m,now):m?.kind==='wood'||m?.kind==='hens'?timber.aside(m,now,p):m?.kind==='fishing'?roadAside(m,now):m?.kind==='crayfish'?netAside(m,now,car):huntingTrip(m)?huntAside(m,now):m?.kind==='harina'?flourAside(m,now):m?.kind==='cordero'?feast.aside(m,now):m?.kind==='wine'?wine.aside(m,now):m?.kind==='fiesta'?passengers(m,now,car):drivingDialogue(m,now)
  call.hidden=!line
  const tone=line?.cue&&m.carId+'-'+line.cue+'-'+line.beat
  if(tone&&tone!==lastTone)phoneTone(line.cue)
  lastTone=tone
  if(!line){
   if(voice.textContent){write(voice,'');reveal(words,'',0)}
   return
  }
  call.classList.toggle('passengers',m.kind==='fiesta'||drivingLesson(m))
  call.classList.toggle('phone',!!line.phone)
  call.classList.toggle('ambush',m.ambushAt!=null)
  call.classList.toggle('shepherd',m.kind==='cordero')
  write(voice,line.speaker)
  reveal(words,line.text,line.age==null?line.text.length:Math.ceil(line.age/100))
 }
 const exit=document.createElement('button')
 exit.id='missionCancel'
 exit.textContent='Abandonar misión'
 exit.hidden=true
 document.querySelector('#pausemenu .footmenu').before(exit)
 exit.onclick=cancel
 let action,actionPhase,until=0,lastPaint=-Infinity,lastAttempt,finishedKind
 function act(){
  if(!action||root.hidden||button.hidden)return false
  send(action,action==='hensAct'||action==='pigAct'||action==='pigTrade'||action==='navaAct'||action==='crayfishAct'||action==='birdAct'?actionPhase:action==='corderoAct'||action==='fishingAct'||action==='sphinxAct'?{phase:actionPhase}:undefined)
  return true
 }
 button.onclick=act
 function freeBird(){
  if(action!=='birdAct'||actionPhase?.op!=='take'||root.hidden||release.hidden)return false
  send('birdAct',{op:'free',id:actionPhase.id})
  return true
 }
 release.onclick=freeBird
 function skip(){
  // El estado de la misión decide si la escena se puede saltar, incluso
  // en el primer fotograma al volver del menú de la patrulla.
  if(!root.hidden)send('missionSkip')
 }
 skipButton.onclick=skip
 function finish(result){
  const {coins,elapsed,best,xp,level,runs,first,individual,error}=result
  until=performance.now()+9000
  const transport=result.kind==='forage'
  const sphinx=result.kind==='sphinx',home=result.kind==='housing'||sphinx
  const music=result.kind==='fiesta'
  finishedKind=result.kind||'mowing'
  write(find('.jobReward small'),result.kind==='pigs'?pigTitle:result.kind==='nava'?navaTitle:result.kind==='hens'?timber.henTitle:result.kind==='wood'?timber.title:result.kind==='birds'?birdTitle:sphinx?sphinxTitle:result.kind==='kart'?kartTitle:result.kind==='crayfish'?netTitle:result.kind==='fishing'?fishingTitle:result.kind==='ambush'?ambushTitle:result.kind==='hunt'?huntTitle:result.kind==='poaching'?poachingTitle:result.kind==='harina'?flourTitle:result.kind==='cordero'?feast.title:result.kind==='wine'?wine.title:music?fair.TITLE:home?housing.title:title(transport))
  const failed=!!(result.timeout||result.arrested||result.failed)
  const warning=find('.jobBlessing')
  warning.hidden=result.kind!=='harina'||failed
  if(!warning.hidden)write(warning.lastElementChild,'10 minutos sin atacar ni conducir.'+(individual?'':' Si te matan, se te pasa.'))
  banner.classList.toggle('failed',failed)
  banner.classList.toggle('birdReward',result.kind==='birds'||result.kind==='wood'||result.kind==='hens')
  write(find('.jobReward h2'),failed?'Misión fallida':'Misión superada')
  if(result.kind==='builder'){
   write(find('.jobReward small'),builderTitle)
   if(error)write(find('.jobReward h2'),error==='completed'?'Misión ya completada':'Sin confirmar')
   write(find('.jobReward strong'),error?'Comprueba tu ficha de misiones.':'Construcción desbloqueada · Abre el menú de tu casa')
   write(find('.jobReward p'),error?'':'Pico en Súper M y el estanco · '+coins+' monedas · +'+xp+' XP')
   write(find('.jobReward span'),Number.isFinite(elapsed)?'Tiempo '+clock(elapsed):'')
   return
  }
  if(result.kind==='pigs'){
   write(find('.jobReward strong'),'Cuatro faenas hechas · Corral '+result.pen+' en propiedad')
   write(find('.jobReward p'),'−3.000 monedas · +'+(xp||0)+' XP · Compra tus gorrinos a Josua')
   write(find('.jobReward span'),'Tiempo '+clock(elapsed))
   return
  }
  if(result.kind==='nava'){
   if(error)write(find('.jobReward h2'),error==='completed'?'Misión ya completada':'Sin confirmar')
   write(find('.jobReward strong'),'Tierra labrada, sembrada y abonada')
   write(find('.jobReward p'),error?'Comprueba tu ficha de misiones.':individual?'La Nava desbloqueada · Compras y cultivos en Todos contra todos':'La Nava y la tienda de Jules · '+coins+' monedas · +'+xp+' XP')
   write(find('.jobReward span'),Number.isFinite(elapsed)?'Tiempo '+clock(elapsed):'')
   return
  }
  if(result.kind==='hens'){
   if(error)write(find('.jobReward h2'),'Sin confirmar')
   write(find('.jobReward strong'),'Pienso, agua y huevos · Práctica terminada')
   write(find('.jobReward p'),error?'Comprueba tu ficha de misiones.':'Cría de gallinas desbloqueada'+(individual?'':' · '+(coins||0)+' monedas · +'+(xp||0)+' XP'))
   write(find('.jobReward span'),Number.isFinite(elapsed)?'Tiempo '+clock(elapsed)+(best?'   ·   Récord '+clock(best):''):'')
   return
  }
  if(result.kind==='wood'){
   write(find('.jobReward strong'),'20 maderas cortadas · Leñero fabricado')
   write(find('.jobReward p'),error?'Comprueba tu ficha de misiones.':'Hacha y motosierra en Súper M o el estanco · '+(coins||0)+' monedas · +'+(xp||0)+' XP')
   write(find('.jobReward span'),'Tiempo '+clock(elapsed)+(best?'   ·   Récord '+clock(best):''))
   return
  }
  if(result.kind==='birds'){
   write(find('.jobReward strong'),error?'No se pudo confirmar el desbloqueo':'Jilguero entregado · Jaulas desbloqueadas')
   write(find('.jobReward p'),error?'Comprueba tu ficha de misiones.':'Material en Súper M y el estanco.'+(individual?'':'   ·   '+(coins||0)+' monedas   ·   +'+(xp||0)+' XP'))
   write(find('.jobReward span'),'Tiempo '+clock(elapsed)+(best?'   ·   Récord '+clock(best):''))
   return
  }
  if(result.kind==='kart'){
   write(find('.jobReward strong'),error?'No se pudo confirmar el regalo':'Kart personal · Circuito desbloqueado')
   write(find('.jobReward p'),error?'Comprueba tu ficha de misiones.':'Habla con el mecánico para personalizarlo.'+(xp?'   ·   +'+xp+' XP':''))
   write(find('.jobReward span'),'Tiempo '+clock(elapsed))
   return
  }
  if(result.kind==='crayfish'){
   write(find('.jobReward strong'),error?'No se pudo confirmar el desbloqueo':'Río desbloqueado · '+result.catchCount+' cangrejos')
   write(find('.jobReward p'),error?'Comprueba tu ficha de misiones.':'Redes e hígado en Súper M y el estanco.'+(xp?'   ·   +'+xp+' XP':''))
   write(find('.jobReward span'),'Tiempo '+clock(elapsed)+(best?'   ·   Récord '+clock(best):''))
   return
  }
  if(result.kind==='fishing'){
   write(find('.jobReward strong'),error?'No se pudo confirmar el desbloqueo':'Pesca y laguna del Arquillo desbloqueadas')
   write(find('.jobReward p'),error?'Comprueba tu ficha de misiones.':'Caña y cebos en Súper M y el estanco.'+(xp?'   ·   +'+xp+' XP':''))
   write(find('.jobReward span'),'Tiempo '+clock(elapsed)+(best?'   ·   Récord '+clock(best):''))
   return
  }
  if(result.kind==='hunt'){
   const pending=error&&error!=='completed'
   if(error)write(find('.jobReward h2'),pending?'Sin confirmar':'Misión ya completada')
   write(find('.jobReward strong'),pending?'No se pudo confirmar el desbloqueo':'Caza y Montero desbloqueados')
   write(find('.jobReward p'),pending?'Comprueba tu ficha de misiones.':'Nuevo encargo · «'+poachingTitle+'»'+(xp?'   ·   +'+xp+' XP':''))
   write(find('.jobReward span'),Number.isFinite(elapsed)?'Tiempo '+clock(elapsed):'')
   return
  }
  if(result.kind==='ambush'){
   const pending=error&&error!=='completed'
   if(error)write(find('.jobReward h2'),pending?'Sin confirmar':'Misión ya completada')
   write(find('.jobReward strong'),pending?'No se pudo confirmar el desbloqueo':'Cebos de ciervo y jabalí desbloqueados')
   write(find('.jobReward p'),pending?'Comprueba tu ficha de misiones.':'Cebo de lince · Mesa de trabajo desde el nivel 15')
   write(find('.jobReward span'),Number.isFinite(elapsed)?'Tiempo '+clock(elapsed)+'   ·   '+(coins||0)+' monedas   ·   +'+(xp||0)+' XP':'')
   return
  }
  if(result.kind==='poaching'){
   const pending=error&&error!=='completed'
   if(error)write(find('.jobReward h2'),pending?'Sin confirmar':'Misión ya completada')
   write(find('.jobReward strong'),pending?'No se pudo confirmar el desbloqueo':'Caza furtiva desbloqueada')
   write(find('.jobReward p'),error?'Comprueba tu ficha de misiones.':'Nuevo encargo · «'+ambushTitle+'»   ·   +'+(xp||0)+' XP')
   write(find('.jobReward span'),Number.isFinite(elapsed)?'Tiempo '+clock(elapsed):'')
   return
  }
  if(result.failed&&result.kind==='cordero'){
   write(find('.jobReward strong'),result.reason==='dog'?'El perro ha dado la alarma':'El pastor te ha pillado')
   write(find('.jobReward p'),'Vuelve a la pista para intentarlo de nuevo. Acércate agachado por el borde del rebaño.')
   write(find('.jobReward span'),'')
   return
  }
  if(result.arrested){
   write(find('.jobReward strong'),'Detenidos en el camino del cementerio')
   write(find('.jobReward p'),'La Guardia Civil os ha llevado al cuartel. Vuelve a las casetas para intentarlo de nuevo.')
   write(find('.jobReward span'),'')
   return
  }
  if(home){
   write(find('.jobReward strong'),sphinx?'Esfinge entregada · '+(result.paid?'Aportación pagada':'Sin aportación'):
    (result.paid?'Reserva confirmada · ':'Oferta rechazada · ')+result.flat)
   const decision=result.paid?'−'+Math.abs(coins)+' monedas   ·   Saldo '+result.wallet:'Sin coste   ·   Puedes volver cuando quieras'
   write(find('.jobReward p'),decision+(xp?'   ·   +'+xp+' XP   ·   Nivel '+level:''))
   write(find('.jobReward span'),'Tiempo '+clock(elapsed)+(best?'   ·   Récord '+clock(best):'')+(first?'   ·   Primera vez':''))
   return
  }
  if(result.timeout){
   write(find('.jobReward strong'),'Tiempo agotado   ·   '+clock(music?fair.LIMIT_MS:forage.LIMIT_MS))
   write(find('.jobReward p'),music?'Vuelve a las casetas del ferial para intentarlo de nuevo.':'Vuelve a las cuadras para intentarlo de nuevo.')
   write(find('.jobReward span'),'')
   return
  }
  const goal=result.kind==='harina'?'Harina entregada':result.kind==='cordero'?(result.fined?'Comida servida · Con multa':'Comida servida'):result.kind==='wine'?'Arroba entregada':music?'Fiestas salvadas':transport?'Forraje entregado':'Césped 100 %'
  const summary=individual?'Individual   ·   '+goal:error?'No se pudo confirmar la recompensa':
   '+'+coins+' monedas'+(xp?'   +'+xp+' XP':'')+'   ·   Nivel '+level
  write(find('.jobReward strong'),summary)
  write(find('.jobReward p'),(individual?'Tiempo ':goal+'   ·   ')+clock(elapsed)+(best?'   ·   Récord '+clock(best):''))
  const achievement=first?'Primera victoria':elapsed===best?'Mejor tiempo':'Completada '+runs+' veces'
  write(find('.jobReward span'),error?'':result.kind==='wine'?'Acceso permanente al Bar Nuevo':achievement)
 }
 function hide(){
  root.hidden=true
  action=null
  movie.hide()
  fieldView.hide()
  stableMovie.hide()
  stableField.hide()
  housing?.hide()
  wine?.hide()
  fiesta.hide()
  feast.hide()
  parish.hide()
  hunting?.hide()
  nets.hide()
  birds.hide()
  timber?.hide()
  builder?.hide()
  jules.hide()
  pigVisit.hide()
  fishing.hide()
  document.body.classList.remove('fishing','pedalling')
  answers.show(null,false)
  javier.hide()
  focus=null
  chatter(null)
  document.body.classList.remove('missionMovie','missionTask')
 }
 function paint(p,m,car,busy,playing,now,forageBusy=false,fiestaBusy=false){
  const sphinx=m?.kind==='sphinx',home=m?.kind==='housing'||sphinx
  const visit=housing?.paint(p,m,playing,now,car)
  const errand=wine?.paint(p,m,playing,now),fetching=m?.kind==='wine'
  const music=m?.kind==='fiesta',transport=m?.kind==='forage'
  const gig=fiesta.paint(p,m,car,fiestaBusy,playing,now)
  const cooking=m?.kind==='cordero',meal=feast.paint(p,m,car,playing,now)
  const flour=m?.kind==='harina',trip=parish.paint(p,m,car,playing,now)
  const hunt=huntingTrip(m),lesson=hunting?.paint(p,m,car,playing,now)
  card.classList.toggle('towerLesson',m?.kind==='ambush')
  const sale=m?.kind==='hunterSale'
  const angling=isFishing(m),rod=fishing.paint(p,m,playing,now,car)
  document.body.classList.toggle('fishing',angling&&!drivingLesson(m)&&playing)
  document.body.classList.toggle('pedalling',angling&&m.phase==='boat'&&!m.passenger&&!m.mateFishing&&playing)
  const cray=m?.kind==='crayfish'||m?.kind==='river',net=nets.paint(p,m,car,playing,now)
  const birdRun=isBirdRun(m)||m?.kind==='wood'||m?.kind==='woodSale'||m?.kind==='hens'||m?.kind==='nava'||m?.kind==='bikeIntro'||m?.kind==='marketIntro'||m?.kind==='pigs'||m?.kind==='builder'
  const birdUI=birds.paint(p,m,playing,now)
  const timberUI=timber?.paint(p,m,car,playing,now)
  const pigs=pigVisit.paint(p,m,playing,now)
  const worksite=builder?.paint(p,m,playing,now)
  const avian=jules.paint(p,m,car,playing,now)??worksite??pigs??timberUI??birdUI
  release.hidden=!avian?.freeBird
  button.parentElement.classList.toggle('birdChoices',!release.hidden)
  if(!release.hidden)write(release.firstElementChild,label('holster')||'N')
  button.classList.toggle('birdPlace',!!avian?.compact)
  button.classList.toggle('birdTree',avian?.action==='woodStart'||avian?.action==='henShop'||avian?.action==='hensStart'||avian?.details?.op==='start'||avian?.details?.op==='sell'||avian?.details?.phase==='return')
  card.classList.toggle('birdCard',!!avian&&!avian.compact)
  const sceneInfo=birdRun?avian:sphinx?visit:cray?net:angling?rod:hunt||sale?lesson:flour?trip:cooking?meal:null
  answers.show(m,playing)
  actionPhase=birdRun||avian?.near?avian.details:cray?net.details:m?.phase
  write(exit,m?.kind==='river'?'Volver a Robledo':'Abandonar misión')
  const filmOn=sceneInfo?!!sceneInfo.film:fetching?errand.film:music?fair.isFilm(m.phase):home?visit.film:cinematic(m)
  p.barPanorama=null
  exit.hidden=!m||filmOn||m.kind==='angling'
  skipButton.hidden=!!sceneInfo?.task||!!visit?.facing||m?.phase==='choice'||!!errand?.locked
  const atStables=!m&&forage.canStartForage(p)
  const activeMovie=music?fiesta.movie:home?housing.movie:transport?stableMovie:movie
  if(transport||home||music||fetching||sceneInfo)movie.hide()
  if(!transport)stableMovie.hide()
  p.forageMarker=null
  const attempt=sale?m.since:home||fetching||hunt||angling||birdRun?m.started:m?.carId
  if(lastAttempt!==attempt){
   javier.dispose()
   seenShots=0
   flashAt=-Infinity
  }
  health.hidden=p.hp==null||!(transport&&m.phase==='return'||cooking&&m.dogBiteAt!=null&&m.escapedAt==null)
  if(!health.hidden)write(health.lastElementChild,String(p.hp))
  ambush(p,playing&&transport?m:null,car,now)
  chatter(playing&&(!music||p.vehicle===m.carId)?m:null,now,car,p)
  filmTimer.hidden=!(transport||music)||m.phase==='outro'||m.phase==='arrest'
  if(transport||music){
   const left=Math.max(0,(music?fair.LIMIT_MS:forage.LIMIT_MS)-((m.deliveredAt??now)-m.started))
   const target=filmOn?filmTimer:timer
   write(target,clock(1000*Math.ceil(left/1000)))
   target.classList.toggle('urgent',left<=60000)
  }else timer.classList.remove('urgent')
  document.body.classList.toggle('missionMovie',filmOn&&playing)
  document.body.classList.toggle('missionTask',!!m&&!filmOn&&playing)
  root.hidden=!playing
  film.hidden=!filmOn
  action=null
  button.hidden=true
  card.hidden=true
  if(m&&attempt!==lastAttempt){
   until=0
   if(m.kind==='crayfish')prepareMissionRadio('crayfish')
   else if(!home&&!fetching&&!sale&&!cray&&!angling&&!birdRun)prepareMissionRadio(hunt?'montero':flour?'cupra':music||cooking?'pickup':transport?'mini':'mower')
  }
  lastAttempt=attempt
  banner.hidden=filmOn||performance.now()>=until
  if(filmOn){
   fieldView.hide()
   stableField.hide()
   p.missionMarker=null
   const age=Math.max(0,(now-m.since)/1000)
   if(fetching){
    const {view,line,where}=wine.shot(m,age)
     if(m.phase==='panorama'&&line)p.barPanorama={age,line}
    write(find('.jobFilm em'),where)
    write(find('.jobFilm strong'),wine.title)
    write(skipButton.firstElementChild,label('skip')||'Espacio')
    subtitle.parentNode.hidden=!line?.text
    if(line){
     write(speaker,line.speaker)
     reveal(subtitle,line.text,line.speaker?Math.ceil((age-line.start)*10):line.text.length)
    }
    return view
   }
   if(music||sceneInfo){
    write(find('.jobFilm em'),sceneInfo?sceneInfo.where:m.phase==='arrest'&&age>=fair.CELL_AT?'Calabozo · Cuartel de la Guardia Civil':fair.places[m.phase]||'Control · N-322')
    write(find('.jobFilm strong'),sceneInfo?.title??(hunt?huntTitle:flour?flourTitle:cooking?feast.title:fair.TITLE))
    const row=sceneInfo?sceneInfo.row:fair.dialogue[m.phase]?.find(line=>age<line[1])
    subtitle.parentNode.hidden=!row?.[3]
    if(row){
     const [start,,name,text]=row
     write(speaker,name)
     reveal(subtitle,text,sceneInfo?.task?text.length:Math.ceil((age-start)*10))
    }
    write(skipButton.firstElementChild,label('skip')||'Espacio')
    return sceneInfo?sceneInfo.view:activeMovie.update(m,age,car)
   }
   write(find('.jobFilm em'),home?(m.phase==='panorama'?'Cubillico 3':'Mayor 31'):transport?'Cuadras':'Campo de fútbol')
   write(find('.jobFilm strong'),home?housing.title:title(transport))
   write(speaker,home?'Inversor Misterioso':transport?'Caballista':'Alguacil')
   if(visit?.facing){
    subtitle.parentNode.hidden=true
    return activeMovie.update(m.phase,age)
   }
   const lines=(home?housing.dialogue:transport?forageDialogue:dialogue)[m.phase]
   const [start,end,source]=lines.find(row=>age<row[1])||lines.at(-1)
   const text=home?source.replace('{vivienda}',m.flat):source
   subtitle.parentNode.hidden=!text
   const shown=Math.ceil(text.length*(age-start)/(end-start-readingPause))
   // Reservar el espacio de las letras restantes para que no se desplacen
   // las palabras que el jugador ya está leyendo, incluso en vertical.
   reveal(subtitle,text,shown)
   write(skipButton.firstElementChild,label('skip')||'Espacio')
   return activeMovie.update(m.phase,age,age-start,end-readingPause-age)
  }
  if(!music)activeMovie.hide()
  const driving=!!car&&car.driver!=null
  let point=START,kind=busy?'busy':'start',line='',prompt=''
  if(!m){
   const state=forageBusy?'busy':'start'
   p.forageMarker={...forage.START,kind:state,mission:'forage'}
   const gap=distance(p,forage.START)
   stableField.paint(gap<160?forage.START:null,state,now,false,gap<3)
   if(avian?.near){
    line=avian.line;action=avian.action;prompt=avian.prompt
   }else if(net?.near){
    line=net.line;action=net.action;prompt=net.prompt
   }else if(rod?.near){
    line=rod.line;action=rod.action;prompt=rod.prompt
   }else if(lesson?.near){
    line=lesson.line;action=lesson.action;prompt=lesson.prompt
   }else if(trip?.near){
    line=trip.line;action=trip.action;prompt=trip.prompt
   }else if(meal?.near){
    line=meal.line;action=meal.action;prompt=meal.prompt
   }else if(errand?.near){
    line=errand.line;action=errand.action;prompt=errand.prompt
   }else if(gig?.near){
    line=fiestaBusy?'Fabio ya ha mandado a alguien a por el grupo.':'Fabio busca a alguien para traer al grupo de flamenco.'
    if(!fiestaBusy){prompt='Empezar misión';action='fiestaStart'}
   }else if(visit?.near){
    line=p.housingBusy?'El Inversor Misterioso está atendiendo a otro jugador.':
     visit.second?'El Inversor te pide un favor. Le ha llegado un paquete.':'Habla con el Inversor Misterioso en el patio.'
    if(!p.housingBusy){prompt='Empezar misión';action=visit.second?'sphinxStart':'housingStart'}
   }else if(atStables){
    line=forageBusy?'Otro jugador está llevando el forraje.':'Lleva paja al Caballista en menos de 10 minutos.'
    if(!forageBusy){prompt='Empezar misión';action='forageStart'}
   }else if(canStartMowing(p)){
    line=busy?'Otro jugador está segando el campo.':'El alguacil necesita ayuda en el campo.'
    if(!busy){prompt='Empezar misión';action='missionStart'}
   }
  }else if(sceneInfo){
   point=null
   line=sceneInfo.line;action=sceneInfo.action;prompt=sceneInfo.prompt
  }else if(fetching){
   point=null
   line=errand.line;action=errand.action;prompt=errand.prompt
  }else if(music){
   point=gig.point
   line=gig.line
  }else if(home){
   point=null
   line=m.phase==='climb'?'Entra en la obra por el patio y sube por las escaleras hasta la azotea.':
    'Baja por las escaleras. El Inversor Misterioso te espera en el patio.'
  }else if(transport){
   if(!car||p.vehicle!==m.carId||m.phase==='board'){
    point=car||forage.MINI;kind='mini'
    line=driving&&p.vehicle!==m.carId?'Otro jugador lleva la mini. Sigue el marcador para recuperarla.':
     m.phase==='board'?'Ve a la era del Calvario y sube a la mini.':'Vuelve a subir a la mini marcada.'
   }else if(m.phase==='load'){
    point=forage.LOAD;kind='load'
    line='Baja a la era frente a Bar Nuevo, junto a la N-322.'
    if(forage.atLoad(car)){
     line='Carga las cuatro alpacas en la pala.'
     action='forageLoad';prompt='Cargar paja'
    }
   }else{
    point=forage.DROP;kind='dump'
    line='Lleva la paja a la puerta de las cuadras.'
    if(forage.atDrop(car)){
     line='Descarga la paja en la puerta.'
     action='forageUnload';prompt='Descargar paja'
    }
   }
  }else if(!driving){
   point=car||MOWER;kind='mower'
   line=p.vehicle?'Baja y vuelve al cortacésped marcado.':'Sube al cortacésped marcado.'
  }else if(m.phase==='unload'){
   point=DUMP;kind='dump'
   line='Cesta llena. Descarga junto a la portería del parque.'
   if(atDump(car)){action='missionUnload';prompt='Descargar césped'}
  }else{
   point=null;kind='grass'
   line=m.count<HALF?'Corta el césped de las zonas verdes.':'Sigue segando las zonas verdes.'
   if(m.count>TOTAL-32||distance(p,field)>36){
    for(const [i,cell] of cells.entries())if(!isCut(m.cut,i)&&(!point||distance(cell,p)<distance(point,p)))point=cell
   }
  }
  p.missionMarker=point&&!music?{x:point.x,z:point.z,kind,mission:transport?'forage':'mowing'}:null
  const near=point&&distance(point,p)<160?point:null
  if(home||music||fetching||sceneInfo){
   fieldView.hide()
   stableField.hide()
  }else if(transport){
   fieldView.hide()
   stableField.paint(near,kind,now,m.phase==='load'&&distance(p,forage.LOAD)<160)
  }else{
   if(m)stableField.hide()
   fieldView.paint(m?.cut,near,kind,now)
  }
  if(!line)return
  if(!m&&p.blessedUntil&&needsVehicle(action)){
   action=null
   line=blessingTitle+' Vuelve cuando puedas conducir.'
  }
  card.hidden=!!avian?.compact||!banner.hidden&&!m
  if(card.hidden&&action&&!lesson?.near&&finishedKind===(trip?.near?'harina':meal?.near?'cordero':gig?.near?'fiesta':visit?.near?visit.second?'sphinx':'housing':atStables?'forage':'mowing'))prompt='Repetir misión'
  write(heading,avian?.title??visit?.title??net?.title??rod?.title??lesson?.title??(hunt||lesson?.near?huntTitle:flour||trip?.near?flourTitle:cooking||meal?.near?feast.title:fetching||errand?.near?wine.title:music||gig?.near?fair.TITLE:home||visit?.near?housing.title:title(transport||atStables)))
  timer.hidden=!m
  write(instruction,line+(m&&point&&!action?'  '+Math.round(distance(p,point))+' m':''))
  map.hidden=meter.hidden=!m||music||!!sceneInfo||transport||home||fetching||!m.count&&m.phase==='board'
  if(angling||cray||birdRun){
   timer.hidden=m.kind==='angling'||m.kind==='river'
   if(!timer.hidden)write(timer,clock(now-m.started))
  }else if(cooking){
   timer.classList.toggle('urgent',meal.remaining!=null)
   write(timer,clock(meal.remaining==null?now-m.started:Math.ceil(meal.remaining/1000)*1000))
  }else if(home||fetching||flour||hunt)write(timer,clock(lesson?.timer??now-m.started))
  else if(m&&!transport&&!music){
   write(timer,clock(now-m.started))
   const percent=Math.floor(m.count*100/TOTAL)
   const load=m.phase==='unload'?100:Math.floor(m.count%HALF*100/HALF)
   write(stats,'Césped '+percent+' %   ·   Cesta '+load+' %')
   bar.style.setProperty('--cut',percent+'%')
   if(now-lastPaint>60||now<lastPaint){plan(g,p,m);lastPaint=now}
  }
  if(action){
   button.hidden=false
   write(button.lastElementChild,prompt)
   write(button.firstElementChild,label('car')||'E')
  }
  if(angling)return rod.view
 }
 function choiceKey(e){
  if(answers.key(e))return
  if(root.querySelector('#fiestaChoice').hidden)housing?.key(e)
  else fiesta.key(e)
 }
 return {act,freeBird,skip,paint,hide,finish,choiceKey,get loadingId(){return feast.loadingId},get focus(){return focus},
  get birdPrompt(){return ['birdAct','woodStart','hensStart','henShop','hensAct','builderStart'].includes(action)},
  get prompted(){return !!action&&!root.hidden}}
}

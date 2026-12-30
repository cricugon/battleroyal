import {beacon} from './mowingField.js'
import {createHuntScene} from './huntScene.js'
import {createHunterSaleScene} from './hunterSaleScene.js'
import {patrolLines} from './shared/huntTutorial.js'
import {taxidermyLines} from './shared/taxidermyScene.js'
import {trophyLabel} from './shared/taxidermy.js'
import {speciesName} from './shared/hunting.js'
import {ground} from './world.js'
import {HUNTER,HUNT_DEER,HUNT_STOP,TITLE,canStartHunt,nextHunt,huntLines,START_RADIUS} from './shared/huntTutorial.js'
import {HUNT_BOAR,huntingTrip,TITLE as followup,poachingLines} from './shared/poaching.js'
import {TITLE as ambushTitle,ambushLines,TOWER,BAIT,AMBUSH_WAIT} from './shared/ambush.js'
import {onHuntTower} from './shared/huntTowers.js'
import {createHunter} from './hunter.js'
import {stand,talk,setAt} from './fiestaMotion.js'
import {hush} from './poachingScene.js'
import {baitPile,baitRing} from './huntBaitView.js'
import {huntHouse,monteroPark} from './shared/montero.js'
import {vegaTurn} from './shared/vegaTravel.js'
import {vegaEntry,vegaHeight,roadEdge,trailHeads,trailZ} from './shared/vega.js'

const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const hillside=(x,z)=>({x,z,y:vegaHeight(x,z)})
const stairs=hillside(TOWER.x,TOWER.entryZ+.9)
const pathX=vegaEntry.x+11,pass=hillside(pathX,trailZ(trailHeads[0],pathX))
const titles={hunt:TITLE,poaching:followup,ambush:ambushTitle}
const route={
 travel:'En la bajada al cementerio, toma el camino de la derecha.',
 drive:'Avanza despacio. Para antes de la primera senda de la derecha.',
 leave:'Frena y baja del Montero.',
 crouch:'Ve al puesto de tiro y agáchate. No te acerques más al ciervo.',
 shoot:'Sin levantarte, apunta a la cabeza del ciervo y dispara con la escopeta.',
 take:'Sube por la senda y recoge el ciervo entero antes de cinco minutos.',
 load:'Lleva el ciervo en brazos al Montero y mételo en el maletero.',
 return:'Vuelve a la entrada de la Vega para viajar a Robledo.',
 home:'Aparca junto a la casa del Cazador, frente al cuartel.'
}
const chat={
 travel:[
  'Lo mismo te sale un jabalí en las huertas que un ciervo en el monte.',
  'El Montero aguanta lo que le eches. Tú y yo, bastante menos.'
 ],
 shoot:['Si se te escapa, volvemos a este puesto. Respira.'],
 take:['Déjalo entero, que en casa quiero enseñar las doce puntas.'],
 return:['El venao entero, a mi casa. Los conejos, las perdices y las torcaces también te los compran en las tiendas.'],
 home:['Si me ves otra vez con los prismáticos, no me toques el claxon.']
}
const secondTrip={
 travel:['No te me vayas a olvidar de la senda. El que va mirando por la ventanilla soy yo.'],
 return:['¿Has visto cómo ha desaparecido el lince? Y yo que me creía bueno escondiéndome.'],
 home:['Aparca al lado de casa. Que te quiero enseñar una ventana.']
}
const thirdTrip={
 travel:['No te arrimes al cuartel, que como me vean con la bolsa van a querer una manzana cada uno.'],
 drive:['Para junto al primer cartel de la Senda alta. De aquí en adelante, a pie.'],
 place:['Te espero en el claro. Las manzanas de hoy corren de mi cuenta.'],
 climb:['Primero al pie de la escalera. Sube despacico, que estos tablones crujen.'],
 return:['¿Y tú cuántas le has contao? A mí me falta un dedo cada vez que llego a once.'],
 home:['Arrima el coche a mi casa, que te voy a decir dónde comprar los cebos.']
}
const towerTalk=[
 [2,'Mira por la ventana hacia las huertas.\n¿Ves las manzanas en el claro?'],
 [17,'El maíz es para el jabalí. Si ves\nla tierra removida, por ahí anda.'],
 [33,'Con un cebo te viene otro animal,\naparte de los que andan por la Vega.'],
 [48,'¡Chss! No te me asomes tanto,\nque te va a contar las puntas él a ti.']
]
const lookout=[
 [1,'Déjalo ahí. En cuanto pase un minuto y medio,\nmira al cielo por encima de la senda.'],
 [18,'Los buitres suelen venir de dos en dos.\nA veces se les junta un tercero.'],
 [37,'En cuanto metan el pico, se acabó.\nEsa pieza ya no la aprovechas.'],
 [58,'¿Sabes qué es lo malo de los prismáticos?\nQue como te pique la nariz…'],
 [77,'Ahora, despacito…\nMira por encima de las carrascas.']
]
export function huntAside(m,now){
 const ambush=m.kind==='ambush'
 if((ambush||m.kind==='poaching')&&m.phase==='wait'){
  const start=ambush?m.watchAt-AMBUSH_WAIT:m.since
  for(const [second,text] of ambush?towerTalk:lookout){
   const age=now-start-second*1000
   if(age>=0&&age<text.length*100+2250)return {speaker:HUNTER,text,age}
  }
  return
 }
 const lines=(ambush?thirdTrip:m.kind==='poaching'?secondTrip:chat)[m.phase]
 if(!lines||m.retryAt)return
 let age=now-m.since-(['shoot','take'].includes(m.phase)?3400:780)
 for(const text of lines){
  const duration=text.length*100+2200
  if(age<0)return
  if(age<duration)return {speaker:HUNTER,text,age}
  age-=duration+700
 }
}

// La plaza del Montero queda unos metros fuera del halo del encargo.
function invitation(p){
 const where=p.monteroNotice
 const next=nextHunt(p)
 if(!canStartHunt(p,next))return where?{near:true,line:where}:undefined
 if(p.huntBusy)return {near:true,line:(where?where+'. ':'')+'El Cazador está con otro vecino.'}
 if(next==='ambush')return {near:true,title:ambushTitle,action:'ambushStart',prompt:'Empezar · '+ambushTitle,
  line:where?where+'. Para la misión hay otro Montero.':'Aprende a poner cebos y a hacer una espera en la torreta.'}
 if(next==='poaching')return {near:true,title:followup,action:'poachingStart',
  prompt:'Empezar · '+followup,
  line:where?where+'. Para la misión hay otro Montero.':'Vuelve a la Vega con el Cazador para observar buitres y linces.'}
 return {near:true,prompt:'Empezar misión',action:'huntStart',
  line:where?where+'. Para la misión hay otro Montero.':
   'Aprende a cazar en la Vega y desbloquea el Montero.'}
}

function guide(p,m,car,label){
 const phase=m.phase,driving=p.vehicle===m.carId
 const next=m.kind==='poaching'
 const target=p.huntTarget||(next?HUNT_BOAR:HUNT_DEER)
 const truck=car||monteroPark
 if(m.kind==='ambush'){
  const onSteps=onHuntTower(p),low=p.x<roadEdge(p.z)+6.5
  if(phase==='place'||phase==='climb'||phase==='return'&&!driving){
   if(p.vehicle)return [truck,'car','Montero',route.leave,0]
   if(phase==='climb'){
    if(onSteps&&distance(p,TOWER)<8)return [TOWER,'load','Torreta T1','Sigue subiendo hasta el piso de la caseta.',0]
    if(low)return [pass,'load','Senda alta','Vuelve a subir por la primera senda.',1.4]
    return [stairs,'load','Escalera T1',distance(p,stairs)<3?'Sube andando por la escalera hasta el piso de arriba.':'Ve al pie de la escalera de la torreta T1.',1.1]
   }
   if(onSteps)return [stairs,'load','Bajar de T1','Baja por la escalera de la torreta.',1.1]
   if(phase==='place'){
    if(low)return [pass,'load','Senda alta','Sube a pie por la primera senda de la derecha.',1.4]
    return [BAIT,'load','Manzanas',m.canPlace?'En la mochila, pulsa «Poner» en las manzanas del Cazador.':'Ve al claro señalado frente a la torreta T1.',1.8]
   }
   if(!low&&distance(p,pass)>3)return [pass,'load','Senda alta','Vuelve por la senda hasta el Montero.',1.4]
  }
  if(phase==='wait')return [BAIT,'load','Cebo de ciervo','Espera arriba. Mira las manzanas por la ventana que da a las huertas.',0]
 }
 if(!driving&&['mount','travel','drive','return','home'].includes(phase)){
  return [truck,'car','Montero',phase==='mount'?'Sube al Montero. El Cazador te espera de copiloto.':'Vuelve a subir al Montero.',1.8]
 }
 const line=next&&phase==='crouch'?'Agáchate en el puesto, sin acercarte al jabalí.':
  next&&phase==='shoot'?'Abate solo al jabalí con la escopeta prestada. Deja la pieza en la senda.':route[phase]
 switch(phase){
  case 'travel':return [vegaTurn,'load','Desvío a la Vega',line,5.6]
  case 'drive':return [HUNT_STOP,'dump','Aparcar',line,4.7]
  case 'leave':return [truck,'car','Montero',line,0]
  case 'crouch':{
   const key=label('crouch')
   return [m.shot||HUNT_STOP,'load','Puesto de tiro',driving?route.leave:
    m.retryAt?'Se ha asustado. Volvemos al puesto.':line+(key?' · '+key:''),1.25]
  }
  case 'shoot':return [target,'deer',next?'Jabalí':'Ciervo',m.retryAt?'¡Se escapa! Si lo pierdes, repites el tiro.':line,0]
  case 'wait':{
   const ready=distance(p,m.shot)<=5&&p.stance==='crouch'
   return [m.shot,'load','Escondite',ready?'Espera en silencio. Deja el jabalí donde ha caído.':
    'Vuelve al puesto y agáchate para observar la senda.',ready?0:1.25]
  }
  case 'take':return [target,'load','Recoger ciervo',driving?route.leave:line,1.22]
  case 'load':return [truck,'load','Maletero',line,2.1]
  case 'return':return [vegaEntry,'dump','Volver a Robledo',line,5.9]
  case 'home':return [monteroPark,'dump','Casa del Cazador',line,4.8]
  default:return [truck,'car','Montero','El Cazador te espera.',1.8]
 }
}

export function createHuntMissionView(scene,driverModel,label){
 const movie=createHuntScene(scene,driverModel),light=beacon()
 let sale,companion,apples,ring
 function fieldLesson(p,m,now){
  if(m?.kind!=='ambush'||!['place','climb','wait'].includes(m.phase))return
  const placing=m.phase==='place',time=now/1000
  if(!companion){
   companion=createHunter()
   apples=baitPile({...BAIT,species:'deer'}).root
   ring=baitRing()
   apples.add(ring)
   scene.add(companion,apples)
  }
  apples.visible=!placing
  ring.material.opacity=.66+.24*Math.sin(now*.004)
  const at=placing?hillside(BAIT.x+.6,BAIT.z-2.15):{x:TOWER.x-.8,y:TOWER.y,z:TOWER.z-1}
  companion.visible=distance(p,at)<85&&(distance(p,at)>.65||Math.abs(p.y-at.y)>2)
  if(!companion.visible)return
  const yaw=placing?Math.atan2(p.x-at.x,p.z-at.z):-Math.PI/2+.24*Math.sin(time*.7)
  setAt(companion,at.x,at.y+.015,at.z,yaw)
  const b=stand(companion,time,0,placing?0:.32)
  talk(b,time,huntAside(m,now)?1:0,{wave:placing&&distance(p,at)>5?.7:0})
  hush(companion,placing?0:.5+.45*Math.sin(time*1.6))
 }
 scene.add(light.group,light.diamond)
 function hide(){
  if(companion)companion.visible=apples.visible=false
  light.group.visible=light.diamond.visible=false
  movie.hide()
  sale?.hide()
 }
 function paint(p,m,car,playing,now){
  if(companion)companion.visible=apples.visible=false
  light.group.visible=light.diamond.visible=false
  p.huntMarker=null
  if(m?.kind==='hunterSale'){
   movie.hide()
   sale??=createHunterSaleScene(scene,driverModel)
   const t=Math.max(0,(now-m.since)/1000)
   if(m.phase==='taxidermyIntro'||m.phase==='taxidermy'){
    const row=taxidermyLines(m).find(([a,b])=>a<=t&&t<b)
    const title=m.phase==='taxidermyIntro'?'El taller del Cazador':trophyLabel(m.trophy)+' · −'+m.price+' monedas'
    return {film:true,row,where:'Casa del Cazador · Huertas',title,view:sale.update(m,t,row)}
   }
   if(m.fine){
    const row=patrolLines[m.animal.species].find(([a,b])=>a<=t&&t<b)
    return {film:true,row,where:'Guardia Civil · Calle Huertas',
     title:speciesName(m.animal)+' decomisado · −'+m.fine+' monedas',view:sale.update(m,t,row)}
   }
   const row=[1.8,m.duration/1000,'El Cazador',m.remark]
   return {film:true,row:t>=row[0]?row:null,where:'Casa del Cazador · Huertas',
    title:speciesName(m.animal)+' · +'+m.price+' monedas'+(m.fee?' · Coto −'+m.fee:''),view:sale.update(m,t,row)}
  }
  sale?.hide()
  if(m?!huntingTrip(m):!p.huntEligible&&!p.huntUnlocked){movie.hide();return}
  const kindId=m?.kind??nextHunt(p),title=titles[kindId]
  if(!kindId){movie.hide();return invitation(p)}
  const lines=m&&(kindId==='ambush'?ambushLines:kindId==='poaching'?poachingLines:huntLines)[m.phase]
  if(lines){
   const t=Math.max(0,(now-m.since)/1000)
   const row=lines.find(([a,b])=>a<=t&&t<b)||lines.at(-1)
   const where=m.phase==='arrival'||m.phase==='watch'||m.phase==='bait'?'La Vega del Cubillo':'Casa del Cazador · Huertas'
   return {film:true,title,row,where,view:movie.update(m,t,row)}
  }
  movie.hide()
  fieldLesson(p,m,now)
  const [point,kind,name,line,radius]=m?guide(p,m,car,label):
   [huntHouse,p.huntBusy?'busy':'start',title,null,START_RADIUS]
  const {x,z}=point,gap=distance(p,point)
  p.huntMarker={x,z,kind,mission:kindId,label:name}
  if(playing&&gap<164){
   // Al disparar, dejar el animal libre de halos. El rombo queda por
   // encima de las cuernas y el radar sigue señalando el blanco.
   const aim=kind==='deer'
   light.group.visible=radius>0
   light.diamond.visible=aim||radius>0&&gap>(kindId==='ambush'?Math.max(radius,3):radius)
   light.update({x,z,y:(point.y??ground(x,z))+(aim?.94:0)},kind,now,radius)
  }
  if(!m)return invitation(p)
  const timer=m.phase==='wait'?Math.max(0,Math.ceil((m.watchAt-now)/1000))*1000:null
  const open=m.kind==='ambush'&&m.phase==='place'&&m.canPlace
  return {title,timer,line:line+(gap>3?'  '+Math.round(gap)+' m':''),...(open&&{action:'ambushBag',prompt:'Abrir mochila'})}
 }
 return {paint,hide}
}

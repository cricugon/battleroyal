import {football as field} from './sportsGround.js'
import {START,MOWER,DUMP,COLS,ROWS,TOTAL,HALF,CELL,INTRO_MS,OUTRO_MS,cells,isCut,cinematic,canStartMowing,atDump} from './shared/mowing.js'
import {createMowingScene} from './mowingScene.js'
import {createMowingField} from './mowingField.js'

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
const layout=`
 <section id="mission" hidden>
  <div class="jobCard" hidden>
   <canvas width="208" height="128" aria-label="Plano del césped que falta por cortar"></canvas>
   <div><h3>La primera siega <time></time></h3>
   <strong></strong><div class="jobMeter" hidden><span></span><i></i></div></div>
  </div>
  <button id="missionAction" type="button" aria-keyshortcuts="E" hidden><kbd>E</kbd><span></span></button>
  <div class="jobFilm" hidden>
   <header><span>Campo de fútbol <i></i></span> La primera siega</header>
   <button id="missionSkip" type="button" aria-keyshortcuts="Space">
    <kbd>Espacio</kbd> Saltar <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5l9 7-9 7zm10 0 9 7-9 7z"/></svg>
   </button>
   <div><b>Alguacil</b><p></p></div>
  </div>
  <div class="jobReward" role="status" hidden>
   <small>La primera siega</small>
   <h2>Misión superada</h2><strong></strong><p></p><span></span>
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

export function createMissionView(scene,send,cancel,label){
 const movie=createMowingScene(scene),fieldView=createMowingField(scene)
 document.getElementById('hud').insertAdjacentHTML('beforeend',layout)
 const root=document.getElementById('mission'),find=s=>root.querySelector(s)
 const card=find('.jobCard'),film=find('.jobFilm'),button=find('#missionAction'),banner=find('.jobReward')
 const skipButton=find('#missionSkip'),subtitle=find('.jobFilm p')
 const instruction=find('.jobCard strong'),timer=find('time'),meter=find('.jobMeter'),bar=find('.jobMeter i')
 const stats=find('.jobMeter span'),map=find('canvas'),g=map.getContext('2d')
 const exit=document.createElement('button')
 exit.id='missionCancel'
 exit.textContent='Abandonar misión'
 exit.hidden=true
 document.querySelector('#pausemenu .footmenu').before(exit)
 exit.onclick=cancel
 let action,until=0,lastPaint=-Infinity
 function act(){
  if(!action||root.hidden||button.hidden)return false
  send(action)
  return true
 }
 button.onclick=act
 function skip(){
  if(!root.hidden&&!film.hidden)send('missionSkip')
 }
 skipButton.onclick=skip
 function finish(result){
  const {coins,elapsed,best,xp,level,runs,first,individual,error}=result
  until=performance.now()+9000
  const summary=individual?'Individual   ·   Césped 100 %':error?'No se pudo confirmar la recompensa':
   '+'+coins+' monedas'+(xp?'   +'+xp+' XP':'')+'   ·   Nivel '+level
  write(find('.jobReward strong'),summary)
  write(find('.jobReward p'),(individual?'Tiempo ':'Césped 100 %   ·   ')+clock(elapsed)+(best?'   ·   Récord '+clock(best):''))
  const achievement=first?'Primera victoria':elapsed===best?'Mejor tiempo':'Completada '+runs+' veces'
  write(find('.jobReward span'),error?'':achievement)
 }
 function hide(){
  root.hidden=true
  action=null
  movie.hide()
  fieldView.hide()
  document.body.classList.remove('missionMovie','missionTask')
 }
 function paint(p,m,car,busy,playing,now){
  exit.hidden=!m||cinematic(m)
  const filmOn=cinematic(m)
  document.body.classList.toggle('missionMovie',filmOn&&playing)
  document.body.classList.toggle('missionTask',!!m&&!filmOn&&playing)
  root.hidden=!playing
  film.hidden=!filmOn
  action=null
  button.hidden=true
  card.hidden=true
  if(m?.phase==='intro')until=0
  banner.hidden=filmOn||performance.now()>=until
  if(filmOn){
   fieldView.hide()
   p.missionMarker=null
   const age=Math.max(0,(now-m.since)/1000)
   const lines=dialogue[m.phase]
   const [start,end,text]=lines.find(row=>age<row[1])||lines.at(-1)
   const reveal=end-start-readingPause
   const shown=Math.min(text.length,Math.ceil(text.length*(age-start)/reveal))
   // Reservar el espacio de las letras restantes para que no se desplacen
   // las palabras que el jugador ya está leyendo, incluso en vertical.
   const visible=text.slice(0,shown)
   if(subtitle.textContent!==visible){
    subtitle.textContent=visible
    subtitle.dataset.rest=text.slice(shown)
   }
   write(skipButton.firstElementChild,label('skip')||'Espacio')
   return movie.update(m.phase,age,age-start,end-readingPause-age)
  }
  movie.hide()
  const driving=!!car&&car.driver!=null
  let point=START,kind=busy?'busy':'start',line='',prompt=''
  if(!m){
   if(canStartMowing(p)){
    line=busy?'Otro jugador está segando el campo.':'El alguacil necesita ayuda en el campo.'
    if(!busy){prompt='Empezar misión';action='missionStart'}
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
  p.missionMarker=point?{x:point.x,z:point.z,kind}:null
  fieldView.paint(m?.cut,point&&distance(point,p)<160?point:null,kind,now)
  if(!line)return
  card.hidden=false
  timer.hidden=!m
  write(instruction,line+(m&&point&&!action?'  '+Math.round(distance(p,point))+' m':''))
  map.hidden=meter.hidden=!m||!m.count&&m.phase==='board'
  if(m){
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
 }
 return {act,skip,paint,hide,finish,get prompted(){return !!action&&!root.hidden}}
}

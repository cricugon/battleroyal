import {mediaLoop} from './mediaLoop.js'
import {tractors} from './shared/navaShop.js'

export const hasCarRadio=car=>!car.farmModel||!!tractors[car.farmModel]?.radio

// Se decodifica una sola copia de cada canción. La emisora general usa
// la hora del servidor y cada máquina cuenta desde su primera subida.
export function missionStation(car,stations){
 if(car?.mini)return stations.mini
 if(car?.mower)return stations.mower
 if(car?.pickup)return stations.pickup
 if(car?.cupra)return stations.cupra
 if(car?.montero)return stations.montero
 if(car?.investor)return stations.investor
 if(car?.crayfish)return stations.crayfish
}

// Las dos pistas miden −9,9 y −17,4 LUFS. Igualar la sonoridad a la
// emisora general sin volver a comprimir los MP3 ni mezclar las pistas.
export function cupraPlaylist({tangana,bisbal}){
 const tracks=[
  {url:tangana,title:'Demasiadas Mujeres · C. Tangana',duration:152.25,gain:.85},
  {url:bisbal,title:'Ave María · David Bisbal',duration:209.05,gain:2.02}
 ]
 return {tracks,period:tracks.reduce((ms,s)=>ms+s.duration*1000,0)}
}

// Mismo reloj para el salpicadero, el conductor y cualquiera que se
// acerque al coche en mitad de una canción, incluso estando aparcado.
function currentTrack(list,elapsed){
 if(!list?.tracks)return {station:list,position:elapsed}
 let position=elapsed%list.period
 for(const [i,station] of list.tracks.entries()){
  const left=station.duration*1000-position
  if(left>0)return {station,position,next:left<15000&&list.tracks[(i+1)%list.tracks.length]}
  position=-left
 }
}

export function radioTitle(list=globalThis.robledoRadio,elapsed=0){
 const {station:radio}=currentTrack(list,elapsed)
 if(!radio?.url||radio.retryAt)return 'Sin señal'
 return radio.buffer||radio.playing?radio.title:'Sintonizando…'
}

async function loadRadio(ctx,radio){
 radio.retryAt=0
 const request=new AbortController()
 const timeout=setTimeout(()=>request.abort(),15000)
 try{
  const response=await fetch(radio.url,{signal:request.signal})
  if(!response.ok)throw Error('Radio '+response.status)
  const file=await response.arrayBuffer()
  // Decode once at a fixed sample rate, halving memory on 48 kHz mobiles.
  const decoder=globalThis.OfflineAudioContext?new OfflineAudioContext(2,1,24000):ctx
  const buffer=await decoder.decodeAudioData(file)
  if(!buffer.duration)throw Error('Audio vacío')
  radio.buffer=buffer
  return buffer
 }catch{
  radio.retryAt=Date.now()+60000
 }finally{
  clearTimeout(timeout)
  radio.loading=null
 }
}

export function tuneRadio(ctx,radio=globalThis.robledoRadio){
 if(radio?.tracks)radio=radio.tracks[0]
 if(!radio?.url||radio.stream||Date.now()<radio.retryAt)return
 if(radio.buffer)return radio.buffer
 return radio.loading??=loadRadio(ctx,radio)
}

function output(ctx,bus){
 const gain=ctx.createGain(),pan=ctx.createStereoPanner?.()
 gain.gain.value=0
 gain.connect(pan||bus)
 pan?.connect(bus)
 function move(level,side){
  gain.gain.setTargetAtTime(level,ctx.currentTime,.046)
  pan?.pan.setTargetAtTime(side,ctx.currentTime,.045)
 }
 function stop(sources,immediate){
  const t=ctx.currentTime
  gain.gain.setTargetAtTime(0,t,.016)
  for(const source of sources)source.stop(immediate?t:t+.1)
 }
 return {gain,move,stop}
}

function radioOutput(ctx,bus,station){
 const audio=output(ctx,bus),filter=ctx.createBiquadFilter()
 filter.type='lowpass';filter.Q.value=-3
 filter.connect(audio.gain)
 function move(level,pan=0){
  // Desde fuera, las ventanillas amortiguan los agudos con la distancia.
  filter.frequency.setTargetAtTime(900+11000*level**1.5,ctx.currentTime,.055)
  audio.move(.56*level*(station?.gain??1),pan)
 }
 return {filter,move,stop:audio.stop}
}

export function createRadioStream(ctx,bus,station,now,onState){
 const {filter,move}=radioOutput(ctx,bus,station)
 const loop=mediaLoop(ctx,filter,station.url,{now,periodMs:station.duration*1000,onState})
 return {
  move(level,pan){move(level,pan);loop(true)},
  stop:immediate=>loop(false,immediate)
 }
}

export function playRadio(ctx,bus,buffer,serverTime,station=globalThis.robledoRadio,fromStart=false){
 const audio=radioOutput(ctx,bus,station),source=ctx.createBufferSource()
 const start=ctx.currentTime
 // Different MP3 decoders may keep different amounts of trailing padding.
 // Even one sample's difference would drift badly over millions of loops.
 const duration=station?.duration||buffer.duration,begin=station?.loopStart||0
 source.buffer=buffer;source.loop=true;source.loopStart=begin;source.loopEnd=duration
 source.connect(audio.filter)
 const offset=serverTime<duration*1000?serverTime/1000:
  begin+((serverTime-begin*1000)%((duration-begin)*1000))/1000
 source.start(start,fromStart?0:offset)
 return {
  drift:time=>Math.abs((time-serverTime)/1000-(ctx.currentTime-start)),
  move:audio.move,
  stop:immediate=>audio.stop([source],immediate)
 }
}

// El hidropedal retoma el reloj y la pista del Ribera entre planos y lances.
export function createPedaloRadio(ctx,buses,track){
 let radio,attempt,first
 function stop(){
  if(!radio)return
  radio.stop()
  radio=null
  buses.guitar.gain.setTargetAtTime(1,ctx.currentTime,.25)
 }
 return function update(m,now,enabled){
  const lesson=m?.kind==='fishing'&&(m.lake||m.phase==='invite')
  if(!lesson||attempt!==m.started){
   stop()
   attempt=lesson?m.started:null
   first=true
  }
  if(!lesson||!enabled)return stop()
  if(!track.buffer)tuneRadio(ctx,track)
  if(!m.lake||radio||!track.buffer)return
  const age=Math.max(0,now-(m.radioStartedAt??m.boardedAt))
  radio=playRadio(ctx,buses.radio,track.buffer,age,track,first&&age<1000)
  first=false
  radio.move(.95)
  buses.guitar.gain.setTargetAtTime(.03,ctx.currentTime,.13)
 }
}

// Sixty-four slightly uneven combustion pulses. At the reference rate
// (1440 rpm), a four-cylinder four-stroke engine fires 48 times per second.
function cylinders(ctx){
 const buffer=ctx.createBuffer(1,64*400,19200),data=buffer.getChannelData(0)
 // Reuse the same pulse shape, so the first ignition does not need to
 // evaluate six oscillators for every sample of the loop on a phone.
 const attack=new Float32Array(1280),body=new Float32Array(1280),rasp=new Float32Array(1280)
 for(let n=0;n<attack.length;n++){
  const phase=2*Math.PI*n/400
  attack[n]=Math.min(1,n/13)*Math.exp(-n/325)
  body[n]=.48*Math.sin(phase)+.32*Math.sin(2*phase)+.19*Math.sin(3*phase+.3)
  rasp[n]=.19*Math.sin(5*phase)+.086*Math.sin(7*phase)
 }
 for(let i=0;i<64;i++){
  const start=i*400+Math.floor(Math.random()*9)
  const pressure=[1,.87,.94,.8][i%4]*(.93+Math.random()*.14)
  for(let n=0;n<attack.length;n++){
   const envelope=pressure*attack[n],noise=.18*(Math.random()-.5)
   data[(start+n)%data.length]+=envelope*(body[n]+(rasp[n]+noise)*envelope)
  }
 }
 // Remove the positive DC offset from the fast attack of each pulse.
 const mean=data.reduce((sum,v)=>sum+v,0)/data.length
 for(let i=0;i<data.length;i++)data[i]-=mean
 return buffer
}

function engine(ctx,bus,sample,noise,speed,distance,mini,tractor){
 const audio=output(ctx,bus),motor=ctx.createBufferSource(),road=ctx.createBufferSource()
 const tyres=ctx.createGain(),filter=ctx.createBiquadFilter()
 const start=ctx.currentTime
 let last=start,previous=speed,range=distance
 filter.type='bandpass';filter.Q.value=.7
 tyres.gain.value=0
 motor.buffer=sample;road.buffer=noise;motor.loop=road.loop=true
 motor.connect(audio.gain);road.connect(filter);filter.connect(tyres);tyres.connect(audio.gain)
 motor.playbackRate.value=.58
 motor.start(start,Math.random()*sample.duration)
 road.start(start,Math.random()*noise.duration)
 function move(v,d,level,side,integrity=100){
  const t=ctx.currentTime,dt=Math.max(.025,t-last)
  const load=Math.min(1,Math.max(0,(v-previous)/(dt*4)))
  const doppler=1+Math.min(.075,Math.max(-.075,(range-d)/(dt*343)))
  // El diésel gira más despacio y sin cambios de marcha. Las orugas
  // resuenan a frecuencias más bajas que el roce de los neumáticos.
  // Marchas largas por encima de 100 km/h para no llevar el motor a 9.000 rpm.
  const gear=v<7.6?356:v<12.5?208:v<28?150:v<40?122:97
  const rev=mini||tractor?745+v*173+360*load:830+v*gear+480*load
  const ignition=d<5&&v<1?800*Math.max(0,1-(t-start)*1.7):0
  // An uneven idle and brief misfires on a failing motor. Reuse its
  // existing voice so damage never needs another continuous audio loop.
  const wear=Math.max(0,1-integrity/50)
  const miss=wear?wear*(.5+.5*Math.sin(15*t+1.6*Math.sin(5.7*t)))**3:0
  motor.playbackRate.setTargetAtTime((rev+ignition)*doppler*(1-.28*miss)/1440,t,wear?.046:.105)
  filter.frequency.setTargetAtTime(mini?268+v*31:590+v*62,t,.09)
  tyres.gain.setTargetAtTime((mini?.039:.016)*v,t,.08)
  audio.move((.135+.07*load+.004*v)*level*(1-.64*miss),side)
  last=t;previous=v;range=d
 }
 return {move,stop:immediate=>audio.stop([motor,road],immediate)}
}

const fade=(distance,reach)=>Math.max(0,1-distance/reach)**2/(1+(distance/14)**2)

export function createCarAudio(ctx,buses,white,stations={}){
 const engines=new Map()
 let stream,serverTime
 let sample,radio,radioId,selected,fromStart=false,next=0
 function stopRadio(immediate){
  if(!radio)return
  radio.stop(immediate);radio=null
  buses.guitar.gain.setTargetAtTime(1,ctx.currentTime,.28)
 }
 function stop(){
  for(const voice of engines.values())voice.stop(true)
  engines.clear();stopRadio(true);fromStart=false;next=0
 }
 function update(cars,listener,ownId,time=Date.now(),hearMotors=true,hearRadio=true){
  const t=ctx.currentTime
  if(t<next)return
  next=t+.032
  const near=[],c=Math.cos(listener.yaw),s=Math.sin(listener.yaw)
  let machine
  for(const car of cars){
   if(car.destroyed)continue
   const own=ownId===car.id
   if(own&&!hasCarRadio(car))hearRadio=false
   const parked=car.driver===null&&(!own||car.montero)
   const station=missionStation(car,stations)
   const playing=station&&car.radioStartedAt!=null
   if(parked&&!playing)continue
   const x=car.x-listener.x,z=car.z-listener.z
   const dy=car.y!=null&&listener.y!=null?car.y-listener.y:0
   const d=own?0:Math.hypot(x,z,dy)
   if(d>=58)continue
   const voice={car,own,station,d,pan:own?0:.93*(x*c-z*s)/Math.max(1.5,d)}
   // Al bajar se apaga el motor, pero la música sigue en la máquina.
   // En cabina se escucha el vehículo propio y a pie la máquina más cercana.
   if(playing&&d<42&&(own||ownId==null)&&(!machine||d<machine.d))machine=voice
   if(!parked)near.push(voice)
  }
  // Bound the number of motor voices, even in a crowded spawn area.
  near.sort((a,b)=>a.d-b.d)
  if(near.length>5)near.length=5
  for(const [id,voice] of engines){
   if(hearMotors&&near.some(n=>n.car.id===id))continue
   voice.stop();engines.delete(id)
  }
  let power=0,moment=0
  for(const {car,own,station,d,pan} of near){
   if(hearMotors){
    const speed=Math.abs(car.speed)
    if(!engines.has(car.id)){
     sample??=cylinders(ctx)
     engines.set(car.id,engine(ctx,buses.ambience,sample,white,speed,d,car.mini,!!car.farmModel))
    }
    engines.get(car.id).move(speed,d,own?.76:fade(d,58),pan,car.integrity)
   }
   if(station||!hasCarRadio(car))continue
   const weight=(own?1:.56*fade(d,42))**2
   power+=weight;moment+=weight*pan
  }
  const id=machine?.car.id
  const elapsed=machine?Math.max(0,time-machine.car.radioStartedAt):time
  const {station,position,next:upcoming}=currentTrack(machine?.station??globalThis.robledoRadio,elapsed)
  if(id!==radioId||selected!==station){
   stopRadio()
   radioId=id
   selected=station
   // Compensar el primer fotograma y la latencia de carga del conductor.
   // En el Montero las dos plazas deben oír el mismo instante, aunque
   // sus móviles terminen de descargar la pista en momentos distintos.
   fromStart=hearRadio&&machine?.own&&!machine.car.montero&&elapsed<1000
  }
  if(!hearRadio||(!machine&&!power)){stopRadio();fromStart=false;return}
  if(station?.stream){
   // Una sola emisión para el tráfico, los turismos, el Vespino y el tractor.
   if(Date.now()<station.retryAt)return stopRadio(true)
   serverTime=time
   stream??=createRadioStream(ctx,buses.radio,station,()=>serverTime,state=>{
    station.playing=state==='playing'
    station.retryAt=state==='error'?Date.now()+15000:0
   })
   radio=stream
  }else{
   if(!station?.buffer){tuneRadio(ctx,station);return}
   if(upcoming&&!upcoming.buffer)tuneRadio(ctx,upcoming)
   if(radio&&radio.drift(position)>.25)stopRadio()
   if(!radio){
    radio=playRadio(ctx,buses.radio,station.buffer,position,station,fromStart)
    fromStart=false
   }
  }
  const level=machine?(machine.own?1:.56*fade(machine.d,42)):Math.min(1,Math.sqrt(power))
  radio.move(level,machine?machine.pan:level===1?0:moment/power)
  buses.guitar.gain.setTargetAtTime(Math.max(.03,1-level*2),t,.13)
 }
 return {update,stop}
}

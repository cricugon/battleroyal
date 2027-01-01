import {mapTrees as trees} from './world.js'
import {createMix,isMuted,toggleMute} from './audioMix.js'
import {makeWeather,makeTones} from './audioSamples.js'
import {chainsawAudio} from './chainsawSound.js'
import {aviarySound} from './aviarySound.js'
import {createCarAudio,createPedaloRadio,cupraPlaylist,missionStation,radioTitle as trackTitle,tuneRadio} from './carSound.js'
import {charangaMix,createFiestaAudio} from './fiestaAudio.js'
import {createBarAudio} from './barAudio.js'
import {insideBar} from './shared/barNuevo.js'
import {insideChurch} from './shared/church.js'
import fiestaUrl from './assets/ferial.mp3'
import miniUrl from './assets/radio/rise-up-radio-edit.mp3'
import mowerUrl from './assets/radio/baila-conmigo.mp3'
import pickupUrl from './assets/radio/como-antes.mp3'
// La primera escucha parte de cero. Las vueltas siguientes omiten el
// silencio de los extremos del MP3 sin modificar el archivo original.
const stations={
 investor:{url:SOUND_TRACKS.pedalo,title:'Ella y Yo · Aventura y Don Omar',loopStart:.35},
 mini:{url:miniUrl,title:'Rise Up · Radio Edit',loopStart:1.05,duration:169.3},
 // La grabación de Baila Conmigo suena 2,4 LU más alta que Rise Up.
 mower:{url:mowerUrl,title:'Baila Conmigo · Dayvi, Víctor Cárdenas y Kelly Ruiz',loopStart:.1,duration:189.65,gain:.76},
 // Como Antes está 8 LU por debajo de la emisora de los turismos.
 pickup:{url:pickupUrl,title:'Como Antes · Nani Cortés',loopStart:.3,duration:245.6,gain:2.5},
 // El tema termina a los 173 s. Evitar la cola del videoclip al repetir.
 montero:{url:SOUND_TRACKS.montero,title:'Una Paloma Blanca · Los Calis x Chocano',loopStart:.23,duration:173.05,gain:.78},
 // La banda sonora de Axel está unos 4 LU por debajo de Radio Robledo.
 crayfish:{url:SOUND_TRACKS.crayfish,title:'El Hombre y la Tierra · Banda sonora original',duration:188.7,gain:1.55},
 cupra:cupraPlaylist(SOUND_TRACKS)
}
let ctx,buses,tones,vehicles,saws,aviaries,nextBird=0
let weather,wetPavement=0,birds=1
let barAudio,inBar=false,paused=true,stationTime
const limit=v=>Math.min(1,Math.max(0,v))

function treeSound(player){
 let level=0,dx=0,dz=0
 for(const [x,z,r] of trees){
  const u=x-player.x,v=z-player.z,d2=u*u+v*v
  if(d2>900)continue
  const weight=r*r*(1-d2/900)**2/(12+d2)
  level+=weight;dx+=weight*u;dz+=weight*v
 }
 const norm=Math.max(1,Math.hypot(dx,dz))
 weather.dx=dx/norm;weather.dz=dz/norm
 weather.foliage=Math.sqrt(level/(.3+level))
}

export function updateWeatherAudio(w,player){
 const inside=!paused&&!charangaPlaying&&insideBar(player)
 if(inside&&!inBar){
  stopCarAudio()
  barAudio??=createBarAudio(ctx,buses,SOUND_TRACKS,()=>stationTime())
 }
 if(inside||inBar)barAudio(inside,isMuted)
 inBar=inside
 const shelter=inside||!!player.tunnel||insideChurch(player)
 wetPavement=shelter?0:limit(w.wet)
 birds=shelter?0:limit(1-w.rain*3.5)*limit((10-w.wind)/4)
 if(!weather||isMuted()||ctx.state!=='running')return
 const t=ctx.currentTime
 if(t<weather.next)return
 weather.next=t+.045
 if(t>=weather.nextTrees){
  treeSound(player);weather.nextTrees=t+.28
 }
 const c=Math.cos(player.yaw),s=Math.sin(player.yaw),g=limit(w.wind/11)
 const pan=(w.wz*s-w.wx*c)/Math.max(.1,w.wind)
 const rustle=.86+.087*Math.sin(w.time*5.4)+.053*Math.sin(w.time*9.15)
 const rain=Math.sqrt(limit(w.rain)),open=shelter?.21:1
 weather.air(t,open*(.047+.145*g),147+g*311,.34*pan)
 weather.leaves(t,open*weather.foliage*rustle*(.008+.063*g),2460+g*2610,.47*(weather.dx*c-weather.dz*s))
 weather.rain(t,open*rain*.111,shelter?1340:3880+rain*2910)
 weather.drops(t,(shelter?.035:1)*rain*.41,4460+rain*2390)
}

export function audio(now=Date.now){
 if(!window.AudioContext)return;
 stationTime=now
 if(!ctx){
 ctx=new AudioContext();buses=createMix(ctx)
 tones=makeTones(ctx,buses,isMuted)
 vehicles=createCarAudio(ctx,buses,tones.white,stations)
 weather=makeWeather(ctx,buses)
 }
 paused=false
 buses.world.gain.value=1
 ctx.resume()
}
// Motor de dos tiempos. No se crean nodos de audio hasta que hay piloto.
export function kartMotor(){
 if(!ctx)return
 const wave=ctx.createOscillator(),exhaust=ctx.createBiquadFilter(),level=ctx.createGain()
 wave.type='sawtooth'
 level.gain.value=0
 wave.connect(exhaust).connect(level).connect(buses.ambience)
 wave.start()
 return k=>{
  const t=ctx.currentTime
  if(!k){level.gain.setTargetAtTime(0,t,.018);wave.stop(t+.12);wave.onended=()=>level.disconnect();return}
  const rpm=Math.min(1,Math.abs(k.speed)/28+k.gas*.09+k.wheelspin*.16)
  wave.frequency.setTargetAtTime(44+rpm*140+Math.sin(t*35)*1.5,t,.058)
  exhaust.frequency.setTargetAtTime(200+rpm*470+k.gas*270,t,.045)
  level.gain.setTargetAtTime(.052+.052*k.gas,t,.045)
 }
}
export function radioMuted(){return isMuted('radio')}
export function radioStation(car){
 return missionStation(car,stations)??globalThis.robledoRadio
}
export function radioTitle(car,station=radioStation(car)){
 const age=car?.radioStartedAt==null||!stationTime?0:Math.max(0,stationTime()-car.radioStartedAt)
 return trackTitle(station,age)
}
export function prepareMissionRadio(vehicle){
 if(ctx&&!radioMuted())tuneRadio(ctx,stations[vehicle])
}
export function carAudio(cars,listener,ownId,serverTime){
 if(!vehicles||inBar||charangaPlaying)return
 if(ctx.state!=='running'||isMuted())return stopCarAudio()
 vehicles.update(cars,listener,ownId,serverTime,!isMuted('ambience'),!radioMuted())
}
export function stopCarAudio(){vehicles?.stop()}
let pedalo
export function pedaloMusic(m,now,playing){
 if(!ctx)return
 if(!pedalo&&m?.kind!=='fishing')return
 pedalo??=createPedaloRadio(ctx,buses,stations.investor)
 pedalo(m,now,playing&&!paused&&!radioMuted()&&ctx.state==='running')
}
let fairAudio
export function fiestaMusic(age,preload){
 if(!ctx||radioMuted()||age==null&&!preload)return fairAudio?.()
 fairAudio??=createFiestaAudio(ctx,buses,fiestaUrl)
 fairAudio(age,preload)
}
let charangaAudio,charangaPlaying=false
export function charangaMusic(age,preload=false){
 if(age!=null&&!charangaPlaying)stopCarAudio()
 charangaPlaying=age!=null
 if(!ctx||radioMuted()||age==null&&!preload)return charangaAudio?.()
 charangaAudio??=createFiestaAudio(ctx,buses,SOUND_TRACKS.charanga,charangaMix)
 charangaAudio(age,preload)
}
export function sheepdogBark(distance){
 if(tones&&ctx?.state==='running'&&!isMuted('ambience'))bark(distance)
}
export function mute(){
 const muted=toggleMute()
 if(muted)aviaries?.stop()
 if(muted)stopCarAudio()
 if(inBar)barAudio(true,isMuted,true)
 return muted
}
export function quiet(keepVoice=false){
 paused=true
 aviaries?.stop()
 saws?.()
 stopCarAudio()
 barAudio?.(false,isMuted,true)
 inBar=false
 if(buses)buses.world.gain.value=0
 if(ctx&&!keepVoice)ctx.suspend()
}
export function bang(){tones?.bang()}
export function sawSound(me,players,now){
 if(!me||ctx?.state!=='running'||paused||isMuted('effects'))return saws?.()
 if(!saws){
  if(!me.swing?.chainsaw&&!players.some(p=>p.farmGesture?.action==='chainsaw'))return
  saws=chainsawAudio(ctx,buses.effects)
 }
 saws(me,players,now)
}
export function chopSound(distance,fall,chainsaw=false){
 if(distance>38||ctx?.state!=='running'||paused||isMuted('effects'))return
 const v=1/(1+.24*distance)
 if(!chainsaw){
  tones.tone(4700,620,.72*v,.095,0,true)
  tones.tone(350,183,.55*v,.17)
  tones.tone(155,76,.58*v,.21,.012)
 }
 if(!fall)return
 // Las fibras crujen antes de que la copa toque el suelo.
 for(const t of [.18,.27,.39,.45,.71,.85,1.08])tones.tone(2100,180,.28*v,.184,t,true)
 tones.tone(1340,380,.36*v,.94,1.3,true)
 tones.tone(162,37,.91*v,.5,1.89)
 tones.tone(2800,160,.75*v,.47,1.89,true)
}
export function pickaxeSound(distance){
 if(distance>38||ctx?.state!=='running'||paused||isMuted('effects'))return
 const level=1/(1+.24*distance)
 // Golpe de acero, resonancia breve del pico y caída de las esquirlas.
 tones.tone(6500,1150,.71*level,.085,0,true)
 tones.tone(232,68,.65*level,.136)
 tones.tone(1730,1610,.17*level,.225,.005)
 tones.tone(3156,3012,.074*level,.29,.007)
 for(const t of [.28,.32,.49,.63])tones.tone(2350,370,.19*level,.098,t,true)
}
export function knockSound(distance,together=1){
 if(ctx?.state!=='running'||paused||isMuted('effects'))return
 // Ataque seco de los nudillos, cuerpo grave y dos resonancias de la
 // madera. El tapete apaga pronto los agudos y deja vibrar el tablero.
 const level=.68/((1+.24*distance)*together**.8)
 tones.tone(3360,470,level,.095,0,true)
 tones.tone(174,73,level,.21)
 tones.tone(241,209,level*.37,.26,.003)
 tones.tone(465,410,level*.16,.16,.008)
}
export function phoneTone(cue){
 if(ctx?.state==='running'&&!isMuted('alerts'))tones.phoneTone(cue)
}
export function swingSound(weapon,hit,distance=0){
 if(!tones||distance>12)return
 const knife=weapon==='knife',volume=1/(1+distance*.48)
 tones.tone(knife?3900:1450,270,.14*volume,.17,0,true)
 if(hit){
  tones.tone(knife?180:125,47,.45*volume,.16,.105)
  tones.tone(knife?2500:700,130,.4*volume,.13,.106,true)
 }
}
export function bump(d,damage){
 if(!tones||d>36)return
 const v=(.22+.33*damage/100)/(1+d/5)
 tones.tone(138,35,v,.21)
 tones.tone(580,90,v*.68,.16,0,true)
}
export function carExplosion(distance){
 if(ctx?.state!=='running'||isMuted('effects')||!Number.isFinite(distance))return
 const d=Math.max(0,distance),level=limit((180-d)/50)/(1+d/18)
 if(level<.002)return
 // One pressure wave, a low rumble and a softer reflection off the houses.
 // The metallic debris loses its treble faster than the initial impact.
 const close=level/(1+d/30)
 tones.tone(4600/(1+d/35),180,.94*level,.34,0,true)
 tones.tone(148,31,.65*level,.86,.009)
 tones.tone(755,56,1.22*level,1.72,.035,true)
 tones.tone(1260,79,.49*level,1.19,.175,true)
 if(close>.025){
  tones.tone(8500,1100,.29*close,.19,.12,true)
  tones.tone(1270,810,.086*close,.33,.32)
  tones.tone(5650,620,.18*close,.25,.49,true)
 }
}
export function mag(){tones?.mag()}
export function foot(){tones?.foot(wetPavement)}
export function ambience(listener,clips){
 if(paused||ctx?.state!=='running'||isMuted('ambience'))return aviaries?.stop()
 if(listener?.cabins&&clips){
  aviaries??=aviarySound(ctx,buses.ambience,clips)
  if(aviaries.update(listener))return
 }else aviaries?.stop()
 if(ctx.currentTime>nextBird){
  nextBird=ctx.currentTime+2.6+Math.random()*6.2
  if(birds>0){
   const f=2300+Math.random()*900
   tones.birdTone(f,f*1.36,.018*birds,.17);tones.birdTone(f*1.1,f*.92,.016*birds,.18,.16)
   if(Math.random()<.54)tones.birdTone(f,f*1.4,.011*birds,.158,.38)
  }
 }
}
export function distant(distance){
 if(!ctx||distance>160)return
 const v=.51/(1+distance*.09)
 tones.tone(2600,183,v,.25,0,true)
 tones.tone(139,52,v,.285)
 tones.tone(783,215,v*.58,.56,.11,true)
}

export function alertTone(danger){
 if(ctx?.state==='running')tones.alertTone(danger)
}

// Follow the jets on the same timeline as the formation, including a
// reconnect during the pass. One continuous noise source per formation.
function engine(){
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
 const pan=ctx.createStereoPanner?.()
 source.buffer=tones.white;source.loop=true;source.start()
 gain.gain.value=0
 filter.type='lowpass'
 source.connect(filter);filter.connect(gain);gain.connect(pan||buses.effects)
 pan?.connect(buses.effects)
 function move(s,p){
  const dx=s.x+72*(1-s.remaining/1000)-p.x,dz=s.z-p.z
  const distance=Math.hypot(dx,dz,49),now=ctx.currentTime
  const level=.9*Math.min(1,(5000-s.remaining)/1350,(s.remaining+3500)/1000)/(1+(distance/102)**2)
  gain.gain.setTargetAtTime(Math.max(0,level),now,.08)
  filter.frequency.setTargetAtTime(370+level*1100,now,.08)
  source.playbackRate.setTargetAtTime(1-.22*dx/distance,now,.05)
  if(pan)pan.pan.setTargetAtTime((dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/distance,now,.04)
 }
 return {move,stop(){source.stop();gain.disconnect();pan?.disconnect()}}
}

function blast(d){
 const volume=1/(1+d/68)
 for(let i=0;i<4;i++){
  const delay=i*.083,v=volume/(1+i*.7)
  tones.tone(4100,90,v*1.12,.7,delay,true)
  tones.tone(124,29,v*.48,.86,delay)
  tones.tone(515,55,v*1.2,1.66,delay+.04,true)
 }
}
function bark(d){
 const level=.27/(1+d/11),pitch=330+Math.random()*90
 for(let i=1;i<=5;i++)tones.tone(pitch*i,132*i,level/i,.21)
 tones.tone(1560,440,level,.24,0,true)
}

export function supportAudio(){
 const sounds=new Map()
 let nextBark=0
 function reset(){
  for(const entry of sounds.values())entry.jet.stop()
  sounds.clear()
 }
 function sync({strikes,dogs},p){
  if(!ctx||ctx.state!=='running'||isMuted()){
   if(sounds.size)reset()
   return
  }
  for(const [id,entry] of sounds)if(!strikes.some(s=>s.id===id)){
   entry.jet.stop();sounds.delete(id)
  }
  for(const s of strikes){
   let entry=sounds.get(s.id)
   if(!entry){
    entry={jet:engine(),hit:s.remaining< -350}
    sounds.set(s.id,entry)
   }
   entry.jet.move(s,p)
   const d=Math.hypot(s.x-p.x,s.z-p.z)
   if(s.remaining>0&&s.remaining<1700&&!entry.fall){
    entry.fall=true
    tones.tone(1380,380,.083/(1+d/63),s.remaining/1000)
   }
   if(s.remaining<=0&&!entry.hit){entry.hit=true;blast(d)}
  }
  if(dogs.length&&ctx.currentTime>=nextBark){
   let d=50
   for(const dog of dogs)d=Math.min(d,Math.hypot(p.x-dog.x,p.z-dog.z))
   if(d<50)bark(d)
   nextBark=ctx.currentTime+(d<10?.38:.85)+Math.random()*.55
  }
 }
 return {sync,reset}
}

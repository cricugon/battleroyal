import {barVoiceOutput,isMuted} from '../audioMix.js'
import {voiceDistanceSq,voiceRadius} from '../shared/voiceRange.js'

// Medir antes de aplicar la distancia para que el indicador también funcione
// al fondo del salón. Una breve reserva evita parpadeos entre sílabas.
function speaking(voice,now){
 const {meter,data}=voice
 meter.getFloatTimeDomainData(data)
 let power=0
 for(let i=0;i<data.length;i++)power+=data[i]*data[i]
 if(power>data.length*.012**2)voice.until=now+.3
 return now<voice.until
}

function connect(voice,{ctx,master}){
 const source=voice.media?ctx.createMediaStreamSource(voice.media):ctx.createGain()
 const meter=ctx.createAnalyser()
 meter.fftSize=2048
 source.connect(meter)
 Object.assign(voice,{source,meter,data:new Float32Array(meter.fftSize)})
 if(voice.local)return // El micrófono propio nunca vuelve al altavoz.

 // Chromium necesita que un elemento reproduzca la pista WebRTC para
 // entregar muestras al grafo. Solo debe oírse la salida de Web Audio.
 let audio
 if(voice.media){
  audio=new Audio()
  audio.muted=true
  audio.playsInline=true
  audio.srcObject=voice.media
  audio.play().catch(()=>{voice.blocked=true})
 }
 const gain=ctx.createGain(),pan=ctx.createStereoPanner?.()
 gain.gain.value=0
 source.connect(gain)
 gain.connect(pan??master)
 pan?.connect(master)
 Object.assign(voice,{audio,gain,pan,level:0})
}

function position(voice,listener,player,d,level,now){
 // Pleno volumen hasta 2 m y un 18 % a 10 m.
 const volume=level*Math.min(1,(voiceRadius-d)/4)/(1+.07*Math.max(0,d-2)**2)
 if(Math.abs(volume-voice.level)>.002||!voice.level){
  voice.gain.gain.setTargetAtTime(volume,now,.04)
  voice.level=volume
 }
 if(voice.pan){
  // La voz de grupo va centrada. Los pilotos ni siquiera necesitan posición.
  const side=d?(player.x-listener.x)*Math.cos(listener.yaw)-(player.z-listener.z)*Math.sin(listener.yaw):0
  const pan=.65*side/Math.max(1,d)
  if(Math.abs(pan-(voice.side??0))>.01){
   voice.pan.pan.setTargetAtTime(pan,now,.04)
   voice.side=pan
  }
 }
}

export function createBarVoiceMix(p){
 const voices=new Map(),speakers=p.barSpeakers=new Set()
 let ducked=false
 function duck(on){
  if(ducked===on)return
  ducked=on
  const {ctx,music}=barVoiceOutput()
  music.gain.setTargetAtTime(on?.23:1,ctx.currentTime,on?.045:.28)
 }
 function stream(id,media,local=false){
  const old=voices.get(id)
  if(old){
   if(media&&old.media===media&&old.local===local)return
   old.source?.disconnect()
   old.meter?.disconnect()
   old.gain?.disconnect()
   old.pan?.disconnect()
   if(old.audio){
    old.audio.pause()
    old.audio.srcObject=null
   }
   voices.delete(id)
   speakers.delete(id)
   if(!speakers.size||speakers.size===1&&speakers.has(p.id))duck(false)
  }
  if(media)voices.set(id,{media,local,until:0})
 }
 // Una cola corta absorbe la variación del transporte de respaldo. Se
 // desconecta la entrada al cambiar de vía para no duplicar la misma voz.
 function frame(id,samples){
  const output=barVoiceOutput()
  if(!output||output.ctx.state!=='running')return
  const {ctx}=output
  let voice=voices.get(id)
  if(!voice){
   voice={until:0,next:0}
   voices.set(id,voice)
   connect(voice,output)
  }
  if(voice.media||voice.next-ctx.currentTime>.3)return
  const buffer=ctx.createBuffer(1,samples.length,12000)
  buffer.copyToChannel(samples,0)
  const node=ctx.createBufferSource()
  node.buffer=buffer
  node.connect(voice.source)
  if(voice.next<ctx.currentTime+.005)voice.next=ctx.currentTime+.09
  node.start(voice.next)
  voice.next+=buffer.duration
 }
 function resume(){
  const ctx=barVoiceOutput()?.ctx
  if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})
  for(const v of voices.values())if(v.audio?.paused||v.blocked){
   v.blocked=false
   v.audio.play().catch(()=>{v.blocked=true})
  }
 }
 function tick(players,muted,level,channel){
  const output=barVoiceOutput()
  if(!output)return
  const now=output.ctx.currentTime
  let talking=false
  speakers.clear()
  for(const [id,voice] of voices){
   const player=!voice.local&&level&&!isMuted()&&!muted.has(id)&&players.find(other=>other.id===id)
   const distance=player?voiceDistanceSq(p,player,channel,channel):Infinity
   if(!voice.local&&!(distance<voiceRadius**2)){
    if(voice.level){
     voice.gain.gain.setValueAtTime(0,now)
     voice.level=voice.until=0
    }
    continue
   }
   if(!voice.source)connect(voice,output)
   if(player)position(voice,p,player,Math.sqrt(distance),level,now)
   if(output.ctx.state==='running'&&speaking(voice,now)){
    speakers.add(id)
    if(!voice.local)talking=true
   }
  }
  duck(talking)
 }
 function clear(){
  for(const id of voices.keys())stream(id,null)
  duck(false)
 }
 return {stream,tick,frame,resume,clear}
}

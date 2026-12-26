import {barVoiceOutput,isMuted} from '../audioMix.js'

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
 const source=ctx.createMediaStreamSource(voice.media)
 const meter=ctx.createAnalyser()
 meter.fftSize=2048
 source.connect(meter)
 Object.assign(voice,{source,meter,data:new Float32Array(meter.fftSize)})
 if(voice.local)return // El micrófono propio nunca vuelve al altavoz.

 // Chromium necesita que un elemento reproduzca la pista WebRTC para
 // entregar muestras al grafo. Solo debe oírse la salida de Web Audio.
 const audio=new Audio()
 audio.muted=true
 audio.srcObject=voice.media
 audio.play().catch(()=>{})
 const gain=ctx.createGain(),pan=ctx.createStereoPanner?.()
 gain.gain.value=0
 source.connect(gain)
 gain.connect(pan??master)
 pan?.connect(master)
 Object.assign(voice,{audio,gain,pan,level:0})
}

function position(voice,listener,player,level,now){
 const dx=player.x-listener.x,dz=player.z-listener.z,d=Math.hypot(dx,dz)
 // Pleno volumen hasta 2 m y un 18 % a 10 m.
 const volume=level/(1+.07*Math.max(0,d-2)**2)
 if(Math.abs(volume-voice.level)>.002||!voice.level){
  voice.gain.gain.setTargetAtTime(volume,now,.04)
  voice.level=volume
 }
 if(voice.pan){
  const side=dx*Math.cos(listener.yaw)-dz*Math.sin(listener.yaw)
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
   if(old.media===media&&old.local===local)return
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
 function tick(players,muted,level){
  const output=barVoiceOutput()
  if(!output)return
  const now=output.ctx.currentTime
  let talking=false
  speakers.clear()
  for(const [id,voice] of voices){
   const player=!voice.local&&level&&!isMuted()&&!muted.has(id)&&players.find(other=>other.id===id)
   if(!voice.local&&!player){
    if(voice.level){
     voice.gain.gain.setValueAtTime(0,now)
     voice.level=voice.until=0
    }
    continue
   }
   if(!voice.source)connect(voice,output)
   if(player)position(voice,p,player,level,now)
   if(speaking(voice,now)){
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
 return {stream,tick,clear}
}

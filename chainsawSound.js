import {SAW_HIT_MS,SAW_MS} from './shared/poplar.js'
import {inVega} from './shared/vega.js'

// Motor de dos tiempos. Cada vuelta produce un impulso de escape. La
// cadena pierde vueltas al entrar en la madera y se libera al salir.
export function chainsawSample(rate){
 const length=SAW_MS/1000,release=SAW_HIT_MS/1000
 const data=new Float32Array(Math.round(length*rate))
 const ramp=x=>Math.max(0,Math.min(1,x))
 let phase=0,cycle=0,rough=0,air=0,body=0,chain=0,splinter=0
 for(let i=0;i<data.length;i++){
  const t=i/rate,noise=2*Math.random()-1
  const gas=ramp((t-.12)/.32)*ramp((length-t-.1)/.4)
  const bite=ramp((t-.49)/.19)*ramp((release-t)/.09)
  const rpm=49+gas*147-bite*(39+9*Math.sin(16*t)+4*Math.sin(37*t))
  phase+=rpm*(1+cycle)/rate
  if(phase>=1){
   phase--
   cycle=(Math.random()-.5)*(.19-.12*gas)
  }
  const pulse=Math.exp(-phase*9)
  const exhaust=(pulse-.111)*1.6+Math.sin(phase*12.566)*.13
  body+=.21*(exhaust-body)
  air+=.54*(noise-air)
  rough+=.028*(air-rough)
  // El paso de los dientes sobre la guía y los chasquidos irregulares
  // de las fibras sobresalen por encima del escape al morder el chopo.
  chain=(chain+gas*rpm*6.8/rate)%1
  if(noise>.996)splinter=1
  splinter*=.99
  const grit=.085+gas*.12+bite*(.48+.85*splinter)
  const teeth=(air-rough)*grit*(.75+pulse+.39*Math.sin(6.283*chain))
  const whine=gas*(.045+.043*bite)*Math.sin(6.283*chain+rough*3)
  const load=(1+rough*1.6)*(.32+.68*gas)
  const engine=(exhaust*.62+body*.48)*load
  data[i]=ramp(t/.035)*ramp((length-t)/.13)*.43*Math.tanh(engine+teeth+whine)
 }
 return data
}

// Un sonido por máquina, compartiendo la muestra. Si la primera imagen
// llegó tarde se reproduce desde el mismo punto que la animación.
export function chainsawAudio(ctx,output){
 const rate=24000,data=chainsawSample(rate)
 const buffer=ctx.createBuffer(1,data.length,rate)
 buffer.getChannelData(0).set(data)
 const motors=new Map()
 function stop(id){
  const {source,gain}=motors.get(id)
  gain.gain.setTargetAtTime(0,ctx.currentTime,.009)
  source.stop(ctx.currentTime+.04)
  motors.delete(id)
 }
 function play(id,started,age,distance,vega=false){
  let motor=motors.get(id)
  if(motor&&motor.started!==started){stop(id);motor=null}
  // En la Vega se sigue oyendo el motor de fondo hasta el último huerto.
  // Los agudos de la cadena se apagan antes que el ruido del escape.
  const level=1/(1+.18*distance)
  const volume=vega ? .055+.945*level : level*Math.min(1,(45-distance)/9)
  const cutoff=1150+10850/(1+(distance/42)**2)
  if(!motor){
   const gain=ctx.createGain(),source=ctx.createBufferSource()
   const filter=vega?ctx.createBiquadFilter():null
   source.buffer=buffer
   if(filter){
    filter.type='lowpass'
    filter.Q.value=-2
    filter.frequency.value=cutoff
    filter.connect(gain)
   }
   source.connect(filter??gain);gain.connect(output)
   gain.gain.value=0
   source.start(0,Math.max(0,age/1000))
   motor={source,gain,filter,started}
   motors.set(id,motor)
  }
  motor.live=true
  motor.filter?.frequency.setTargetAtTime(cutoff,ctx.currentTime,.055)
  motor.gain.gain.setTargetAtTime(volume,ctx.currentTime,.025)
 }
 return (me,players,now)=>{
  for(const motor of motors.values())motor.live=false
  if(me?.swing?.chainsaw&&now-me.swing.since<SAW_MS)play(me.id,me.swing.since,now-me.swing.since,0)
  const vega=me&&inVega(me.x,me.z)
  if(me)for(const p of players){
   const g=p.farmGesture
   if(g?.action!=='chainsaw'||p.id===me.id||p.dead||now-g.started>=SAW_MS)continue
   if(vega!==inVega(p.x,p.z))continue
   const d=Math.hypot(me.x-p.x,me.z-p.z)
   if(vega||d<45)play(p.id,g.started,now-g.started,d,vega)
  }
  for(const [id,motor] of motors)if(!motor.live)stop(id)
 }
}

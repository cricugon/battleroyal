import {mapTrees as trees} from './world.js'
let ctx,dest,white,motor,amp,nextBird=0,muted=false
let weather,wetPavement=0,birds=1
const limit=v=>Math.min(1,Math.max(0,v))

// Generate soft, short splats once. The longer, quieter tail is the sound
// of the drop breaking up on a hard surface, with a different pan per drop.
function makeDrops(){
 const rate=24000,b=ctx.createBuffer(2,rate*7,rate)
 const left=b.getChannelData(0),right=b.getChannelData(1)
 for(let i=0;i<b.length;i+=Math.ceil(rate*(.005+Math.random()*.078))){
  const pan=Math.random(),volume=.072+.55*Math.random()**3
  const l=volume*Math.sqrt(1-pan),r=volume*Math.sqrt(pan)
  const pitch=850+Math.random()*1900,duration=.012+Math.random()*.037
  let prev=0
  for(let n=0;n<duration*rate;n++){
   const t=n/rate,u=t/duration,k=(i+n)%b.length
   const envelope=Math.min(1,n/7)*Math.exp(-6*u)
   const noise=Math.random()*2-1
   const v=envelope*((noise+prev)*.52+.22*Math.sin(6.283*pitch*t*(1-.53*u)))
   left[k]+=v*l;right[k]+=v*r;prev=noise
  }
 }
 return b
}

function makeWeather(){
 // Four persistent voices. Independent offsets, stereo samples and unequal
 // rates prevent the layers from falling back into a single repeating beat.
 const diffuse=ctx.createBuffer(2,Math.round(ctx.sampleRate*3.13),ctx.sampleRate)
 for(let i=0;i<2;i++){
  const data=diffuse.getChannelData(i)
  for(let n=0;n<data.length;n++)data[n]=Math.random()*2-1
 }
 function layer(buffer,rate,cutoff,low,spatial=false){
  const source=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=buffer;source.loop=true;source.playbackRate.value=rate
  const high=ctx.createBiquadFilter(),filter=ctx.createBiquadFilter()
  high.type='highpass';high.frequency.value=low;high.Q.value=-2
  filter.type='lowpass';filter.frequency.value=cutoff;filter.Q.value=-2
  source.connect(high);high.connect(filter);filter.connect(gain);gain.gain.value=0
  const pan=spatial&&ctx.createStereoPanner?ctx.createStereoPanner():null
  if(pan){gain.connect(pan);pan.connect(dest)}else gain.connect(dest)
  source.start(0,Math.random()*buffer.duration)
  return (time,level,hz,position=0)=>{
   gain.gain.setTargetAtTime(level,time,.112)
   filter.frequency.setTargetAtTime(hz,time,.167)
   if(pan)pan.pan.setTargetAtTime(position,time,.14)
  }
 }
 return {air:layer(diffuse,.77,250,57,true),leaves:layer(diffuse,1.121,3760,1080,true),
  rain:layer(diffuse,.932,5700,330),drops:layer(makeDrops(),1,6500,530),
  next:0,nextTrees:0,foliage:0,dx:0,dz:0}
}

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
 const shelter=!!player.tunnel
 wetPavement=shelter?0:limit(w.wet)
 birds=shelter?0:limit(1-w.rain*3.5)*limit((10-w.wind)/4)
 if(!weather||muted||ctx.state!=='running')return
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

export function audio(){
 if(!window.AudioContext)return;
 if(!ctx){
 ctx=new AudioContext();dest=ctx.createGain();dest.connect(ctx.destination);
 white=ctx.createBuffer(1,ctx.sampleRate*1.8,ctx.sampleRate)
 let ar=white.getChannelData(0);for(let i=0;i<ar.length;i++)ar[i]=Math.random()*2-1;
 motor=ctx.createOscillator();motor.type='triangle';amp=ctx.createGain();amp.gain.value=0;motor.connect(amp);amp.connect(dest);motor.start()
 weather=makeWeather()
 }
 ctx.resume();dest.gain.value=muted?0:.65
}
export function mute(){muted=!muted;if(ctx)dest.gain.value=muted?0:.65;return muted}
export function quiet(){if(ctx)ctx.suspend()}
function tone(freq,end,power,life,delay=0,noise=false){
 if(!ctx||muted)return;
 const t=ctx.currentTime+delay;
 const b=noise?ctx.createBufferSource():ctx.createOscillator(),v=ctx.createGain();
 let u=b;
 if(noise){b.buffer=white;u=ctx.createBiquadFilter();u.type='lowpass';b.connect(u)}
 u.frequency.setValueAtTime(freq,t);u.frequency.exponentialRampToValueAtTime(end,t+life);
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(power,t+.004);v.gain.exponentialRampToValueAtTime(.0001,t+life)
 u.connect(v);v.connect(dest);b.start(t);b.stop(t+life+.03)
}
export function bang(){tone(9900,470,1.31,.284,0,true);tone(183,42,.93,.255);tone(1250,252,.6,.54,.026,true);tone(4500,271,.24,.544,.157,true);tone(2050,350,.115,.6,.282,true);tone(3110,2260,.09,.09,.391)}
export function mag(){for(let t of [0,.151,.621,.779,1.13,1.24])tone(4400,570,.34,.115,t,true)}
export function foot(){
 tone(139,69,.067,.135);tone(1212,314,.122*(1-wetPavement*.39),.16,0,true)
 if(wetPavement>.02){
  tone(4350+Math.random()*1200,525,.121*wetPavement,.106,.007,true)
  tone(3210,735,.063*wetPavement,.082,.043+Math.random()*.022,true)
 }
}
export function ambience(cars,x,z){
 if(!ctx)return;
 let near=44,s=0
 if(cars)for(let a of cars)if(a.car){let t=Math.hypot(x-a.x,z-a.z);if(t<near){near=t;s=a.speed}}
 amp.gain.setTargetAtTime(.085*(1-near/44)**2,ctx.currentTime,.11);motor.frequency.setTargetAtTime(54+s*8,ctx.currentTime,.14)
 if(ctx.currentTime>nextBird){
  nextBird=ctx.currentTime+2.6+Math.random()*6.2
  if(birds>0){
   const f=2300+Math.random()*900
   tone(f,f*1.36,.018*birds,.17);tone(f*1.1,f*.92,.016*birds,.18,.16)
   if(Math.random()<.54)tone(f,f*1.4,.011*birds,.158,.38)
  }
 }
}
export function distant(distance){
 if(distance>160)return
 const v=.51/(1+distance*.09)
 tone(2600,183,v,.25,0,true)
 tone(139,52,v,.285)
 tone(783,215,v*.58,.56,.11,true)
}

export function alertTone(danger){
 if(ctx?.state!=='running')return
 tone(danger?810:620,danger?690:835,.12,.19)
 tone(danger?810:968,danger?690:1250,.09,.19,.15)
}

// Follow the jets on the same timeline as the formation, including a
// reconnect during the pass. One continuous noise source per formation.
function engine(){
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
 const pan=ctx.createStereoPanner?.()
 source.buffer=white;source.loop=true;source.start()
 gain.gain.value=0
 filter.type='lowpass'
 source.connect(filter);filter.connect(gain);gain.connect(pan||dest)
 pan?.connect(dest)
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
  tone(4100,90,v*1.12,.7,delay,true)
  tone(124,29,v*.48,.86,delay)
  tone(515,55,v*1.2,1.66,delay+.04,true)
 }
}
function bark(d){
 const level=.27/(1+d/11),pitch=330+Math.random()*90
 for(let i=1;i<=5;i++)tone(pitch*i,132*i,level/i,.21)
 tone(1560,440,level,.24,0,true)
}

export function supportAudio(){
 const sounds=new Map()
 let nextBark=0
 function reset(){
  for(const entry of sounds.values())entry.jet.stop()
  sounds.clear()
 }
 function sync({strikes,dogs},p){
  if(!ctx||ctx.state!=='running'||muted){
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
    tone(1380,380,.083/(1+d/63),s.remaining/1000)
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

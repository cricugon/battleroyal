// Generate soft, short splats once. The longer, quieter tail is the sound
// of the drop breaking up on a hard surface, with a different pan per drop.
function makeDrops(ctx){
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

export function makeWeather(ctx,buses){
 // Four persistent voices. Independent offsets, stereo samples and unequal
 // rates prevent the layers from falling back into a single repeating beat.
 const diffuse=ctx.createBuffer(2,Math.round(ctx.sampleRate*3.13),ctx.sampleRate)
 for(let i=0;i<2;i++){
  const data=diffuse.getChannelData(i)
  for(let n=0;n<data.length;n++)data[n]=Math.random()*2-1
 }
 function layer(output,buffer,rate,cutoff,low,spatial=false){
  const source=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=buffer;source.loop=true;source.playbackRate.value=rate
  const high=ctx.createBiquadFilter(),filter=ctx.createBiquadFilter()
  high.type='highpass';high.frequency.value=low;high.Q.value=-2
  filter.type='lowpass';filter.frequency.value=cutoff;filter.Q.value=-2
  source.connect(high);high.connect(filter);filter.connect(gain);gain.gain.value=0
  const pan=spatial&&ctx.createStereoPanner?ctx.createStereoPanner():null
  gain.connect(pan||output)
  pan?.connect(output)
  source.start(0,Math.random()*buffer.duration)
  return (time,level,hz,position=0)=>{
   gain.gain.setTargetAtTime(level,time,.112)
   filter.frequency.setTargetAtTime(hz,time,.167)
   if(pan)pan.pan.setTargetAtTime(position,time,.14)
  }
 }
 return {air:layer(buses.ambience,diffuse,.77,250,57,true),leaves:layer(buses.ambience,diffuse,1.121,3760,1080,true),
  rain:layer(buses.rain,diffuse,.932,5700,330),drops:layer(buses.rain,makeDrops(ctx),1,6500,530),
  next:0,nextTrees:0,foliage:0,dx:0,dz:0}
}

// Share the actual gameplay samples with the mixer without importing the town.
export function makeTones(ctx,buses,silent=()=>false){
 const white=ctx.createBuffer(1,ctx.sampleRate*1.8,ctx.sampleRate)
 const ar=white.getChannelData(0)
 for(let i=0;i<ar.length;i++)ar[i]=Math.random()*2-1
 const voice=channel=>(freq,end,power,life,delay=0,noise=false)=>{
  if(silent())return
  const t=ctx.currentTime+delay;
  const b=noise?ctx.createBufferSource():ctx.createOscillator(),v=ctx.createGain();
  let u=b;
  if(noise){b.buffer=white;u=ctx.createBiquadFilter();u.type='lowpass';b.connect(u)}
  u.frequency.setValueAtTime(freq,t);u.frequency.exponentialRampToValueAtTime(end,t+life);
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(power,t+.004);v.gain.exponentialRampToValueAtTime(.0001,t+life)
  u.connect(v);v.connect(buses[channel]);b.start(t);b.stop(t+life+.03)
 }
 const tone=voice('effects'),stepTone=voice('steps'),birdTone=voice('ambience'),signal=voice('alerts')
 function bang(){tone(9900,470,1.31,.284,0,true);tone(183,42,.93,.255);tone(1250,252,.6,.54,.026,true);tone(4500,271,.24,.544,.157,true);tone(2050,350,.115,.6,.282,true);tone(3110,2260,.09,.09,.391)}
 function mag(){for(let t of [0,.151,.621,.779,1.13,1.24])tone(4400,570,.34,.115,t,true)}
 function foot(wetPavement=0,delay=0){
  stepTone(139,69,.067,.135,delay);stepTone(1212,314,.122*(1-wetPavement*.39),.16,delay,true)
  if(wetPavement>.02){
   stepTone(4350+Math.random()*1200,525,.121*wetPavement,.106,delay+.007,true)
   stepTone(3210,735,.063*wetPavement,.082,delay+.043+Math.random()*.022,true)
  }
 }
 function alertTone(danger){
  signal(danger?810:620,danger?690:835,.12,.19)
  signal(danger?810:968,danger?690:1250,.09,.19,.15)
 }
 function phoneTone(cue){
  if(cue==='hangup')return signal(550,360,.105,.23)
  if(cue==='answer')return signal(980,1350,.065,.09)
  const f=cue==='high'?1318:988
  signal(f,f,.115,.26)
  signal(f/2,f/2,.055,.25)
 }
 return {white,tone,birdTone,bang,mag,foot,alertTone,phoneTone}
}

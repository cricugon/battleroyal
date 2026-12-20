// The shared forecast is sampled analytically, including after a reconnect.
// A game day has 360 short weather fronts, with variations between showers.
const {sin,cos,PI,min,max}=Math
const tau=2*PI
export const PERIOD=240
const clamp=x=>min(1,max(0,x))
const mix=(a,b,t)=>a+(b-a)*t
const ramp=(a,b,x)=>{
 const y=clamp((x-a)/(b-a))
 return y*y*(3-2*y)
}
const modes=['auto','sol','nubes','lluvia']
const titles=['Automático','Soleado','Nublado','Lluvia']
const presets={sol:[.085,0,0],nubes:[.80,0,0],lluvia:[.99,.91,.98]}
function forecast(time){
 const t=time%PERIOD,front=Math.floor(time/PERIOD)
 const shift=sin(tau*front/8)*5
 const overhead=ramp(21,83+shift,t)*(1-ramp(154+shift,219,t))
 const cloud=clamp(.115+.047*sin(time*.081)+.77*overhead+.105*sin(.109*time)*overhead)
 const water=ramp(83+shift,100+shift,t)*(1-ramp(147,171+shift,t))
 const burst=.81+.11*cos(.245*time)+.08*cos(.62*time)
 const shower=water*burst*(1-.69*ramp(103,112,t)*(1-ramp(114,125,t)))
 return {cloud:clamp(cloud+.21*water),rain:clamp(shower)}
}
// Water storage on sealed surfaces. Wetting is fast, evaporation depends on
// sunshine and drainage continues after rainfall. The tail reaches zero
// before the next front, which keeps late joiners independent of frame rate.
const retention=new Map()
function accumulated(t){
 const front=Math.floor(t/PERIOD)
 if(!retention.has(front)){
  const track=new Float32Array(PERIOD+1)
  for(let i=1;i<=PERIOD;i++){
   const {rain,cloud}=forecast(front*PERIOD+i-.5),prev=track[i-1]
   track[i]=clamp(prev+rain*(.105-.06*prev)-.009-.016*(1-cloud))
  }
  retention.set(front,track)
 }
 const track=retention.get(front),n=t%PERIOD,i=Math.floor(n)
 return mix(track[i],track[i+1],n-i)
}
export function sampleWeather(seconds,cloudOverride,rainOverride,wetOverride){
 const time=((seconds%86400)+86400)%86400
 const f=forecast(time)
 const cloud=cloudOverride??f.cloud,rain=rainOverride??f.rain,wet=wetOverride??accumulated(time)
 // Gust packets and high frequency fluctuations ride on a prevailing NW flow.
 const gust=(.5+.5*sin(.91*time+.92*sin(time*.35)))**3
 const force=2.76+2.42*cloud+2.69*rain
 const wind=force*(.88+.12*sin(time*.49)+.23*gust+.13*sin(time*.165)+.046*sin(3.21*time))
 const direction=2.61+.28*sin(.058*time)+.095*sin(.382*time)+.04*cos(1.71*time)
 const wx=cos(direction)*wind,wz=sin(direction)*wind
 const shade=ramp(.21,.89,cloud)
 const label=rain>.06?(rain>.64?'Lluvia intensa':rain<.26?'Llovizna':'Lluvia'):cloud>.67?'Nublado':cloud>.29?'Sol y nubes':'Soleado'
 return {time,wx,wz,wind,cloud,shade,rain,wet,label}
}
export function createWeather(solo,startAt='auto',now=()=>performance.now()){
 let mode='auto',offset=(solo?(startAt==='chubasco'?126000:0):Date.now())-now()
 if(solo&&Object.hasOwn(presets,startAt))mode=startAt
 let last=now(),blend=null
 function desired(s){
  const values=presets[mode]
  return values?sampleWeather(s,...values):sampleWeather(s)
 }
 let state=desired((last+offset)/1000)
 function read(){
  const stamp=now(),s=(stamp+offset)/1000
  last=stamp
  const to=desired(s)
  if(!blend)return state=to
  const dt=max(0,(stamp-blend.stamp)/1000),from=blend.from
  const sky=ramp(0,3.8,dt),fall=ramp(to.rain>from.rain?1.3:0,3.8,dt)
  const soak=ramp(to.wet>from.wet?1.8:0,to.wet>from.wet?10:21,dt)
  if(soak===1){blend=null;return state=to}
  return state=sampleWeather(s,mix(from.cloud,to.cloud,sky),mix(from.rain,to.rain,fall),mix(from.wet,to.wet,soak))
 }
 return {
  read,get mode(){return mode},get title(){return titles[modes.indexOf(mode)]},
  sync(stamp){if(!solo&&Number.isFinite(stamp))offset=stamp-now()},
  select(value){
   if(!solo||!modes.includes(value)||value===mode)return false
   blend={from:read(),stamp:last};mode=value;return true
  },
  next(){return this.select(modes[(modes.indexOf(mode)+1)%modes.length])}
 }
}

// Original 6/8 miniature in D minor. Each row is a bar, with a bass note
// followed by the inner strings and the melody on the two upper strings.
const score=[
 [38,45,53,57,62,64], [34,41,50,65, 0,62],
 [41,48,57,60, 0,57], [36,43,52,55, 0, 0],
 [38,45,53,57,64,65], [31,43,50,67, 0,65],
 [34,41,50,62,60,58], [33,40,52,57, 0, 0],
 [38,45,57,65, 0,69], [36,43,55,67,64,60],
 [34,41,53,62, 0,65], [41,48,57,60, 0, 0],
 [31,43,50,58,62,65], [38,45,53,64, 0,62],
 [34,41,50,53,57,58], [33,40,52,57, 0, 0]
]

// Render one nylon string and resample it across the fretboard. The higher
// partials decay faster than the fundamental. No work on the game clock.
const rate=12000,beat=rate*.375
const tracks=new WeakMap()
function pluck(){
 const string=new Float32Array(rate*2),sin=Math.sin
 for(let i=0;i<string.length;i++){
  const t=i/rate,p=t*2*Math.PI*146.832+.16*sin(24*t)
  const decay=Math.exp(-2.25*t),attack=Math.min(1,t*200)
  const tone=sin(p)+.54*sin(2.001*p+.3)+.21*sin(3.003*p+1)
  const bright=.18*sin(4.007*p)+.28*sin(5.013*p)+.14*sin(7.02*p)+.1*sin(9.03*p)
  const pick=t<.028?.19*(Math.random()-.5)*(1-t/.028):0
  string[i]=attack*(pick+decay*(tone+bright*decay**3))*Math.min(1,(2-t)*10)
 }
 return string
}
function render(ctx){
 if(tracks.has(ctx))return tracks.get(ctx)
 const length=score.length*6*beat,buffer=ctx.createBuffer(2,length,rate)
 const left=buffer.getChannelData(0),right=buffer.getChannelData(1)
 const string=pluck()
 function mix(pos,step,l,r){
  for(let j=pos,k=0;k<string.length-1;j++,k+=step){
   if(j===length)j=0
   const n=k|0,v=string[n]+(string[n+1]-string[n])*(k-n)
   left[j]+=l*v;right[j]+=r*v
  }
 }
 const levels=[.031,.021,.016,.034,.021,.025]
 for(let bar=0;bar<score.length;bar++){
  for(let i=0;i<6;i++){
   const note=score[bar][i]
   if(!note)continue
   const pos=(bar*6+i)*beat+Math.round(153*(1+Math.sin(7*bar+2*i)))
   const step=2**((note-50)/12),level=levels[i]
   const l=level*(i>=3?.78:1),r=level*(i===1||i===2?.76:1)
   mix(pos,step,l,r)
  }
 }
 // Two quiet cross-channel reflections wrap over the loop boundary.
 function reflect(dst,src,delay,gain){
  for(let i=0,j=length-delay;i<length;i++){
   if(j===length)j=0
   dst[i]+=src[j++]*gain
  }
 }
 reflect(left,right,4380,.16)
 reflect(right,left,6831,.12)
 tracks.set(ctx,buffer)
 return buffer
}

export function createMusic(ctx,output){
 const source=ctx.createBufferSource(),fade=ctx.createGain()
 source.buffer=render(ctx)
 source.loop=true
 source.connect(fade);fade.connect(output)
 const start=ctx.currentTime
 fade.gain.setValueAtTime(0,start)
 fade.gain.linearRampToValueAtTime(1,start+.12)
 source.start(start)
 let stopped=false
 function disconnect(){
  source.disconnect();fade.disconnect()
 }
 return ()=>{
  if(stopped)return
  stopped=true
  const t=ctx.currentTime
  if(ctx.state==='suspended'||ctx.state==='closed'){
   source.stop();disconnect()
   return
  }
  fade.gain.cancelScheduledValues(t)
  fade.gain.setValueAtTime(Math.min(1,(t-start)/.12),t)
  fade.gain.linearRampToValueAtTime(0,t+.09)
  source.onended=disconnect
  source.stop(t+.1)
 }
}

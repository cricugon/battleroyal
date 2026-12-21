import {makeWeather,makeTones} from './audioSamples.js'
import {channels,volumeGain,setLevel} from './audioMix.js'
import {createMusic} from './music.js'
import {tuneRadio,playRadio} from './carSound.js'

// Audition a single channel without waking a paused match. One temporary
// context per open dialog, created only after the user requests a sample.
export function createPreview(){
 const ctx=new AudioContext()
 const mix={}
 for(const key of channels){
  const node=ctx.createGain()
  node.gain.value=0
  node.connect(ctx.destination)
  mix[key]=node
 }
 const tones=makeTones(ctx,mix)
 let weather,current,stopMusic,idle
 function update(settings){
  if(current)setLevel(ctx,mix[current],volumeGain('master',settings)*volumeGain(current,settings))
 }
 function stop(){
  if(!current)return
  setLevel(ctx,mix[current],0)
  current=null
  stopMusic?.();stopMusic=null
  idle=setTimeout(()=>ctx.suspend(),150)
 }
 function play(key,settings){
  stop()
  clearTimeout(idle)
  const ready=ctx.resume()
  current=key
  update(settings)
  const t=ctx.currentTime
  switch(key){
   case 'effects':tones.mag();break
   case 'steps':for(let i=0;i<5;i++)tones.foot(0,.04+i*.33);break
   case 'alerts':tones.alertTone(false);break
   case 'music':stopMusic=createMusic(ctx,mix.music);break
   case 'radio':{
    let active=true,radio
    stopMusic=()=>{active=false;radio?.stop(true)}
    return Promise.all([ready,tuneRadio(ctx)]).then(([,buffer])=>{
     if(!active)return
     if(!buffer)throw Error('Radio sin señal')
     radio=playRadio(ctx,mix.radio,buffer,Date.now())
     radio.move(1)
    })
   }
   case 'rain':
   case 'ambience':
    weather??=makeWeather(ctx,mix)
    if(key==='rain'){
     weather.rain(t,.111,6790);weather.drops(t,.41,6850)
    }else{
     weather.air(t,.16,420);weather.leaves(t,.047,4650)
     tones.birdTone(2430,3300,.018,.17,.25);tones.birdTone(2670,2230,.016,.18,.41)
    }
  }
  return ready
 }
 function close(){
  stop()
  clearTimeout(idle)
  ctx.close()
 }
 return {play,update,stop,close}
}

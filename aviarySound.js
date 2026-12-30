import {turnVector} from './shared/furniture.js'

// Cada pista contiene dos frases de 3,5 s, con sus pausas naturales.
// Se carga solo al acercarse a una jaula ocupada por esa especie.
const phrase=3.5,range=18
export function aviarySound(ctx,output,clips,random=Math.random){
 const samples=new Map()
 let check=0,next=0,cursor=0,stand,voice
 function sample(species){
  if(!Object.hasOwn(clips,species))return
  const cached=samples.get(species)
  if(cached&&ctx.currentTime<cached.retry)return cached
  const entry={retry:Infinity,second:random()<.5}
  samples.set(species,entry)
  fetch(clips[species]).then(res=>{
   if(!res.ok)throw Error('Canto no disponible')
   return res.arrayBuffer()
  }).then(data=>ctx.decodeAudioData(data)).then(buffer=>{
   entry.buffer=buffer
  }).catch(()=>{entry.retry=ctx.currentTime+30})
  return entry
 }
 function stop(){
  if(voice){
   voice.level.gain.setTargetAtTime(0,ctx.currentTime,.018)
   voice.source.stop(ctx.currentTime+.09)
   voice=null
  }
  stand=null
  check=next=cursor=0
 }
 function update(p){
  const now=ctx.currentTime
  if(now<check)return !!stand
  let nearest,d=range
  for(const list of Object.values(p.cabins)){
   for(const b of list){
    if(b.kind!=='aviary'||!b.birds?.length)continue
    const distance=Math.hypot(b.x-p.x,b.z-p.z)
    if(distance<d){nearest=b;d=distance}
   }
  }
  if(stand!==nearest){
   stop()
   stand=nearest
  }
  check=now+.12
  if(!stand)return false
  // Una sola voz a la vez, alternando jaulas. No se dispara nada en la
  // devolución de la descarga si el ave ya no está o el oyente se ha ido.
  if(!voice&&now>=next){
   for(let i=0;i<stand.birds.length;i++){
    const slot=(cursor+i)%stand.birds.length
    const bird=stand.birds[slot],entry=sample(bird.species)
    if(!entry?.buffer)continue
    const source=ctx.createBufferSource(),level=ctx.createGain(),pan=ctx.createStereoPanner?.()
    source.buffer=entry.buffer
    source.playbackRate.value=(bird.size==='pequeño'?1.02:bird.size==='grande'?.98:1)+.018*(random()-.5)
    level.gain.value=0
    source.connect(level)
    level.connect(pan??output)
    pan?.connect(output)
    voice={source,level,pan,slot}
    source.onended=()=>{
     source.disconnect();level.disconnect();pan?.disconnect()
     if(voice?.source===source)voice=null
    }
    source.start(now,entry.second?phrase:0,phrase)
    entry.second=!entry.second
    cursor=(slot+1)%stand.birds.length
    next=now+phrase+1+random()*(stand.birds.length===1?4.6:2.2)
    break
   }
  }
  if(voice){
   const offset=(voice.slot-1)*.658
   const cage=turnVector(offset,0,stand.rot)
   const x=stand.x-p.x+cage.x,z=stand.z-p.z+cage.z
   const level=.46*(1-d/range)**2
   voice.level.gain.setTargetAtTime(level,now,.04)
   voice.pan?.pan.setTargetAtTime(.8*(x*Math.cos(p.yaw)-z*Math.sin(p.yaw))/Math.max(1,Math.hypot(x,z)),now,.055)
  }
  return true
 }
 return {update,stop}
}

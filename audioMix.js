import {createMusic} from './music.js'

const storageKey='robledo.sound.v1'
export const defaults=Object.freeze({
 master:80,effects:80,steps:80,alerts:80,ambience:80,rain:80,music:0,radio:80,muted:false
})
export const channels=['effects','steps','alerts','ambience','rain','music','radio']

export function normalizeSound(input){
 const value={...defaults}
 for(const key of ['master',...channels]){
  const n=input?.[key]
  if(Number.isInteger(n)&&n>=0&&n<=100)value[key]=n
 }
 value.muted=input?.muted===true
 return value
}
function initial(){
 let saved
 try{saved=JSON.parse(localStorage.getItem(storageKey))}catch{}
 // The lobby and the online game load as separate bundles. Retain the
 // selection for this page even when persistent storage is blocked.
 return normalizeSound(globalThis.robledoSound??saved)
}
let settings=initial(),applyMix,voiceOutput
export const soundSettings=()=>({...settings})
export const isMuted=channel=>settings.muted||!settings.master||settings[channel]===0
export const barVoiceOutput=()=>voiceOutput

export function saveSound(value){
 settings=normalizeSound(value)
 globalThis.robledoSound=soundSettings()
 applyMix?.()
 try{localStorage.setItem(storageKey,JSON.stringify(settings));return true}
 catch{return false}
}

export function toggleMute(){
 saveSound({...settings,master:settings.master||defaults.master,muted:!isMuted()})
 return isMuted()
}

// At 80% match the original mix exactly, leaving room to boost quiet sounds.
export function volumeGain(key,value){
 if(key==='master')return value.muted?0:.65*value.master/defaults.master
 return value[key]/(defaults[key]||100)
}
export function setLevel(ctx,node,level){
 // Smooth a live change, but set the correct gain before resuming from pause.
 if(ctx.state==='running')node.gain.setTargetAtTime(level,ctx.currentTime,.015)
 else{
  node.gain.cancelScheduledValues(0)
  node.gain.value=level
 }
}
export function createMix(ctx){
 function bus(key,output){
  const node=ctx.createGain()
  node.gain.value=volumeGain(key,settings)
  node.connect(output)
  return node
 }
 const master=bus('master',ctx.destination)
 // Al abrir un menú se calla el mundo sin suspender el contexto que
 // comparten las voces recibidas, el medidor y el envío de respaldo.
 const world=ctx.createGain()
 world.connect(master)
 const buses=Object.fromEntries(channels.map(key=>[key,bus(key,world)]))
 buses.world=world
 // La voz de otros jugadores depende del volumen general. Su conversación
 // solo atenúa la sesión del bar, sin tocar las radios de los vehículos.
 buses.master=master
 buses.barMusic=ctx.createGain()
 buses.barMusic.connect(buses.radio)
 voiceOutput={ctx,master:buses.master,music:buses.barMusic}
 // Duck only the backing guitar when a passing car's radio takes over.
 buses.guitar=ctx.createGain()
 buses.guitar.connect(buses.music)
 let stopMusic
 function music(){
  if(settings.music&&!stopMusic&&!isMuted())stopMusic=createMusic(ctx,buses.guitar)
  if(!settings.music&&stopMusic){stopMusic();stopMusic=null}
 }
 applyMix=()=>{
  setLevel(ctx,master,volumeGain('master',settings))
  for(const key of channels)setLevel(ctx,buses[key],volumeGain(key,settings))
  music()
 }
 music()
 return buses
}

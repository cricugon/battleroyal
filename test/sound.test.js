import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,normalizeSound,volumeGain} from '../audioMix.js'
import {makeTones,makeWeather} from '../audioSamples.js'

test('Los valores iniciales conservan la mezcla anterior y la música es opcional',()=>{
 assert.equal(volumeGain('master',defaults),.65)
 for(const key of ['effects','rain','steps','alerts','ambience','radio']){
  assert.equal(volumeGain(key,defaults),1)
  assert.ok(volumeGain(key,{[key]:100})>1)
  assert.equal(volumeGain(key,{[key]:0}),0)
 }
 assert.equal(volumeGain('music',defaults),0)
 assert.deepEqual(normalizeSound({master:102,effects:NaN,steps:'40',rain:0,alerts:-1,music:61,muted:1}),
  {...defaults,rain:0,music:61})
})

function context(){
 const sources=[]
 const param=()=>({value:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v},
  setTargetAtTime(v){this.value=v},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}})
 const node=()=>({gain:param(),frequency:param(),Q:param(),playbackRate:param(),
  connect(to){this.output=to},disconnect(){this.output=null},start(){sources.push(this)},stop(){this.stopped=true}})
 return {state:'running',currentTime:0,sampleRate:22050,destination:node(),sources,
  createBufferSource:node,createOscillator:node,createBiquadFilter:node,createGain:node,
  createBuffer(channels,length,rate){
   const data=Array.from({length:channels},()=>new Float32Array(length))
   return {getChannelData:i=>data[i],length,duration:length/rate}
  }}
}

test('El sonido de cada acción pasa por el canal adecuado, incluso sobre suelo mojado',()=>{
 const ctx=context(),buses={effects:{},steps:{},alerts:{},ambience:{},rain:{}}
 const samples=makeTones(ctx,buses)
 function check(play,expected){
  ctx.sources.length=0
  play()
  assert.ok(ctx.sources.length)
  assert.deepEqual(ctx.sources.map(node=>{
   while(node.output)node=node.output
   return Object.keys(buses).find(k=>buses[k]===node)
  }),expected)
 }
 check(samples.bang,Array(6).fill('effects'))
 check(samples.mag,Array(6).fill('effects'))
 check(()=>samples.foot(1),Array(4).fill('steps'))
 check(()=>samples.alertTone(true),['alerts','alerts'])
 check(()=>makeWeather(ctx,buses),['ambience','ambience','rain','rain'])
})

test('El menú y la partida comparten niveles, el silencio los respeta y la música no se duplica',async t=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 t.after(()=>{
  delete globalThis.robledoSound
  if(old)Object.defineProperty(globalThis,'localStorage',old)
  else delete globalThis.localStorage
 })
 const storage=new Map()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  setItem:(key,v)=>storage.set(key,v),getItem:key=>storage.get(key)
 }})
 const lobby=await import('../audioMix.js?lobby')
 const selection={...defaults,rain:0,radio:48,steps:95,master:72}
 assert.ok(lobby.saveSound(selection))
 delete globalThis.robledoSound
 const game=await import('../audioMix.js?game')
 assert.deepEqual(game.soundSettings(),selection)
 const ctx=context(),buses=game.createMix(ctx),master=buses.master
 assert.equal(buses.rain.output,buses.world)
 assert.equal(buses.world.output,master)
 assert.equal(game.barVoiceOutput().master,master)
 assert.equal(ctx.sources.length,0)
 assert.equal(buses.rain.gain.value,0)
 assert.equal(buses.radio.gain.value,48/80)
 assert.equal(game.isMuted('rain'),true)
 assert.equal(game.isMuted('radio'),false)
 assert.equal(buses.steps.gain.value,95/80)
 assert.equal(game.toggleMute(),true)
 assert.equal(game.isMuted('radio'),true)
 assert.equal(master.gain.value,0)
 assert.equal(game.toggleMute(),false)
 assert.deepEqual(game.soundSettings(),selection)
 assert.equal(master.gain.value,volumeGain('master',selection))
 ctx.state='suspended'
 game.saveSound({...selection,music:40})
 game.saveSound({...selection,music:60})
 assert.equal(buses.music.gain.value,.6)
 assert.equal(ctx.sources.length,1)
 assert.equal(ctx.sources[0].loop,true)
 game.saveSound(selection)
 assert.equal(ctx.sources[0].stopped,true)
 assert.equal(buses.music.gain.value,0)
 localStorage.setItem=()=>{throw Error('Bloqueado')}
 assert.equal(game.saveSound({...selection,rain:30}),false)
 const next=await import('../audioMix.js?session')
 assert.equal(next.soundSettings().rain,30)
})

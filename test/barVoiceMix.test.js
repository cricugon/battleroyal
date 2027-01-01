import test from 'node:test'
import assert from 'node:assert/strict'
import {createMix,toggleMute} from '../audioMix.js'
import {setupVoiceVolume} from '../online/barVoice.js'
import {createBarVoiceMix} from '../online/barVoiceMix.js'
import {vegaEntry,vegaEnd,plots} from '../shared/vega.js'
import {beach,deep} from '../shared/arquillo.js'
import {cubilloEntry,mechanic} from '../shared/cubillo.js'

function setup(t){
 const audio=[],old=globalThis.Audio
 globalThis.Audio=class{
  constructor(){audio.push(this)}
  async play(){this.playing=true}
  pause(){this.playing=false}
 }
 t.after(()=>{
  if(old)globalThis.Audio=old
  else delete globalThis.Audio
 })
 const param=()=>({value:1,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v}})
 const node=()=>({
  outputs:[],
  connect(to){this.outputs.push(to);to.media=this.media},
  disconnect(){this.outputs=[]}
 })
 const ctx={
  currentTime:1,state:'running',destination:node(),
  createGain:()=>({...node(),gain:param()}),
  createStereoPanner:()=>({...node(),pan:param()}),
  createMediaStreamSource(media){
   media.source={...node(),media}
   return media.source
  },
  createAnalyser:()=>({...node(),getFloatTimeDomainData(data){data.fill(this.media.rms)}})
 }
 const p={id:'a',x:0,z:0,yaw:0},q={id:'b',x:2,z:0}
 const mix=createBarVoiceMix(p),muted=new Set()
 const tick=(level=1,players=[p,q])=>mix.tick(players,muted,level)
 return {ctx,p,q,mix,muted,tick,audio}
}

test('El micro propio se mide sin retorno y espera a que el juego abra su mezclador',t=>{
 const {ctx,p,mix,tick,audio}=setup(t),local={rms:.04}
 mix.stream('a',local,true)
 tick()
 assert.equal(local.source,undefined)
 const buses=createMix(ctx)
 tick(0)
 assert.deepEqual([...p.barSpeakers],['a'])
 assert.equal(local.source.outputs.length,1)
 assert.equal(local.source.outputs[0].outputs.length,0)
 assert.equal(audio.length,0)
 assert.equal(buses.barMusic.gain.value,1)
 local.rms=.001
 ctx.currentTime+=.12
 tick()
 assert.ok(p.barSpeakers.has('a'))
 ctx.currentTime+=.25
 tick()
 assert.equal(p.barSpeakers.size,0)
 mix.clear()
 assert.equal(local.source.outputs.length,0)
})

test('En el bar se oye al vecino por el volumen general, según distancia y orientación',t=>{
 const {ctx,p,q,mix,tick,audio}=setup(t),buses=createMix(ctx),remote={rms:.05}
 mix.stream('b',remote)
 tick()
 const [,gain]=remote.source.outputs,[pan]=gain.outputs
 assert.equal(pan.outputs[0],buses.master)
 assert.equal(gain.gain.value,1)
 assert.ok(pan.pan.value>0)
 assert.ok(p.barSpeakers.has('b'))
 assert.equal(buses.barMusic.outputs[0],buses.radio)
 assert.ok(buses.barMusic.gain.value<.5)
 assert.equal(buses.radio.gain.value,1)
 assert.ok(audio[0].muted&&audio[0].playing)
 assert.equal(audio[0].srcObject,remote)
 q.x=-10
 tick()
 assert.ok(gain.gain.value>.15&&gain.gain.value<.2)
 assert.ok(pan.pan.value<0)
 q.x=2
 p.yaw=Math.PI
 tick(.45)
 assert.ok(pan.pan.value<0)
 assert.equal(gain.gain.value,.45)
 q.y=16
 tick()
 assert.equal(gain.gain.value,0)
 assert.equal(p.barSpeakers.size,0)
 mix.stream('b',null)
 assert.equal(buses.barMusic.gain.value,1)
 assert.equal(p.barSpeakers.size,0)
 assert.ok(!audio[0].playing&&!audio[0].srcObject)
 assert.equal(remote.source.outputs.length,0)
})

test('Silenciar o perder al interlocutor quita el indicador y restituye la música',t=>{
 const {ctx,p,mix,tick,muted,audio}=setup(t),buses=createMix(ctx)
 const remote={rms:.04},local={rms:.1}
 mix.stream('a',local,true)
 mix.stream('b',remote)
 tick()
 const gain=remote.source.outputs[1].gain
 const silent=()=>{
  assert.equal(gain.value,0)
  assert.equal(buses.barMusic.gain.value,1)
  assert.deepEqual([...p.barSpeakers],['a'])
 }
 muted.add('b')
 tick()
 silent()
 muted.clear()
 tick()
 assert.equal(gain.value,1)
 tick(0)
 silent()
 tick()
 tick(1,[])
 silent()
 toggleMute()
 tick()
 silent()
 toggleMute()
 delete globalThis.robledoSound
 tick()
 assert.equal(gain.value,1)
 assert.equal(p.barSpeakers.size,2)
 assert.equal(audio.length,1)
 mix.clear()
 assert.equal(p.barSpeakers.size,0)
 assert.equal(buses.barMusic.gain.value,1)
 assert.equal(audio[0].srcObject,null)
})

test('El control de voces parte del 100 %, permite el doble y recuerda también el silencio',t=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 const store=new Map()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>store.get(key)??null,setItem:(key,val)=>store.set(key,val)
 }})
 t.after(()=>{
  if(old)Object.defineProperty(globalThis,'localStorage',old)
  else delete globalThis.localStorage
 })
 const slider={setAttribute(key,value){this[key]=value}},output={}
 let gain
 function open(expected){
  setupVoiceVolume(slider,output,value=>gain=value)
  assert.equal(gain,expected/100)
  assert.equal(output.value,expected+' %')
  assert.equal(slider['aria-valuetext'],output.value)
 }
 open(100)
 assert.equal(slider.max,200)
 assert.equal(slider.step,5)
 for(const percent of [slider.max,135,0]){
  slider.valueAsNumber=percent
  slider.oninput()
  assert.equal(gain,percent/100)
  slider.onchange()
  open(percent)
 }
 localStorage.getItem=()=>'250'
 open(100)
 localStorage.getItem=localStorage.setItem=()=>{throw Error('Bloqueado')}
 open(100)
 slider.valueAsNumber=200
 slider.oninput()
 slider.onchange()
 assert.equal(gain,2)
})

test('El 200 % duplica la voz recibida con el micro abierto y respeta la distancia y el silencio',t=>{
 const {ctx,q,mix,tick,muted}=setup(t),buses=createMix(ctx)
 const remote={rms:.04},local={rms:.1}
 mix.stream('b',remote)
 tick()
 const gain=remote.source.outputs[1].gain
 assert.equal(gain.value,1)
 mix.stream('a',local,true)
 tick(2)
 assert.equal(gain.value,2)
 assert.equal(local.source.outputs.length,1)
 assert.equal(local.source.outputs[0].outputs.length,0)
 assert.equal(buses.master.gain.value,.65)
 assert.equal(buses.effects.gain.value,1)
 q.x=10
 tick()
 const distant=gain.value
 tick(2)
 assert.equal(gain.value,2*distant)
 mix.stream('a',null)
 tick(2)
 assert.equal(gain.value,2*distant)
 muted.add('b')
 tick(2)
 assert.equal(gain.value,0)
 mix.clear()
})

test('La Vega · WebRTC se oye al volumen elegido en todo el camino y recupera la atenuación al volver',t=>{
 const {ctx,p,q,mix,tick,muted}=setup(t)
 createMix(ctx)
 Object.assign(p,vegaEntry)
 Object.assign(q,{x:vegaEntry.x,z:vegaEnd+1})
 const r={id:'c',...plots[7].inside}
 const far={rms:.04},field={rms:.04}
 mix.stream('b',far)
 mix.stream('c',field)
 const level=()=>tick(.65,[p,q,r])
 level()
 const gain=media=>media.source?.outputs[1].gain.value
 assert.equal(gain(far),.65)
 assert.equal(gain(field),.65)
 assert.deepEqual([...p.barSpeakers],['b','c'])
 muted.add('b')
 level()
 assert.equal(gain(far),0)
 assert.equal(gain(field),.65)
 assert.deepEqual([...p.barSpeakers],['c'])
 muted.clear()
 level()
 assert.equal(gain(far),.65)
 tick(0,[p,q,r])
 assert.equal(gain(far),0)
 assert.equal(gain(field),0)
 Object.assign(p,{x:0,z:100})
 level()
 assert.equal(gain(far),0)
 assert.equal(gain(field),0)
 Object.assign(q,{x:10,z:100})
 level()
 assert.ok(gain(far)>0&&gain(far)<.2)
 const pan=far.source.outputs[1].outputs[0].pan
 assert.ok(pan.value>0)
 q.x=16
 level()
 assert.equal(gain(far),0)
 assert.equal(p.barSpeakers.size,0)
 Object.assign(p,vegaEntry)
 Object.assign(q,plots.at(-1).inside)
 level()
 assert.equal(pan.value,0)
 assert.equal(gain(far),.65)
 mix.clear()
})

test('En los exteriores, duelos y carreras se oye al volumen elegido, incluso sin coordenadas de piloto',t=>{
 const {ctx,p,q,mix,muted}=setup(t)
 createMix(ctx)
 const remote={rms:.04}
 mix.stream('b',remote)
 for(const [a,b,channel] of [[beach,deep],[cubilloEntry,mechanic],[{x:-90,z:-740},{x:120,z:-1120},'duel'],
  [{x:undefined,z:undefined},{x:undefined,z:undefined},'race']]){
  Object.assign(p,a)
  Object.assign(q,b)
  const tick=(level=.55)=>mix.tick([p,q],muted,level,channel)
  tick()
  const gain=remote.source.outputs[1]
  assert.equal(gain.gain.value,.55)
  assert.ok(p.barSpeakers.has(q.id))
  tick(2)
  assert.equal(gain.gain.value,2)
  muted.add('b')
  tick()
  assert.equal(gain.gain.value,0)
  muted.clear()
 }
 mix.clear()
})

test('La Vega · el audio de respaldo conserva el volumen y cede la salida al volver WebRTC',t=>{
 const {ctx,p,q,mix,tick,muted}=setup(t)
 createMix(ctx)
 Object.assign(p,vegaEntry)
 Object.assign(q,{x:vegaEntry.x,z:vegaEnd+1})
 const makeGain=ctx.createGain
 ctx.createGain=()=>({...makeGain(),media:{rms:.04}})
 ctx.createBuffer=(_,size,rate)=>({duration:size/rate,copyToChannel(){}})
 let source
 ctx.createBufferSource=()=>({connect(to){source=to},start(){}})
 mix.frame('b',new Float32Array(720).fill(.04))
 tick(.45)
 const gain=source.outputs[1].gain
 assert.equal(gain.value,.45)
 assert.ok(p.barSpeakers.has('b'))
 tick(2)
 assert.equal(gain.value,2)
 muted.add('b')
 tick(.45)
 assert.equal(gain.value,0)
 assert.equal(p.barSpeakers.size,0)
 muted.clear()
 const direct={rms:.04}
 mix.stream('b',direct)
 tick(.45)
 assert.equal(source.outputs.length,0)
 assert.equal(direct.source.outputs[1].gain.value,.45)
 mix.clear()
})

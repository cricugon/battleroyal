import test from 'node:test'
import assert from 'node:assert/strict'
import {createMix,toggleMute} from '../audioMix.js'
import {createBarVoiceMix} from '../online/barVoiceMix.js'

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

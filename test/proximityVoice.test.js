import test from 'node:test'
import assert from 'node:assert/strict'
import {createMix} from '../audioMix.js'
import {createProximityVoice} from '../online/proximityVoice.js'
import {vegaEntry,vegaEnd} from '../shared/vega.js'

function setup(t,channel){
 let time=1000
 t.mock.method(performance,'now',()=>time)
 const events={},sent=[],heard=[]
 const socket={
  connected:true,
  on(name,listener){events[name]=listener},
  emit(...args){sent.push(args)}
 }
 const ctx={state:'running',createGain:()=>({gain:{},connect(){}})}
 createMix(ctx)
 const p={id:'a',x:0,z:0,barSpeakers:new Set()},other={id:'b',x:1,z:0}
 const mix={tick(){},stream(){},frame(...args){heard.push(args)},clear(){}}
 const voice=createProximityVoice(socket,p,mix,assert.fail)
 const signal=data=>events.barSignal({from:'b',...data})
 const frames=()=>events.voiceFrame('b',new ArrayBuffer(364))
 const muted=new Set()
 const tick=(ms=0,level=1)=>{time+=ms;voice.tick([p,other],muted,level,channel)}
 const sync=(peers=['b'])=>voice.sync({peers,iceServers:[]})
 sync()
 t.after(()=>voice.clear())
 return {p,other,signal,frames,sent,heard,voice,sync,muted,tick,ctx}
}

test('El aviso de actividad del otro micro no sirve como acuse de recepción',t=>{
 const {p,signal,frames,sent,heard,tick,voice}=setup(t)
 signal({mic:true})
 // La conexión figura como establecida pero no está llegando audio.
 voice.nearby.get('b').media={}
 signal({pulse:true})
 tick(1200)
 frames()
 assert.deepEqual(heard,[])
 assert.deepEqual(sent,[])
 tick(150)
 assert.deepEqual(sent,[['barSignal',{to:'b',backup:true}]])
 frames()
 assert.equal(heard[0][1].length,720)
 assert.equal(sent.length,1)
 p.barSpeakers.add('b')
 tick(100)
 tick(200)
 assert.deepEqual(sent.slice(1),[['barSignal',{to:'b',heard:true}]])
})

test('Sin conexión directa, el respaldo respeta volumen, silencio individual, distancia y bajas',t=>{
 const {frames,signal,heard,other,muted,ctx,sync,tick,sent}=setup(t)
 signal({mic:true})
 tick(2800)
 frames()
 assert.equal(heard.length,1)
 muted.add('b')
 tick()
 frames()
 muted.clear()
 tick(100,0)
 frames()
 ctx.state='suspended'
 tick()
 frames()
 ctx.state='running'
 other.z=17
 tick()
 frames()
 assert.equal(heard.length,1)
 assert.deepEqual(sent.at(-1),['barSignal',{to:'b',backup:false}])
 other.z=0
 tick()
 frames()
 assert.equal(heard.length,2)
 signal({mic:false})
 frames()
 sync([])
 signal({mic:true})
 tick(3000)
 frames()
 assert.equal(heard.length,2)
})

test('Un jugador que habla solo anuncia actividad cerca y olvida las confirmaciones al cortar',t=>{
 const {voice,p,signal,tick,sync,sent}=setup(t)
 const track={}
 voice.mic({getAudioTracks:()=>[track]})
 tick()
 assert.deepEqual(sent,[['barSignal',{to:'b',mic:true}]])
 p.barSpeakers.add('a')
 tick()
 tick(100)
 assert.equal(sent.length,2)
 assert.deepEqual(sent.at(-1),['barSignal',{to:'b',pulse:true}])
 signal({heard:true})
 assert.ok(voice.nearby.get('b').heard)
 voice.mic(null)
 signal({heard:true})
 assert.equal(voice.nearby.get('b').heard,0)
 sync([])
 tick(3000)
 assert.equal(sent.length,3)
})

for(const channel of ['race','duel'])test('El respaldo del grupo '+channel+' prescinde de la distancia y respeta el silencio',t=>{
 const {frames,signal,heard,other,muted,sync,tick}=setup(t,channel)
 other.x=350
 signal({mic:true})
 tick(2800)
 frames()
 assert.equal(heard.length,1)
 muted.add('b')
 tick()
 frames()
 assert.equal(heard.length,1)
 muted.clear()
 tick()
 frames()
 assert.equal(heard.length,2)
 sync([])
 frames()
 assert.equal(heard.length,2)
})

test('La Vega · el respaldo entre extremos respeta el silencio y se renegocia después del viaje',t=>{
 const {p,other,frames,signal,heard,muted,sync,tick,sent}=setup(t)
 Object.assign(p,vegaEntry)
 Object.assign(other,{x:vegaEntry.x,z:vegaEnd+1})
 const request=on=>assert.deepEqual(sent.at(-1),['barSignal',{to:'b',backup:on}])
 signal({mic:true})
 tick(2800)
 request(true)
 frames()
 assert.equal(heard.length,1)
 muted.add('b')
 tick()
 request(false)
 frames()
 assert.equal(heard.length,1)
 muted.clear()
 tick()
 request(true)
 frames()
 assert.equal(heard.length,2)
 Object.assign(p,{x:0,z:100})
 tick()
 request(false)
 frames()
 assert.equal(heard.length,2)
 sync([])
 Object.assign(p,vegaEntry)
 sync()
 tick(3000)
 frames()
 assert.equal(heard.length,2)
 signal({mic:true})
 tick(2800)
 request(true)
 frames()
 assert.equal(heard.length,3)
})

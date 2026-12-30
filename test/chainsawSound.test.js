import test from 'node:test'
import assert from 'node:assert/strict'
import {chainsawAudio} from '../chainsawSound.js'
import {SAW_MS} from '../shared/poplar.js'
import {vegaEntry,vegaEnd} from '../shared/vega.js'

function setup(){
 const output={},sources=[]
 let samples
 const param=()=>({setTargetAtTime(v){this.level=v}})
 const ctx={currentTime:0,
  createBuffer:(n,size,rate)=>{
   assert.equal(size,Math.round(SAW_MS/1000*rate))
   samples=new Float32Array(size)
   return {getChannelData:()=>samples}
  },
  createGain:()=>({connect:bus=>assert.equal(bus,output),gain:param()}),
  createBiquadFilter:()=>({Q:{},frequency:param(),connect(node){this.gain=node.gain}}),
  createBufferSource(){
   const source={connect(node){this.node=node;this.gain=node.gain},start(t,offset){this.offset=offset},stop(){this.stopped=true}}
   sources.push(source)
   return source
  }}
 const sync=chainsawAudio(ctx,output)
 return {sync,sources,samples}
}

test('Motosierra · una fuente por máquina, sincronizada con el gesto y el volumen de efectos',()=>{
 const {sync,sources,samples}=setup()
 assert.ok(samples.every(x=>Number.isFinite(x)&&Math.abs(x)<.5))
 assert.ok(samples.some(x=>Math.abs(x)>.2))
 const me={id:'a',x:0,z:0,swing:{chainsaw:true,since:2000}}
 const saw={action:'chainsaw',started:2000}
 const players=[{...me,farmGesture:saw},{id:'b',x:11,z:1,farmGesture:saw},
  {id:'c',x:50,z:0,farmGesture:saw},{id:'d',x:4,z:0,farmGesture:{action:'chop'}}]
 sync(me,players,2300)
 sync(me,players,2500)
 assert.equal(sources.length,2)
 assert.equal(sources[0].offset,.3)
 assert.ok(sources[0].gain.level>sources[1].gain.level)
 sync(me,[],2600)
 assert.ok(sources[1].stopped&&!sources[0].stopped)
 sync()
 assert.ok(sources[0].stopped)
 sync(me,players,2000+SAW_MS)
 assert.equal(sources.length,2)
})

test('Motosierra · se oye de punta a punta de la Vega y va perdiendo volumen y agudos al alejarse',()=>{
 const {sync,sources}=setup()
 const me={id:'a',...vegaEntry}
 const saw={id:'b',...vegaEntry,z:vegaEnd+20,farmGesture:{action:'chainsaw',started:1000}}
 sync(me,[saw],1300)
 assert.equal(sources.length,1)
 const [motor]=sources
 assert.equal(motor.offset,.3)
 assert.equal(motor.node.type,'lowpass')
 assert.ok(motor.gain.level>.04&&motor.gain.level<.1)
 let previous=motor.gain.level,cutoff=motor.node.frequency.level
 for(const d of [300,46,45,44,10,1]){
  me.z=saw.z+d
  sync(me,[saw],1600-d)
  assert.ok(motor.gain.level>previous&&motor.gain.level<1)
  assert.ok(motor.node.frequency.level>cutoff)
  previous=motor.gain.level
  cutoff=motor.node.frequency.level
 }
 assert.equal(sources.length,1)
 sync(me,[saw],1000+SAW_MS)
 assert.ok(motor.stopped)
})

test('Motosierra · varias talas lejanas se oyen solo en la Vega y cada motor se detiene por separado',()=>{
 const {sync,sources}=setup()
 const me={id:'a',...vegaEntry,z:vegaEnd+18}
 const saw={...vegaEntry,id:'b',farmGesture:{action:'chainsaw',started:1000}}
 const other={...saw,id:'c',z:vegaEntry.z-250}
 const outside={...saw,id:'d',x:0,z:0}
 sync(me,[saw,other,outside],1200)
 assert.equal(sources.length,2)
 sync(me,[{...saw,dead:true},other],1300)
 assert.ok(sources[0].stopped&&!sources[1].stopped)
 sync({id:'a',x:0,z:0},[other],1400)
 assert.ok(sources[1].stopped)
 sync(me,[other],1600)
 assert.equal(sources.length,3)
 assert.equal(sources[2].offset,.6)
 sync()
 assert.ok(sources[2].stopped)
})

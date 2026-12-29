import test from 'node:test'
import assert from 'node:assert/strict'
import {chainsawAudio} from '../chainsawSound.js'
import {SAW_MS} from '../shared/poplar.js'

test('Motosierra · una fuente por máquina, sincronizada con el gesto y el volumen de efectos',()=>{
 const output={},sources=[]
 let samples
 const ctx={currentTime:0,
  createBuffer:(n,size,rate)=>{
   assert.equal(size,Math.round(SAW_MS/1000*rate))
   samples=new Float32Array(size)
   return {getChannelData:()=>samples}
  },
  createGain:()=>({connect:bus=>assert.equal(bus,output),gain:{setTargetAtTime(v){this.level=v}}}),
  createBufferSource(){
   const source={connect(node){this.gain=node.gain},start(t,offset){this.offset=offset},stop(){this.stopped=true}}
   sources.push(source)
   return source
  }}
 const sync=chainsawAudio(ctx,output)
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

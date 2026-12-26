import test from 'node:test'
import assert from 'node:assert/strict'
import {resolveObjectURL} from 'node:buffer'
import {setImmediate} from 'node:timers/promises'
import {runInNewContext} from 'node:vm'
import {buildSync} from 'esbuild'
import {captureVoice,decodeVoice} from '../online/barVoiceCodec.js'

function setup(rate=48000){
 const packets=[],errors=[],sources=[]
 const media={getTracks:()=>{throw Error('La pista original pertenece al micrófono')}}
 const ctx={
  sampleRate:rate,destination:{},
  createMediaStreamSource(input){
   assert.equal(input,media)
   const source={connect(node){this.node=node},disconnect(){this.node=null}}
   sources.push(source)
   return source
  },
  createScriptProcessor(size,inputs,outputs){
   assert.equal(inputs,1)
   assert.equal(outputs,1)
   return {
    connect(dest){this.dest=dest},
    disconnect(){this.dest=null},
    feed(samples){
     for(let i=0;i<samples.length;i+=size){
      this.onaudioprocess({inputBuffer:{getChannelData:()=>samples.subarray(i,i+size)}})
     }
    }
   }
  }
 }
 const start=(capture=captureVoice)=>capture(ctx,media,p=>packets.push(p),e=>errors.push(e))
 const signal=(blocks,fn)=>Float32Array.from({length:rate*blocks*.06},(_,i)=>fn(i/rate))
 return {ctx,packets,errors,sources,start,signal}
}

const tone=(t,hz=400)=>Math.sin(2*Math.PI*hz*t)
function amplitude(samples,hz){
 let sin=0,cos=0
 for(let i=0;i<samples.length;i++){
  const phase=2*Math.PI*hz*i/12000
  sin+=samples[i]*Math.sin(phase)
  cos+=samples[i]*Math.cos(phase)
 }
 return 2*Math.hypot(sin,cos)/samples.length
}

test('Voz · bloques IMA independientes de 60 ms desde 44,1, 48 y 96 kHz',()=>{
 for(const rate of [44100,48000,96000]){
  const {start,signal,sources,packets,errors,ctx}=setup(rate)
  const stop=start()
  const node=sources[0].node
  assert.equal(node.dest,ctx.destination)
  node.feed(signal(10,t=>.15*tone(t)+.3*tone(t,9000)))
  assert.equal(packets.length,10)
  // Escuchar solo bloques sueltos, incluso tras perder el anterior.
  for(const i of [9,0,4]){
   assert.ok(packets[i] instanceof ArrayBuffer)
   assert.equal(packets[i].byteLength,364)
   const block=decodeVoice(packets[i])
   assert.ok(block instanceof Float32Array)
   assert.equal(block.length,720)
   assert.ok(Math.abs(amplitude(block,400)-.15)<.01)
   assert.ok(amplitude(block,3000)<.004,'Los 9 kHz no deben reaparecer a 3 kHz')
  }
  stop()
  assert.equal(node.dest,null)
  assert.equal(node.onaudioprocess,null)
  assert.equal(sources[0].node,null)
  assert.deepEqual(errors,[])
 }
})

test('Voz · descarta silencio, conserva ataques cortos y cierra tras 180 ms',()=>{
 const {start,signal,sources,packets}=setup()
 const stop=start()
 const node=sources[0].node
 node.feed(signal(10,t=>.001*tone(t)))
 assert.equal(packets.length,0)
 node.feed(signal(1,t=>t<.001?.032*tone(t,1000):0))
 assert.equal(packets.length,1)
 node.feed(signal(10,()=>0))
 assert.equal(packets.length,4)
 node.feed(signal(1,t=>.008*tone(t)))
 assert.equal(packets.length,5)
 const stale=node.onaudioprocess
 stop()
 stale({inputBuffer:{getChannelData:()=>signal(2,t=>.1*tone(t))}})
 assert.equal(packets.length,5)
})

test('Voz · predictor con signo, orden de nibbles y validación de la cabecera',()=>{
 const bytes=new Uint8Array(370).subarray(3,367)
 bytes.set([250,255,0,0,0x71,0xf2])
 assert.deepEqual([...decodeVoice(bytes).slice(0,4)].map(x=>x*32768),[-5,6,16,-9])
 for(const input of [null,{},'voz',{byteLength:364},bytes.buffer,bytes.subarray(1)]){
  assert.equal(decodeVoice(input),null)
 }
 bytes[2]=89
 assert.equal(decodeVoice(bytes),null)
 bytes[2]=0
 bytes[3]=1
 assert.equal(decodeVoice(bytes),null)
})

test('Voz · el AudioWorklet minificado se carga una vez, sin monitor ni capturas pendientes',async t=>{
 const {ctx,start,signal,sources,packets,errors}=setup()
 const bundle=buildSync({entryPoints:['online/barVoiceCodec.js'],bundle:true,minify:true,
  write:false,target:'es2020',format:'esm'}).outputFiles[0]
 const client=await import('data:text/javascript;base64,'+Buffer.from(bundle.contents).toString('base64'))
 let Processor,loads=0
 ctx.audioWorklet={async addModule(url){
  loads++
  runInNewContext(await resolveObjectURL(url).text(),{
   sampleRate:ctx.sampleRate,AudioWorkletProcessor:class{constructor(){this.port={}}},
   registerProcessor(name,impl){Processor=impl}
  })
 }}
 const old=globalThis.AudioWorkletNode
 t.after(()=>{
  if(old)globalThis.AudioWorkletNode=old
  else delete globalThis.AudioWorkletNode
 })
 globalThis.AudioWorkletNode=class{
  constructor(context,name,options){
   this.options=options
   this.worker=new Processor()
   this.port={postMessage:()=>this.worker.port.onmessage(),close:()=>{this.closed=true}}
   this.worker.port.postMessage=(data,transfer)=>this.port.onmessage({data:structuredClone(data,{transfer})})
  }
  disconnect(){}
 }
 const cancel=start(client.captureVoice),stop=start(client.captureVoice)
 cancel()
 await setImmediate()
 assert.equal(loads,1)
 assert.equal(sources.length,1)
 const {node}=sources[0]
 assert.equal(node.options.numberOfOutputs,0)
 assert.equal(node.options.channelCount,1)
 const input=signal(2,t=>.1*tone(t))
 for(let i=0;i<input.length;i+=128)node.worker.process([[input.subarray(i,i+128)]])
 assert.equal(packets.length,2)
 assert.ok(amplitude(decodeVoice(packets[1]),400)>.09)
 stop()
 assert.ok(node.closed)
 assert.equal(node.worker.process([[input]]),false)
 assert.equal(packets.length,2)
 const again=start(client.captureVoice)
 await setImmediate()
 const worklet=sources[1].node
 worklet.onprocessorerror()
 assert.ok(worklet.closed)
 assert.equal(sources[1].node,null)
 sources[2].node.feed(input)
 assert.equal(packets.length,4)
 again()
 assert.equal(loads,1)
 assert.deepEqual(errors,[])
})

test('Voz · al faltar los dos procesadores se desconecta la captura y se avisa una sola vez',()=>{
 const {ctx,start,sources,errors}=setup()
 delete ctx.createScriptProcessor
 const stop=start()
 stop()
 assert.equal(errors.length,1)
 assert.equal(sources[0].node,null)
})

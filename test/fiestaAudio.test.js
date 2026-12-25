import test from 'node:test'
import assert from 'node:assert/strict'
import {createFiestaAudio} from '../fiestaAudio.js'
import {partySeconds} from '../shared/corderoStory.js'
import {advanceFiesta,dialogue,OUTRO_SECONDS,PERFORMANCE_AT,PERFORMANCE_SECONDS,skipFiesta} from '../shared/fiesta.js'

async function setup(t,settings){
 const sources=[],guitar=[],requests=[]
 const track={duration:49.3}
 const ctx={
  currentTime:100,
  decodeAudioData:async()=>track,
  createGain:()=>({gain:{},connect(){}}),
  createBufferSource:()=>({
   connect(target){this.output=target;return target},
   start(time,offset){sources.push({node:this,time,offset})},
   stop(){this.stopped=true}
  })
 }
 const buses={radio:{},guitar:{gain:{setTargetAtTime:value=>guitar.push(value)}}}
 t.mock.method(globalThis,'fetch',async url=>{
  requests.push(url)
  return {ok:true,arrayBuffer:async()=>new ArrayBuffer(0)}
 })
 const cue=createFiestaAudio(ctx,buses,'/ferial.mp3',settings)
 cue()
 assert.equal(requests.length,0)
 cue(undefined,true)
 cue(undefined,true)
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(requests,['/ferial.mp3'])
 assert.equal(sources.length,0)
 return {ctx,sources,guitar,track,cue}
}

test('San Antonio · suena la toma entera de La Amapola y se corta al saltar',async t=>{
 const {ctx,sources,cue,track}=await setup(t,{at:0,end:partySeconds,gain:.32})
 track.duration=89.234
 for(let age=.31;age<partySeconds;age+=.1){
  ctx.currentTime=100+age
  cue(age)
 }
 assert.equal(sources.length,1)
 const [{node,time,offset}]=sources
 assert.equal(offset,0)
 assert.equal(node.output.gain.value,.32)
 assert.ok(time+track.duration<=100+partySeconds)
 cue()
 assert.ok(node.stopped)
 cue(16)
 assert.equal(sources[1].offset,16)
 cue()
 assert.ok(sources[1].node.stopped)
})

test('Feria · la toma empieza desde cero al subir al escenario y acaba entera antes de entregar el premio',async t=>{
 const {ctx,sources,guitar,track,cue}=await setup(t)
 const m={kind:'fiesta',phase:'outro',started:0,since:599999,deliveredAt:599999}
 assert.ok(Math.abs(PERFORMANCE_SECONDS-track.duration)<.001)
 assert.equal(dialogue.outro.at(-1)[1],OUTRO_SECONDS)
 for(let i=0;i<OUTRO_SECONDS*10;i++){
  const age=i/10
  ctx.currentTime=100+age
  cue(age)
  assert.equal(advanceFiesta(m,m.since+age*1000),undefined)
 }
 assert.equal(sources.length,1)
 const [{node,time,offset}]=sources
 assert.equal(node.buffer,track)
 assert.equal(node.output.gain.value,2)
 assert.ok(!node.loop&&!node.stopped)
 assert.equal(offset,0)
 assert.equal(time,100+PERFORMANCE_AT)
 assert.ok(time+track.duration<=100+OUTRO_SECONDS)
 assert.equal(advanceFiesta(m,m.since+OUTRO_SECONDS*1000),'complete')
 cue()
 assert.ok(node.stopped)
 assert.deepEqual(guitar,[0,1])
})

test('Feria · saltar cancela la toma programada, en curso o pasada la duración antigua',async t=>{
 const {ctx,sources,cue}=await setup(t)
 for(const age of [2,17,55]){
  const m={kind:'fiesta',phase:'outro',started:0,since:1000}
  cue(0)
  ctx.currentTime+=age
  cue(age)
  skipFiesta(m)
  assert.equal(advanceFiesta(m,m.since+age*1000),'complete')
  cue()
  assert.ok(sources.at(-1).node.stopped)
 }
 assert.equal(sources.length,3)
})

test('Feria · volver a una escena en curso respeta la posición del vídeo y el silencio final',async t=>{
 const {ctx,sources,cue}=await setup(t)
 cue(PERFORMANCE_AT+21)
 assert.equal(sources[0].offset,21)
 ctx.currentTime+=2
 cue(PERFORMANCE_AT+23)
 assert.equal(sources.length,1)
 cue()
 cue(OUTRO_SECONDS-.1)
 assert.equal(sources.length,1)
})

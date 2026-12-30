import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {setImmediate} from 'node:timers/promises'
import {species} from '../shared/birdSpecies.js'
import {aviarySound} from '../aviarySound.js'

function setup(t,request){
 const sources=[],loaded=[],out={}
 const param=()=>({setTargetAtTime(v){this.value=v}})
 const node=()=>({connect(to){this.output=to},disconnect(){this.output=null}})
 const ctx={currentTime:0,decodeAudioData:data=>data,
  createGain:()=>({...node(),gain:param()}),createStereoPanner:()=>({...node(),pan:param()}),
  createBufferSource:()=>({...node(),playbackRate:param(),stop(){this.stopped=true},
   start(now,offset,duration){Object.assign(this,{now,offset,duration});sources.push(this)}})}
 const clips=Object.fromEntries(Object.keys(species).map(key=>[key,key+'.mp3']))
 t.mock.method(globalThis,'fetch',async url=>{
  loaded.push(url)
  if(request)return request(url)
  return {ok:true,arrayBuffer:()=>url}
 })
 const audio=aviarySound(ctx,out,clips,()=>.6)
 const stand={kind:'aviary',x:3,z:0,birds:[]}
 const p={x:0,z:0,yaw:0,cabins:{V01:[{kind:'coop'},stand]}}
 function tick(dt=.2){ctx.currentTime+=dt;return audio.update(p)}
 return {p,tick,stand,sources,loaded,out,stop:audio.stop}
}

test('Expositor · cada especie tiene una pista propia, sin descargar las demás',async t=>{
 const {tick,stand,sources,loaded,stop}=setup(t)
 const imports=readFileSync(new URL('../online/aviaryCalls.js',import.meta.url),'utf8')
 for(const key of Object.keys(species)){
  const file=key+'.mp3'
  assert.ok(imports.includes("import "+key+" from '../assets/birds/"+file+"'"))
  const bytes=readFileSync(new URL('../assets/birds/'+file,import.meta.url))
  assert.ok(bytes.includes(Buffer.from('ID3'))&&bytes.length>10000)
  stand.birds=[{species:key}]
  tick()
  await setImmediate()
  tick()
  assert.equal(sources.at(-1).buffer,file)
  stop()
 }
 assert.equal(loaded.length,Object.keys(species).length)
})

test('Expositor · alterna jaulas y frases con pausas, orientación y volumen según la distancia',async t=>{
 const {p,tick,stand,sources,loaded,out,stop}=setup(t)
 assert.equal(tick(),false)
 stand.birds=[{species:'perdiz'},{species:'mirlo'},{species:'torcaz'}]
 p.x=35
 assert.equal(tick(),false)
 assert.deepEqual(loaded,[])
 p.x=0
 tick()
 await setImmediate()
 tick()
 const first=sources[0],gain=first.output,pan=gain.output
 assert.equal(pan.output,out)
 assert.ok(pan.pan.value>0)
 const close=gain.gain.value
 p.x=-9;p.yaw=Math.PI
 tick()
 assert.ok(pan.pan.value<0&&gain.gain.value>0&&gain.gain.value<close)
 assert.equal(first.duration,3.5)
 first.onended()
 tick(3.5)
 assert.equal(sources.length,1)
 for(let i=0;i<3;i++){tick(7);if(i<2)sources.at(-1).onended()}
 assert.deepEqual(sources.map(s=>s.buffer),['perdiz.mp3','mirlo.mp3','torcaz.mp3','perdiz.mp3'])
 assert.notEqual(sources[0].offset,sources[3].offset)
 assert.equal(loaded.length,3)
 p.cabins={}
 assert.equal(tick(),false)
 assert.ok(sources.at(-1).stopped)
 p.cabins={V01:[stand]}
 tick()
 stop()
 assert.ok(sources.at(-1).stopped)
})

test('Expositor · una descarga tardía o fallida nunca deja un canto fantasma',async t=>{
 let finish
 const {p,stand,tick,sources,loaded}=setup(t,url=>new Promise(resolve=>{
  if(url==='mirlo.mp3')resolve({ok:false})
  else finish=resolve
 }))
 stand.birds=[{species:'mirlo'},{species:'canario'}]
 tick()
 p.cabins={}
 tick()
 finish({ok:true,arrayBuffer:()=>new ArrayBuffer(16)})
 await setImmediate()
 tick(8)
 assert.equal(sources.length,0)
 p.cabins={V01:[stand]}
 tick()
 assert.equal(sources.length,1)
 assert.equal(loaded.length,2)
})

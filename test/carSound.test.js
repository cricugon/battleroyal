import test from 'node:test'
import assert from 'node:assert/strict'
import {createCarAudio,playRadio,radioTitle,tuneRadio} from '../carSound.js'

function setup(t){
 const station={url:'/radio.mp3',title:'Emisora de prueba'}
 const track={duration:125.5}
 const old=globalThis.robledoRadio
 globalThis.robledoRadio=station
 t.after(()=>{
  if(old)globalThis.robledoRadio=old
  else delete globalThis.robledoRadio
 })
 const playing=[]
 const param=()=>({value:0,setTargetAtTime(v){this.value=v}})
 const node=()=>({pan:param(),gain:param(),Q:param(),frequency:param(),playbackRate:param(),
  connect(to){this.output=to},start(now,offset){this.offset=offset;playing.push(this)},stop(){this.stopped=true}})
 const ctx={currentTime:0,createGain:node,createBufferSource:node,createBiquadFilter:node,createStereoPanner:node,
  createBuffer(_,length,rate){return {length,duration:length/rate,getChannelData:()=>new Float32Array(length)}},
  decodeAudioData:async()=>track}
 const buses={ambience:node(),radio:node(),guitar:node()}
 const sound=createCarAudio(ctx,buses,{duration:2})
 const radio=()=>playing.filter(n=>n.buffer===track)
 const car={id:'car1',driver:'Ana',x:3,z:0,speed:0}
 const listener={x:0,z:0,yaw:0}
 return {station,track,ctx,buses,sound,playing,radio,car,listener}
}

test('Un solo bucle para todos los coches, sincronizado al entrar, salir y volver de pausa',t=>{
 const {station,track,ctx,buses,sound,playing,radio,car,listener}=setup(t)
 station.buffer=track
 const cars=[car,{...car,id:'car2',driver:'Luis',x:-6}]
 sound.update(cars,listener,car.id,275000)
 const [song]=radio()
 assert.equal(radio().length,1)
 assert.ok(song.loop)
 assert.equal(song.offset,24)
 const gain=song.output.output,pan=gain.output,inside=gain.gain.value
 assert.equal(pan.output,buses.radio)
 assert.equal(pan.pan.value,0)
 ctx.currentTime=1
 sound.update(cars,listener,'car2',276000)
 assert.equal(radio().length,1)
 ctx.currentTime=2
 sound.update([car],listener,null,277000)
 assert.ok(gain.gain.value<inside)
 assert.ok(pan.pan.value>0)
 assert.ok(buses.guitar.gain.value<1)
 sound.stop()
 assert.ok(playing.every(n=>n.stopped))
 assert.equal(buses.guitar.gain.value,1)
 sound.update([car],listener,car.id,379000)
 assert.equal(radio().at(-1).offset,2.5)
})

test('El bucle usa la misma duración en dos navegadores con padding MP3 distinto',t=>{
 const {station,ctx,buses,playing}=setup(t)
 station.duration=187.7
 const now=187700*9520000+182201
 for(const duration of [187.744958,187.745]){
  playRadio(ctx,buses.radio,{duration},now)
 }
 assert.deepEqual(playing.map(n=>[n.loopEnd,n.offset]),[[187.7,182.201],[187.7,182.201]])
})

test('El motor cambia de revoluciones y, junto a la radio, de distancia y lado',t=>{
 const {station,track,ctx,buses,sound,playing,radio,car,listener}=setup(t)
 station.buffer=track
 sound.update([car],listener,null,10000)
 const motor=playing[0],engineGain=motor.output,radioGain=radio()[0].output.output
 const idle=motor.playbackRate.value,v=engineGain.gain.value,r=radioGain.gain.value
 assert.ok(idle>0&&v>0&&r>0)
 assert.equal(engineGain.output.output,buses.ambience)
 assert.ok(engineGain.output.pan.value>0)
 car.x=-20;car.speed=10
 ctx.currentTime=2
 sound.update([car],listener,null,12000)
 assert.ok(motor.playbackRate.value>idle)
 assert.ok(engineGain.gain.value<v&&radioGain.gain.value<r)
 assert.ok(engineGain.output.pan.value<0&&radioGain.output.pan.value<0)
 ctx.currentTime=3;car.x=-45
 sound.update([car],listener,null,13000)
 assert.ok(radio()[0].stopped&&!motor.stopped)
 ctx.currentTime=4;car.x=-61
 sound.update([car],listener,null,14000)
 assert.ok(playing.every(n=>n.stopped))
})

test('La explosión apaga tanto el motor como la radio aunque aún figure el conductor',t=>{
 const {station,track,ctx,sound,playing,car,listener}=setup(t)
 station.buffer=track
 car.integrity=10
 sound.update([car],listener,car.id,10000)
 assert.ok(playing.length>0&&playing.every(n=>!n.stopped))
 car.destroyed=true
 ctx.currentTime=1
 sound.update([car],listener,car.id,11000)
 assert.ok(playing.every(n=>n.stopped))
})

test('El tráfico de la calle comparte la emisora incluso sin otros jugadores',t=>{
 const {station,track,sound,playing,radio,listener}=setup(t)
 station.buffer=track
 sound.update([{id:29,x:-3,z:0,speed:5,car:true}],{...listener,y:35},null,52000)
 assert.equal(radio()[0].offset,52)
 assert.ok(playing[0].output.gain.value>0)
})

test('Sin oyentes o con Radio a cero no hay descarga, y las cargas tardías no arrancan solas',async t=>{
 const {station,track,ctx,sound,playing,radio,car,listener}=setup(t)
 const fetch=t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}))
 sound.update([{...car,driver:null}],listener,null,1000)
 ctx.currentTime=1
 sound.update([{...car,x:85}],listener,null,2000)
 assert.equal(playing.length,0)
 ctx.currentTime=2
 sound.update([car],listener,null,3000,true,false)
 assert.ok(playing.length>0)
 assert.equal(fetch.mock.callCount(),0)
 ctx.currentTime=3
 sound.update([car],listener,null,4000)
 assert.equal(radioTitle(),'Sintonizando…')
 sound.stop()
 await tuneRadio(ctx)
 assert.equal(fetch.mock.callCount(),1)
 assert.equal(station.buffer,track)
 assert.equal(radioTitle(),station.title)
 assert.equal(radio().length,0)
 ctx.currentTime=4
 sound.update([car],listener,null,5000,false,true)
 assert.equal(radio()[0].offset,5)
 assert.equal(playing.filter(n=>!n.stopped).length,1)
})

test('Un fallo del MP3 no interrumpe el motor ni repite la petición en cada fotograma',async t=>{
 const {ctx,sound,playing,radio,car,listener}=setup(t)
 const fetch=t.mock.method(globalThis,'fetch',async()=>({ok:false,status:404}))
 await tuneRadio(ctx)
 assert.equal(radioTitle(),'Sin señal')
 for(let i=0;i<5;i++){
  ctx.currentTime=i
  sound.update([car],listener,null,10000+i*1000)
 }
 assert.equal(fetch.mock.callCount(),1)
 assert.equal(radio().length,0)
 assert.ok(playing.length>0)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {createBarMicrophone} from '../online/barMicrophone.js'

function setup(t){
 const permissions=[],events=[]
 const navigator={mediaDevices:{
  getUserMedia(options){
   const request=Promise.withResolvers()
   permissions.push({...request,options})
   return request.promise
  }
 }}
 const document={hidden:false,hasFocus:()=>true}
 for(const [key,value] of Object.entries({navigator,document})){
  const old=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{configurable:true,value})
  t.after(()=>{
   if(old)Object.defineProperty(globalThis,key,old)
   else delete globalThis[key]
  })
 }
 function grant(i=0){
  const track=new EventTarget()
  track.readyState='live'
  track.stop=()=>{track.readyState='ended'}
  const stream={getTracks:()=>[track],getAudioTracks:()=>[track]}
  permissions[i].resolve(stream)
  return {stream,track}
 }
 const mic=createBarMicrophone((...args)=>events.push(args))
 return {mic,permissions,events,grant}
}

test('Micro del bar · solo pide audio al pulsar y libera la captura al apagarlo',async t=>{
 const {mic,permissions,events,grant}=setup(t)
 assert.equal(permissions.length,0)
 const request=mic.toggle()
 assert.ok(mic.pending&&!mic.on)
 assert.equal(permissions[0].options.video,false)
 assert.deepEqual(permissions[0].options.audio,{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true})
 const {stream,track}=grant()
 await request
 assert.ok(mic.on&&!mic.pending)
 assert.equal(events.at(-1)[0],stream)
 await mic.toggle()
 assert.equal(track.readyState,'ended')
 assert.ok(!mic.on&&!mic.pending)
 assert.deepEqual(events.at(-1),[null,false,''])
})

test('Micro del bar · salir, volver y aceptar el permiso anterior no abre otra pista',async t=>{
 const {mic,events,grant}=setup(t)
 const old=mic.toggle()
 mic.stop()
 const current=mic.toggle()
 const {track}=grant()
 await old
 assert.equal(track.readyState,'ended')
 assert.ok(!mic.on&&mic.pending)
 const audio=grant(1)
 await current
 assert.equal(events.filter(([stream])=>stream).length,1)
 assert.equal(events.at(-1)[0],audio.stream)
 audio.track.dispatchEvent(new Event('ended'))
 assert.ok(!mic.on)
 assert.match(events.at(-1)[2],/desconectado/)
})

test('Micro del bar · aceptar en segundo plano o denegar el permiso deja el micro apagado',async t=>{
 const {mic,permissions,events,grant}=setup(t)
 const request=mic.toggle()
 document.hidden=true
 const {track}=grant()
 await request
 assert.equal(track.readyState,'ended')
 document.hidden=false
 const denied=mic.toggle()
 permissions[1].reject(new DOMException('Cancelado','NotAllowedError'))
 await denied
 assert.match(events.at(-1)[2],/Permite el micrófono/)
 assert.ok(events.every(([stream])=>!stream))
 assert.ok(!mic.on&&!mic.pending)
})

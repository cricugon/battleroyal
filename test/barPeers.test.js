import test from 'node:test'
import assert from 'node:assert/strict'
import {createBarPeers} from '../online/barPeers.js'

const sdp='m=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=rtpmap:111 opus/48000/2\r\na=fmtp:111 minptime=10;stereo=1\r\n'
const settle=()=>new Promise(resolve=>setImmediate(resolve))

function setup(t){
 const rtc=globalThis.RTCPeerConnection,media=globalThis.MediaStream
 const connections=[],sent=[],heard=[],active=[],failures=[]
 globalThis.MediaStream=class{
  constructor(tracks){this.tracks=tracks}
  getAudioTracks(){return this.tracks}
 }
 globalThis.RTCPeerConnection=class{
  constructor(config){
   this.config=config
   this.candidates=[]
   this.sender={
    replaceTrack:async track=>{this.track=track},
    getParameters:()=>({encodings:[{}]}),
    setParameters:async options=>{this.bitrate=options.encodings[0].maxBitrate}
   }
   connections.push(this)
  }
  addTransceiver(kind,options){this.transceiver={...options,sender:this.sender}}
  getTransceivers(){return [this.transceiver]}
  async createOffer(){return {type:'offer',sdp}}
  async createAnswer(){return {type:'answer',sdp}}
  async setLocalDescription(d){this.localDescription=d}
  async setRemoteDescription(d){
   if(d.type==='offer')this.addTransceiver('audio',{direction:'recvonly'})
   this.remoteDescription=d
   this.ontrack({track:{kind:'audio'}})
  }
  async addIceCandidate(c){this.candidates.push(c)}
  state(s){this.connectionState=s;this.onconnectionstatechange?.()}
  close(){this.state('closed')}
 }
 const peers=createBarPeers({
  send:msg=>sent.push(msg),
  stream:(id,s)=>heard.push([id,s]),
  remoteMic:(id,on)=>active.push([id,on]),
  disconnected:id=>failures.push(id)
 })
 t.after(()=>{
  peers.clear()
  if(rtc)globalThis.RTCPeerConnection=rtc
  else delete globalThis.RTCPeerConnection
  if(media)globalThis.MediaStream=media
  else delete globalThis.MediaStream
 })
 const local=new MediaStream([{kind:'audio'}])
 return {peers,connections,sent,heard,active,failures,local}
}

test('Voz · solo se negocia entre miembros del bar y al activar un micrófono',async t=>{
 const {peers,connections,sent,local,active,heard}=setup(t)
 const ice=[{urls:['stun:example.org']}]
 peers.sync('a',['a','b','b'],ice)
 peers.receive({from:'x',mic:true})
 peers.sync('a',['b'])
 assert.deepEqual(connections,[])
 assert.deepEqual(sent,[])
 peers.mic(local)
 peers.receive({from:'b',mic:true})
 peers.receive({from:'b',description:{type:'offer',sdp}})
 await settle()
 const [pc]=connections
 assert.equal(connections.length,1)
 assert.deepEqual(pc.config.iceServers,ice)
 assert.equal(sent[1].description.type,'offer')
 assert.match(sent[1].description.sdp,/minptime=10;usedtx=1;stereo=0;maxaveragebitrate=24000/)
 assert.equal(pc.localDescription.sdp,sdp)
 const candidate={candidate:'candidate:123'}
 peers.receive({from:'b',candidate})
 assert.deepEqual(pc.candidates,[])
 peers.receive({from:'b',description:{type:'answer',sdp}})
 await settle()
 assert.deepEqual(pc.candidates,[candidate])
 assert.equal(pc.bitrate,24000)
 assert.equal(pc.track,local.getAudioTracks()[0])
 assert.deepEqual(heard,[])
 pc.state('connected')
 const audio=heard[0][1]
 assert.equal(audio.getAudioTracks()[0].kind,'audio')
 peers.receive({from:'b',mic:false})
 peers.mic(null)
 assert.equal(pc.track,null)
 peers.mic(local)
 peers.receive({from:'b',mic:true})
 await settle()
 assert.equal(connections.length,1)
 assert.equal(sent.filter(s=>s.description).length,1)
 peers.sync('a',[])
 assert.equal(pc.connectionState,'closed')
 assert.deepEqual(heard,[['b',audio],['b',null],['b',audio],['b',null]])
 assert.deepEqual(active,[['b',true],['b',false],['b',true],['b',false]])
})

test('Voz · el interlocutor responde sin micro y puede hablar después sin renegociar',async t=>{
 const {peers,connections,sent,local}=setup(t)
 peers.sync('b',['a'])
 const packet={from:'a',description:{type:'offer',sdp}}
 peers.receive(packet)
 assert.equal(connections.length,0)
 peers.receive({from:'a',mic:true})
 peers.receive(packet)
 peers.receive(packet)
 await settle()
 const [pc]=connections
 assert.equal(connections.length,1)
 assert.equal(pc.transceiver.direction,'sendrecv')
 assert.equal(sent[0].description.type,'answer')
 assert.equal(pc.track,null)
 peers.mic(local)
 assert.equal(pc.track,local.getAudioTracks()[0])
 assert.deepEqual(sent[1],{to:'a',mic:true})
})

test('Voz · salir durante la oferta cancela el envío pendiente y volver no reactiva el micro',async t=>{
 const {peers,connections,sent,local}=setup(t)
 peers.sync('a',['b'])
 peers.mic(local)
 peers.clear()
 peers.sync('a',['b'])
 await settle()
 assert.deepEqual(sent,[{to:'b',mic:true}])
 assert.equal(connections.length,1)
 assert.equal(connections[0].connectionState,'closed')
})

test('Voz · hay dos reintentos por conexión y se cancelan al salir',async t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const {peers,connections,failures}=setup(t)
 peers.sync('a',['b'])
 peers.receive({from:'b',mic:true})
 for(let i=1;i<=3;i++){
  await settle()
  assert.equal(connections.length,i)
  connections.at(-1).state('failed')
  t.mock.timers.tick(i*1000)
 }
 assert.deepEqual(failures,['b'])
 t.mock.timers.tick(60000)
 assert.equal(connections.length,3)
 peers.receive({from:'b',mic:false})
 peers.receive({from:'b',mic:true})
 connections.at(-1).state('failed')
 peers.clear()
 t.mock.timers.tick(60000)
 assert.equal(connections.length,4)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {BarVoice} from '../server/barVoice.js'
import {barPoint} from '../shared/barNuevo.js'

function setup(env={}){
 const sockets=new Map(),bar=new BarVoice(sockets,env)
 function add(id,extra={}){
  const player={id,connected:true,barAccess:true,...barPoint(0,-2),...extra}
  const events=[]
  const socket={data:{player},connected:true,events,emit:(type,data)=>events.push([type,data])}
  sockets.set(id,socket)
  return socket
 }
 return {add,bar,sockets}
}
const now=1234000
const iceServers=[{urls:['stun:stun.l.google.com:19302']}]
const offer={type:'offer',sdp:'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n'}

test('La sala incluye las mesas y excluye la calle, el tejado, los duelos y las cinemáticas',()=>{
 const {bar,add}=setup()
 const a=add('a',{boardSeat:0}),b=add('b',{barSeat:2,barTrapped:true})
 const excluded=[barPoint(0,.1),{deck:0},{y:28},{vehicle:true},{barAccess:false},
  {team:'red'},{bot:true},{dead:true},{cinematic:true},{connected:false},{},{}].map((p,i)=>add('x'+i,p))
 excluded.at(-1).data.background=true
 excluded.at(-2).connected=false
 bar.sync(now)
 bar.sync(now+3600000)
 assert.deepEqual(a.events,[['barVoice',{inside:true,peers:['b'],iceServers}]])
 assert.deepEqual(b.events,[['barVoice',{inside:true,peers:['a'],iceServers}]])
 for(const s of excluded){
  bar.relay(a,{to:s.data.player.id,mic:true},now)
  bar.relay(s,{to:'b',mic:true},now)
  assert.deepEqual(s.events,[])
 }
 assert.equal(b.events.length,1)
})

test('Salir, morir o dejar la pestaña corta las señales en ambos sentidos antes del siguiente tick',()=>{
 for(const change of [s=>Object.assign(s.data.player,barPoint(0,.2)),s=>s.data.player.dead=true,
  s=>s.data.player.cinematic=true,s=>s.data.background=true,s=>s.connected=false]){
  const {bar,add}=setup()
  const a=add('a'),b=add('b')
  bar.sync(now)
  change(a)
  bar.relay(b,{to:'a',mic:true},now)
  bar.relay(a,{to:'b',mic:true},now)
  bar.sync(now+1)
  bar.sync(now+2)
  assert.deepEqual(a.events.slice(1),a.connected?[['barVoice',{inside:false}]]:[])
  assert.deepEqual(b.events.slice(1),[['barVoice',{inside:true,peers:[]}]])
 }
})

test('Al cambiar de dispositivo el mismo id genera una baja y un alta, y el antiguo no puede emitir',()=>{
 const {bar,add}=setup()
 const old=add('a'),b=add('b')
 bar.sync(now)
 const replacement=add('a')
 bar.relay(old,{to:'b',reset:true},now)
 bar.relay(b,{to:'a',reset:true},now)
 bar.leave(old)
 bar.sync(now+1)
 bar.leave(old)
 bar.relay(old,{to:'b',reset:true},now+2)
 bar.relay(replacement,{to:'b',mic:true},now+2)
 assert.deepEqual(old.events.slice(1),[['barVoice',{inside:false}]])
 assert.deepEqual(replacement.events,[['barVoice',{inside:true,peers:['b'],iceServers}]])
 assert.deepEqual(b.events.slice(1),[
  ['barVoice',{inside:true,peers:[]}],['barVoice',{inside:true,peers:['a']}],['barSignal',{from:'a',mic:true}]
 ])
})

test('El servidor identifica al emisor y reenvía solo los campos de audio al destinatario',()=>{
 const {bar,add}=setup()
 const a=add('a'),b=add('b'),c=add('c')
 bar.sync(now)
 const candidate={candidate:'candidate:1 1 UDP 123 192.0.2.1 2345 typ host',sdpMid:'0',sdpMLineIndex:0,usernameFragment:'abc'}
 const signals=[{description:offer},{description:{...offer,type:'answer'}},{candidate},{candidate:null},{mic:true},{mic:false},{reset:true}]
 for(const signal of signals)bar.relay(a,{to:'b',...signal},now)
 bar.relay(a,{to:'b',description:{...offer,extra:1}},now)
 assert.deepEqual(b.events.slice(1),[...signals,{description:offer}].map(s=>['barSignal',{from:'a',...s}]))
 assert.equal(a.events.length,1)
 assert.equal(c.events.length,1)
})

test('Se descartan suplantaciones, tamaños excesivos, canales de datos y vídeo',()=>{
 const {bar,add}=setup()
 const a=add('a'),b=add('b')
 bar.sync(now)
 const invalid=[{from:'c',mic:true},{mic:'true'},{reset:false},{description:{type:'rollback',sdp:offer.sdp}},
  {candidate:{candidate:'candidate:a\r\nm=video'}},{candidate:{candidate:'candidate:a',sdpMLineIndex:1}},
  {candidate:{candidate:'candidate:'+'a'.repeat(1100)}},{candidate:{candidate:'candidate:a',sdpMid:{}}},
  {description:{...offer,sdp:offer.sdp+'á'.repeat(3072)}},
  ...['video','application','audio'].map(type=>({description:{...offer,sdp:offer.sdp+'m='+type+' 9\r\n'}}))]
 for(const signal of [null,[],{to:'a',mic:true},{to:'missing',mic:true},...invalid.map(s=>({to:'b',...s}))])
  bar.relay(a,signal,now)
 assert.equal(a.events.length,1)
 assert.equal(b.events.length,1)
})

test('El límite de reinicios se recupera con el tiempo y se aplica por pareja',()=>{
 const {bar,add}=setup()
 const a=add('a'),b=add('b'),c=add('c')
 bar.sync(now)
 for(let i=0;i<100;i++)bar.relay(a,{to:'b',reset:true},now)
 assert.equal(b.events.length,6)
 bar.relay(a,{to:'c',description:offer},now)
 assert.equal(c.events.length,2)
 bar.relay(a,{to:'b',reset:true},now+2400)
 assert.equal(b.events.length,7)
})

test('TURN opcional con credenciales personales y renovación sin enviar el secreto de firma',()=>{
 const {bar,add}=setup({BAR_STUN_URLS:'',BAR_TURN_URLS:'turn:relay:3478, turns:relay:443?transport=tcp',
  BAR_TURN_SECRET:'clave-solo-para-prueba'})
 const a=add('a'),b=add('b')
 bar.sync(now)
 const [turn]=a.events[0][1].iceServers
 assert.deepEqual(turn.urls,['turn:relay:3478','turns:relay:443?transport=tcp'])
 assert.equal(turn.username,'4834:a')
 assert.ok(turn.credential)
 assert.notEqual(turn.credential,b.events[0][1].iceServers[0].credential)
 assert.ok(!JSON.stringify(a.events).includes('clave-solo-para-prueba'))
 bar.sync(now+55*60000)
 assert.notEqual(turn.credential,a.events[1][1].iceServers[0].credential)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {BarVoice} from '../server/barVoice.js'
import {barPoint} from '../shared/barNuevo.js'
import {vegaEntry,vegaEnd,plots} from '../shared/vega.js'
import {beach,deep} from '../shared/arquillo.js'
import {cubilloEntry,mechanic} from '../shared/cubillo.js'
import {roadX} from '../shared/bonanza.js'

function setup(env={}){
 const sockets=new Map(),bar=new BarVoice(sockets,env)
 function add(id,extra={}){
  const player={id,connected:true,barAccess:true,...barPoint(0,-2),...extra}
  const events=[]
  const socket={data:{player},connected:true,events,emit:(...args)=>events.push(args)}
  sockets.set(id,socket)
  return socket
 }
 return {add,bar,sockets}
}
const now=1234000
const iceServers=[{urls:['stun:stun.l.google.com:19302']}]
const offer={type:'offer',sdp:'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n'}

test('Las mesas comparten la voz y se excluyen ausentes, muertos y bots',()=>{
 const {bar,add}=setup()
 const a=add('a',{boardSeat:0}),b=add('b',{barSeat:2,barTrapped:true})
 const excluded=[{bot:true},{dead:true},{connected:false},{},{}].map((p,i)=>add('x'+i,p))
 excluded.at(-1).data.background=true
 excluded.at(-2).connected=false
 bar.sync(now)
 bar.sync(now+3600000)
 assert.deepEqual(a.events,[['voiceRange',{inside:true,peers:['b'],iceServers}]])
 assert.deepEqual(b.events,[['voiceRange',{inside:true,peers:['a'],iceServers}]])
 for(const s of excluded){
  bar.relay(a,{to:s.data.player.id,mic:true},now)
  bar.relay(s,{to:'b',mic:true},now)
  assert.deepEqual(s.events,[])
 }
 assert.equal(b.events.length,1)
})

test('Una cinemática mantiene la conversación y el respaldo de voz según la posición de cada jugador',()=>{
 const {bar,add}=setup()
 const a=add('a'),b=add('b')
 bar.sync(now)
 bar.relay(a,{to:'b',mic:true},now)
 bar.relay(b,{to:'a',backup:true},now)
 const frame=Buffer.alloc(364)
 for(const [i,cinematic] of [true,false].entries()){
  a.data.player.cinematic=cinematic
  const t=now+60*(i+1)
  bar.sync(t)
  bar.frame(a,frame,t)
  assert.deepEqual(b.events.at(-1),['voiceFrame','a',frame])
  bar.relay(b,{to:'a',heard:true},t)
  assert.deepEqual(a.events.at(-1),['barSignal',{from:'b',heard:true}])
 }
 for(const s of [a,b])assert.equal(s.events.filter(e=>e[0]==='voiceRange').length,1)
 a.data.player.cinematic=true
 Object.assign(a.data.player,vegaEntry)
 bar.sync(now+180)
 assert.deepEqual(a.events.at(-1),['voiceRange',{inside:true,peers:[]}])
 assert.deepEqual(b.events.at(-1),['voiceRange',{inside:true,peers:[]}])
})

test('Salir, morir o dejar la pestaña corta las señales en ambos sentidos antes del siguiente tick',()=>{
 for(const change of [s=>s.data.player.dead=true,
  s=>s.data.background=true,s=>s.connected=false]){
  const {bar,add}=setup()
  const a=add('a'),b=add('b')
  bar.sync(now)
  change(a)
  bar.relay(b,{to:'a',mic:true},now)
  bar.relay(a,{to:'b',mic:true},now)
  bar.sync(now+1)
  bar.sync(now+2)
  assert.deepEqual(a.events.slice(1),a.connected?[['voiceRange',{inside:false}]]:[])
  assert.deepEqual(b.events.slice(1),[['voiceRange',{inside:true,peers:[]}]])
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
 assert.deepEqual(old.events.slice(1),[['voiceRange',{inside:false}]])
 assert.deepEqual(replacement.events,[['voiceRange',{inside:true,peers:['b'],iceServers}]])
 assert.deepEqual(b.events.slice(1),[
  ['voiceRange',{inside:true,peers:[]}],['voiceRange',{inside:true,peers:['a']}],['barSignal',{from:'a',mic:true}]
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


test('En las calles de Robledo, a pie y en coche, se oye a menos de 16 metros en tres dimensiones',()=>{
 const {bar,add}=setup()
 const a=add('a',{x:0,y:0,z:-900,barAccess:false})
 const b=add('b',{x:15,y:0,z:-900,vehicle:true})
 const c=add('c',{x:16,y:0,z:-900})
 const d=add('d',{x:0,y:16,z:-900})
 bar.sync(now)
 const peers=s=>s.events.at(-1)[1].peers
 assert.deepEqual(peers(a),['b'])
 assert.deepEqual(peers(b),['a','c'])
 assert.deepEqual(peers(c),['b'])
 assert.deepEqual(peers(d),[])
 b.data.player.y=8
 bar.sync(now+1)
 assert.deepEqual(peers(a),[])
 assert.deepEqual(peers(b),['c'])
 b.data.player.x=2
 bar.sync(now+2)
 assert.deepEqual(peers(a),['b'])
 assert.deepEqual(peers(b),['a','d'])
 bar.relay(a,{to:'c',mic:true},now)
 assert.equal(c.events.at(-1)[0],'voiceRange')
})

test('Al viajar del Arquillo a El Cubillo cambia el grupo y se corta el respaldo anterior',()=>{
 const {bar,add}=setup()
 const a=add('a',beach),b=add('b',deep),c=add('c',mechanic),d=add('d',vegaEntry)
 const peers=s=>s.events.at(-1)[1].peers
 bar.sync(now)
 assert.deepEqual(peers(a),['b'])
 assert.deepEqual(peers(b),['a'])
 assert.deepEqual(peers(c),[])
 assert.deepEqual(peers(d),[])
 bar.relay(a,{to:'b',mic:true},now)
 bar.relay(b,{to:'a',backup:true},now)
 const chunk=Buffer.alloc(364)
 bar.frame(a,chunk,now)
 assert.deepEqual(b.events.at(-1),['voiceFrame','a',chunk])
 Object.assign(a.data.player,cubilloEntry)
 const before=b.events.length
 bar.frame(a,chunk,now+60)
 bar.relay(a,{to:'b',mic:true},now+60)
 assert.equal(b.events.length,before)
 bar.sync(now+60)
 assert.deepEqual(peers(a),['c'])
 assert.deepEqual(peers(b),[])
 assert.deepEqual(peers(c),['a'])
 assert.deepEqual(peers(d),[])
})

test('A ambos lados del límite de Robledo se separan los canales aunque haya dos metros de distancia',()=>{
 const {bar,add}=setup()
 const road=z=>({x:roadX(z),z})
 const a=add('a',road(-1240)),b=add('b',road(-1242)),c=add('c',road(-2100))
 bar.sync(now)
 assert.deepEqual(a.events.at(-1)[1].peers,[])
 assert.deepEqual(b.events.at(-1)[1].peers,['c'])
 assert.deepEqual(c.events.at(-1)[1].peers,['b'])
})

test('La Vega · conversación entre la entrada, una huerta y el final del camino, aislada del pueblo',()=>{
 const {bar,add}=setup()
 const a=add('a',vegaEntry),b=add('b',plots[9].inside)
 const end={x:vegaEntry.x,z:vegaEnd+3,vehicle:true}
 const c=add('c',end),d=add('d',{x:0,z:100})
 const peers=s=>s.events.filter(e=>e[0]==='voiceRange').at(-1)[1].peers.toSorted()
 const chunk=Buffer.alloc(364)
 const frames=s=>s.events.filter(e=>e[0]==='voiceFrame').length
 bar.sync(now)
 assert.deepEqual(peers(a),['b','c'])
 assert.deepEqual(peers(b),['a','c'])
 assert.deepEqual(peers(c),['a','b'])
 assert.deepEqual(peers(d),[])

 // Negociación directa entre los extremos y respaldo solo para quien lo pidió.
 bar.relay(a,{to:'c',description:offer},now)
 assert.deepEqual(c.events.at(-1),['barSignal',{from:'a',description:offer}])
 const answer={...offer,type:'answer'}
 bar.relay(c,{to:'a',description:answer},now)
 assert.deepEqual(a.events.at(-1),['barSignal',{from:'c',description:answer}])
 for(const to of ['b','c','d'])bar.relay(a,{to,mic:true},now)
 bar.relay(c,{to:'a',backup:true},now)
 bar.frame(a,chunk,now)
 assert.deepEqual([frames(b),frames(c),frames(d)],[0,1,0])
 assert.equal(d.events.length,1)

 // El viaje corta los dos canales antes de la siguiente actualización.
 Object.assign(c.data.player,{x:15.99,z:100})
 const before=c.events.length
 bar.relay(a,{to:'c',description:offer},now+60)
 bar.frame(a,chunk,now+60)
 assert.equal(c.events.length,before)
 bar.sync(now+60)
 assert.deepEqual(peers(c),['d'])
 assert.deepEqual(peers(a),['b'])
 c.data.player.x=16
 bar.sync(now+120)
 assert.deepEqual(peers(c),[])
 assert.deepEqual(peers(d),[])
 Object.assign(c.data.player,end)
 bar.sync(now+180)
 assert.deepEqual(peers(c),['a','b'])
 bar.frame(a,chunk,now+180)
 assert.equal(frames(c),1)
 bar.relay(a,{to:'c',mic:true},now+240)
 bar.relay(c,{to:'a',backup:true},now+240)
 bar.frame(a,chunk,now+240)
 assert.equal(frames(c),2)
})

test('El respaldo exige micro y petición del receptor y se corta al alejarse incluso entre ticks',()=>{
 const {bar,add}=setup()
 const a=add('a'),b=add('b'),c=add('c')
 const chunk=Buffer.alloc(364)
 const frames=s=>s.events.filter(e=>e[0]==='voiceFrame')
 const request=()=>bar.relay(b,{to:'a',backup:true},now)
 const talk=()=>bar.frame(a,chunk,now)
 bar.sync(now)
 request()
 bar.relay(a,{to:'b',mic:true},now)
 bar.relay(a,{to:'c',mic:true},now)
 talk()
 assert.deepEqual(frames(b),[])
 request()
 talk()
 assert.deepEqual(frames(b),[['voiceFrame','a',chunk]])
 assert.deepEqual(frames(c),[])
 bar.relay(b,{to:'a',backup:false},now)
 talk()
 request()
 Object.assign(b.data.player,barPoint(0,20))
 talk()
 bar.sync(now+1)
 Object.assign(b.data.player,barPoint(0,-2))
 bar.sync(now+2)
 talk()
 assert.equal(frames(b).length,1)
 bar.relay(a,{to:'b',mic:true},now+3)
 request()
 talk()
 bar.relay(a,{to:'b',mic:false},now+4)
 talk()
 assert.equal(frames(b).length,2)
})

test('Se descartan tramas inválidas, altas cadencias y envíos a otro dispositivo',()=>{
 const {bar,add}=setup()
 const a=add('a'),b=add('b')
 bar.sync(now)
 bar.relay(a,{to:'b',mic:true},now)
 bar.relay(b,{to:'a',backup:true},now)
 const chunk=Buffer.alloc(364)
 const count=()=>b.events.filter(e=>e[0]==='voiceFrame').length
 for(const bytes of [null,{},'voz',Buffer.alloc(365),Buffer.alloc(364,90),Buffer.alloc(364,1)])
  bar.frame(a,bytes,now)
 assert.equal(count(),0)
 for(let i=0;i<80;i++)bar.frame(a,chunk,now)
 assert.equal(count(),4)
 bar.frame(a,chunk,now+60)
 assert.equal(count(),5)
 const replacement=add('b')
 bar.frame(a,chunk,now+120)
 bar.sync(now+130)
 bar.frame(a,chunk,now+180)
 assert.equal(count(),5)
 assert.equal(replacement.events.length,1)
})

import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import test from 'node:test'
import {MongoClient,ObjectId} from 'mongodb'
import {io} from 'socket.io-client'
import {Match} from '../dist/match.mjs'
import {RECONNECT_MS} from '../shared/catalog.js'
import {rollFish} from '../shared/fish.js'
import {cubilloEntry} from '../shared/cubillo.js'
import {vegaEntry} from '../shared/vega.js'
import {RIVER_SPOTS} from '../shared/river.js'
import {free as riverVisit} from '../shared/crayfish.js'
import {storePoint} from '../shared/superM.js'

const user={id:'a',name:'Ana',fishingDone:true,crayfishDone:true,huntUnlocked:true}
const bag={bait:7,crayfish:3,liver:2,light:23,medkit:1}
const fish=rollFish('prueba',()=>.2)
const weapons=[{id:'pistol',mag:6},null,{id:'knife',mag:0}]
const point=p=>[p.x,p.z,p.yaw]
function equip(p){
 Object.assign(p,{weapons:structuredClone(weapons),bag:{...bag},fishBag:[{...fish}],armor:34,plate:true,
  slot:2,gunSlot:0,gameBag:[{id:'hunt-88-small',species:'rabbit',part:'small',weight:1,price:20,name:'Conejo'}]})
}
function check(p){
 assert.deepEqual(p.bag,bag)
 assert.deepEqual(p.fishBag,[fish])
 assert.deepEqual(p.weapons,weapons)
 assert.equal(p.gameBag[0].species,'rabbit')
 assert.deepEqual([p.slot,p.armor,p.plate],[2,34,true])
}

test('Un corte largo conserva cada objeto y la posición. Morir invalida ambos y deja una sola copia en el suelo',()=>{
 const m=new Match({crowd:false})
 const p=m.join(user)
 equip(p)
 Object.assign(p,cubilloEntry)
 m.disconnect(p,'transport close')
 m.step(0,m.now+RECONNECT_MS+1)
 const again=m.join(user)
 assert.notEqual(again,p)
 check(again)
 assert.deepEqual(point(again),point(cubilloEntry))
 assert.equal(m.listLoot().filter(l=>l.item==='fish').length,0)
 assert.ok(m.eliminate(again,null,'fall'))
 m.leave(again)
 const empty=m.join(user)
 assert.deepEqual(empty.bag,{})
 assert.equal(empty.fishBag,undefined)
 assert.notEqual(empty.x,cubilloEntry.x)
 assert.equal(m.listLoot().filter(l=>l.item==='fish').length,1)
})

test('La ubicación es independiente de la carga. Tienda, Vega y viaje al río se recuperan a pie',()=>{
 for(const place of [storePoint(0,-3),vegaEntry,RIVER_SPOTS[0]]){
  const m=new Match({crowd:false})
  const p=m.join(user)
  Object.assign(p,place)
  if(place===RIVER_SPOTS[0]){
   p.riverTrip=riverVisit(m.now,null)
   p.harinaRoute='river'
  }
  const saved=point(p)
  m.disconnect(p,'server namespace disconnect')
  const early=m.join(user)
  assert.deepEqual(point(early),saved)
  m.leave(early,true)
  const back=m.join(user)
  assert.deepEqual(point(back),saved)
  if(place===RIVER_SPOTS[0]){
   assert.equal(back.riverTrip.kind,'river')
   assert.equal(back.harinaRoute,'river')
   m.action(back,{type:'missionCancel'})
   assert.ok(!back.riverTrip&&!back.harinaRoute)
  }
 }
})

test('Una venta pendiente termina antes de recuperar la mochila fuera de la sala',async()=>{
 const m=new Match({crowd:false})
 const p=m.join(user)
 p.bag.bait=20
 p.trading=true
 m.leave(p)
 const done=m.inventory.trades.get(p.id)
 assert.ok(done)
 p.bag.bait=4
 p.trading=false
 p.afterInventoryTrade()
 await done
 assert.equal(m.join(user).bag.bait,4)
})

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
test('Cambio de modo, reinicio real y Salir respetan el equipo de cada cuenta y la posición en Todos contra todos',
 {skip:!local&&'Requiere MongoDB local',timeout:45000},async t=>{
 const database='resume_'+randomUUID().replaceAll('-',''),client=new MongoClient(uri)
 const db=client.db(database),users=db.collection('users')
 let svc,url,socket
 t.after(async()=>{
  socket?.disconnect()
  if(svc)await svc.close()
  try{await db.dropDatabase()}finally{await client.close()}
 })
 async function boot(){
  // Recargar el módulo también renueva el identificador de la fauna.
  const {createService}=await import('../dist/service.mjs?'+randomUUID())
  svc=await createService({uri,database})
  svc.server.listen(0,'127.0.0.1')
  await once(svc.server,'listening')
  url='http://127.0.0.1:'+svc.server.address().port
 }
 await boot()
 const auth={method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({name:'Ribera',password:randomUUID()})}
 const res=await fetch(url+'/api/register',auth)
 assert.equal(res.status,201)
 const {user:{id}}=await res.json(),filter={_id:new ObjectId(id)}
 let Cookie=res.headers.get('set-cookie').split(';')[0]
 await users.updateOne(filter,{$set:{wood:{logs:17,rev:3,bench:true},woodStorage:{V01:{0:{logs:44}}},
  'missions.wood.runs':1,'farmStock.tools':{axe:true,chainsaw:true},
  'missions.fishing.runs':1,'missions.crayfish.runs':1,'missions.hunt.runs':1,'missions.kart.runs':1}})
 async function connect(mode='public',replace){
  socket=io(url,{extraHeaders:{Cookie},auth:{mode,replace},autoConnect:false,transports:['websocket'],reconnection:false})
  const welcome=once(socket,mode==='public'?'welcome':mode==='race'?'race:queue':'duel:queue',{signal:AbortSignal.timeout(6000)})
  socket.connect()
  const [data]=await welcome
  return data
 }
 async function exit(kind){
  const closed=once(socket,'disconnect',{signal:AbortSignal.timeout(6000)})
  socket.emit(kind)
  await closed
 }
 const first=await connect()
 const p=svc.match.players.get(id)
 equip(p)
 Object.assign(p,cubilloEntry)
 await connect('duel',first.ticket)
 assert.ok(!svc.match.players.has(id))
 assert.equal(svc.match.listLoot().filter(l=>l.item==='fish').length,0)
 await exit('leave')
 const second=await connect()
 check(second.me)
 assert.equal(second.me.wood.logs,17)
 assert.equal(second.me.x,cubilloEntry.x)
 await connect('race',second.ticket)
 await exit('leave')
 check((await connect()).me)
 await exit('switchMode')
 check((await connect()).me)
 socket.emit('action',{type:'woodTool',tool:'chainsaw'})
 const signal=AbortSignal.timeout(6000)
 while((await once(socket,'state',{signal}))[0].me.woodTool!=='chainsaw'){}
 Object.assign(svc.match.players.get(id),vegaEntry)
 await svc.close()
 svc=null
 await boot()
 const restored=await connect()
 check(restored.me)
 assert.ok(restored.me.axe&&restored.me.chainsaw)
 assert.equal(restored.me.woodTool,'chainsaw')
 assert.equal(restored.me.wood.logs,17)
 assert.equal(restored.me.x,vegaEntry.x)
 assert.equal(restored.me.z,vegaEntry.z)
 assert.match(restored.me.gameBag[0].id,/^hunt-.+-88-small$/)
 assert.ok(!restored.me.carried&&!restored.players[0].carried)
 const kicked=once(socket,'disconnect',{signal:AbortSignal.timeout(6000)})
 const loggedOut=await fetch(url+'/api/logout',{method:'POST',headers:{Cookie}})
 assert.equal(loggedOut.status,200)
 await kicked
 assert.ok(!svc.match.players.has(id))
 const login=await fetch(url+'/api/login',auth)
 assert.equal(login.status,200)
 Cookie=login.headers.get('set-cookie').split(';')[0]
 const afterKick=await connect()
 check(afterKick.me)
 assert.equal(afterKick.me.x,vegaEntry.x)
 assert.equal(afterKick.me.wood.logs,17)
 await exit('leave')
 const empty=await connect()
 assert.deepEqual(empty.me.bag,{})
 assert.equal(empty.me.fishBag,undefined)
 assert.deepEqual(empty.me.weapons,[null,null])
 assert.equal(empty.me.wood.logs,0)
 assert.equal(empty.me.woodTool,'chainsaw')
 assert.equal(empty.me.x,vegaEntry.x)
 await svc.match.inventory.flush()
 const saved=await users.findOne(filter)
 assert.equal(saved.woodStorage.V01[0].logs,44)
 assert.equal(saved.wood.logs,0)
 assert.equal(saved.carried.stock,null)
 assert.equal(saved.carried.location.x,vegaEntry.x)
})

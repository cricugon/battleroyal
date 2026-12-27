import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {MongoClient,ObjectId} from 'mongodb'
import {io} from 'socket.io-client'
import {createService} from '../dist/service.mjs'
import {START,atBartender} from '../shared/wine.js'
import {barPoint,insideBar} from '../shared/barNuevo.js'
import {storePoint} from '../shared/superM.js'
import {estancoPoint} from '../shared/estanco.js'
import {RECONNECT_MS} from '../shared/catalog.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:45000}

test('Echato · reiniciar el servicio conserva la pregunta y la cuenta recibe el premio una sola vez',integration,async t=>{
 const database='wine_resume_'+randomUUID().replaceAll('-','')
 const client=new MongoClient(uri)
 const db=client.db(database),users=db.collection('users')
 let svc,url,socket,p,match
 t.after(async()=>{
  socket?.disconnect()
  if(svc)await svc.close()
  try{await db.dropDatabase()}finally{await client.close()}
 })
 async function boot(){
  svc=await createService({uri,database})
  svc.server.listen(0,'127.0.0.1')
  await once(svc.server,'listening')
  url='http://127.0.0.1:'+svc.server.address().port
  match=svc.match
 }
 await boot()
 const res=await fetch(url+'/api/register',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({name:'VecinoDelBar',password:randomUUID()})})
 assert.equal(res.status,201)
 const {user}=await res.json(),filter={_id:new ObjectId(user.id)}
 const Cookie=res.headers.get('set-cookie').split(';')[0]
 const missions=Object.fromEntries(['mowing','forage','housing','fiesta'].map(kind=>[kind,{runs:1}]))
 await users.updateOne(filter,{$set:{missions}})
 async function connect(replace){
  socket=io(url,{extraHeaders:{Cookie},auth:{mode:'public',replace},autoConnect:false,transports:['websocket'],reconnection:false})
  const welcome=once(socket,'welcome',{signal:AbortSignal.timeout(6000)})
  socket.connect()
  const [data]=await welcome
  p=match.players.get(user.id)
  assert.ok(data.ticket)
  assert.ok(!data.me.wineResume)
  return data
 }
 function act(type,data={}){
  match.action(p,{type,...data})
  if(type==='missionSkip')match.wine.step()
 }
 const first=await connect()
 Object.assign(p,START)
 act('wineStart')
 act('missionSkip')
 for(const point of [storePoint(0,-3),estancoPoint(0,-1.7)]){
  Object.assign(p,point)
  act('wineTalk')
  act('missionSkip')
 }
 assert.ok(p.barAccess&&!p.wineDone)
 // La reconexión puede adelantarse al aviso de cierre del enlace anterior.
 const old=socket
 const detached=once(old,'disconnect',{signal:AbortSignal.timeout(6000)})
 const replacement=await connect(first.ticket)
 await detached
 assert.notEqual(replacement.ticket,first.ticket)
 assert.equal(replacement.me.mission.phase,'bar')
 assert.equal(old.connected,false)
 Object.assign(p,barPoint(0,-1))
 match.wine.step()
 act('missionSkip')
 Object.assign(p,barPoint(0,-3.55))
 act('wineTalk')
 act('missionSkip')
 act('wineAnswer',{quiz:0,index:0})
 act('missionSkip')
 assert.equal(match.wine.run.quiz,1)
 await svc.close()
 svc=null
 const saved=await users.findOne(filter)
 assert.equal(saved.wineResume.run.phase,'choice')
 assert.ok(!saved.barUnlockedAt&&!saved.missions.wine)
 await boot()
 assert.ok(!match.wine.recovery.valid(saved.wineResume,saved.wineResume.at+RECONNECT_MS))
 const {me}=await connect(replacement.ticket)
 assert.equal(me.mission.phase,'choice')
 assert.equal(me.mission.quiz,1)
 assert.ok(insideBar(p)&&atBartender(p)&&p.barTrapped&&me.barAccess&&!match.echato)
 for(const quiz of [1,2]){
  act('wineAnswer',{quiz,index:0})
  act('missionSkip')
 }
 assert.equal(match.wine.run.phase,'return')
 Object.assign(p,START)
 act('wineTalk')
 act('missionSkip')
 await match.publicCoins.flush()
 await match.wine.recovery.flush()
 const final=await users.findOne(filter)
 assert.equal(final.missions.wine.runs,1)
 assert.equal(final.coins,saved.coins+20)
 assert.ok(final.barUnlockedAt&&!final.wineResume&&p.barAccess&&!match.wine.owner)
})

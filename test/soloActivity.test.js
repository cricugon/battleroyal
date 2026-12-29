import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {setupPublicRewards} from '../server/publicRewards.js'
import express from 'express'
import {setupAuth} from '../server/auth.js'
import {setupSoloActivity} from '../server/soloActivity.js'
import {setupPanelStats} from '../server/panelStats.js'
import {createSoloActivity} from '../solo/activity.js'
import {readSoloBirds,recordSoloBirds,recordSoloCrayfish,recordSoloFishing} from '../solo/missionStats.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}

test('Individual · la segunda lección de Axel requiere el río en ese perfil y guarda total, récord y los últimos 32 tiempos',()=>{
 const user=randomUUID()
 assert.equal(recordSoloBirds(user,60000),null)
 recordSoloFishing(user,40000)
 assert.equal(recordSoloBirds(user,60000),null)
 recordSoloCrayfish(user,80000)
 assert.equal(recordSoloBirds(randomUUID(),60000),null)
 assert.deepEqual(recordSoloBirds(user,60000,100000),{kind:'birds',individual:true,first:true,runs:1,best:60000,elapsed:60000})
 for(let i=1;i<=32;i++)recordSoloBirds(user,70000+i,100000+i*100000)
 const {runs,best,bestAt,recent}=readSoloBirds(user)
 assert.deepEqual([runs,best,bestAt,recent.length],[33,60000,100000,32])
 assert.deepEqual(recent[0],{at:3300000,elapsed:70032})
 assert.deepEqual(recent.at(-1),{at:200000,elapsed:70001})
})

test('Individual · solo emite latidos jugando y conserva la partida al pausar',async()=>{
 const messages=[]
 let beat,leave
 const activity=createSoloActivity('123',{
  setInterval(fn,ms){assert.equal(ms,60000);beat=fn;return 1},
  clearInterval(){beat=null},
  addEventListener(event,fn){assert.equal(event,'pagehide');leave=fn},
  async fetch(url,{body,keepalive}){
   assert.equal(url,'/api/solo/activity')
   assert.equal(keepalive,true)
   messages.push(JSON.parse(body))
   return {status:204}
  }
 })
 assert.equal(messages.length,0)
 activity.play();activity.play();beat()
 activity.pause();activity.pause()
 assert.equal(beat,null)
 activity.play()
 activity.begin('mowing')
 activity.complete('mowing',78001)
 leave({persisted:true})
 activity.play()
 leave({persisted:false})
 assert.deepEqual(messages.map(x=>x.event),['play','tick','pause','play','mission','complete','pause','play','finish'])
 assert.ok(messages.every((m,i)=>m.id===messages[0].id&&m.seq===i+1))
 assert.equal(beat,null)
 activity.play()
 assert.notEqual(messages.at(-1).id,messages[0].id)
})

test('Individual · tolera un corte de red y deja de enviar si cambia la cuenta',async()=>{
 let requests=0,beat
 const activity=createSoloActivity('123',{
  setInterval(fn){beat=fn;return 1},
  clearInterval(){beat=null},
  addEventListener(){},
  async fetch(){
   if(++requests===1)throw new TypeError('Sin conexión')
   return {status:403}
  }
 })
 activity.play()
 await Promise.resolve()
 beat()
 await Promise.resolve()
 assert.equal(beat,null)
 activity.play()
 activity.begin('mowing')
 activity.finish()
 assert.equal(requests,2)
})

async function setup(t){
 const mongo=new MongoClient(uri)
 const db=mongo.db('solo_activity_'+randomUUID().replaceAll('-',''))
 const app=express()
 const auth=await setupAuth(app,db)
 await setupSoloActivity(app,db,auth,new Map(),setupPublicRewards(db))
 const server=app.listen(0,'127.0.0.1')
 t.after(async()=>{
  await new Promise(resolve=>server.close(resolve))
  try{await db.dropDatabase()}finally{await mongo.close()}
 })
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port+'/api/'
 const post=(path,body,cookie='')=>fetch(url+path,{method:'POST',
  headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})
 const login=await post('register',{name:'Visita',password:randomUUID()})
 const cookie=login.headers.get('set-cookie').split(';')[0]
 const {user}=await login.json()
 const id=randomUUID().replaceAll('-','')
 const send=async(seq,event,extra={},key=cookie)=>{
  const res=await post('solo/activity',{id,userId:user.id,seq,event,...extra},key)
  return res.status
 }
 const pay=attempt=>post('solo/activity/fine',{id,userId:user.id,attempt},cookie)
 return {db,send,user,pay,row:()=>db.collection('soloActivity').findOne({userId:user.id})}
}

test('Individual · la entrega del vino se informa al panel sin abrir el bar ni dar premios en la cuenta pública',integration,async t=>{
 const {db,send,user}=await setup(t)
 const users=db.collection('users')
 const before=await users.findOne({})
 assert.equal(await send(1,'play'),204)
 assert.equal(await send(2,'mission',{kind:'wine'}),204)
 assert.equal(await send(3,'complete',{kind:'wine',elapsed:500}),204)
 const {missions,player}=await setupPanelStats(db).detail(user.id)
 assert.equal(missions.solo.wine.runs,1)
 assert.equal(missions.solo.wine.best,500)
 assert.equal(missions.public.wine.runs,0)
 assert.equal(missions.public.wine.barUnlockedAt,null)
 assert.equal(player.modes.solo.missions,1)
 assert.equal(player.modes.public.missions,0)
 assert.deepEqual(await users.findOne({}),before)
})

test('Individual · repetir la lección de los pájaros registra los dos tiempos sin consumir el premio público',integration,async t=>{
 const {db,send,user}=await setup(t)
 const users=db.collection('users'),before=await users.findOne({})
 assert.equal(await send(1,'play'),204)
 for(const [seq,elapsed] of [[2,500],[4,400]]){
  assert.equal(await send(seq,'mission',{kind:'birds'}),204)
  assert.equal(await send(seq+1,'complete',{kind:'birds',elapsed}),204)
 }
 const {missions}=await setupPanelStats(db).detail(user.id)
 assert.equal(missions.solo.birds.runs,2)
 assert.equal(missions.solo.birds.best,400)
 assert.equal(missions.public.birds.runs,0)
 assert.equal(missions.public.birds.eligible,false)
 assert.deepEqual(await users.findOne({}),before)
})

test('Individual · la multa exige un intento de feria activo y no duplica el cargo ni da premios',integration,async t=>{
 const {db,send,pay,user,row}=await setup(t)
 const account={_id:new ObjectId(user.id)}
 const users=db.collection('users')
 await users.updateOne(account,{$set:{coins:12}})
 await send(1,'play')
 await send(2,'mission',{kind:'fiesta'})
 assert.equal((await pay(1)).status,409)
 for(let i=0;i<2;i++)assert.deepEqual(await (await pay(2)).json(),{paid:true,coins:2})
 assert.equal(await send(3,'complete',{kind:'fiesta',elapsed:1}),204)
 assert.equal((await pay(2)).status,409)
 assert.equal((await row()).missions[0].kind,'fiesta')
 const profile=await users.findOne(account)
 assert.equal(profile.coins,2)
 assert.equal(profile.xp??0,0)
 assert.ok(!profile.missions?.fiesta)
})

test('Individual · cuenta de la sesión, tiempo activo del servidor y una partida por visita',integration,async t=>{
 const {db,send,row}=await setup(t)
 let now=Date.now()
 t.mock.method(Date,'now',()=>now)
 assert.equal(await send(1,'play',{},''),401)
 assert.equal(await send(1,'play',{userId:'otra'}),403)
 assert.equal(await send(1,'play',{id:{$gt:0}}),400)
 assert.equal(await send(1,'play',{extra:'x'.repeat(600)}),413)
 assert.equal(await row(),null)
 const startedAt=now
 assert.equal(await send(1,'play',{durationMs:9999999,startedAt:1}),204)
 now+=60000
 await send(2,'tick')
 now+=10000
 await send(4,'pause')
 await send(3,'play')
 assert.equal((await row()).durationMs,70000)
 assert.equal((await row()).status,'paused')
 now+=600000
 await send(5,'play')
 now+=500000
 await send(6,'finish')
 await send(7,'tick')
 const record=await row()
 assert.equal(record.startedAt,startedAt)
 assert.equal(record.endedAt,now)
 assert.equal(record.durationMs,170000)
 assert.equal(record.status,'finished')
 assert.equal(record.mode,'solo')
 assert.equal(await db.collection('soloActivity').countDocuments(),1)
 assert.equal(await db.collection('matchHistory').countDocuments(),0)
})

test('Individual · las marcas son informativas, acotadas por el intento y sin premios ni duplicados',integration,async t=>{
 const {db,send,row}=await setup(t)
 let now=Date.now()
 t.mock.method(Date,'now',()=>now)
 const before=await db.collection('users').findOne({})
 const grass={kind:'mowing'},hay={kind:'forage'}
 await send(1,'play')
 assert.equal(await send(2,'mission',{kind:'housing'}),400)
 await send(2,'mission',grass)
 now+=60000
 await send(3,'pause')
 now+=60000
 await send(4,'play')
 now+=20000
 await send(5,'complete',{...grass,elapsed:100000})
 await send(6,'complete',{...hay,elapsed:70000})
 assert.deepEqual((await row()).missions,[])
 const completion={...grass,elapsed:80000}
 await Promise.all([send(7,'complete',completion),send(7,'complete',completion)])
 await send(8,'complete',completion)
 const first=now
 await send(9,'mission',hay)
 now+=60000
 assert.equal(await send(10,'complete',{...hay,elapsed:600001}),400)
 await send(11,'complete',{...hay,elapsed:59000})
 assert.deepEqual((await row()).missions,[{...completion,at:first},{...hay,elapsed:59000,at:now}])
 assert.deepEqual(await db.collection('users').findOne({}),before)
})

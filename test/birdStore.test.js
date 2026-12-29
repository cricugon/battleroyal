import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import express from 'express'
import {MongoClient,ObjectId} from 'mongodb'
import {Match} from '../dist/match.mjs'
import {setupAuth} from '../server/auth.js'
import {setupBirdBank} from '../server/birdBank.js'
import {setupStore} from '../server/store.js'
import {setupPublicRewards} from '../server/publicRewards.js'
import {lessonBird,rollBird} from '../shared/birdSpecies.js'
import {START} from '../shared/birdSite.js'
import {CAPACITY,load} from '../shared/catalog.js'
import {storePoint} from '../shared/superM.js'
import {estancoPoint} from '../shared/estanco.js'
import {birdGear,tackleOffers,tackleError,practiceWeight} from '../shared/tackle.js'
import {practiceStock,restorePractice,savePractice,takePractice} from '../solo/tackle.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:45000}
const cage=tackleOffers.find(o=>o.id==='birdCage'),bait=tackleOffers.find(o=>o.id==='birdBait')
const buy=(offer,version=0)=>({id:offer.id,sell:false,version})
const capture=(r=0)=>rollBird('park',randomUUID(),()=>r)
async function fixture(t,coins=80,done=true){
 const client=new MongoClient(uri)
 const db=client.db('birds_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),_id=new ObjectId(),id=String(_id)
 const missions={fishing:{runs:1},crayfish:{runs:1},...(done&&{birds:{runs:1}})}
 await users.insertOne({_id,name:'Clara',coins,missions})
 const p={id,connected:true,fishingDone:true,crayfishDone:true,birdsDone:done,bag:{},weapons:[],wallet:coins}
 if(done)p.birdGear=birdGear()
 return {db,users,_id,id,p,store:setupStore(db),rewards:setupPublicRewards(db)}
}

test('Aves · en Individual las jaulas y la liga son gratis y se guardan por perfil, también para invitados',t=>{
 const saved=new Map(),previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)
 }})
 t.after(()=>{
  if(previous)Object.defineProperty(globalThis,'localStorage',previous)
  else delete globalThis.localStorage
 })
 assert.deepEqual([cage.price,cage.count,bait.price,bait.count],[25,1,1,5])
 const p={fishingDone:true,crayfishDone:true,wallet:0}
 restorePractice(p)
 for(const item of [cage,bait])assert.ok(takePractice(p,null,item))
 p.birdsDone=true
 for(let i=0;i<3;i++)assert.ok(!takePractice(p,null,cage))
 assert.ok(takePractice(p,null,cage))
 assert.ok(!takePractice(p,null,bait))
 assert.deepEqual(practiceStock(p).birdGear,{cages:3,bait:5,birds:[]})
 const bird=capture()
 p.birdGear.birds.push(bird)
 p.birdGear.bait--
 p.bag.bait=2
 savePractice(p)
 assert.equal(p.wallet,0)
 assert.equal(practiceWeight(p),.02)
 restorePractice(p,'otra')
 assert.deepEqual(p.birdGear,birdGear())
 assert.ok(!takePractice(p,'otra',cage))
 restorePractice(p)
 assert.deepEqual(p.birdGear,{cages:3,bait:4,birds:[bird]})
 assert.deepEqual(p.bag,{bait:2})
 assert.ok(tackleError(practiceStock(p),cage))
 restorePractice(p,'otra')
 assert.deepEqual(p.birdGear,{cages:1,bait:0,birds:[]})
})

test('Individual · soltar desde el palo o la jaula conserva el gasto y solo anota lo enjaulado',async t=>{
 const saved=new Map(),previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)
 }})
 t.after(()=>{
  if(previous)Object.defineProperty(globalThis,'localStorage',previous)
  else delete globalThis.localStorage
 })
 const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
   export {practiceBirds,releaseBird} from './solo/birds.js'
   export {readSoloCaptures} from './solo/captures.js'
   export {LESSON} from './shared/birdSite.js'
   export {installObstacles} from './shared/physics.js'
  `},platform:'node',bundle:true,format:'esm',write:false
 })
 const {practiceBirds,releaseBird,readSoloCaptures,LESSON,installObstacles}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
 installObstacles()
 const account='local',p={...LESSON,birdsDone:true,birdGear:{cages:1,birds:[],bait:2},birdClock:0}
 const act=(op,id)=>practiceBirds(p,account,{op,id},p.birdClock,()=>{})
 act('place')
 const [s]=p.birdSticks
 act('free',s.id)
 assert.equal(p.birdSticks.length,1)
 p.birdClock=s.readyAt
 act('free',s.id)
 assert.equal(p.birdSticks.length,0)
 restorePractice(p,account)
 assert.deepEqual(p.birdGear,{cages:1,birds:[],bait:1})
 assert.equal(readSoloCaptures(account,'birds').total,0)
 act('place')
 const [other]=p.birdSticks
 p.birdClock=other.readyAt
 act('take',other.id)
 assert.equal(releaseBird(p,account,s.id),false)
 assert.equal(releaseBird(p,account,other.id),true)
 assert.equal(releaseBird(p,account,other.id),false)
 restorePractice(p,account)
 assert.deepEqual(p.birdGear,{cages:1,birds:[],bait:0})
 assert.deepEqual(p.birdFlights.map(f=>f.source),['stick','cage'])
 assert.equal(readSoloCaptures(account,'birds').total,1)
})

test('Aves · soltar un ave de la jaula no modifica saldo, cebo ni cupo ni permite una venta posterior',integration,async t=>{
 const {users,_id,id,rewards}=await fixture(t)
 const [a,b]=[capture(),capture(.999)],birdSales=Array(9).fill(Date.now())
 await users.updateOne({_id},{$set:{birdGear:{cages:2,birds:[a,b],bait:3},birdSales}})
 const act=async(kind,bird,token=randomUUID())=>(await rewards.birdAction(id,token,kind,bird)).reward
 const token=randomUUID()
 const released=await act('release',b,token)
 assert.equal(released.coins,0)
 assert.equal(released.error,undefined)
 assert.deepEqual(await act('release',b,token),released)
 for(const kind of ['catch','sell','release'])assert.ok((await act(kind,b)).error)
 const stored=await users.findOne({_id})
 assert.deepEqual(stored.birdGear,{cages:2,birds:[a],bait:3})
 assert.equal(stored.coins,80)
 assert.deepEqual(stored.birdSales,birdSales)
 assert.equal(stored.walletPending,undefined)
 assert.equal(stored.birdReceipts.length,1)
 await users.updateOne({_id},{$unset:{birdSales:''}})
 const [free,sell]=await Promise.all([act('release',a),act('sell',a)])
 assert.equal([free,sell].filter(r=>!r.error).length,1)
 const last=await users.findOne({_id})
 assert.equal(last.coins,80+(sell.error?0:a.price))
 assert.deepEqual(last.birdGear.birds,[])
})

test('Aves · la lección exige el río y solo admite un final aunque lleguen dos a la vez',integration,async t=>{
 const {users,_id,id,rewards}=await fixture(t,8,false)
 await users.updateOne({_id},{$unset:{'missions.crayfish':''}})
 const finish=(token,elapsed=60000)=>rewards.birds(id,100000,token,elapsed)
 assert.equal((await finish(randomUUID())).reward.error,'locked')
 await users.updateOne({_id},{$set:{'missions.crayfish.runs':1}})
 const tokens=[randomUUID(),randomUUID()]
 const results=await Promise.all(tokens.map(token=>finish(token)))
 const index=results.findIndex(r=>r.reward.first)
 assert.notEqual(index,-1)
 const token=tokens[index],first=results[index]
 assert.deepEqual([first.coins,first.reward.xp,first.reward.coins],[8,80,0])
 assert.deepEqual(results[1-index].reward,{error:'completed'})
 const {missions,birdGear:initial}=await users.findOne({_id})
 assert.deepEqual(initial,birdGear())
 assert.deepEqual(missions.birds,{runs:1,best:60000,bestAt:100000,receipts:[{token,at:100000,reward:first.reward}]})
 const gear={cages:2,bait:3,birds:[capture()]}
 await users.updateOne({_id},{$set:{birdGear:gear}})
 const saved=await users.findOne({_id})
 assert.deepEqual((await finish(token,50000)).reward,first.reward)
 assert.deepEqual((await finish(randomUUID(),50000)).reward,{error:'completed'})
 assert.deepEqual(await users.findOne({_id}),saved)
 assert.equal(saved.coins,8)
 assert.equal(saved.xp,80)
})

test('Aves · ambos mostradores exigen el desbloqueo público, saldo y un pedido válido. La mochila puede estar llena',integration,async t=>{
 const {users,_id,id,p,store,rewards}=await fixture(t,76,false)
 p.fishBag=[{weight:CAPACITY}]
 for(const shop of ['super','estanco'])for(const offer of [cage,bait]){
  assert.ok((await store.trade(id,buy(offer),{...p,birdsDone:true},randomUUID(),shop)).error)
 }
 assert.ok((await rewards.birdAction(id,randomUUID(),'catch',capture())).reward.error)
 await users.updateOne({_id},{$set:{'missions.birds.runs':1}})
 for(const actor of [null,p,{...p,birdsDone:true,team:'red'},{...p,birdsDone:true,dead:true}]){
  for(const item of [cage,bait])assert.ok((await store.trade(id,buy(item),actor)).error)
 }
 p.birdsDone=true
 for(const offer of [cage,bait]){
  for(const change of [{sell:true},{price:0},{count:12},{version:1}]){
   assert.ok((await store.trade(id,{...buy(offer),...change},p)).error)
  }
  assert.ok((await store.trade(id,buy(offer),p,randomUUID(),'hunter')).error)
 }
 const token=randomUUID()
 assert.equal((await store.trade(id,buy(bait),p,token,'super')).coins,75)
 assert.ok((await store.trade(id,buy(bait,1),p,token,'estanco')).error)
 for(let i=1;i<=3;i++)assert.equal((await store.trade(id,buy(cage,i),p,randomUUID(),i%2?'estanco':'super')).coins,75-25*i)
 assert.ok((await store.trade(id,buy(bait,4),p)).error)
 await users.updateOne({_id},{$set:{coins:-10}})
 assert.ok((await store.trade(id,buy(bait,4),p)).error)
 await users.updateOne({_id},{$set:{coins:25}})
 assert.match((await store.trade(id,buy(cage,4),p)).error,/tres jaulas/)
 assert.deepEqual(p.birdGear,{cages:3,bait:5,birds:[]})
 assert.deepEqual(p.bag,{})
 assert.equal(load(p),CAPACITY)
 assert.equal((await store.read(id)).birdGear,undefined)
 const saved=await users.findOne({_id})
 assert.equal(saved.coins,25)
 assert.deepEqual(saved.storeReceipts.map(r=>r.delta),[-1,-25,-25,-25])
})

test('Aves · se usa un solo cebo, no se sobreocupan las jaulas y Axel paga una sola vez el valor guardado',integration,async t=>{
 const {users,_id,id,p,rewards,store}=await fixture(t)
 const act=async(kind,bird,token=randomUUID())=>(await rewards.birdAction(id,token,kind,bird)).reward
 const bird=capture(.999),other=capture()
 assert.equal(bird.price,900)
 assert.ok((await act('catch',bird)).error)
 await users.updateOne({_id},{$set:{birdGear:{cages:1,bait:1,birds:[]}}})
 const token=randomUUID()
 const doses=await Promise.all([act('bait',null,token),act('bait',null,token)])
 for(const result of doses)assert.equal(result.gear.bait,0)
 assert.ok((await act('bait')).error)
 for(const invalid of [lessonBird(),{...other,price:900},{...other,rare:true}]){
  assert.ok((await act('catch',invalid)).error)
 }
 const catches=await Promise.all([act('catch',bird),act('catch',other)])
 assert.equal(catches.filter(r=>!r.error).length,1)
 const [caught]=catches.find(r=>!r.error).gear.birds
 assert.ok((await act('sell',capture())).error)
 for(const shop of ['super','estanco']){
  assert.ok((await store.trade(id,{id:caught.id,sell:true,version:0},p,randomUUID(),shop)).error)
 }
 const fake={...caught,price:100000}
 const receipts=[randomUUID(),randomUUID()]
 const sales=await Promise.all(receipts.map(r=>act('sell',fake,r)))
 const index=sales.findIndex(r=>!r.error)
 assert.equal(sales.filter(r=>!r.error).length,1)
 assert.equal(sales[index].coins,caught.price)
 assert.deepEqual(await act('sell',fake,receipts[index]),sales[index])
 assert.ok((await act('catch',caught)).error)
 const next=capture()
 assert.deepEqual((await act('catch',next)).gear,{cages:1,bait:0,birds:[next]})
 const saved=await users.findOne({_id})
 assert.equal(saved.coins,80+caught.price)
 assert.equal(saved.birdReceipts.length,4)
})

test('Axel · nueve aves por cuenta en los últimos 60 minutos, incluso al disputar la última plaza',integration,async t=>{
 const {users,_id,id}=await fixture(t)
 const first=Date.parse('2026-12-29T13:43:00Z'),minute=60000,hour=60*minute
 let now=first
 const bank=setupBirdBank(users,()=>now)
 const act=async(kind,bird,token=randomUUID())=>(await bank(id,token,kind,bird)).reward
 const read=()=>users.findOne({_id})
 await users.updateOne({_id},{$set:{birdGear:{cages:2,bait:0,birds:[]}}})
 let balance=80
 for(let i=0;i<8;i++){
  now=first+i*minute
  const bird=capture()
  await act('catch',bird)
  const sold=await act('sell',bird)
  balance+=bird.price
  assert.equal(sold.wallet,balance)
 }
 // Cruzar la hora en punto no reinicia el cupo. Solo cabe una venta.
 now=first+18*minute
 const birds=[capture(),rollBird('vega',randomUUID(),()=>.999)]
 const tokens=[randomUUID(),randomUUID()]
 for(const bird of birds)await act('catch',bird)
 const sales=await Promise.all(birds.map((bird,i)=>act('sell',bird,tokens[i])))
 assert.equal(sales.filter(s=>!s.error).length,1)
 const i=sales.findIndex(s=>!s.error),held=birds[1-i]
 balance+=birds[i].price
 assert.equal(sales[i].birdSellAt,first+hour)
 assert.match(sales[1-i].error,/9/)
 assert.equal(sales[1-i].coins,0)
 assert.deepEqual(await act('sell',birds[i],tokens[i]),sales[i])
 const saved=await read()
 assert.equal(saved.coins,balance)
 assert.equal(saved.birdSales.length,9)
 assert.deepEqual(saved.birdGear.birds,[held])

 const other=new ObjectId(),bird=capture()
 await users.insertOne({_id:other,name:'Iván',coins:0,missions:saved.missions,birdGear:{cages:1,bait:0,birds:[bird]}})
 assert.equal((await bank(String(other),randomUUID(),'sell',bird)).reward.coins,bird.price)

 now=first+hour-1
 const blocked=await act('sell',held)
 assert.match(blocked.error,/9/)
 assert.equal(blocked.birdSellAt,first+hour)
 assert.deepEqual(await read(),saved)
 now=first+hour
 const tenth=await act('sell',held)
 balance+=held.price
 assert.equal(tenth.wallet,balance)
 assert.equal(tenth.birdSellAt,first+hour+minute)
 const next=capture()
 await act('catch',next)
 assert.match((await act('sell',next)).error,/9/)
 now+=minute
 assert.equal((await act('sell',next)).wallet,balance+next.price)
 const final=await read()
 assert.equal(final.birdSales.length,9)
 assert.deepEqual(final.birdGear.birds,[])
})

test('Aves · la sala sincroniza compras y ventas pendientes al volver, sin pasar el inventario a Individual o Duelo',integration,async t=>{
 const {db,_id,id,rewards}=await fixture(t,55,false)
 const auth=await setupAuth(express(),db),req={headers:{cookie:'robledo_sid='+'b'.repeat(43)}}
 await db.collection('sessions').insertOne({_id:auth.sessionKey(req),userId:_id,expiresAt:new Date(Date.now()+60000)})
 const login=()=>auth.identify(req,{forMatch:true})
 const real=rewards.birdAction
 let lost=true
 const m=new Match({now:100000,crowd:false,publicRewards:{...rewards,async birdAction(...args){
  const result=await real(...args)
  if(lost&&args[2]==='sell'){
   lost=false
   throw new Error('Respuesta perdida después de pagar el ave.')
  }
  return result
 }}})
 const first=m.join(await login())
 assert.ok(!first.birdsDone)
 const finished=new Promise(resolve=>m.publicCoins.mission(first,80000,'birds',false,resolve))
 const p={...first},late={...first}
 m.players.set(id,p)
 assert.equal((await finished).xp,80)
 assert.equal(p.birdsDone,true)
 assert.deepEqual(p.birdGear,birdGear())
 // Los mostradores usan la misma geometría del mundo que la sala.
 const entry=fileURLToPath(new URL('../server/storeCounter.js',import.meta.url))
 const {outputFiles}=await build({entryPoints:[entry],platform:'node',bundle:true,format:'esm',write:false})
 const {StoreCounter}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
 const counter=new StoreCounter(m,setupStore(db))
 const request=order=>new Promise(resolve=>counter.request(p,order?'trade':'open',order,resolve))
 Object.assign(p,storePoint(0,-2.5))
 assert.equal((await request()).birdsDone,true)
 const bought=await request(buy(cage))
 assert.equal(bought.coins,30)
 assert.equal(m.privateState(p).birdGear.cages,1)
 counter.close(p)
 Object.assign(p,estancoPoint(0,-1.7))
 assert.equal((await request()).birdGear.cages,1)
 assert.equal((await request(buy(bait,1))).birdGear.bait,5)
 const bird=capture(.999)
 const trade=(kind,bird)=>new Promise(resolve=>m.publicCoins.birdAction(p,kind,bird,resolve))
 await Promise.all([trade('bait'),trade('catch',bird)])
 const added=await request(buy(cage,2))
 assert.equal(added.coins,4)
 assert.deepEqual(added.birdGear,{cages:2,bait:4,birds:[bird]})
 counter.close(p)
 // Un cierre atrasado de otra conexión debe reconocer la lección ya
 // terminada sin vaciar las jaulas que se compraron desde entonces.
 const duplicate=await new Promise(resolve=>m.publicCoins.mission(late,50000,'birds',false,resolve))
 assert.equal(duplicate.error,'completed')
 assert.equal(late.birdsDone,true)
 assert.deepEqual(p.birdGear,added.birdGear)
 m.spill(p)
 assert.deepEqual(m.privateState(p).birdGear,added.birdGear)
 const user=await login()
 assert.equal(user.birdsDone,true)
 assert.deepEqual(user.birdGear,added.birdGear)
 const profile=await auth.identify(req,{collection:true})
 assert.ok(!profile.birdGear&&!profile.birdsDone)
 const duel=new Match({now:m.now,duel:true,crowd:false})
 const opponent=duel.join(user,'pc','red')
 assert.ok(!opponent.birdGear&&!opponent.birdsDone)
 const sell={type:'birdAct',op:'sell',id:bird.id}
 m.action(p,sell)
 await m.publicCoins.flush()
 assert.deepEqual(p.birdGear.birds,[bird])
 Object.assign(p,START)
 m.action(p,sell)
 m.action(p,sell)
 const back={...p}
 m.players.set(id,back)
 await m.publicCoins.flush()
 assert.equal(lost,false)
 assert.equal(back.wallet,904)
 assert.deepEqual(back.birdGear,{cages:2,bait:4,birds:[]})
 assert.deepEqual((await login()).birdGear,back.birdGear)
})

test('Axel · la novena venta conserva el límite en la sala y al volver a entrar',integration,async t=>{
 const {db,users,_id,id,rewards}=await fixture(t)
 const auth=await setupAuth(express(),db),req={headers:{cookie:'robledo_sid='+'c'.repeat(43)}}
 await db.collection('sessions').insertOne({_id:auth.sessionKey(req),userId:_id,expiresAt:new Date(Date.now()+60000)})
 const login=()=>auth.identify(req,{forMatch:true})
 const now=Date.now(),first=now-3000000,unlock=first+3600000
 const birds=[capture(),capture(.999)]
 await users.updateOne({_id},{$set:{birdGear:{cages:2,birds,bait:0},birdSales:Array.from({length:8},(_,i)=>first+i*10000)}})
 const enter=async()=>{
  const m=new Match({now,crowd:false,publicRewards:rewards})
  const p=Object.assign(m.join(await login()),START,{shieldUntil:0})
  const sell=async bird=>{
   m.action(p,{type:'birdAct',op:'sell',id:bird.id})
   await m.publicCoins.flush()
  }
  return {m,p,sell}
 }
 const start=await enter()
 await start.sell(birds[0])
 assert.equal(start.m.privateState(start.p).birdSellAt,unlock)
 assert.equal(start.m.publicState(start.p).birdSellAt,undefined)
 const {m,p,sell}=await enter()
 assert.equal(m.privateState(p).birdSellAt,unlock)
 await sell(birds[1])
 assert.deepEqual(p.birdGear.birds,[birds[1]])
 assert.ok(!p.birdRun)
 assert.equal((await users.findOne({_id})).coins,80+birds[0].price)
 assert.equal((await auth.identify(req,{collection:true})).birdSellAt,undefined)
 m.now=unlock
 assert.equal(m.privateState(p).birdSellAt,undefined)
})

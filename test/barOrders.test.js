import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import test from 'node:test'
import express from 'express'
import {MongoClient,ObjectId} from 'mongodb'
import {barMenu} from '../shared/barMenu.js'
import {setupAuth} from '../server/auth.js'
import {validBarOrder} from '../server/barRequest.js'
import {soloStore} from '../server/soloStore.js'
import {setupStore} from '../server/store.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const prices={ensaladilla:1,tortilla:1,croquetas:2,forro:2,bravas:2,queso:2,magra:3,salmon:3,beer:1,wine:2,coffee:1}

async function database(t){
 const mongo=new MongoClient(uri)
 const db=mongo.db('bar_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{
  try{await db.dropDatabase()}finally{await mongo.close()}
 })
 return db
}

async function endpoint(t,app){
 const server=app.listen(0,'127.0.0.1')
 t.after(()=>new Promise(resolve=>server.close(resolve)))
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port+'/api/'
 return (path,body,cookie='')=>fetch(url+path,{method:'POST',
  headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})
}

test('Bar Nuevo · solo se piden artículos de la carta con identificador de pedido válido',()=>{
 assert.deepEqual(Object.fromEntries(Object.entries(barMenu).map(([id,item])=>[id,item.price])),prices)
 const token=randomUUID()
 for(const item of Object.keys(prices)){
  assert.ok(validBarOrder(item,token))
  assert.ok(validBarOrder(item,token.replaceAll('-','')))
 }
 for(const item of [null,undefined,['wine'],{price:0},'toString','constructor','__proto__','free']){
  assert.equal(validBarOrder(item,token),false)
 }
 for(const id of [null,[token],{token},'',token+'0','x'.repeat(32)])assert.equal(validBarOrder('beer',id),false)
})

test('Bar Nuevo · Individual rechaza cambios de precio, pedidos inválidos y exceso de peticiones',async t=>{
 const app=express(),userId=new ObjectId().toHexString(),calls=[]
 const store={barOrder(...args){calls.push(args);return {coins:6}},read:id=>({id})}
 soloStore(app,{identify:()=>({id:userId})},store,new Map())
 const post=await endpoint(t,app),path='solo/bar',order={userId,item:'wine',token:randomUUID()}
 for(const extra of [{price:0},{hp:100},{item:'__proto__'},{item:'cubata'},{item:{id:'beer'}},{token:['a']}])
  assert.equal((await post(path,{...order,...extra})).status,400)
 assert.equal((await post(path,{...order,extra:'a'.repeat(600)})).status,413)
 assert.equal(calls.length,0)
 assert.deepEqual(await (await post(path,order)).json(),{coins:6})
 assert.deepEqual(calls,[[userId,order.item,order.token]])
 assert.deepEqual(await (await post('solo/store',{userId})).json(),{id:userId})
 for(let i=8;i<30;i++)assert.equal((await post(path,order)).status,200)
 const blocked=await post(path,order)
 assert.equal(blocked.status,429)
 assert.ok(Number(blocked.headers.get('retry-after'))>0)
})

test('Bar Nuevo · la carta del tapete es independiente y el servidor fija precio y recibo',async()=>{
 const id=new ObjectId().toHexString(),token=randomUUID(),writes=[]
 let coins=10
 const store=setupStore({collection:()=>({
  findOne:async()=>({coins}),
  async findOneAndUpdate(filter,update){
   writes.push({filter,update})
   coins+=update.$inc.coins
   return {coins}
  }
 })})
 for(const item of ['cubata','whisky']){
  assert.ok((await store.barOrder(id,item,token)).error)
  const request=randomUUID()
  const result=await store.barOrder(id,item,request,true)
  const {filter,update}=writes.at(-1),receipt=update.$push.barReceipts.$each[0]
  assert.equal(result.coins,10-2*writes.length)
  assert.equal(filter.coins.$gte,2)
  assert.equal(filter['barReceipts.token'].$ne,request.replaceAll('-',''))
  assert.equal(update.$inc.coins,-2)
  assert.equal(receipt.item,item)
  assert.equal(receipt.price,2)
 }
 for(const item of ['wine','coffee','__proto__',null,['whisky']]){
  assert.ok((await store.barOrder(id,item,token,true)).error)
 }
 for(const quantity of [0,-1,2.5,5,'2',null,true,NaN,Infinity]){
  assert.ok((await store.barOrder(id,'cubata',token,true,quantity)).error)
 }
 assert.ok((await store.barOrder(id,'wine',token,false,2)).error)
 assert.equal(writes.length,2)
 assert.deepEqual(await store.barOrder(id,'whisky',token,true,3),{coins:0})
 assert.equal(writes.length,3)
 const {filter,update}=writes.at(-1),receipt=update.$push.barReceipts.$each[0]
 assert.equal(filter.coins.$gte,6)
 assert.equal(update.$inc.coins,-6)
 assert.equal(receipt.quantity,3)
 assert.equal(receipt.price,6)
})

test('Bar Nuevo · una ronda se cobra entera una sola vez y cada recibo identifica la cantidad',integration,async t=>{
 const db=await database(t),users=db.collection('users'),_id=new ObjectId(),id=_id.toHexString()
 const old=randomUUID(),token=randomUUID(),{barOrder}=setupStore(db)
 await users.insertOne({_id,coins:12,barReceipts:[{token:old.replaceAll('-',''),item:'whisky',price:2}]})
 assert.deepEqual(await barOrder(id,'whisky',old,true),{coins:12,repeated:true})
 assert.ok((await barOrder(id,'whisky',old,true,2)).error)
 const attempts=await Promise.all(Array.from({length:4},()=>barOrder(id,'cubata',token,true,4)))
 assert.equal(attempts.filter(r=>!r.repeated&&!r.error).length,1)
 assert.equal(attempts.filter(r=>r.repeated).length,3)
 assert.deepEqual(await setupStore(db).barOrder(id,'cubata',token,true,4),{coins:4,repeated:true})
 assert.ok((await barOrder(id,'cubata',token,true,2)).error)
 assert.ok((await barOrder(id,'cubata',randomUUID(),true,3)).error)
 const account=await users.findOne({_id})
 assert.equal(account.coins,4)
 assert.equal(account.barReceipts.length,2)
 assert.equal(account.barReceipts[1].quantity,4)
 assert.equal(account.barReceipts[1].price,8)
 const last=await Promise.all(['whisky','cubata'].map(item=>barOrder(id,item,randomUUID(),true,2)))
 assert.equal(last.filter(r=>!r.error).length,1)
 const final=await users.findOne({_id})
 assert.equal(final.coins,0)
 assert.equal(final.barReceipts.length,3)
})

test('Bar Nuevo · reintentar un pedido en paralelo o tras reiniciar no cobra ni sirve otra vez',integration,async t=>{
 const db=await database(t),users=db.collection('users'),_id=new ObjectId(),id=_id.toHexString()
 await users.insertOne({_id,coins:3,xp:58})
 const {barOrder}=setupStore(db),token=randomUUID(),hex=token.replaceAll('-','').toUpperCase()
 const attempts=await Promise.all(Array.from({length:6},(_,i)=>barOrder(id,'salmon',i%2?hex:token)))
 assert.equal(attempts.filter(r=>!r.repeated&&!r.error).length,1)
 assert.equal(attempts.filter(r=>r.repeated).length,5)
 assert.deepEqual(await setupStore(db).barOrder(id,'salmon',token),{coins:0,repeated:true})
 assert.ok((await barOrder(id,'beer',token)).error)
 assert.ok((await barOrder(id,'beer',randomUUID())).error)
 assert.ok((await barOrder(id,'__proto__',randomUUID())).error)
 const account=await users.findOne({_id})
 assert.equal(account.coins,0)
 assert.equal(account.xp,58)
 assert.equal(account.barReceipts.length,1)
 assert.equal(account.barReceipts[0].price,3)
})

test('Bar Nuevo · los pedidos compiten por un solo saldo y se confirma una escritura cuya respuesta se perdió',integration,async t=>{
 const db=await database(t),users=db.collection('users'),_id=new ObjectId(),id=_id.toHexString()
 await users.insertOne({_id,coins:3})
 const {barOrder}=setupStore(db)
 const purchases=await Promise.all(['bravas','croquetas'].map(item=>barOrder(id,item,randomUUID())))
 assert.equal(purchases.filter(r=>!r.error).length,1)
 assert.equal((await users.findOne({_id})).coins,1)
 const flaky=setupStore({collection:()=>({
  async findOneAndUpdate(...args){
   await users.findOneAndUpdate(...args)
   throw new Error('Respuesta perdida')
  },
  findOne:(...args)=>users.findOne(...args)
 })})
 const token=randomUUID()
 assert.deepEqual(await flaky.barOrder(id,'coffee',token),{coins:0})
 assert.deepEqual(await flaky.barOrder(id,'coffee',token),{coins:0,repeated:true})
 const account=await users.findOne({_id})
 assert.equal(account.barReceipts.length,2)
 assert.equal(account.coins,0)
})

test('Bar Nuevo · en Individual solo paga la cuenta de la sesión cuando está fuera de multijugador',integration,async t=>{
 const db=await database(t),users=db.collection('users')
 const app=express(),auth=await setupAuth(app,db),clients=new Map()
 soloStore(app,auth,setupStore(db),clients)
 const post=await endpoint(t,app)
 const login=await post('register',{name:'Comensal',password:randomUUID()})
 const {user:{id:userId}}=await login.json()
 const cookie=login.headers.get('set-cookie').split(';')[0]
 const _id=new ObjectId(userId),order={userId,item:'wine',token:randomUUID()}
 await users.updateOne({_id},{$set:{coins:3}})
 assert.equal((await post('solo/bar',order)).status,401)
 assert.equal((await post('solo/bar',{...order,userId:new ObjectId().toHexString()},cookie)).status,401)
 clients.set(userId,{})
 assert.equal((await post('solo/bar',order,cookie)).status,409)
 clients.clear()
 assert.equal((await users.findOne({_id})).coins,3)
 assert.deepEqual(await (await post('solo/bar',order,cookie)).json(),{coins:1})
 assert.deepEqual(await (await post('solo/bar',order,cookie)).json(),{coins:1,repeated:true})
 const account=await users.findOne({_id})
 assert.equal(account.coins,1)
 assert.equal(account.barUnlockedAt,undefined)
 assert.equal(account.missions?.wine,undefined)
 assert.equal(account.storeVersion,undefined)
 assert.ok(!JSON.stringify(await auth.identify({headers:{cookie}},{collection:true})).includes('barReceipts'))
})

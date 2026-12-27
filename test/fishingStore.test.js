import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import express from 'express'
import {MongoClient,ObjectId} from 'mongodb'
import {Match} from '../dist/match.mjs'
import {setupAuth} from '../server/auth.js'
import {setupStore} from '../server/store.js'
import {CAPACITY,load,pickupPlan} from '../shared/catalog.js'
import {tackleError,tackleOffers} from '../shared/tackle.js'
import {storePoint} from '../shared/superM.js'
import {estancoPoint} from '../shared/estanco.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const buy=(id,version=0)=>({id,sell:false,version})
async function fixture(t,coins=50,runs=1){
 const client=new MongoClient(uri)
 const db=client.db('tackle_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),_id=new ObjectId(),id=String(_id)
 await users.insertOne({_id,name:'Carmen',coins,missions:{fishing:{runs}}})
 const p={id,connected:true,fishingDone:runs>0,weapons:[],bag:{}}
 return {db,users,_id,id,p,store:setupStore(db)}
}

test('Pesca · el material se habilita tras aprender, incluso para recoger cebo del suelo',()=>{
 const player={bag:{},weapons:[],coins:25,weight:0}
 const loot={item:'bait',count:5}
 const rod=tackleOffers.find(o=>o.id==='fishingRod'),bait=tackleOffers.find(o=>o.id==='bait')
 assert.deepEqual([rod.price,bait.price,bait.count],[25,1,5])
 assert.equal(pickupPlan(player,loot).locked,true)
 for(const item of [rod,bait]){
  assert.ok(tackleError(player,item))
  assert.equal(tackleError({...player,fishingDone:true},item),null)
 }
 player.fishingDone=true
 assert.equal(pickupPlan(player,loot).amount,5)
 assert.equal(pickupPlan({...player,team:'red'},loot).locked,true)
 assert.ok(tackleError({...player,fishingRod:true},rod))
 assert.ok(tackleError({...player,coins:24},rod))
 assert.ok(tackleError({...player,weight:15.96},bait))
 assert.equal(tackleError({...player,weight:15.95,coins:1},bait),null)
})

test('Pesca · las dos tiendas exigen la lección de la sala pública antes de vender material',integration,async t=>{
 const {users,_id,id,p,store}=await fixture(t,50,0)
 for(const [done,runs] of [[false,0],[true,0],[false,1],[true,1]]){
  p.fishingDone=done
  await users.updateOne({_id},{$set:{'missions.fishing.runs':runs}})
  for(const item of ['fishingRod','bait']){
   const order=buy(item)
   if(!done||!runs){
    for(const shop of ['super','estanco'])assert.ok((await store.trade(id,order,p,randomUUID(),shop)).error)
   }else{
    for(const actor of [null,{...p,team:'red'},{...p,dead:true}]){
     assert.ok((await store.trade(id,order,actor)).error)
    }
    for(const change of [{sell:true},{price:0},{count:50},{version:1}]){
     assert.ok((await store.trade(id,{...order,...change},p)).error)
    }
    assert.ok((await store.trade(id,order,p,randomUUID(),'hunter')).error)
   }
  }
 }
 const state=await store.read(id)
 assert.equal(state.coins,50)
 assert.equal(state.storeVersion,0)
 assert.ok(!p.fishingRod)
 assert.deepEqual(p.bag,{})
})

test('Pesca · la caña se paga una vez y cada paquete de cinco cebos necesita espacio y saldo',integration,async t=>{
 const {users,_id,id,p,store}=await fixture(t,27)
 // Quedan 40 g libres. El lote de cinco cebos se entrega entero o no se cobra.
 p.fishBag=[{weight:5},{weight:5},{weight:5.96}]
 assert.ok((await store.trade(id,buy('bait'),p)).error)
 assert.equal(p.bag.bait,undefined)
 p.fishBag[2].weight=5.95
 const token=randomUUID()
 const first=await store.trade(id,buy('bait'),p,token,'estanco')
 assert.equal(first.coins,26)
 assert.equal(p.bag.bait,5)
 assert.equal(load(p),CAPACITY)
 p.fishBag=[]
 assert.ok((await store.trade(id,buy('bait'),p,token,'estanco')).error)
 assert.ok((await store.trade(id,buy('bait',1),p,token,'super')).error)
 assert.equal(p.bag.bait,5)
 const orders=await Promise.all(['super','estanco'].map(shop=>store.trade(id,buy('fishingRod',1),p,randomUUID(),shop)))
 assert.equal(orders.filter(o=>!o.error).length,1)
 assert.equal(p.fishingRod,true)
 assert.equal(load(p),.05)
 assert.ok((await store.trade(id,buy('fishingRod',2),p)).error)
 assert.equal((await store.trade(id,buy('bait',2),p)).coins,0)
 assert.ok((await store.trade(id,buy('bait',3),p)).error)
 assert.equal(p.bag.bait,10)
 const saved=await users.findOne({_id})
 assert.equal(saved.coins,0)
 assert.equal(saved.fishingRod,true)
 assert.deepEqual(saved.storeReceipts.map(r=>r.delta),[-1,-25,-1])
})

test('Pesca · un recibo recuperado entrega la caña y el cebo exactamente una vez',integration,async t=>{
 const {users,_id,id,p}=await fixture(t)
 const store=setupStore({collection:()=>({
  findOne:(...args)=>users.findOne(...args),
  async findOneAndUpdate(...args){
   await users.findOneAndUpdate(...args)
   throw new Error('Respuesta perdida después del cobro')
  }
 })})
 assert.equal((await store.trade(id,buy('fishingRod'),p)).coins,25)
 assert.equal(p.fishingRod,true)
 assert.equal((await store.trade(id,buy('bait',1),p)).coins,24)
 assert.equal(p.bag.bait,5)
 const saved=await users.findOne({_id})
 assert.equal(saved.fishingRod,true)
 assert.equal(saved.storeReceipts.length,2)
})

test('Pesca · ambos mostradores reflejan el material y al volver a entrar se conserva la caña',integration,async t=>{
 // El mostrador carga la geometría del mundo desde data.json igual que Match.
 const entry=fileURLToPath(new URL('../server/storeCounter.js',import.meta.url))
 const {outputFiles}=await build({entryPoints:[entry],platform:'node',bundle:true,format:'esm',write:false})
 const {StoreCounter}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
 const {db,_id,store}=await fixture(t)
 const auth=await setupAuth(express(),db)
 const req={headers:{cookie:'robledo_sid='+'a'.repeat(43)}}
 await db.collection('sessions').insertOne({_id:auth.sessionKey(req),userId:_id,expiresAt:new Date(Date.now()+60000)})
 const login=()=>auth.identify(req,{forMatch:true})
 const m=new Match({now:100000,crowd:false})
 const p=m.join(await login())
 const counter=new StoreCounter(m,store)
 const request=order=>new Promise((resolve,reject)=>{
  m.publicCoins={credit(player,kind,grant,confirm){grant(randomUUID()).then(({reward})=>confirm(reward)).catch(reject)}}
  counter.request(p,order?'trade':'open',order,resolve)
 })
 Object.assign(p,storePoint(0,-2.5))
 const initial=await request()
 assert.equal(initial.shop,'super',initial.error)
 assert.equal(initial.fishingDone,true)
 assert.ok(!initial.fishingRod)
 const rod=await request(buy('fishingRod'))
 assert.equal(rod.fishingRod,true)
 assert.equal(rod.coins,25)
 counter.close(p)
 Object.assign(p,estancoPoint(0,-1.7))
 const next=await request()
 assert.equal(next.shop,'estanco',next.error)
 assert.equal(next.fishingRod,true)
 assert.ok((await request(buy('fishingRod',1))).error)
 const refill=await request(buy('bait',1))
 assert.equal(refill.bait,5)
 assert.equal(refill.fishingRod,true)
 assert.equal(refill.coins,24)
 counter.close(p)
 m.spill(p)
 assert.ok(!p.bag.bait)
 assert.equal(p.fishingRod,true)
 const other=new Match({now:200000,crowd:false})
 const q=other.join(await login())
 assert.equal(q.fishingDone,true)
 assert.equal(q.fishingRod,true)
 assert.equal(other.privateState(q).fishingRod,true)
})

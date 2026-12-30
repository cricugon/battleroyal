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
import {crayfishOffer,practiceWeight,tackleError,tackleOffers} from '../shared/tackle.js'
import {releaseFish,rollFish} from '../shared/fish.js'
import {restorePractice,savePractice,takePractice} from '../solo/tackle.js'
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

test('Pesca · ambos mostradores reflejan el material y al volver a entrar se conservan la caña y las redes',integration,async t=>{
 // El mostrador carga la geometría del mundo desde data.json igual que Match.
 const entry=fileURLToPath(new URL('../server/storeCounter.js',import.meta.url))
 const {outputFiles}=await build({entryPoints:[entry],platform:'node',bundle:true,format:'esm',write:false})
 const {StoreCounter}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
 const {db,users,_id,store}=await fixture(t)
 await users.updateOne({_id},{$set:{'missions.crayfish.runs':1}})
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
 assert.equal(initial.crayfishDone,true)
 assert.equal(initial.traps,0)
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
 p.bag.crayfish=7
 const sale=await request(sellCrayfish(2))
 assert.equal(sale.coins,38)
 assert.ok(!sale.bag.crayfish)
 assert.equal((await request(buy('trap',3))).traps,1)
 const supplies=await request(buy('liver',4))
 assert.equal(supplies.liver,5)
 assert.equal(supplies.coins,12)
 counter.close(p)
 m.spill(p)
 assert.ok(!p.bag.bait&&!p.bag.liver)
 assert.equal(p.traps,1)
 assert.equal(p.fishingRod,true)
 const other=new Match({now:200000,crowd:false})
 const q=other.join(await login())
 assert.equal(q.fishingDone,true)
 assert.equal(q.fishingRod,true)
 assert.equal(other.privateState(q).fishingRod,true)
 assert.equal(other.privateState(q).crayfishDone,true)
 assert.equal(other.privateState(q).traps,1)
})

const trap=tackleOffers.find(o=>o.id==='trap')
const liver=tackleOffers.find(o=>o.id==='liver')
const sellCrayfish=version=>({id:'crayfish',sell:true,version})

test('Río · el Arquillo no habilita las redes, el hígado ni la recogida de capturas ajenas',()=>{
 const p={weapons:[],fishingDone:true,bag:{crayfish:50},coins:25,weight:2.5}
 assert.deepEqual([trap.price,liver.price,liver.count],[25,1,5])
 assert.ok(!crayfishOffer(p))
 assert.ok(tackleError(p,trap))
 assert.ok(tackleError(p,liver))
 for(const item of ['liver','crayfish']){
  const loot={item,count:5}
  assert.equal(pickupPlan(p,loot).locked,true)
  assert.equal(pickupPlan({...p,crayfishDone:true,team:'red'},loot).locked,true)
  assert.equal(pickupPlan({...p,crayfishDone:true},loot).amount,5)
 }
 p.crayfishDone=true
 const lot=crayfishOffer(p)
 assert.equal(lot.sellCount,50)
 assert.equal(lot.sellPrice,100)
 assert.match(lot.info,/2 monedas por cangrejo/)
 assert.ok(tackleError({...p,traps:3},trap))
 assert.ok(tackleError({...p,weight:CAPACITY-.09},liver))
 assert.equal(tackleError({...p,weight:CAPACITY-.1},liver),null)
})

test('Río · ambas tiendas requieren que Axel haya enseñado al jugador en la sala y en su cuenta',integration,async t=>{
 const {users,_id,id,p,store}=await fixture(t)
 p.bag.crayfish=5
 for(const [done,runs] of [[false,0],[true,0],[false,1],[true,1]]){
  p.crayfishDone=done
  await users.updateOne({_id},{$set:{'missions.crayfish.runs':runs}})
  for(const order of [buy('trap'),buy('liver'),sellCrayfish(0)]){
   if(!done||!runs){
    for(const shop of ['super','estanco'])assert.ok((await store.trade(id,order,p,randomUUID(),shop)).error)
   }else{
    for(const actor of [null,{...p,team:'red'},{...p,dead:true}])assert.ok((await store.trade(id,order,actor)).error)
    for(const change of [{sell:!order.sell},{price:500},{count:50},{version:1}]){
     assert.ok((await store.trade(id,{...order,...change},p)).error)
    }
    assert.ok((await store.trade(id,order,p,randomUUID(),'hunter')).error)
   }
  }
 }
 assert.equal((await store.read(id)).coins,50)
 assert.ok(!p.traps)
 assert.deepEqual(p.bag,{crayfish:5})
})

test('Río · se pagan como máximo tres redes, los lotes de hígado respetan el peso y las ventas no tienen cupo',integration,async t=>{
 const {users,_id,id,p,store}=await fixture(t,101)
 p.crayfishDone=true
 await users.updateOne({_id},{$set:{'missions.crayfish.runs':1}})
 const order=(o,shop,token=randomUUID())=>store.trade(id,o,p,token,shop)
 const token=randomUUID()
 assert.equal((await order(buy('trap'),'super',token)).traps,1)
 assert.ok((await order(buy('trap',1),'estanco',token)).error)
 assert.equal((await order(buy('trap',1),'estanco')).traps,2)
 const simultaneous=await Promise.all(['super','estanco'].map(shop=>order(buy('trap',2),shop)))
 assert.equal(simultaneous.filter(res=>!res.error).length,1)
 assert.equal(p.traps,3)
 assert.ok((await order(buy('trap',3),'super')).error)
 assert.equal((await store.read(id)).traps,3)
 assert.deepEqual(p.bag,{})
 p.fishBag=[{weight:CAPACITY-.09}]
 assert.ok((await order(buy('liver',3),'estanco')).error)
 p.fishBag[0].weight=CAPACITY-.1
 assert.equal((await order(buy('liver',3),'estanco')).coins,25)
 assert.equal(load(p),CAPACITY)
 assert.equal(p.bag.liver,5)
 p.fishBag=[]
 let version=4,coins=25
 for(const n of [50,7,5,20,1]){
  p.bag.crayfish=n
  const sale=sellCrayfish(version++)
  const result=await order(sale,version%2?'super':'estanco')
  assert.equal(result.coins,coins+=2*n)
  assert.deepEqual(p.bag,{liver:5})
  assert.ok((await order(sale,'super')).error)
 }
 const saved=await users.findOne({_id})
 assert.equal(saved.coins,191)
 assert.equal(saved.traps,3)
 assert.deepEqual(saved.storeReceipts.map(r=>r.delta),[-25,-25,-25,-1,100,14,10,40,2])
})

test('Río · práctica por perfil, sin pagar ni compartir inventario con la sala',t=>{
 const saved=new Map(),descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)
 }})
 t.after(()=>{
  if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor)
  else delete globalThis.localStorage
 })
 const p={wallet:55,fishingDone:true}
 restorePractice(p,'a')
 assert.ok(takePractice(p,'a',trap))
 assert.ok(takePractice(p,'a',liver))
 p.crayfishDone=true
 for(let i=0;i<3;i++)assert.ok(!takePractice(p,'a',trap))
 assert.ok(takePractice(p,'a',trap))
 assert.ok(!takePractice(p,'a',liver))
 p.bag.liver--
 p.bag.crayfish=20
 p.fishBag=[rollFish('A',()=>.5)]
 assert.equal(practiceWeight(p),1.53)
 savePractice(p,'a')
 assert.equal(p.wallet,55)
 const other={fishingDone:true,crayfishDone:true}
 restorePractice(other,'b')
 assert.deepEqual(other.bag,{})
 assert.equal(other.traps,0)
 restorePractice(other,'a')
 assert.deepEqual(other.bag,{liver:4,crayfish:20})
 assert.deepEqual(other.fishBag,p.fishBag)
 assert.equal(practiceWeight(other),1.53)
 assert.equal(other.traps,3)
 restorePractice(other)
 assert.deepEqual(other.bag,{})
 assert.equal(other.fishBag,undefined)
 restorePractice(other,'a')
 assert.ok(releaseFish(other,p.fishBag[0].id))
 other.bag.crayfish-=5
 savePractice(other,'a')
 restorePractice(p,'a')
 assert.equal(p.fishBag,undefined)
 assert.equal(p.bag.crayfish,15)
 assert.equal(practiceWeight(p),.83)

 // Una copia local dañada no duplica peces ni rebasa los 16 kg.
 const first=rollFish('B',()=>.5),second=rollFish('C',()=>.5)
 p.bag={crayfish:311}
 p.fishBag=[null,{...first,weight:-1},first,first,second]
 savePractice(p,'a')
 restorePractice(other,'a')
 assert.deepEqual(other.fishBag,[first])
 assert.equal(practiceWeight(other),CAPACITY)
})

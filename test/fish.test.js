import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {CAPACITY,load,pickupPlan} from '../shared/catalog.js'
import {fishOffers,fishWeight,releaseFish,rollFish} from '../shared/fish.js'
import {setupStore} from '../server/store.js'

const player=()=>({fishingDone:true,weapons:[],bag:{},fishBag:[]})
function sample(id,species,size,weight){
 const draw=[species,size,weight]
 return rollFish(id,()=>draw.shift())
}

test('Pesca · carpa en la charca, especies y tallas independientes en el Arquillo',()=>{
 for(const r of [0,.5,.75,.99]){
  assert.equal(rollFish(0,()=>r,true).species,'carp')
 }
 const counts={bass:0,rainbow:0,trout:0,barbel:0},sizes=[0,0,0,0]
 for(let i=0;i<1000;i++){
  const r=(i+.5)/1000,f=sample(i,r,r,r)
  counts[f.species]++
  sizes[f.weight<=.65?0:f.weight<=1.60?1:f.weight<=3.50?2:3]++
  assert.ok(Number.isInteger(f.price)&&f.price>=20&&f.price<=500)
  if(f.weight<=.65)assert.ok(f.price<=40)
 }
 assert.deepEqual(counts,{bass:480,rainbow:260,trout:220,barbel:40})
 assert.deepEqual(sizes,[860,115,23,2])
 assert.equal(sample(1,0,0,0).price,20)
 assert.equal(sample(2,.999,.999,.999).price,500)
 const common=sample(3,0,.9,.5),rare=sample(4,.98,.9,.5)
 assert.equal(rare.weight,common.weight)
 assert.ok(rare.price>common.price)
 assert.ok(sample(5,0,.9,.99).price>common.price)
})

test('Pesca · el peso de cada captura comparte la capacidad de la mochila con la caza y los suministros',()=>{
 const p=player(),lot=sample(6,0,0,0),loot={item:'fish',count:1,lot}
 p.weapons.push({id:'pistol'})
 p.bag.medkit=1
 p.gameBag=[{weight:.4}]
 p.fishBag=Array.from({length:53},(_,id)=>sample(id+7,0,0,0))
 assert.equal(fishWeight(p),13.25)
 assert.equal(load(p),CAPACITY-lot.weight)
 assert.equal(pickupPlan(p,loot).amount,1)
 p.fishBag.push(lot)
 assert.equal(load(p),CAPACITY)
 assert.equal(pickupPlan(p,loot).amount,0)
 assert.equal(fishOffers(p).length,54)
 assert.equal(releaseFish(p,lot.id),true)
 assert.equal(releaseFish(p,lot.id),false)
 assert.equal(fishWeight(p),13.25)
 p.fishingDone=false
 assert.deepEqual(pickupPlan(p,loot),{locked:true,amount:0})
 assert.deepEqual(fishOffers(p),[])
})

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
test('Pesca · los dos mostradores compran peces enteros sin cupo y sin modificar las ventas de caza',integration,async t=>{
 const client=new MongoClient(uri)
 const db=client.db('fish_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),_id=new ObjectId(),id=String(_id),store=setupStore(db)
 const huntSales=[1,2,3].map(n=>({animal:'hunt-'+n,at:Date.now()}))
 await users.insertOne({_id,coins:7,huntSales})
 const p={...player(),id,fishBag:Array.from({length:8},(_,n)=>rollFish(n,()=>n/8))}
 const original=structuredClone(p.fishBag)
 const order={id:original[0].id,sell:true,version:0}
 // El estado guardado en la cuenta tiene la última palabra.
 assert.ok((await store.trade(id,order,p)).error)
 await users.updateOne({_id},{$set:{'missions.fishing.runs':1}})
 for(const forged of [{sell:false},{price:500},{version:1},{id:'fish-99'}]){
  assert.ok((await store.trade(id,{...order,...forged},p)).error)
 }
 assert.ok((await store.trade(id,order,p,randomUUID(),'hunter')).error)
 assert.deepEqual(p.fishBag,original)
 let coins=7
 for(const [version,f] of original.entries()){
  const shop=version%2?'super':'estanco'
  const token=randomUUID(),request={id:f.id,sell:true,version}
  const sale=await store.trade(id,request,p,token,shop)
  coins+=f.price
  assert.equal(sale.coins,coins)
  assert.equal(sale.storeVersion,version+1)
  assert.equal(sale.huntWaitMs,undefined)
  assert.ok((await store.trade(id,request,p,token,shop)).error)
  // El recibo tampoco se puede reutilizar para saltarse el control con
  // otro pez de la mochila y la nueva versión del saldo.
  if(version===0){
   const next={id:original[1].id,sell:true,version:1}
   assert.ok((await store.trade(id,next,p,token,shop)).error)
   assert.deepEqual(p.fishBag,original.slice(1))
  }
  assert.equal(p.fishBag.length,original.length-version-1)
 }
 const state=await users.findOne({_id})
 assert.equal(state.coins,coins)
 assert.deepEqual(state.huntSales,huntSales)
 assert.equal(state.storeReceipts.length,original.length)
})

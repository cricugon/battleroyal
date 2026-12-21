import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {MongoClient,ObjectId} from 'mongodb'
import {getSkin,SKINS,TIERS} from '../shared/skins.js'
import {setupRewards} from '../server/rewards.js'
import {createService} from '../dist/service.mjs'

const uri=process.env.MONGO_TEST_URI
const integration={skip:!uri&&'Requiere MongoDB de prueba.',timeout:20000}
const order=(tier=0,version=0)=>({tier,version,orderId:randomUUID().replaceAll('-','')})

async function shop(t){
 const database='shop_'+randomUUID().replaceAll('-','')
 const service=await createService({uri,database})
 t.after(async()=>{
  await service.close()
  const cleaner=new MongoClient(uri)
  try{await cleaner.db(database).dropDatabase()}finally{await cleaner.close()}
 })
 service.server.listen(0,'127.0.0.1')
 await once(service.server,'listening')
 const url='http://127.0.0.1:'+service.server.address().port+'/api/'
 const credentials={name:'Roble',password:randomUUID()}
 async function post(url,data,cookie=''){
  return fetch(url,{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify(data)})
 }
 const response=await post(url+'register',credentials)
 const cookie=response.headers.get('set-cookie').split(';')[0]
 const {user}=await response.json()
 const users=service.db.collection('users')
 return {
  user,award:setupRewards(service.db),
  set:data=>users.updateOne({_id:new ObjectId(user.id)},{$set:data}),
  shop:async(data,signed=true)=>{
   const res=await post(url+'shop',data,signed?cookie:'')
   return {status:res.status,...await res.json()}
  },
  login:async()=> (await (await post(url+'login',credentials)).json()).user
 }
}

test('El servidor cobra el precio del catálogo y entrega una skin del nivel elegido',integration,async t=>{
 const s=await shop(t)
 assert.deepEqual(TIERS.map(x=>x.price),[6,18,45,120,300])
 assert.equal((await s.shop(order(),false)).status,401)
 assert.equal((await s.shop(order())).status,409)
 let coins=TIERS.reduce((sum,tier)=>sum+tier.price,0)
 await s.set({coins})
 for(const invalid of [{},order(-1),order(5),order(.5),order('1'),order(0,-1),
  {...order(),orderId:'x'},{...order(),price:0},{...order(),skinId:'pistol-gold'},{...order(),coins:99}]){
  assert.equal((await s.shop(invalid)).status,400)
 }
 for(const [tier,{price}] of TIERS.entries()){
  const {status,reward,user}=await s.shop(order(tier,tier))
  coins-=price
  assert.equal(status,200)
  assert.equal(user.coins,coins)
  assert.equal(user.shopVersion,tier+1)
  assert.equal(getSkin(reward.skinId).tier,tier)
  assert.equal(reward.copies,1)
  assert.equal(reward.duplicate,false)
  assert.equal(user.skinCounts[reward.skinId],1)
  assert.equal(user.ownedSkins.length,tier+1)
  assert.ok(!user.lastPurchase&&!user.lastBox&&!user.key)
 }
 assert.equal((await s.shop(order(0,5))).status,409)
 const profile=await s.login()
 assert.equal(profile.coins,0)
 assert.equal(profile.ownedSkins.length,5)
 assert.equal(profile.shopVersion,5)
})

test('Un reintento conserva el mismo premio y dos compras concurrentes no descuentan dos veces',integration,async t=>{
 const s=await shop(t)
 await s.set({coins:50})
 const request=order()
 const [a,b]=await Promise.all([s.shop(request),s.shop(request)])
 assert.equal(a.status,200)
 assert.deepEqual(a,b)
 assert.equal(a.user.coins,44)
 assert.equal((await s.shop({...request,tier:1})).status,409)
 const two=await Promise.all([s.shop(order(0,1)),s.shop(order(0,1))])
 assert.deepEqual(two.map(r=>r.status).sort(),[200,409])
 assert.equal((await s.shop(request)).status,409)
 const profile=await s.login()
 assert.equal(profile.coins,38)
 assert.equal(profile.shopVersion,2)
 assert.equal(Object.values(profile.skinCounts).reduce((a,b)=>a+b),2)
})

test('Las skins previas cuentan como una copia y las repetidas de caja y tienda se acumulan sin límite de colección',integration,async t=>{
 const s=await shop(t)
 const ids=SKINS.map(s=>s.id)
 await s.set({ownedSkins:ids,coins:12})
 const player={...s.user,team:'red',kills:12,deaths:0}
 const [free,buy]=await Promise.all([s.award('duelo',player,'red',4),s.shop(order())])
 assert.equal(buy.status,200)
 for(const reward of [free,buy.reward]){
  assert.equal(reward.duplicate,true)
  assert.ok(reward.copies>=2)
 }
 assert.deepEqual(await s.award('duelo',player,'red',4),free)
 const counts=Object.fromEntries(ids.map(id=>[id,175]))
 await s.set({skinCounts:counts})
 const again=await s.shop(order(0,1))
 assert.equal(again.user.coins,4)
 assert.equal(again.reward.copies,176)
 assert.equal(again.reward.duplicate,true)
 assert.equal(again.user.ownedSkins.length,360)
 const saved=await s.login()
 assert.equal(saved.skinCounts[again.reward.skinId],176)
 assert.equal(saved.coins,4)
})

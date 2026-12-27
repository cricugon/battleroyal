import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {setupStore} from '../server/store.js'
import {farmTester} from '../server/farmTest.js'
import {farmOffers} from '../shared/farmStock.js'
import {crops} from '../shared/farming.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const original={tools:{hoe:true},seeds:{beans:15},produce:{melon:12}}
const order=(id,version,count=1,sell=false)=>({id,version,count,sell})
async function fixture(t,fields={}){
 const client=new MongoClient(uri)
 const db=client.db('vega_store_trial_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{
  try{await db.dropDatabase()}finally{await client.close()}
 })
 const users=db.collection('users'),_id=new ObjectId(),id=_id.toHexString()
 await users.insertOne({_id,normalized:farmTester,farmVersion:6,farmStock:original,...fields})
 const p={id,bag:{light:60},weapons:[null,null]}
 return {db,id,p,saved:()=>users.findOne({_id}),...setupStore(db)}
}

test('Huerta de pruebas · ambas tiendas suministran aperos y semillas incluso sin saldo',integration,async t=>{
 const {id,p,trade,read,saved}=await fixture(t)
 const state=await read(id)
 assert.equal(state.farmTest,true)
 assert.deepEqual(state.farmStock,{})
 assert.equal(state.normalized,undefined)
 let version=0
 for(const offer of farmOffers.filter(o=>!o.sell)){
  const tool=offer.group==='tools',count=tool?1:10
  const shop=version%2?'super':'estanco'
  const result=await trade(id,order(offer.id,version,count),p,randomUUID(),shop)
  assert.ok(!result.error,result.error)
  assert.equal(result.farmTest,true)
  assert.equal(result.coins,0)
  assert.equal(result.storeVersion,++version)
  assert.equal(result.farmVersion,6+version)
  assert.equal(result.farmStock[offer.group][offer.item],tool?true:count)
  assert.equal(result.farmTestStock,undefined)
 }
 assert.match((await trade(id,order('tool-hoe',version),p)).error,/Ya tienes/)
 assert.ok((await trade(id,order('seed-beans',version),null)).error)
 assert.ok((await trade(id,order('seed-beans',version),{...p,team:'red'})).error)
 const account=await saved()
 assert.equal(account.coins,undefined)
 assert.deepEqual(account.farmStock,original)
 assert.deepEqual(account.farmTestStock,(await read(id)).farmStock)
 assert.equal(account.storeReceipts.length,version)
 assert.ok(account.storeReceipts.every(r=>r.farmTest&&r.delta===0))
})

test('Venta simulada · se descuenta una sola vez del almacén de pruebas y no se abona el importe real',integration,async t=>{
 const stock={produce:{melon:10}}
 const {db,id,p,trade,saved}=await fixture(t,{coins:84,farmTestStock:stock})
 const token=randomUUID(),sale=order('produce-melon',0,5,true)
 const both=await Promise.all([trade(id,sale,p,token,'super'),setupStore(db).trade(id,sale,p,token,'estanco')])
 assert.equal(both.filter(r=>!r.error).length,1)
 const result=both.find(r=>!r.error)
 assert.equal(result.coins,84)
 assert.equal(result.farmStock.produce.melon,5)
 assert.ok((await trade(id,{...sale,version:1},p,token)).error)
 assert.ok((await trade(id,{...sale,version:1,count:10},p)).error)
 const saleShop=(await saved()).storeReceipts[0].shop
 const last=await trade(id,{...sale,version:1},p,randomUUID(),saleShop==='super'?'estanco':'super')
 assert.equal(last.farmStock.produce.melon,0)
 assert.ok((await trade(id,order('produce-melon',2,1,true),p)).error)
 const account=await saved()
 assert.equal(account.coins,84)
 assert.equal(account.storeVersion,2)
 assert.equal(account.farmVersion,8)
 assert.deepEqual(account.farmStock,original)
 assert.equal(account.storeReceipts.length,2)
 for(const receipt of account.storeReceipts){
  assert.equal(receipt.farmTest,true)
  assert.equal(receipt.delta,0)
  assert.equal(receipt.count,5)
  assert.equal(receipt.unitPrice,crops.melon.sell)
 }
})

test('Huerta de pruebas · solo cuenta la identidad guardada en MongoDB y las demás categorías conservan su precio',integration,async t=>{
 const normal=await fixture(t,{normalized:'otra',name:farmTester,coins:100,farmTestStock:{seeds:{beans:99}}})
 const forged={...normal.p,normalized:farmTester,farmTest:true}
 const seed=order('seed-beans',0,5)
 assert.ok((await normal.trade(normal.id,{...seed,farmTest:true},forged)).error)
 const result=await normal.trade(normal.id,seed,forged)
 assert.equal(result.farmTest,undefined)
 assert.equal(result.farmStock.seeds.beans,20)
 assert.equal(result.coins,100-5*crops.beans.price)
 assert.equal((await normal.saved()).farmTestStock.seeds.beans,99)
 const {id,p,trade,saved}=await fixture(t,{coins:100})
 assert.equal((await trade(id,{id:'light',version:0,sell:false},p)).coins,99)
 assert.equal((await trade(id,{id:'light',version:1,sell:true},p)).coins,100)
 const upgrade=await trade(id,{id:'pistol-mag',version:2,sell:false,quote:36},p)
 assert.equal(upgrade.coins,64)
 assert.equal(upgrade.farmVersion,6)
 assert.equal((await saved()).farmTestStock,undefined)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {setupStore} from '../server/store.js'
import {setupFarms} from '../server/farms.js'
import {gameParts,huntOffers} from '../shared/hunting.js'
import {plots} from '../shared/vega.js'
import {crops,tools} from '../shared/farming.js'
import {farmOffers,farmStock,farmTradeError} from '../shared/farmStock.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const order=(id,version,count=1,sell=false)=>({id,version,count,sell})
async function fixture(t){
 const client=new MongoClient(uri)
 const db=client.db('vega_store_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{
  try{await db.dropDatabase()}finally{await client.close()}
 })
 const users=db.collection('users'),_id=new ObjectId(),id=_id.toHexString()
 await users.insertOne({_id,coins:500,name:'Vega'})
 return {db,users,_id,id,p:{id,bag:{light:65}},...setupStore(db)}
}

test('Huerta · las dos tiendas venden los mismos aperos y semillas, y solo compran frutos',()=>{
 const equipment={...tools,axe:{price:25},chainsaw:{price:1500},pickaxe:{price:25}}
 assert.equal(new Set(farmOffers.map(o=>o.id)).size,Object.keys(equipment).length+2*Object.keys(crops).length)
 for(const o of farmOffers){
  if(o.group==='tools'){
   assert.equal(o.price,equipment[o.item].price)
   assert.ok(farmTradeError({tools:{[o.item]:true}},500,o,1))
  }else if(o.sell){
   assert.equal(o.price,crops[o.item].sell)
   assert.ok(farmTradeError(null,500,o,1))
   assert.equal(farmTradeError({produce:{[o.item]:5}},0,o,5),null)
  }else{
   assert.equal(o.price,crops[o.item].price)
   assert.ok(farmTradeError({},o.price*5-1,o,5))
  }
 }
 assert.deepEqual(farmStock(),{tools:{},seeds:{},produce:{}})
 const original={seeds:{beans:6}},copy=farmStock(original)
 copy.seeds.beans--
 assert.equal(original.seeds.beans,6)
})

test('Hacha · exige «Más madera» confirmada y recupera una compra sin cobrar dos veces',integration,async t=>{
 const {id,p,users,_id,trade,read}=await fixture(t)
 const axe=order('tool-axe',0)
 assert.match((await trade(id,axe,p)).error,/Más madera/)
 p.woodDone=true
 assert.ok((await trade(id,axe,p)).error) // El final aún no se ha guardado.
 assert.equal((await read(id)).coins,500)
 assert.ok(!p.axe)
 await users.updateOne({_id},{$set:{'missions.wood.runs':1}})
 assert.ok((await trade(id,axe,{...p,team:'red'})).error)
 assert.ok((await trade(id,axe,p,randomUUID(),'hunter')).error)
 const store=setupStore({collection:()=>({
  findOne:(...args)=>users.findOne(...args),
  async findOneAndUpdate(...args){
   await users.findOneAndUpdate(...args)
   throw new Error('Respuesta perdida después del cobro')
  }
 })})
 const bought=await store.trade(id,axe,p,randomUUID(),'estanco')
 assert.equal(bought.error,undefined)
 assert.equal(bought.coins,475)
 assert.equal(p.axe,true)
 assert.equal(bought.farmStock.tools.axe,true)
 assert.ok((await trade(id,order(axe.id,1),p)).error)
 assert.deepEqual((await users.findOne({_id})).storeReceipts.map(r=>r.delta),[-25])
})

test('Motosierra · 1.500 monedas tras la lección, sin parcela ni hacha previa y sin duplicar la compra',integration,async t=>{
 const {id,p,users,_id,trade,read}=await fixture(t)
 const saw=order('tool-chainsaw',0)
 assert.match((await trade(id,saw,p)).error,/Más madera/)
 p.woodDone=true
 await users.updateOne({_id},{$set:{coins:3025}})
 assert.ok((await trade(id,saw,p)).error)
 await users.updateOne({_id},{$set:{'missions.wood.runs':1,coins:1499}})
 assert.ok((await trade(id,saw,p)).error)
 assert.equal((await read(id)).coins,1499)
 await users.updateOne({_id},{$set:{coins:3025}})
 for(const bad of [{...saw,count:5},{...saw,sell:true},{...saw,price:25}]){
  assert.ok((await trade(id,bad,p)).error)
 }
 assert.ok((await trade(id,saw,null)).error)
 assert.ok((await trade(id,saw,{...p,team:'red'})).error)
 const bought=await trade(id,saw,p,randomUUID(),'estanco')
 assert.equal(bought.error,undefined)
 assert.equal(bought.coins,1525)
 assert.deepEqual(bought.farmStock.tools,{chainsaw:true})
 assert.equal(p.woodTool,'chainsaw')
 assert.equal(p.chainsaw,true)
 assert.ok((await trade(id,order(saw.id,1),p)).error)
 assert.equal((await trade(id,order('tool-axe',1),p)).coins,1500)
 const saved=await users.findOne({_id})
 assert.equal(p.woodTool,'chainsaw')
 assert.equal(saved.woodTool,'chainsaw')
 assert.deepEqual(saved.storeReceipts.map(r=>r.delta),[-1500,-25])
})

test('Huerta · del Estanco a Súper M en Todos contra todos, sin tocar la mochila ni comerciar en Individual',integration,async t=>{
 const {db,id,p,trade,read,users,_id}=await fixture(t)
 let now=Date.UTC(2026,6,9,13)
 const farms=await setupFarms(db,()=>now),plot=plots[0].id
 const bought=await farms.buy(id,{plot,price:plots[0].price})
 assert.deepEqual(bought.owned,[plot])
 let version=0
 for(const item of ['tool-hoe','tool-can','tool-sickle','seed-beans']){
  assert.ok((await trade(id,order(item,version),null,randomUUID(),'estanco')).error)
  const result=await trade(id,order(item,version++),p,randomUUID(),'estanco')
  assert.ok(!result.error,result.error)
  assert.equal(result.farmVersion,version+1)
 }
 const start=await read(id)
 assert.equal(start.farmStock.seeds.beans,1)
 assert.ok((await trade(id,order('tool-hoe',version),p)).error)
 let rev=0
 for(const action of ['till','sow','water','water','water','harvest']){
  const result=await farms.field(id,{plot,index:12,action,crop:'beans',rev:rev++})
  assert.ok(!result.error,result.error)
  if(action==='water')now+=86400000
 }
 const ready=await read(id)
 assert.equal(ready.farmStock.seeds.beans,0)
 assert.equal(ready.farmStock.produce.beans,5)
 assert.ok((await trade(id,order('produce-beans',version,5,true),null)).error)
 assert.deepEqual(await read(id),ready)
 const sale=await trade(id,order('produce-beans',version,5,true),p)
 assert.equal(sale.coins,start.coins+crops.beans.sell*5)
 assert.equal(sale.farmStock.produce.beans,0)
 assert.equal(sale.farmVersion,ready.farmVersion+1)
 assert.ok((await trade(id,order('produce-beans',sale.storeVersion,1,true),p)).error)
 assert.equal((await users.findOne({_id})).coins,sale.coins)
 assert.deepEqual(p.bag,{light:65})
})

test('Huerta · versiones, cantidades, permisos y recibos excluyen pedidos manipulados y dobles pagos',integration,async t=>{
 const {db,id,p,_id,users,trade,read}=await fixture(t)
 const seed=order('seed-melon',0,10),token=randomUUID(),other=setupStore(db)
 for(const invalid of [{...seed,quote:1},{...seed,count:12},{...seed,count:0},{...seed,count:-1},
  {...seed,count:'5'},{...seed,sell:true},order('tool-hoe',0,5),order('tool-hoe',0,1,true),
  order('produce-melon',0),order('seed-constructor',0),order('seed-melon',1)]){
  assert.ok((await trade(id,invalid,p)).error)
 }
 assert.ok((await trade(id,seed,{...p,team:'red'})).error)
 assert.ok((await trade(id,seed,p,randomUUID(),'bar')).error)
 const first=await trade(id,seed,p,token)
 assert.equal(first.coins,500-crops.melon.price*10)
 assert.equal(first.farmStock.seeds.melon,10)
 assert.ok((await trade(id,{...seed,version:1},p,token)).error)
 await users.updateOne({_id},{$set:{coins:0,'farmStock.produce.melon':10},$inc:{farmVersion:1}})
 assert.ok((await trade(id,{...seed,version:1},p)).error)
 const sale=order('produce-melon',1,5,true)
 const both=await Promise.all([trade(id,sale,p),other.trade(id,sale,p)])
 assert.equal(both.filter(o=>!o.error).length,1)
 const saved=await read(id)
 assert.equal(saved.coins,5*crops.melon.sell)
 assert.equal(saved.farmStock.produce.melon,5)
 assert.equal(saved.storeVersion,2)
 assert.equal(saved.farmVersion,3)
})

for(const shop of ['super','estanco'])test('Vega · '+shop+' compra solo despiece y el Cazador solo piezas enteras',integration,async t=>{
 const {id,p,trade,read,users,_id}=await fixture(t)
 const a={id:81,species:'deer',points:4,damage:0,size:1,value:{whole:31,hide:8,trophy:9,meat:7}}
 p.hunt={mode:'carry',animal:a}
 assert.deepEqual(huntOffers(p),[])
 p.huntUnlocked=true
 const sell={id:huntOffers(p)[0].id,sell:true,version:0}
 assert.ok((await trade(id,sell,p,randomUUID(),'hunter')).error)
 assert.equal(p.hunt?.animal,a)
 assert.equal((await read(id)).coins,500)
 await users.updateOne({_id},{$set:{'missions.hunt.runs':1}})
 assert.ok((await trade(id,sell,p,randomUUID(),shop)).error)
 assert.equal(p.hunt?.animal,a)
 assert.equal((await read(id)).coins,500)
 for(const invalid of [{sell:false},{price:500},{version:1}]){
  assert.ok((await trade(id,{...sell,...invalid},p,randomUUID(),'hunter')).error)
  assert.equal(p.hunt?.animal,a)
 }
 const token=randomUUID()
 assert.equal((await trade(id,sell,p,token,'hunter')).coins,531)
 assert.equal(p.hunt,undefined)
 assert.ok((await trade(id,sell,p,token,'hunter')).error)
 p.gameBag=gameParts({...a,id:82})
 let coins=531,version=1
 for(const lot of huntOffers(p)){
  const request={id:lot.id,sell:true,version:version++}
  coins+=lot.sellPrice
  assert.ok((await trade(id,request,p,randomUUID(),'hunter')).error)
  const sale=await trade(id,request,p,randomUUID(),shop)
  assert.equal(sale.coins,coins,sale.error)
  assert.ok((await trade(id,{...request,version},p,randomUUID(),shop)).error)
 }
 assert.deepEqual(p.gameBag,[])
 assert.equal((await read(id)).coins,555)
})

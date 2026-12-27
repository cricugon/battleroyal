import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {setupFarms} from '../server/farms.js'
import {plots} from '../shared/vega.js'
import {dayAt,flowMs} from '../shared/farming.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const request=({id,price})=>({plot:id,price})
async function fixture(t){
 const client=new MongoClient(uri)
 const db=client.db('vega_sales_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{
  try{await db.dropDatabase()}finally{await client.close()}
 })
 let now=Date.UTC(2026,1,7,10)
 const clock=()=>now,advance=ms=>now+=ms
 const users=db.collection('users'),people=['Rosa','Juan','Alba'].map(name=>({_id:new ObjectId(),name,coins:2500}))
 await users.insertMany(people)
 const ids=people.map(p=>p._id.toHexString()),owners=new Map()
 const restart=()=>setupFarms(db,clock,new Map())
 return {users,ids,clock,advance,restart,owners,gardens:await setupFarms(db,clock,owners)}
}

async function advertise(gardens,seller,plot,price,listing){
 const result=await gardens.listSale(seller,{plot,price,listing})
 assert.ok(!result.error,result.error)
 const ad=result.listings[plot]
 assert.equal(ad.price,price)
 assert.ok(ad.id)
 return {plot,price,listing:ad.id}
}

test('Vega · solo el dueño puede anunciar, cambiar y retirar el precio. No se aceptan ofertas antiguas',integration,async t=>{
 const {ids:[seller,buyer],gardens,restart}=await fixture(t)
 const [first]=plots,plot=first.id
 assert.ok((await gardens.listSale(seller,{plot,price:1})).error)
 await gardens.buy(seller,request(first))
 for(const price of [0,-1,1.5,'1',true,NaN,Infinity,Number.MAX_SAFE_INTEGER+1]){
  assert.ok((await gardens.listSale(seller,{plot,price})).error)
 }
 assert.ok((await gardens.listSale(buyer,{plot,price:1})).error)
 const original=await advertise(gardens,seller,plot,1)
 const other=await restart()
 assert.deepEqual((await other.catalogue(buyer)).listings[plot],{price:1,id:original.listing})
 assert.ok((await other.buy(seller,original)).error)
 assert.ok((await other.listSale(buyer,{...original,price:null})).error)
 assert.ok((await other.listSale(seller,{plot,price:2})).error)
 const costly=await advertise(other,seller,plot,2501,original.listing)
 assert.ok((await gardens.buy(buyer,costly)).error)
 assert.ok((await gardens.listSale(seller,{...original,price:null})).error)
 const withdrawn=await gardens.listSale(seller,{...costly,price:null})
 assert.ok(!withdrawn.error,withdrawn.error)
 assert.deepEqual(withdrawn.owned,[plot])
 assert.equal(withdrawn.listings[plot],undefined)
 const fresh=await advertise(gardens,seller,plot,1)
 assert.notEqual(fresh.listing,original.listing)
 assert.ok((await other.buy(buyer,original)).error)
 // Aunque vuelva al precio del catastro, la escritura requiere el anuncio vigente.
 const latest=await advertise(gardens,seller,plot,first.price,fresh.listing)
 for(const order of [request(first),{...latest,price:1},{...latest,listing:fresh.listing}]){
  assert.ok((await other.buy(buyer,order)).error)
 }
 const state=await gardens.catalogue(buyer)
 assert.deepEqual(state.owned,[])
 assert.equal(state.coins,2500)
 assert.equal(state.vespino,undefined)
 assert.equal(state.listings[plot].id,latest.listing)
 assert.equal((await gardens.catalogue(seller)).coins,2500-first.price)
})

test('Vega · la venta traspasa la siembra y las regueras, cierra el agua y respeta los almacenes y las motos',integration,async t=>{
 const {users,ids:[seller,buyer],gardens,owners,advance,clock,restart}=await fixture(t)
 const [first,second]=plots,{id:plot,cols:index,gate}=first
 const owner={_id:new ObjectId(seller)},neighbor={_id:new ObjectId(buyer)}
 const tools={hoe:true,shovel:true},stock={tools:{sickle:true},seeds:{melon:3},produce:{lettuce:1}}
 await users.updateOne(owner,{$set:{farmStock:{tools,seeds:{beans:2},produce:{tomato:4}}}})
 await users.updateOne(neighbor,{$set:{farmStock:stock}})
 const original=await gardens.buy(seller,request(first))
 const order=await advertise(gardens,seller,plot,2500)
 const actions=[['till',index],['sow',index],['dig',0],['dig',1],['open',0]]
 for(const [rev,[action,i]] of actions.entries()){
  const result=await gardens.field(seller,{plot,index:i,action,rev,crop:'beans'})
  assert.ok(!result.error,result.error)
 }
 advance(flowMs)
 const before=await gardens.field(seller,{plot}),view=await gardens.nearby(gate.z)
 assert.equal(before.active.plot,plot)
 assert.equal(before.farm.cells[index].watered,dayAt(clock()))
 const sale=await gardens.buy(buyer,order)
 assert.ok(!sale.error,sale.error)
 assert.ok(sale.gift)
 assert.equal(sale.coins,0)
 assert.deepEqual(sale.owned,[plot])
 assert.equal(sale.listings[plot],undefined)
 assert.equal(owners.get(plot),buyer)
 assert.equal((await gardens.nearby(gate.z,view.stamps)).farms[plot].owner,'Juan')
 const restored=await restart(),after=await restored.field(buyer,{plot})
 assert.deepEqual(after.farm.cells,before.farm.cells)
 assert.equal(after.farm.water,null)
 assert.equal(after.active,null)
 assert.deepEqual(after.inventory,stock)
 assert.ok((await restored.field(seller,{plot})).error)
 const former=await users.findOne(owner)
 assert.equal(former.farms?.[plot],undefined)
 assert.ok(!former.irrigation)
 assert.deepEqual(former.farmStock,before.inventory)
 assert.equal(former.coins,2500-first.price+order.price)
 assert.deepEqual((await restored.catalogue(seller)).owned,[])
 assert.equal((await restored.catalogue(buyer)).vespino,sale.vespino)
 const again=await restored.buy(seller,request(second))
 assert.ok(!again.error&&!again.gift)
 assert.equal(again.vespino,original.vespino)
})

test('Vega · dos servidores compiten por una huerta. Solo hay una escritura y un pago por venta',integration,async t=>{
 const {ids:[seller,...buyers],gardens,restart}=await fixture(t)
 const [first]=plots,plot=first.id,other=await restart()
 await gardens.buy(seller,request(first))
 const order=await advertise(gardens,seller,plot,123)
 const results=await Promise.all([gardens.buy(buyers[0],order),other.buy(buyers[1],order)])
 assert.equal(results.filter(r=>!r.error).length,1)
 const index=results.findIndex(r=>!r.error),winner=buyers[index],loser=buyers[1-index]
 const restored=await restart()
 const sold=await restored.catalogue(seller),bought=await restored.catalogue(winner),missed=await restored.catalogue(loser)
 assert.equal(sold.coins,2500-first.price+order.price)
 assert.deepEqual(sold.owned,[])
 assert.deepEqual(bought.owned,[plot])
 assert.equal(bought.coins,2500-order.price)
 assert.deepEqual(missed.owned,[])
 assert.equal(missed.coins,2500)
 assert.equal(missed.vespino,undefined)
 // Dos antiguos propietarios sin huertas deben poder coexistir en el índice único.
 const next=await advertise(restored,winner,plot,order.price)
 assert.ok((await gardens.buy(loser,order)).error)
 const resale=await other.buy(loser,next)
 assert.ok(!resale.error,resale.error)
 assert.deepEqual(resale.owned,[plot])
 assert.equal((await restored.catalogue(winner)).coins,2500)
})

test('Vega · una huerta libre y otra en venta compiten por la segunda plaza. Anunciar no libera plaza',integration,async t=>{
 const {ids:[buyer,seller,neighbor],gardens,restart}=await fixture(t)
 const [first,second,third,fourth]=plots,other=await restart()
 await gardens.buy(buyer,request(first))
 const listed=await advertise(gardens,buyer,first.id,1)
 await other.buy(seller,request(second))
 const sale=await advertise(other,seller,second.id,110),free=request(third)
 const results=await Promise.all([gardens.buy(buyer,free),other.buy(buyer,sale)])
 assert.equal(results.filter(r=>!r.error).length,1)
 const [won,lost]=results[0].error?[sale,free]:[free,sale]
 assert.ok((await gardens.buy(buyer,lost)).error)
 const state=await other.catalogue(buyer)
 assert.deepEqual(state.owned.sort(),[first.id,won.plot])
 assert.equal(state.coins,2500-first.price-won.price)
 assert.equal((await gardens.catalogue(seller)).coins,2500-second.price+(won===sale?sale.price:0))
 const sold=await other.buy(neighbor,listed)
 assert.ok(!sold.error,sold.error)
 const next=await gardens.buy(buyer,lost)
 assert.ok(!next.error,next.error)
 assert.deepEqual(next.owned.sort(),[second.id,third.id])
 assert.equal(next.coins,state.coins+listed.price-lost.price)
 const resale=await advertise(other,neighbor,first.id,50)
 for(const order of [request(fourth),resale]){
  assert.ok((await gardens.buy(buyer,order)).error)
 }
 assert.equal((await other.catalogue(buyer)).coins,next.coins)
 assert.equal((await other.catalogue(neighbor)).listings[first.id].id,resale.listing)
})

test('Vega · dos reventas simultáneas no pueden gastar el mismo saldo',integration,async t=>{
 const {ids:[buyer,seller],gardens,restart}=await fixture(t)
 const [first,second]=plots,other=await restart()
 for(const p of [first,second])await gardens.buy(seller,request(p))
 const a=await advertise(gardens,seller,first.id,1400),b=await advertise(other,seller,second.id,1400)
 const before=await gardens.catalogue(seller)
 const attempts=await Promise.all([gardens.buy(buyer,a),other.buy(buyer,b)])
 assert.equal(attempts.filter(r=>!r.error).length,1)
 const [won,lost]=attempts[0].error?[b,a]:[a,b]
 const state=await other.catalogue(seller),paid=await gardens.catalogue(buyer)
 assert.deepEqual(paid.owned,[won.plot])
 assert.equal(paid.coins,2500-won.price)
 assert.deepEqual(state.owned,[lost.plot])
 assert.equal(state.coins,before.coins+won.price)
 assert.equal(state.listings[lost.plot].id,lost.listing)
 assert.equal(state.listings[won.plot],undefined)
})

test('Vega · la venta de una huerta no cierra el riego de la otra del vendedor',integration,async t=>{
 const {users,ids:[buyer,seller],gardens,restart}=await fixture(t)
 const [first,second]=plots,plot=second.id,other=await restart()
 for(const p of [first,second])await gardens.buy(seller,request(p))
 await users.updateOne({_id:new ObjectId(seller)},{$set:{'farmStock.tools.shovel':true}})
 await gardens.field(seller,{plot,action:'dig',index:0,rev:0})
 const turn=await gardens.field(seller,{plot,action:'open',index:0,rev:1})
 assert.equal(turn.active.plot,plot)
 const ad=await advertise(gardens,seller,first.id,1400)
 assert.ok(!(await other.buy(buyer,ad)).error)
 assert.deepEqual((await other.field(seller,{plot})).active,turn.active)
})

test('Vega · un corte al ingresar el precio no deja la parcela libre ni duplica el pago al reiniciar',integration,async t=>{
 const {users,ids:[seller,buyer,third],gardens,clock,restart}=await fixture(t)
 const [first]=plots,plot=first.id
 await gardens.buy(seller,request(first))
 const ad=await advertise(gardens,seller,plot,360)
 const interrupted=await setupFarms({collection:()=>({
  createIndex:(...args)=>users.createIndex(...args),
  find:(...args)=>users.find(...args),findOne:(...args)=>users.findOne(...args),
  findOneAndUpdate:(...args)=>users.findOneAndUpdate(...args),
  updateMany:(...args)=>users.updateMany(...args),
  async updateOne(...args){
   const result=await users.updateOne(...args)
   if(args[0].vegaPlots===plot&&result.modifiedCount)throw Error('Corte al ingresar el precio')
   return result
  }
 })},clock)
 await assert.rejects(interrupted.buy(buyer,ad),/Corte/)
 assert.equal((await gardens.catalogue(seller)).coins,2500-first.price+ad.price)
 assert.ok((await gardens.buy(third,request(first))).error)
 await Promise.all([restart(),interrupted.retrySales()])
 const resumed=await restart()
 assert.deepEqual((await resumed.catalogue(buyer)).owned,[plot])
 assert.equal((await resumed.catalogue(buyer)).coins,2500-ad.price)
 assert.equal((await resumed.catalogue(seller)).coins,2500-first.price+ad.price)
 assert.equal((await resumed.catalogue(third)).coins,2500)
 assert.equal(await users.countDocuments({'vegaOrders.0':{$exists:true}}),0)
})

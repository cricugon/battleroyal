import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {setupStore} from '../server/store.js'
import {setupFarms} from '../server/farms.js'
import {plots} from '../shared/vega.js'
import {crops,dayAt,ready} from '../shared/farming.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const [first,second,third]=plots
const free=p=>({plot:p.id,price:0})
const paid=p=>({plot:p.id,price:p.price})
const day=86400000

async function fixture(t){
 const client=new MongoClient(uri)
 const db=client.db('vega_trial_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{
  try{await db.dropDatabase()}finally{await client.close()}
 })
 let now=Date.UTC(2026,1,7,10)
 const clock=()=>now,advance=ms=>now+=ms,restart=()=>setupFarms(db,clock)
 const users=db.collection('users'),owner=new ObjectId(),other=new ObjectId()
 // El nombre visible no otorga permisos. Solo cuenta el normalizado de la cuenta.
 await users.insertMany([
  {_id:owner,name:'CuGoN',normalized:'cugon',coins:0},
  {_id:other,name:'cugon',normalized:'vecino',coins:2500}
 ])
 const id=owner.toHexString(),neighbor=other.toHexString()
 const account=()=>users.findOne({_id:owner})
 return {users,id,neighbor,account,clock,advance,restart,gardens:await restart(),store:setupStore(db)}
}

function worker(gardens,id,plot){
 let rev=0
 return async(action,index,crop)=>{
  const request={plot,action,rev}
  if(index!=null)request.index=index
  if(crop)request.crop=crop
  const result=await gardens.field(id,request)
  assert.ok(!result.error,action+' · '+result.error)
  if(action)rev++
  assert.equal(result.farm?.rev??result.rev,rev)
  return result
 }
}

test('Prueba agrícola · la identidad de Mongo concede una sola escritura gratuita, incluso en dos procesos',integration,async t=>{
 const {id,neighbor,gardens,restart,account,users}=await fixture(t)
 // Un segundo intento gratis tampoco puede convertirse en una compra de pago.
 await users.updateOne({_id:new ObjectId(id)},{$set:{coins:2500}})
 const start=await gardens.catalogue(id)
 assert.equal(start.farmTest,true)
 assert.equal(start.testPlot,null)
 assert.ok(!(await gardens.catalogue(neighbor)).farmTest)
 const forged={farmTest:true,normalized:'cugon',testPlot:first.id}
 assert.ok((await gardens.buy(neighbor,{...free(first),...forged})).error)
 assert.ok(!(await gardens.buy(neighbor,paid(third))).error)
 assert.ok((await gardens.buy(id,free(third))).error)
 const other=await restart()
 const receipts=await Promise.all([gardens.buy(id,free(first)),other.buy(id,free(second))])
 assert.equal(receipts.filter(r=>!r.error).length,1)
 assert.equal(receipts.filter(r=>r.gift).length,1)
 const [won,spare]=receipts[0].error?[second,first]:[first,second]
 const restored=await (await restart()).catalogue(id)
 assert.deepEqual(restored.owned,[won.id])
 assert.equal(restored.testPlot,won.id)
 assert.equal(restored.owners[won.id],'CuGoN')
 assert.ok(['red','blue','black'].includes(restored.vespino))
 assert.ok((await gardens.buy(id,free(won))).error)
 assert.ok((await other.buy(id,free(spare))).error)
 assert.ok((await other.buy(neighbor,paid(won))).error)
 for(const plot of [won.id,third.id]){
  const q={plot,action:'advanceDay',rev:0,...forged}
  assert.ok((await gardens.field(neighbor,q,{id:neighbor,...forged})).error)
 }
 assert.equal((await account()).coins,2500)
 assert.equal((await gardens.catalogue(neighbor)).coins,2500-third.price)
})

test('Prueba agrícola · avance por revisión, secado, persistencia y aislamiento de las huertas reales',integration,async t=>{
 const {users,id,neighbor,gardens,clock,restart,account,advance}=await fixture(t)
 const real={tools:{hoe:true,shovel:true},seeds:{beans:3},produce:{beans:5}}
 const trial={tools:{hoe:true,can:true},seeds:{beans:1}}
 await users.updateOne({_id:new ObjectId(id)},{$set:{coins:first.price,farmStock:real,farmTestStock:trial}})
 assert.ok(!(await gardens.buy(id,paid(first))).error)
 assert.ok(!(await gardens.buy(id,free(second))).error)
 assert.ok(!(await gardens.buy(neighbor,paid(third))).error)
 const plot=second.id,work=worker(gardens,id,plot)
 const regular=worker(gardens,id,first.id)
 await regular('till',0)
 await regular('sow',0,'beans')
 assert.ok((await gardens.field(id,{plot:first.id,action:'advanceDay',rev:2})).error)
 await regular('dig',first.cols)
 const realFlow=await regular('open',first.cols)
 await work('till',0)
 await work('sow',0,'beans')
 const q={plot,action:'advanceDay'}
 assert.ok((await gardens.field(id,q)).error)
 const process2=await restart()
 const attempts=await Promise.all([gardens,process2].map(g=>g.field(id,{...q,rev:2})))
 assert.equal(attempts.filter(r=>!r.error).length,1)
 const initial=dayAt(clock())
 const next=attempts.find(r=>!r.error).farm
 assert.equal(next.day,initial+1)
 assert.equal(next.testDays,1)
 assert.equal(next.cells[0].growth,0)
 assert.ok((await gardens.field(id,{...q,rev:2})).error)
 for(let rev=3;rev<=5;rev++){
  const result=await process2.field(id,{...q,rev})
  assert.ok(!result.error,result.error)
  assert.equal(result.farm.testDays,rev-1)
 }
 const restored=await restart()
 const field=await restored.field(id,{plot})
 assert.equal(field.farm.cells[0].type,'dry')
 assert.equal(field.farm.testDays,4)
 assert.equal(field.farm.day,initial+4)
 assert.equal(field.inventory.seeds.beans,0)
 const ordinary=await regular()
 assert.deepEqual(ordinary.active,realFlow.active)
 assert.equal(ordinary.farm.cells[0].watered,null)
 assert.equal(ordinary.farm.cells[0].type,'crop')
 assert.equal(ordinary.farm.day,initial)
 assert.equal(ordinary.inventory.seeds.beans,2)
 assert.equal((await restored.field(neighbor,{plot:third.id})).farm.day,initial)
 const user=await account()
 assert.equal(user.farmStock.produce.beans,5)
 assert.equal(user.farmStock.tools.can,undefined)
 assert.equal(user.farmTestStock.tools.can,true)
 assert.equal(user.farmTestStock.seeds.beans,0)
 assert.equal(user.farmTestPlot,second.id)
 advance(day)
 assert.equal((await restored.field(id,{plot})).farm.day,initial+5)
 const tomorrow=await regular()
 assert.equal(tomorrow.farm.day,initial+1)
 assert.equal(tomorrow.farm.cells[0].growth,1)
})

test('Prueba agrícola · el salto completa la reguera, riega hasta el extremo y libera solo su turno',integration,async t=>{
 const {users,id,neighbor,gardens,clock,advance,restart,account}=await fixture(t)
 const stock={tools:{hoe:true,shovel:true},seeds:{beans:3}}
 await users.updateOne({_id:new ObjectId(id)},{$set:{farmTestStock:stock}})
 await users.updateOne({_id:new ObjectId(neighbor)},{$set:{farmStock:stock}})
 await gardens.buy(id,free(first))
 await gardens.buy(neighbor,paid(second))
 const work=worker(gardens,id,first.id),ordinary=worker(gardens,neighbor,second.id)
 const row=first.cols
 for(const i of [0,1,2])await work('dig',i)
 for(const i of [row,row+2,row+4]){
  await work('till',i)
  await work('sow',i,'beans')
 }
 await ordinary('dig',0)
 await ordinary('open',0)
 await work('open',0)
 advance(15000)
 const running=()=>users.countDocuments({'irrigation.until':{$gt:clock()}})
 assert.equal(await running(),2)
 const irrigated=await work('advanceDay')
 assert.equal(irrigated.active,null)
 assert.equal(irrigated.farm.water,null)
 assert.equal(await running(),1)
 assert.ok((await ordinary()).active)
 assert.ok(!(await account()).irrigation)
 for(const index of [row,row+2]){
  assert.equal(irrigated.farm.cells[index].growth,1)
  assert.equal(irrigated.farm.cells[index].watered,dayAt(clock()))
 }
 assert.equal(irrigated.farm.cells[row+4].growth,0)
 const restored=await restart()
 const view=await restored.nearby(first.gate.z)
 assert.equal(view.farms[first.id].cells[row+2].growth,1)
 assert.equal(view.farms[first.id].day,dayAt(clock())+1)
 const again=await work('open',0)
 assert.equal(again.active.until,clock()+90000)
 assert.equal((await work('advanceDay')).farm.cells[row+2].growth,2)
})

test('Prueba agrícola · los ocho cultivos y sus rebrotes llegan al mostrador a precio real sin generar saldo',integration,async t=>{
 const {id,store,gardens,account,clock}=await fixture(t)
 const plot=first.id,work=worker(gardens,id,plot)
 assert.ok(!(await gardens.buy(id,free(first))).error)
 let version=0
 const trade=async(item,sell=false,count=1)=>{
  const receipt=await store.trade(id,{id:item,count,sell,version},{id},undefined,'super')
  assert.ok(!receipt.error,item+' · '+receipt.error)
  assert.equal(receipt.farmTest,true)
  assert.equal(receipt.coins,0)
  assert.equal(receipt.storeVersion,++version)
  return receipt
 }
 for(const tool of ['hoe','sickle','can'])await trade('tool-'+tool)
 const keys=Object.keys(crops)
 assert.equal(keys.length,8)
 for(const [index,crop] of keys.entries()){
  await trade('seed-'+crop)
  await work('till',index)
  await work('sow',index,crop)
 }
 const last=Math.max(...Object.values(crops).map(c=>c.days+(c.harvests-1)*c.regrow))
 for(let day=1;day<=last;day++){
  const before=await work()
  for(const key of Object.keys(before.farm.cells))await work('water',Number(key))
  const {farm}=await work('advanceDay')
  assert.equal(farm.day,dayAt(clock())+day)
  assert.equal(farm.testDays,day)
  for(const [key,cell] of Object.entries(farm.cells)){
   const index=Number(key),crop=keys[index],spec=crops[crop]
   assert.equal(cell.crop,crop)
   const due=day===spec.days+spec.regrow*cell.harvests
   assert.equal(ready(cell),due)
   if(due){
    const result=await work('harvest',index)
    assert.equal(result.inventory.produce[crop],spec.yield*(cell.harvests+1))
   }
  }
 }
 const picked=await work()
 assert.deepEqual(picked.farm.cells,{})
 for(const [crop,spec] of Object.entries(crops)){
  let left=spec.yield*spec.harvests
  assert.equal(picked.inventory.produce[crop],left)
  while(left){
   const count=left>=5?5:1
   const receipt=await trade('produce-'+crop,true,count)
   left-=count
   assert.equal(receipt.farmStock.produce[crop],left)
   const ticket=(await account()).storeReceipts.at(-1)
   assert.equal(ticket.unitPrice,spec.sell)
   assert.equal(ticket.count,count)
   assert.equal(ticket.delta,0)
   assert.equal(ticket.farmTest,true)
  }
 }
 const user=await account()
 assert.equal(user.coins,0)
 assert.equal(user.farmStock,undefined)
 assert.equal(user.farmVersion,version+1+picked.farm.rev)
})

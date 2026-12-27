import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {setupStore} from '../server/store.js'
import {setupFarms} from '../server/farms.js'
import {plots,cellSize} from '../shared/vega.js'
import {dayAt,ready} from '../shared/farming.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const request=plot=>({plot:plot.id,price:plot.price})
async function fixture(t){
 const client=new MongoClient(uri)
 const db=client.db('vega_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{
  try{await db.dropDatabase()}finally{await client.close()}
 })
 let now=Date.UTC(2026,1,7,10)
 const clock=()=>now,advance=ms=>now+=ms,restart=()=>setupFarms(db,clock)
 const users=db.collection('users'),people=['Rosa','Juan','Alba','Mario'].map(name=>({_id:new ObjectId(),name,coins:2500}))
 await users.insertMany(people)
 const ids=people.map(p=>p._id.toHexString())
 return {users,ids,clock,advance,restart,gardens:await restart(),store:setupStore(db)}
}

test('Vega · el fin de las pruebas conserva propiedad, aperos y regueras sin convertir frutos en saldo',integration,async t=>{
 const {users,ids,restart,clock,store}=await fixture(t)
 const [id,other]=ids,_id=new ObjectId(id),plot=plots[4].id,second=plots[2].id
 const day=dayAt(clock()),water={start:clock(),path:[0,1,2],cursor:0}
 const irrigation={slot:1,plot,until:clock()+90000}
 const cells={0:{type:'ditch'},1:{type:'ditch'},2:{type:'ditch'},8:{type:'soil'},9:{type:'dry'},
  10:{type:'crop',crop:'melon',day:day+9,growth:7,harvests:0,watered:day+9}}
 const real={rev:4,cells:{5:{type:'crop',crop:'tomato',day,watered:day,growth:2,harvests:0}},day,water:null}
 await users.updateOne({_id},{$set:{normalized:'cugon',farmVersion:15,storeVersion:7,
  vegaPlots:[plot,second],vespino:'black',farmTestPlot:plot,irrigation,
  farms:{[plot]:{rev:8,cells,water,day:day+9,testDays:9},[second]:real},
  farmTestStock:{tools:{hoe:true,can:true,sickle:true},seeds:{melon:88},produce:{melon:25}},
  farmStock:{tools:{shovel:true},seeds:{beans:3},produce:{tomato:2}}}})
 const neighbor={_id:new ObjectId(other)}
 await users.updateOne(neighbor,{$set:{name:'cugon',normalized:'vecino',farmTestStock:{tools:{hoe:true}}}})
 const before=await users.findOne(neighbor)
 const [gardens]=await Promise.all([restart(),restart()])
 const saved=await users.findOne({_id})
 assert.deepEqual(await users.findOne(neighbor),before)
 assert.deepEqual(saved.vegaPlots,[plot,second])
 assert.equal(saved.vespino,'black')
 assert.equal(saved.coins,2500)
 assert.equal(saved.farmVersion,16)
 assert.equal(saved.storeVersion,8)
 assert.ok(!('farmTestStock' in saved)&&!('farmTestPlot' in saved))
 assert.deepEqual(saved.farms[second],real)
 assert.deepEqual(saved.irrigation,irrigation)
 assert.deepEqual(saved.farms[plot],{rev:9,day,water,cells:{...cells,9:{type:'soil'},10:{type:'soil'}}})
 assert.deepEqual(saved.farmStock,{tools:{hoe:true,can:true,shovel:true,sickle:true},seeds:{beans:3},produce:{tomato:2}})
 const list=await gardens.catalogue(id)
 assert.equal(list.farmTest,undefined)
 assert.ok((await gardens.buy(id,{plot:plots[0].id,price:0})).error)
 for(const index of [undefined,8]){
  assert.ok((await gardens.field(id,{plot,index,action:'advanceDay',rev:9})).error)
 }
 const player={id,bag:{}}
 for(const order of [
  {id:'seed-beans',sell:false,version:7,count:1},
  {id:'produce-melon',sell:true,version:8,count:1}
 ])assert.ok((await store.trade(id,order,player)).error)
 assert.deepEqual(await users.findOne({_id}),saved)
})

test('Vega · la antigua cuenta de pruebas compra, espera días reales y cobra como cualquier hortelano',integration,async t=>{
 const {users,ids,restart,advance,store}=await fixture(t)
 const id=ids[0],_id=new ObjectId(id),plot=plots[0].id,player={id,bag:{}}
 await users.updateOne({_id},{$set:{normalized:'cugon',coins:5,vegaPlots:[plot],vespino:'blue',
  farmTestPlot:plot,farms:{[plot]:{cells:{},rev:0,water:null,testDays:23}},
  farmTestStock:{tools:{hoe:true,can:true,sickle:true}}}})
 const gardens=await restart()
 const trade=(version,sell,shop)=>store.trade(id,{id:sell?'produce-beans':'seed-beans',version,
  count:sell?5:1,sell},player,randomUUID(),shop)
 const bought=await trade(1,false,'estanco')
 assert.equal(bought.coins,0)
 assert.equal(bought.farmStock.seeds.beans,1)
 assert.ok((await trade(2,false,'super')).error)
 const work=(action,rev)=>gardens.field(id,{plot,index:10,action,rev,crop:'beans'})
 for(const [rev,action] of ['till','sow','water'].entries())assert.ok(!(await work(action,rev+1)).error)
 assert.ok((await work('harvest',4)).error)
 await restart()
 assert.equal((await gardens.field(id,{plot})).farm.cells[10].growth,0)
 for(let day=1;day<=3;day++){
  advance(86400000)
  assert.ok(!(await work(day===3?'harvest':'water',day+3)).error)
 }
 const sold=await trade(2,true,'super')
 assert.equal(sold.coins,25)
 assert.equal(sold.farmStock.produce.beans,0)
 assert.equal((await store.read(id)).farmTest,undefined)
 assert.ok((await trade(3,true,'estanco')).error)
 assert.equal((await users.findOne({_id})).coins,25)
})

test('Vega · una carrera por la misma escritura solo cobra al único propietario',integration,async t=>{
 const {users,ids,gardens,restart}=await fixture(t)
 const first=plots[0],order=request(first),other=await restart()
 assert.deepEqual((await gardens.catalogue(ids[0])).owners,{})
 for(const bad of [{...order,price:1},{...order,plot:'V00'},{...order,plot:{$ne:''}}]){
  assert.ok((await gardens.buy(ids[0],bad)).error)
 }
 const attempts=await Promise.all(ids.map((id,i)=>(i%2?gardens:other).buy(id,order)))
 assert.equal(attempts.filter(r=>!r.error).length,1)
 const winner=ids[attempts.findIndex(r=>!r.error)],neighbor=ids.find(id=>id!==winner)
 assert.ok((await gardens.buy(winner,order)).error)
 assert.ok((await other.buy(neighbor,order)).error)
 const owner=await users.findOne({_id:new ObjectId(winner)})
 assert.equal(owner.coins,2500-first.price)
 assert.equal(await users.countDocuments({coins:2500}),3)
 const catalogue=await other.catalogue(neighbor)
 assert.deepEqual(catalogue.owners,{[first.id]:owner.name})
 assert.deepEqual(catalogue.owned,[])
 for(const action of [undefined,'dig','sow','harvest','open']){
  const result=await gardens.field(neighbor,{plot:first.id,index:0,rev:0,action})
  assert.ok(result.error)
  assert.ok(!result.farm&&!result.inventory)
 }
 await users.updateOne({_id:new ObjectId(neighbor)},{$set:{coins:plots[1].price-1}})
 assert.ok((await gardens.buy(neighbor,request(plots[1]))).error)
 assert.deepEqual((await gardens.catalogue(neighbor)).owned,[])
})

test('Vega · el primer Vespino es único incluso con dos escrituras simultáneas y se conserva al reiniciar',integration,async t=>{
 const {users,ids,gardens,restart}=await fixture(t)
 const [buyer,legacy,visitor]=ids,other=await restart()
 const [first,second,old]=plots
 const receipts=await Promise.all([gardens.buy(buyer,request(first)),other.buy(buyer,request(second))])
 assert.ok(receipts.every(r=>!r.error))
 assert.equal(receipts.filter(r=>r.gift).length,1)
 const color=receipts[0].vespino
 assert.ok(['red','blue','black'].includes(color))
 assert.equal(receipts[1].vespino,color)
 const owner=await gardens.catalogue(buyer)
 assert.deepEqual(owner.owned.sort(),[first.id,second.id])
 assert.equal(owner.coins,2500-first.price-second.price)
 const oldAccount={vegaPlots:[old.id],farmVersion:7,farmStock:{seeds:{melon:9}},coins:320}
 const _id=new ObjectId(legacy)
 await users.updateOne({_id},{$set:oldAccount})
 const restored=await restart()
 assert.equal((await restored.catalogue(buyer)).vespino,color)
 assert.equal((await restored.catalogue(visitor)).vespino,undefined)
 const given=(await restored.catalogue(legacy)).vespino
 assert.ok(['red','blue','black'].includes(given))
 const projection={_id:0,coins:1,vegaPlots:1,farmVersion:1,farmStock:1,vespino:1}
 assert.deepEqual(await users.findOne({_id},{projection}),{...oldAccount,vespino:given})
 assert.equal((await (await restart()).catalogue(legacy)).vespino,given)
})

test('Vega · tres turnos compartidos entre servidores, uno por cuenta, con cierre manual y automático',integration,async t=>{
 const {users,ids,gardens,clock,advance,restart}=await fixture(t)
 await users.updateMany({},{$set:{'farmStock.tools.shovel':true}})
 const spare=plots[4].id
 const other=await restart()
 for(let i=0;i<5;i++){
  const id=ids[i%4]
  assert.ok(!(await gardens.buy(id,request(plots[i]))).error)
  const dig=await gardens.field(id,{plot:plots[i].id,action:'dig',index:0,rev:0})
  assert.ok(!dig.error,dig.error)
 }
 const open=(i,plot=plots[i].id)=>({plot,action:'open',index:0,rev:1})
 const first=await gardens.field(ids[0],open(0))
 assert.equal(first.active.until,clock()+30000)
 assert.ok((await other.field(ids[0],open(0,spare))).error)
 const more=await Promise.all([1,2,3].map(i=>(i%2?other:gardens).field(ids[i],open(i))))
 assert.equal(more.filter(r=>!r.error).length,2)
 const waiting=1+more.findIndex(r=>r.error)
 assert.match(more[waiting-1].error,/tres/)
 const running=()=>users.countDocuments({'irrigation.until':{$gt:clock()}})
 assert.equal(await running(),3)
 const refreshed=await restart()
 const closed=await refreshed.field(ids[0],{plot:plots[0].id,index:0,action:'close',rev:2})
 assert.equal(closed.active,null)
 assert.equal(closed.farm.water,null)
 assert.ok(!(await refreshed.field(ids[waiting],open(waiting))).error)
 advance(29999)
 assert.ok((await refreshed.field(ids[0],open(0,spare))).error)
 assert.equal(await running(),3)
 advance(1)
 assert.ok(!(await refreshed.field(ids[0],open(0,spare))).error)
 assert.equal(await running(),1)
 const done=await gardens.field(ids[waiting],{plot:plots[waiting].id})
 assert.equal(done.active,null)
 assert.equal(done.farm.water,null)
})

test('Vega · el alcance se mide al centro de la casilla y el agua solo se controla en su propia boca',integration,async t=>{
 const {users,ids,gardens}=await fixture(t)
 const [id]=ids,[parcel]=plots,{id:plot,x,z,cols}=parcel
 await gardens.buy(id,request(parcel))
 await users.updateOne({_id:new ObjectId(id)},{$set:{'farmStock.tools.shovel':true}})
 const player={x:x+cellSize/2,z:z+cellSize/2}
 const act=(action,index,rev)=>gardens.field(id,{plot,action,index,rev},player)
 assert.ok((await act('dig','0',0)).error)
 assert.ok((await act('dig',cols*2+1,0)).error) // Diagonal de más de cinco metros.
 assert.ok(!(await act('dig',0,0)).error)
 assert.ok(!(await act('dig',1,1)).error)
 assert.ok(!(await act('dig',2,2)).error) // Exactamente cinco metros.
 assert.ok((await act('open',1,3)).error)
 assert.ok(!(await act('open',0,3)).error)
 assert.ok((await act('close',undefined,4)).error)
 assert.ok((await act('close',1,4)).error)
 player.x+=5.01
 assert.ok((await act('close',0,4)).error)
 assert.ok((await gardens.field(id,{plot})).active)
 player.x-=.02
 assert.equal((await act('close',0,4)).active,null)
})

test('Vega · la huerta se ve desde el camino y conserva cosecha, regueras y almacén tras reiniciar',integration,async t=>{
 const {ids,gardens,clock,advance,restart,store}=await fixture(t)
 const [id]=ids,[parcel]=plots,{id:plot,cols:index,gate}=parcel
 const player={id}
 await gardens.buy(id,request(parcel))
 let version=0,rev=0
 for(const item of ['tool-hoe','tool-shovel','tool-sickle','seed-beans']){
  const buy=await store.trade(id,{id:item,count:1,version:version++,sell:false},player)
  assert.ok(!buy.error,buy.error)
 }
 const field=(action,i=index)=>gardens.field(id,{plot,action,index:i,rev,crop:'beans'})
 const till=await field('till')
 assert.ok(!till.error)
 assert.ok((await field('sow')).error) // Vista anterior a la azada.
 assert.equal((await store.read(id)).farmStock.seeds.beans,1)
 rev++
 const sow=await Promise.all([field('sow'),field('sow')])
 assert.equal(sow.filter(r=>!r.error).length,1)
 rev++
 assert.ok(!(await field('dig',0)).error)
 rev++
 const water=await field('open',0)
 assert.ok(!water.error)
 rev++
 const view=await gardens.nearby(gate.z)
 assert.equal(view.farms[plot].owner,'Rosa')
 assert.equal(view.farms[plot].cells[index].crop,'beans')
 assert.equal(view.farms[plot].cells[index].watered,null)
 assert.ok(!view.farms[plot].inventory&&!view.farms[plot].coins)
 assert.deepEqual((await gardens.nearby(gate.z,view.stamps)).farms,{})
 assert.deepEqual((await gardens.nearby(plots.at(-1).gate.z)).farms,{})
 advance(30000)
 const restored=await restart()
 const wet=await restored.nearby(gate.z,view.stamps)
 assert.equal(wet.farms[plot].cells[index].watered,dayAt(clock()))
 for(let day=1;day<=2;day++){
  advance(86400000)
  const next=await restored.field(id,{plot,action:'open',index:0,rev:rev++})
  assert.equal(next.farm.cells[index].growth,day)
 }
 advance(86400000)
 const before=await field()
 assert.ok(ready(before.farm.cells[index]))
 assert.equal(before.inventory.seeds.beans,0)
 const harvest=await Promise.all([field('harvest'),restored.field(id,{plot,index,action:'harvest',rev})])
 assert.equal(harvest.filter(r=>!r.error).length,1)
 const picked=await (await restart()).field(id,{plot})
 assert.equal(picked.inventory.produce.beans,5)
 assert.ok(!picked.farm.cells[index])
 const balance=await store.read(id)
 const sale=await store.trade(id,{id:'produce-beans',sell:true,version,count:5},player,randomUUID(),'estanco')
 assert.equal(sale.coins,balance.coins+25)
 assert.equal((await field()).inventory.produce.beans,0)
})

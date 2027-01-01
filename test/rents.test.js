import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {plots} from '../shared/vega.js'
import {dayAt} from '../shared/farming.js'
import {navaPlots} from '../shared/nava.js'
import {yieldQuote} from '../shared/navaCrops.js'
import {setupRents,compensation} from '../server/rents.js'
import {setupFarms} from '../server/farms.js'
import {setupSecano} from '../server/navaCrops.js'
import {setupNavaMarket} from '../server/navaMarket.js'

const uri=process.env.MONGO_TEST_URI,day=86400000
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:30000}
const garden=plots[0].id,field=navaPlots[0].id

async function setup(t){
 const client=new MongoClient(uri),db=client.db('rents_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users')
 let now=Date.UTC(2026,1,7,10)
 const clock=()=>now,advance=ms=>now+=ms
 const people=['Alba','Mario','César','Ana'].map(name=>({_id:new ObjectId(),name,coins:50000,missions:{nava:{runs:1}}}))
 await users.insertMany(people)
 const ids=people.map(p=>String(p._id)),[owner,tenant]=ids
 const players=new Map(ids.map(id=>[id,{id,navaUnlocked:true,connected:true}]))
 const events=[],match={players,emit:(...args)=>events.push(args),notice:()=>{},missionFor:()=>null,
  publicCoins:{board:(_,op)=>op()}}
 const farms=await setupFarms(db,clock),market=await setupNavaMarket(users)
 const secano=()=>setupSecano(users,match,clock)
 const restart=()=>setupRents(users,match,null,clock)
 const rents=restart()
 const read=id=>users.findOne({_id:new ObjectId(id)})
 const edit=(id,change)=>users.updateOne({_id:new ObjectId(id)},{$set:change})
 async function list(parcel,daily=10,percent=20,landlord=owner){
  const plot=parcel.id,zone=plot.startsWith('N')?'nava':'vega'
  const land=zone==='nava'?market:farms
  const buy=await land.buy(landlord,{plot,price:parcel.price})
  assert.ifError(buy.error)
  assert.ifError(await rents.request(landlord,{action:'list',plot,daily,percent}))
  const data=await rents.catalogue(tenant,zone,buy)
  assert.equal(data.rents[plot].daily,daily)
  return {plot,listing:data.rents[plot].id}
 }
 async function lease(...args){
  const q=await list(...args)
  assert.ifError(await rents.request(tenant,{...q,action:'take'}))
  return q
 }
 return {users,owner,tenant,ids,clock,advance,read,edit,match,rents,list,lease,farms,market,secano,restart}
}

test('Rento · dos vecinos compiten por una huerta, solo uno firma y el dueño conserva el título',integration,async t=>{
 const {owner,tenant,ids,rents,read,list,farms,restart}=await setup(t)
 const q=await list(plots[0])
 const take={...q,action:'take'}
 assert.ok(await rents.request(owner,take))
 assert.ok(await rents.request(tenant,{...q,action:'withdraw'}))
 assert.ok(await rents.request(tenant,{...take,listing:randomUUID()}))
 assert.ok((await farms.listSale(owner,{plot:garden,price:123})).error)
 assert.ok((await farms.field(owner,q)).error)
 const contenders=[tenant,ids[2]]
 const outcomes=await Promise.all(contenders.map(id=>restart().request(id,take)))
 assert.equal(outcomes.filter(v=>!v).length,1)
 const winner=contenders[outcomes.findIndex(v=>!v)],other=contenders.find(id=>id!==winner)
 assert.deepEqual((await read(owner)).vegaPlots,[garden])
 assert.deepEqual((await read(winner)).vegaRented,[garden])
 assert.equal((await read(winner)).vegaPlots,undefined)
 assert.equal((await read(winner)).vespino,undefined)
 assert.ok((await farms.field(owner,q)).error)
 assert.ok((await farms.field(other,q)).error)
 assert.equal((await farms.field(winner,q)).rent.percent,20)
 assert.equal((await farms.nearby(plots[0].gate.z)).farms[garden].owner,'Alba')
 assert.ok(await rents.request(owner,{...q,action:'withdraw'}))
 assert.ok(await rents.request(other,{...q,action:'cancel',compensation:0}))
 assert.ok(await rents.request(owner,{...q,action:'leave'}))
 assert.ifError(await rents.request(winner,{...q,action:'leave'}))
 assert.ok((await farms.field(winner,q)).error)
 assert.ifError((await farms.field(owner,q)).error)
 assert.ifError((await farms.listSale(owner,{plot:garden,price:123})).error)
})

test('Rento · solo el inquilino puede retirar una mata y no se genera comisión',integration,async t=>{
 const {owner,tenant,read,lease,edit,clock,farms}=await setup(t)
 await lease(plots[0],0,20)
 const plant={type:'crop',crop:'beans',day:dayAt(clock()),growth:1,watered:null,harvests:0}
 await edit(tenant,{['farms.'+garden+'.cells.1']:plant,'farmStock.tools.sickle':true})
 const {farm,inventory}=await farms.field(tenant,{plot:garden})
 const q={plot:garden,action:'uproot',index:1,rev:farm.rev}
 assert.ok((await farms.field(owner,q)).error)
 const result=await farms.field(tenant,q)
 assert.ifError(result.error)
 assert.equal(result.rent.percent,20)
 assert.equal(result.cell,null)
 const account=await read(tenant)
 assert.equal(account.rentProduce,undefined)
 assert.deepEqual(account.farmStock,inventory)
 assert.equal(compensation(plots[0],account.farms[garden],clock()),0)
})

test('Rento · anuncios caducados, términos inválidos, muebles y cosecha impiden cambiar de manos',integration,async t=>{
 const {owner,tenant,rents,read,list,farms,edit,clock}=await setup(t)
 const q=await list(plots[0])
 assert.ifError(await rents.request(owner,{...q,action:'withdraw'}))
 assert.ok(await rents.request(tenant,{...q,action:'take'}))
 const publish=(percent,daily)=>rents.request(owner,{plot:garden,action:'list',percent,daily})
 for(const [a,b] of [[0,0],[-1,0],[101,1],[1.2,0],[1,-1],[0,2.1],['10',0],[10,plots[0].price+1]])assert.ok(await publish(a,b))
 await edit(owner,{['farms.'+garden+'.furniture']:[{kind:'shed'}]})
 assert.ok(await publish(25,1))
 await edit(owner,{['farms.'+garden]:{rev:2,cells:{0:{type:'crop',crop:'beans',growth:1,day:dayAt(clock())}}}})
 assert.ok(await publish(25,1))
 assert.deepEqual((await read(owner)).vegaLeased,[])
 assert.ifError((await farms.listSale(owner,{plot:garden,price:900})).error)
 assert.ok(await publish(25,20))
})

test('Rento · no consume cupo y permite más de dos alquileres en cada zona',integration,async t=>{
 const {tenant,ids,read,lease,farms,market}=await setup(t)
 for(const [all,board,owned,rented] of [[plots,farms,'vegaPlots','vegaRented'],[navaPlots,market,'navaOwned','navaRented']]){
  for(const p of all.slice(3,5))assert.ifError((await board.buy(tenant,{plot:p.id,price:p.price})).error)
  for(const [i,p] of all.slice(0,3).entries())await lease(p,0,20,ids[i===2?2:0])
  const row=await read(tenant)
  assert.equal(row[owned].length,2)
  assert.deepEqual(row[rented],all.slice(0,3).map(p=>p.id))
  assert.ok((await board.buy(tenant,{plot:all[5].id,price:all[5].price})).error)
 }
})

test('Rento · saldo negativo, recuperación y dos descubiertos seguidos con cultivos y sin conexión',integration,async t=>{
 const {owner,tenant,read,lease,edit,advance,clock,rents,restart,match}=await setup(t)
 await lease(plots[0],100,0)
 const base=(await read(owner)).coins
 await edit(tenant,{coins:30})
 match.players.clear()
 advance(day-1)
 await rents.sweep()
 assert.equal((await read(tenant)).coins,30)
 advance(1)
 await Promise.all([rents.sweep(),restart().sweep()])
 assert.equal((await read(tenant)).coins,-70)
 assert.equal((await read(owner)).coins,base+100)
 assert.equal((await read(tenant)).leases[garden].missed,true)
 await edit(tenant,{coins:100})
 advance(day)
 await restart().sweep()
 assert.equal((await read(tenant)).leases[garden].missed,false)
 const plant={type:'crop',crop:'tomato',day:dayAt(clock()),growth:2,watered:null,harvests:0}
 await edit(tenant,{['farms.'+garden+'.cells.1']:plant})
 advance(2*day)
 await restart().sweep()
 await rents.sweep()
 const previous=await read(tenant),current=await read(owner)
 assert.equal(previous.coins,-100)
 assert.deepEqual(previous.vegaRented,[])
 assert.deepEqual(current.vegaLeased,[])
 assert.deepEqual(current.farms[garden].cells[1],plant)
 assert.equal(previous.farms?.[garden],undefined)
 assert.equal(current.coins,base+300)
 assert.deepEqual(previous.walletPending.map(r=>r.amount),[-100,-100,-100])
 assert.equal(current.walletPending.filter(r=>r.label.includes('Cuota diaria')).length,3)
})

test('Rento · indemnización de huerta según riegos, sin dinero o sin confirmar se mantiene el contrato',integration,async t=>{
 const {owner,tenant,read,lease,edit,clock,rents,farms,restart}=await setup(t)
 const q=await lease(plots[0],0,20)
 const plant={type:'crop',crop:'lettuce',day:dayAt(clock()),growth:2,watered:null,harvests:0}
 await edit(tenant,{['farms.'+garden+'.cells']:{1:plant,2:{type:'dry'},3:{type:'soil'}}})
 const page=await rents.catalogue(owner,'vega',await farms.catalogue(owner))
 assert.equal(page.rents[garden].compensation,6+18)
 const cancel={...q,action:'cancel',compensation:24}
 await edit(owner,{coins:23})
 assert.match(await rents.request(owner,cancel),/saldo/)
 assert.ifError((await farms.field(tenant,q)).error)
 await edit(owner,{coins:24})
 assert.ok(await rents.request(owner,{...cancel,compensation:23}))
 assert.equal((await read(owner)).coins,24)
 const results=await Promise.all([rents.request(owner,cancel),restart().request(owner,cancel)])
 assert.equal(results.filter(v=>!v).length,1)
 await restart().sweep()
 assert.equal((await read(tenant)).coins,50024)
 assert.equal((await read(owner)).coins,0)
 assert.deepEqual((await read(owner)).farms[garden].cells[1],plant)
 assert.ok(await rents.request(owner,cancel))
 assert.ok((await farms.field(tenant,q)).error)
})

test('Rento · La Nava, consumo del equipo propio, cosecha, venta neta y cancelación al madurar',integration,async t=>{
 const {owner,tenant,read,lease,edit,clock,rents,advance,market,match,secano}=await setup(t)
 const plot=navaPlots[0],q=await lease(plot,0,30)
 assert.ok((await market.listSale(owner,{plot:field,price:15})).error)
 const p=match.players.get(tenant),[x,z]=plot.center
 Object.assign(p,{x,z,yaw:0})
 const tractor={tractors:['nava'],tools:['plow','sow','tank','harvest'],selected:'nava',rev:0,stock:{barley:plot.area,pig:plot.area}}
 await edit(tenant,{navaGear:tractor})
 const session=await secano()
 assert.equal(session.state[field].owner,'Alba')
 assert.equal(session.state[field].tenant,'Mario')
 const view=()=>session.work(p,{plot:field})
 const action=async(action,choice)=>{
  const before=await view()
  const result=await session.work(p,{plot:field,action,choice,rev:before.field.rev,gearRev:before.gear.rev})
  assert.ifError(result.error)
  advance(11000)
  return result
 }
 const start=(await read(owner)).coins
 await action('plow')
 const sow=await action('sow','barley')
 assert.equal(sow.gear.stock.barley??0,0)
 assert.equal(sow.rent.percent,30)
 const feed=await action('feed','pig')
 const quote=yieldQuote(plot,'barley','pig')
 assert.equal(compensation(plot,feed.field,feed.field.readyAt-9*3600000),quote.seed+Math.round(quote.gross/2))
 advance(feed.field.readyAt-clock())
 await action('harvest')
 const ready=await rents.catalogue(owner,'nava',await market.catalogue(owner))
 assert.equal(ready.rents[field].compensation,quote.seed+quote.gross)
 const sales=await action('sell'),fee=Math.round(quote.gross*.3)
 assert.equal(sales.commission,fee)
 assert.equal(sales.amount,quote.gross-fee)
 assert.equal((await read(owner)).coins,start+fee)
 assert.equal((await read(tenant)).coins,50000+quote.gross-fee)
 assert.ifError(await rents.request(owner,{...q,action:'cancel',compensation:0}))
 assert.ok((await view()).error)
 assert.equal((await read(owner)).navaFields[field].cereal,undefined)
})

// Interrumpir después de escribir, justo antes de recibir la confirmación.
function interrupted(context,when){
 const {users,match,clock}=context
 const service=new Proxy(users,{get(target,op){
  if(op==='updateOne'||op==='findOneAndUpdate')return async(filter,update,...args)=>{
   const result=await target[op](filter,update,...args)
   if(when(update))throw new Error('corte simulado')
   return result
  }
  return target[op].bind(target)
 }})
 return setupRents(service,match,null,clock)
}

test('Rento · corte al entregar una finca y después de acreditar una cuota, sin doble pago',integration,async t=>{
 const ctx=await setup(t)
 const {owner,tenant,read,list,advance,restart}=ctx
 const q=await list(navaPlots[0],42)
 const initial=(await read(owner)).coins
 const delivery=interrupted(ctx,u=>u.$addToSet?.rentDeliveries)
 await assert.rejects(delivery.request(tenant,{...q,action:'take'}),/corte simulado/)
 await restart().sweep()
 assert.deepEqual((await read(tenant)).navaRented,[field])
 advance(day)
 const payment=interrupted(ctx,u=>u[0]?.$set?.coins)
 await assert.rejects(payment.sweep(),/corte simulado/)
 await restart().sweep()
 await restart().sweep()
 assert.equal((await read(owner)).coins,initial+42)
 assert.equal((await read(tenant)).coins,50000-42)
 assert.deepEqual((await read(tenant)).rentPending,[])
 assert.equal((await read(owner)).walletPending.filter(r=>r.amount===42).length,1)
})

test('Rento · tras un corte a cada lado de la devolución se conserva la tierra y una sola indemnización',integration,async t=>{
 const ctx=await setup(t)
 const {owner,tenant,read,lease,edit,clock,restart}=ctx
 for(const [index,when] of [u=>u.$addToSet?.rentReturns,u=>u[0]?.$set?.['rentEnded.'+plots[1].id]].entries()){
  const q=await lease(plots[index],0,15),key=q.plot
  const balance=(await read(owner)).coins
  const plant={type:'crop',crop:'beans',growth:3,day:dayAt(clock()),watered:null,harvests:0}
  await edit(tenant,{['farms.'+key+'.cells.1']:plant})
  const crash=interrupted(ctx,when)
  await assert.rejects(crash.request(owner,{...q,action:'cancel',compensation:30}),/corte simulado/)
  await restart().sweep()
  await restart().sweep()
  const after=await read(owner),renter=await read(tenant)
  assert.equal(after.coins,balance-30)
  assert.equal(renter.coins,50000+30*(index+1))
  assert.deepEqual(after.farms[key].cells[1],plant)
  assert.equal(renter.farms[key],undefined)
  assert.equal(after.rentOffers[key],undefined)
  assert.deepEqual(after.rentReturns,[])
  assert.deepEqual(renter.vegaRented,[])
 }
})

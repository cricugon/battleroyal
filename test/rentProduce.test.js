import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {setupStore} from '../server/store.js'
import {setupWoodStore} from '../server/woodStore.js'
import {setupRents} from '../server/rents.js'
import {setupFarms} from '../server/farms.js'
import {recordHarvest,produceFees} from '../server/rentProduce.js'
import {payPendingRents} from '../server/rentPayments.js'
import {woodStock} from '../shared/woodStore.js'
import {plots,cellSize} from '../shared/vega.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const sell=(version,count)=>({id:'produce-beans',version,count,sell:true})

async function setup(t){
 const client=new MongoClient(uri),db=client.db('rento_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),_id=new ObjectId(),a=new ObjectId(),b=new ObjectId()
 await users.insertMany([_id,a,b].map(id=>({_id:id,coins:0})))
 const id=String(_id),p={id,bag:{},connected:true}
 async function harvest(plot,owner,percent){
  const update={$inc:{farmVersion:1,'farmStock.produce.beans':5}}
  recordHarvest(update,plot,'beans',owner&&{owner:String(owner),percent})
  await users.updateOne({_id},update)
 }
 return {db,users,_id,id,a,b,p,harvest,read:(who=_id)=>users.findOne({_id:who}),store:setupStore(db)}
}

test('Rento · el presupuesto de tienda no revela cuentas ni modifica los lotes',()=>{
 const owner=String(new ObjectId()),data={farmStock:{produce:{beans:15}},
  rentProduce:{beans:{['V01_'+owner+'_10']:5,['V02_'+owner+'_40']:5}}}
 const copy=structuredClone(data)
 assert.deepEqual(produceFees(data),{rentFees:{beans:{1:1,5:3,10:13}}})
 assert.deepEqual(data,copy)
})

test('Rento · recoger, cambiar de contrato y vender conserva la comisión que regía en la huerta',integration,async t=>{
 const {db,users,_id,a,id,p,read,store}=await setup(t)
 const owner=String(a),plot=plots[0].id
 let now=Date.UTC(2026,6,9,13)
 const clock=()=>now,match={players:new Map(),emit(){}}
 const rents=setupRents(users,match,null,clock),farms=await setupFarms(db,clock)
 await users.updateOne({_id:a},{$set:{name:'Juana',vegaPlots:[plot],['farms.'+plot]:{rev:0,cells:{},water:null}}})
 await users.updateOne({_id},{$set:{name:'Andrés',farmStock:{tools:{hoe:true,can:true,sickle:true},seeds:{beans:1}}}})
 async function take(percent){
  assert.ifError(await rents.request(owner,{plot,action:'list',percent,daily:0}))
  const listing=(await read(a)).rentOffers[plot].id
  assert.ifError(await rents.request(id,{plot,action:'take',listing}))
  return listing
 }
 const listing=await take(20)
 let rev=(await farms.field(id,{plot})).farm.rev
 for(const action of ['till','sow','water','water','water','harvest']){
  const result=await farms.field(id,{plot,index:12,action,crop:'beans',rev:rev++})
  assert.ifError(result.error)
  if(action==='water')now+=86400000
 }
 assert.equal((await read(a)).coins,0)
 assert.ifError(await rents.request(id,{plot,action:'leave',listing}))
 await take(80)
 const sale=await store.trade(id,sell(0,5),p)
 assert.equal(sale.coins,20)
 assert.equal(sale.rentFee,5)
 assert.equal((await read(a)).coins,5)
})

test('Rento · una venta liquida dos dueños originales, exime los frutos propios y no admite doble cobro',integration,async t=>{
 const {db,a,b,id,p,harvest,store,read}=await setup(t)
 await harvest('V03')
 await harvest('V01',a,20)
 await harvest('V02',b,40)
 const before=await store.read(id)
 assert.equal(before.rentFees.beans[10],15)
 assert.ok(!JSON.stringify(before).includes(String(a)))
 const both=await Promise.all([store.trade(id,sell(0,10),p),setupStore(db).trade(id,sell(0,10),p)])
 assert.equal(both.filter(r=>!r.error).length,1)
 const sale=both.find(r=>!r.error)
 assert.equal(sale.coins,35)
 assert.equal(sale.rentFee,15)
 assert.equal(sale.rentFees,undefined)
 assert.equal((await store.trade(id,sell(1,5),p,randomUUID(),'estanco')).coins,60)
 assert.equal((await read(a)).coins,5)
 assert.equal((await read(b)).coins,10)
 const row=await read()
 assert.deepEqual(row.storeReceipts.map(r=>r.delta),[35,25])
 assert.deepEqual(row.walletPending.map(r=>r.amount),[50,-5,-10,25])
 assert.deepEqual(row.rentPending,[])
 assert.equal(row.farmStock.produce.beans,0)
})

test('Rento · vender una a una y perder la respuesta de tienda conserva el redondeo del lote',integration,async t=>{
 const {users,read,harvest,store,id,p,a}=await setup(t)
 await harvest('V02',a,10)
 const lost=setupStore({collection:()=>({
  findOne:(...args)=>users.findOne(...args),
  updateOne:(...args)=>users.updateOne(...args),
  async findOneAndUpdate(...args){
   await users.findOneAndUpdate(...args)
   throw new Error('Respuesta perdida')
  }
 })})
 const token=randomUUID(),sale=await lost.trade(id,sell(0,1),p,token)
 assert.equal(sale.coins,4)
 assert.equal(sale.rentFee,1)
 assert.ok((await store.trade(id,sell(1,1),p,token)).error)
 for(let i=1;i<5;i++)assert.ifError((await store.trade(id,sell(i,1),p)).error)
 await payPendingRents(users)
 assert.equal((await read()).coins,22)
 assert.equal((await read(a)).coins,3)
})

test('Rento · un cobertizo conserva porcentajes al guardar y sacar parte de la cosecha',integration,async t=>{
 const {users,db,_id,a,id,p,harvest,read,store}=await setup(t)
 const plot=plots[2],key=plot.id,cell=3*plot.cols+3,wood=woodStock({bench:true,shed:1})
 Object.assign(p,{wood,x:plot.x+cellSize*3.5,y:0,z:plot.z+cellSize*3.5,weapons:[]})
 const request=async(op,options={})=>setupWoodStore(db).request(p,{op,plot:key,cell,rev:p.wood.rev,...options})
 await users.updateOne({_id},{$set:{wood,vegaPlots:[key],['farms.'+key]:{cells:{},rev:0},['rentOffers.'+key]:{percent:15}}})
 assert.ok((await request('place',{kind:'shed'})).error)
 await users.updateOne({_id},{$unset:{rentOffers:1}})
 assert.ifError((await request('place',{kind:'shed'})).error)
 await harvest('V01',a,20)
 await harvest(key)
 const items={id:'produce-beans',count:3}
 assert.ifError((await request('deposit',items)).error)
 assert.equal((await store.trade(id,sell(0,5),p)).rentFee,2)
 assert.ifError((await request('withdraw',items)).error)
 assert.equal((await store.trade(id,sell(1,5),p)).rentFee,3)
 assert.equal((await read(a)).coins,5)
 assert.equal((await read()).coins,45)
})

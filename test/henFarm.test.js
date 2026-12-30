import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {Match} from '../dist/match.mjs'
import {setupStore} from '../server/store.js'
import {setupWoodStore} from '../server/woodStore.js'
import {setupHenFarm,henSnapshot} from '../server/henFarm.js'
import {shopLabel} from '../server/walletLabels.js'
import {dailyCoop,buyHens,careForHens} from '../shared/henCare.js'
import {feedOffer,eggOffer} from '../shared/farmStock.js'
import {plots} from '../shared/vega.js'
import {coopCenter} from '../shared/coop.js'
import {woodStock} from '../shared/woodStore.js'
import {normalizeGear} from '../shared/navaShop.js'
import {madridDay} from '../server/publicRewards.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const plot=plots[0],cell=2*plot.cols+3,other=cell+4,day=86400000

test('Gallinero · los dos cuidados producen una vez por animal y el lote nuevo solo consume las raciones que faltan',()=>{
 let farm=dailyCoop(null,1).farm
 farm=buyHens(farm,5).farm
 assert.ok(careForHens(farm,0,4).error)
 assert.ok(careForHens(farm,2).error)
 const fed=careForHens(farm,0,5)
 assert.equal(fed.used,5)
 assert.equal(fed.farm.eggs,0)
 assert.ok(careForHens(fed.farm,0,5).error)
 farm=buyHens(fed.farm,4).farm
 const more=careForHens(farm,0,4)
 assert.equal(more.used,4)
 const water=careForHens(more.farm,1,0,()=>0)
 assert.equal(water.produced,18000)
 assert.equal(water.farm.eggs,9)
 assert.equal(water.farm.value,45)
 assert.ok(careForHens(water.farm,1,0).error)
 farm=buyHens(water.farm,11).farm
 assert.ok(buyHens(farm,1).error)
 farm=careForHens(farm,1,0).farm
 const rest=careForHens(farm,0,11,()=>.9999)
 assert.equal(rest.used,11)
 assert.equal(rest.produced,22000)
 assert.equal(rest.farm.eggs,20)
 assert.equal(rest.farm.value,155)
 assert.deepEqual(rest.farm.lastCare,Array(20).fill(1))
 const basket=careForHens(rest.farm,2)
 assert.equal(basket.collected,20)
 assert.equal(basket.value,155)
 assert.ok(careForHens(basket.farm,2).error)
})

test('Gallinero · cuatro días completos sin cuidar matan solo a las gallinas desatendidas y dejan los huevos puestos',()=>{
 let farm=buyHens(dailyCoop(null,42).farm,12).farm
 farm=careForHens(farm,1,0).farm
 farm=careForHens(farm,0,12,()=>0).farm
 farm=buyHens(dailyCoop(farm,44).farm,8).farm
 farm=careForHens(farm,0,20).farm
 const last=dailyCoop(farm,46)
 assert.equal(last.missed,3)
 assert.equal(last.farm.lastCare.length,20)
 assert.equal(last.farm.mask,0)
 assert.equal(last.farm.fed,0)
 assert.equal(last.farm.eggs,12)
 const after=dailyCoop(farm,47)
 assert.equal(after.farm.lastCare.length,8)
 assert.equal(after.lost,12)
 assert.equal(after.missed,2)
 const empty=dailyCoop(farm,49)
 assert.equal(empty.farm.lastCare.length,0)
 assert.ok(careForHens(empty.farm,1).error)
 assert.equal(careForHens(empty.farm,2).collected,12)
})

test('Gallinero · cambio de fecha al comenzar el horario de verano en Madrid',()=>{
 const start=Date.parse('2026-03-28T23:00:00Z'),end=start+23*3600000
 const farm=careForHens(buyHens(dailyCoop(null,madridDay(start)).farm,3).farm,0,3).farm
 assert.equal(henSnapshot(farm,end-1).needFeed,0)
 assert.equal(henSnapshot(farm,end).needFeed,3)
 assert.equal(henSnapshot(farm,end).mask,0)
})

test('Gallinero · se sortea cada huevo al ponerlo y la tienda mantiene el valor de todo el lote',()=>{
 let farm=buyHens(dailyCoop(null,1).farm,6).farm
 farm=careForHens(farm,0,6).farm
 const rolls=[0,.2,.4,.5,.75,.99]
 farm=careForHens(farm,1,0,()=>rolls.shift()).farm
 assert.equal(rolls.length,0)
 const {collected,value}=careForHens(farm,2)
 const account={hensDone:true,henStock:{eggs:collected,value}}
 assert.equal(eggOffer(account).price,5+6+7+8+9+10)
 assert.equal(eggOffer(account).price,45)
})

async function setup(t,extra={}){
 const client=new MongoClient(uri),db=client.db('hen_farm_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),_id=new ObjectId(),id=String(_id)
 const p={id,wood:woodStock({bench:true}),connected:true,hensDone:true,bag:{},weapons:[]}
 const m=new Match({now:(madridDay(Date.now())+.5)*day,crowd:false,publicRewards:{}})
 m.players.set(id,p)
 await users.insertOne({_id,coins:30000,name:'Martina',vegaPlots:[plot.id],wood:p.wood,missions:{hens:{runs:1}},
  farms:{[plot.id]:{furniture:[{kind:'coop',cell,rot:0},{kind:'coop',cell:other,rot:0}],cells:{},rev:1}},
  navaGear:{stock:{pig:4000},rev:9},...extra})
 const read=()=>users.findOne({_id})
 const write=fields=>users.updateOne({_id},{$set:fields})
 const hens=setupHenFarm(db,m,()=>.5),store=setupStore(db),wood=setupWoodStore(db)
 const get=()=>hens.request(p,{action:'info'},at=>at===null)
 const trade=(order,shop='super')=>store.trade(id,order,p,randomUUID(),shop)
 const action=(state,extra,where=cell,rot=0)=>{
  const {rev}=state.coops.find(row=>row.cell===where)
  return hens.request(p,{woodRev:state.woodRev,rev,plot:plot.id,cell:where,...extra},at=>{
   assert.deepEqual(at,coopCenter(plot,{cell:where,rot}))
   return true
  })
 }
 return {p,m,db,users,read,write,hens,store,wood,get,trade,action}
}
const feed=(version,count=20)=>({id:feedOffer.id,sell:false,count,version})
const eggs=(version,stock)=>({id:'henEggs',sell:true,count:stock.eggs,quote:stock.value,version})
const buy=quantity=>({action:'buy',quantity})
const care=index=>({action:'care',index})

test('Gallinero · la misión, el propietario del mueble, la posición, el saldo y el cupo se comprueban en servidor',integration,async t=>{
 const {p,write,read,store,hens,get,trade,action}=await setup(t,{missions:{},coins:999})
 assert.ok((await get()).error)
 assert.ok((await trade(feed(0))).error)
 await write({'missions.hens.runs':1})
 p.hensDone=false
 assert.ok((await trade(feed(0))).error)
 assert.ok((await get()).error)
 p.hensDone=true
 assert.ok((await store.trade(p.id,feed(0),null)).error)
 assert.ok((await trade(feed(0),'hunter')).error)
 assert.ok((await trade(feed(0,21))).error)
 const initial=await get()
 assert.equal(initial.coops.length,2)
 assert.ok((await action(initial,buy(1))).error)
 await write({coins:30000})
 const valid={...buy(1),plot:plot.id,cell,woodRev:0,rev:0}
 assert.ok((await hens.request(p,valid,()=>false)).error)
 for(const change of [{plot:'V02'},{cell:cell+1},{quantity:0},{quantity:.1},{quantity:21},{quantity:-1},{woodRev:4},{rev:-1}])
  assert.ok((await hens.request(p,{...valid,...change},()=>true)).error)
 const orders=await Promise.all([action(initial,buy(20)),action(initial,buy(20))])
 assert.equal(orders.filter(o=>!o.error).length,1)
 assert.equal((await read()).coins,10000)
 assert.ok((await action(await get(),buy(1))).error)
 assert.equal((await action(await get(),buy(1),other)).coops[1].count,1)
 assert.equal((await read()).coins,9000)
})

test('Gallinero · pienso, gallinaza y huevos pasan a las cuentas y se conservan al reiniciar o cambiar de tienda',integration,async t=>{
 const {p,m,db,read,get,trade,action}=await setup(t)
 let state=await action(await get(),buy(20))
 assert.equal(state.coops[0].needFeed,20)
 assert.ok((await action(state,care(0))).error)
 assert.equal((await trade(feed(0))).coins,9960)
 assert.equal(p.henStock.feed,20)
 state=await action(state,care(0))
 assert.equal(state.feed,0)
 assert.equal(state.coops[0].mask,1)
 assert.equal(state.coops[0].eggs,0)
 assert.equal(state.stock,0)
 assert.equal(p.henStock.feed,0)
 state=await action(state,care(1))
 assert.equal(state.stock,40000)
 assert.equal(state.coops[0].eggs,20)
 assert.equal(state.eggs,0)
 assert.equal(state.coops[0].attended,20)
 assert.ok((await action(state,care(0))).error)
 assert.ok((await action(state,care(1))).error)
 m.now+=day*2
 state=await get()
 assert.equal(state.coops[0].missed,1)
 assert.equal(state.coops[0].eggs,20)
 assert.equal((await trade(feed(1),'estanco')).coins,9920)
 state=await action(state,care(1))
 state=await action(state,care(0))
 assert.equal(state.coops[0].eggs,40)
 assert.equal(state.stock,80000)
 const before=state
 state=await action(state,care(2))
 assert.equal(state.collected,40)
 assert.equal(state.coops[0].eggs,0)
 assert.ok((await action(before,care(2))).error)
 assert.deepEqual(p.henStock,{feed:0,eggs:40,value:320})
 assert.equal(eggOffer(p).price,320)
 const after=await setupHenFarm(db,m).request(p,{action:'info'},()=>true)
 assert.equal(after.eggs,40)
 assert.equal(after.value,320)
 const sale=eggs(2,p.henStock)
 assert.ok((await trade({...sale,quote:900})).error)
 assert.ok((await trade({...sale,count:1})).error)
 const accepted=await trade(sale,'estanco')
 assert.equal(accepted.coins,10240)
 assert.deepEqual(p.henStock,{feed:0,eggs:0,value:0})
 assert.ok((await trade(sale)).error)
 const row=await read()
 assert.deepEqual(normalizeGear(row.navaGear).stock,{pig:4000,poultry:80000})
 assert.equal(row.navaGear.rev,11)
 assert.deepEqual(row.walletPending.map(r=>r.amount),[-20000,-40,-40,320])
 assert.match(shopLabel(row.storeReceipts.at(-1)),/Huevo de corral × 40/)
})

test('Gallinero · al moverlo y girarlo conserva gallinas y nidos, el plano antiguo no sirve y solo se recoge vacío',integration,async t=>{
 const {p,m,read,get,action,wood}=await setup(t,{henStock:{feed:1}})
 const run=(op,args={})=>wood.request(p,{type:'wood',op,kind:'coop',rev:p.wood.rev,plot:plot.id,cell,...args})
 const bought=await action(await get(),buy(1))
 assert.ok((await run('pack')).error)
 const to=cell+8
 assert.ok(!(await run('move',{cell:to,from:cell,rot:3})).error)
 assert.ok((await action(bought,buy(1))).error)
 let state=await get()
 assert.equal(state.coops.find(c=>c.cell===to).count,1)
 state=await action(state,care(0),to,3)
 state=await action(state,care(1),to,3)
 assert.ok(!(await run('move',{cell:to,from:to,rot:2})).error)
 assert.equal((await read()).woodStorage[plot.id][to].hens.eggs,1)
 m.now+=day*6
 state=await get()
 assert.equal(state.coops.find(c=>c.cell===to).count,0)
 assert.ok((await run('pack',{cell:to})).error)
 state=await action(state,care(2),to,2)
 assert.equal(state.eggs,1)
 assert.ok(!(await run('pack',{cell:to})).error)
 assert.equal((await read()).wood.coop,1)
})

test('Gallinero · el estanco rechaza una tasación antigua y dos tiendas no pueden comprar los mismos huevos',integration,async t=>{
 const stock={feed:2,eggs:1,value:8}
 const {p,db,write,read,get,trade}=await setup(t,{henStock:stock})
 await get()
 await write({'henStock.eggs':2,'henStock.value':15})
 const stale=await trade(eggs(0,stock),'estanco')
 assert.ok(stale.error)
 assert.equal(stale.henStock.value,15)
 assert.equal(stale.coins,30000)
 await get()
 const order=eggs(0,p.henStock)
 const results=await Promise.all([trade(order),setupStore(db).trade(p.id,order,{...p},randomUUID(),'estanco')])
 assert.equal(results.filter(r=>!r.error).length,1)
 const saved=await read()
 assert.equal(saved.coins,30015)
 assert.deepEqual(saved.henStock,{feed:2,eggs:0,value:0})
})

test('Gallinero · una confirmación perdida no duplica gastos, huevos ni abono',integration,async t=>{
 const {p,m,read,get,users,trade}=await setup(t,{henStock:{feed:1}})
 const proxy={collection:()=>({
  findOne:(...args)=>users.findOne(...args),
  async findOneAndUpdate(...args){
   await users.findOneAndUpdate(...args)
   throw new Error('Respuesta perdida')
  }
 })}
 const farm=setupHenFarm(proxy,m,()=>.999)
 let state=await get()
 for(const detail of [buy(1),care(0),care(1),care(2)]){
  state=await farm.request(p,{...detail,cell,plot:plot.id,rev:state.coops[0].rev,woodRev:state.woodRev},()=>true)
  assert.ok(!state.error,state.error)
 }
 assert.equal(state.coins,29000)
 assert.equal(state.stock,2000)
 assert.equal(state.value,10)
 const order=eggs(0,p.henStock)
 const sold=await setupStore(proxy).trade(p.id,order,p)
 assert.equal(sold.coins,29010)
 assert.ok((await trade(order)).error)
 const row=await read()
 assert.equal(row.navaGear.stock.poultry,2000)
 assert.deepEqual(row.walletPending.map(r=>r.amount),[-1000,10])
})

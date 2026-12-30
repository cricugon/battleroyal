import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {dailyFarm,newPigFarm,buyPigs,careForPigs} from '../shared/pigCare.js'
import {josuaStart,demoPen,pigPens} from '../shared/pigBarn.js'
import {taskMs} from '../shared/josua.js'
import {Match} from '../dist/match.mjs'
import {setupPublicRewards,madridDay} from '../server/publicRewards.js'
import {setupPigFarm,snapshot} from '../server/pigFarm.js'
import {cropChoices} from '../shared/navaCrops.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:30000}
const date=Date.parse('2026-03-28T22:59:58Z')
const day=86400000

test('Josua · tras cuatro días completos de abandono mueren solo los lotes que no se han atendido',()=>{
 let farm=buyPigs(newPigFarm(1,100),12).farm
 farm=buyPigs(dailyFarm(farm,103).farm,8).farm
 const lastDay=dailyFarm(farm,104)
 assert.equal(lastDay.missed,3)
 assert.equal(lastDay.lost,0)
 assert.equal(lastDay.farm.lastCare.length,20)
 farm=careForPigs(lastDay.farm,3).farm
 const after=dailyFarm(farm,105)
 assert.equal(after.farm.mask,0)
 assert.equal(after.lost,12)
 assert.equal(after.missed,1)
 assert.equal(after.farm.lastCare.length,8)
 farm=after.farm
 for(const i of [1,3,2,0])farm=careForPigs(farm,i).farm
 assert.equal(farm.mask,15)
 assert.equal(dailyFarm(farm,109).lost,0)
 assert.equal(dailyFarm(farm,110).lost,8)
})

test('Josua · el cambio de fecha sigue la medianoche de Madrid, incluidos los días de 23 y 25 horas',()=>{
 for(const [midnight,hours] of [['2026-03-28T23:00:00Z',23],['2026-10-24T22:00:00Z',25]]){
  const start=Date.parse(midnight),end=start+hours*3600000
  const pigFarm=careForPigs(buyPigs(newPigFarm(5,madridDay(start)),1).farm,0).farm
  assert.equal(snapshot({pigFarm},end-1).mask,1)
  assert.equal(snapshot({pigFarm},end).mask,0)
  assert.equal(snapshot({pigFarm},end).rev,pigFarm.rev+1)
 }
})

async function setup(t){
 const client=new MongoClient(uri),db=client.db('pig_farm_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),collection={collection:()=>users}
 const m=new Match({now:date,crowd:false,publicRewards:setupPublicRewards(collection)})
 const store=await setupPigFarm(collection,m)
 let player=0
 async function add(extra={}){
  const _id=new ObjectId(),name='Vecino '+player++
  await users.insertOne({_id,name,navaOwned:['N01'],coins:13000,missions:{nava:{runs:1}},...extra})
  return m.join({id:String(_id),name,navaOwned:extra.navaOwned??['N01'],navaUnlocked:true})
 }
 const read=p=>users.findOne({_id:new ObjectId(p.id)})
 const write=(p,values)=>users.updateOne({_id:new ObjectId(p.id)},{$set:values})
 const accept=async p=>{
  const result=await store.accept(p,m.now-35000)
  if(result.farm)p.pigPen=result.farm.id
  return result
 }
 return {m,users,collection,store,add,read,write,accept}
}

test('Josua · la parcela y el saldo se validan en Mongo, se paga una vez y queda el historial',integration,async t=>{
 const {m,store,add,read,write,accept}=await setup(t)
 const p=await add({navaOwned:[]})
 assert.match((await accept(p)).error,/parcela/)
 await write(p,{coins:2999,navaOwned:['N02']})
 assert.match((await accept(p)).error,/3\.000/)
 assert.equal((await read(p)).missions.pigs,undefined)
 assert.deepEqual(await store.list(),[])
 await write(p,{coins:3000})
 assert.ok((await store.accept(p,m.now,()=>false)).error)
 const results=await Promise.all([accept(p),accept(p)])
 const {reward}=results.find(r=>!r.error)
 assert.equal(results.filter(r=>r.error).length,1)
 assert.equal(reward.kind,'pigs')
 assert.equal(reward.pen,p.pigPen)
 assert.equal(reward.coins,-3000)
 assert.equal(reward.wallet,0)
 assert.equal(reward.xp,80)
 assert.equal(reward.elapsed,35000)
 assert.equal(p.wallet,0)
 assert.equal(p.level,2)
 const row=await read(p)
 assert.equal(row.missions.pigs.runs,1)
 assert.equal(row.missions.pigs.bestAt,m.now)
 assert.equal(row.missions.pigs.best,35000)
 assert.equal(row.missions.pigs.receipts.length,1)
 assert.deepEqual(row.walletPending.map(e=>e.amount),[-3000])
 assert.equal(row.xp,80)
 assert.equal(row.ownedSkins.length,1)
 assert.equal((await store.info(p)).farm.count,0)
 assert.deepEqual(await store.list(),[{id:1,owner:p.name,count:0,mask:0}])
 assert.ok((await store.buy(p,1,0)).error)
})

test('Josua · veinte compradores tienen distintos corrales y el vigésimo primero conserva su saldo',integration,async t=>{
 const {store,add,read,accept}=await setup(t)
 const players=await Promise.all(Array.from({length:21},()=>add()))
 const results=await Promise.all(players.map(accept))
 const denied=results.findIndex(r=>r.error)
 assert.equal(results.filter(r=>r.error).length,1)
 assert.match(results[denied].error,/veinte corrales/)
 const row=await read(players[denied])
 assert.equal(row.coins,13000)
 assert.equal(row.pigFarm,undefined)
 assert.equal(row.missions.pigs,undefined)
 const list=await store.list()
 assert.deepEqual(list.map(t=>t.id),Array.from({length:20},(_,i)=>i+1))
 assert.equal(new Set(list.map(t=>t.owner)).size,20)
 assert.deepEqual(Object.keys(list[0]).sort(),['count','id','mask','owner'])
})

test('Josua · rechazar, repetir la práctica, aceptar y atender veinte cerdos solo registra una misión',integration,async t=>{
 const {m,store,add,read}=await setup(t)
 const p=await add(),messages=[]
 m.now=Date.parse('2026-03-28T12:00:00Z')
 m.pigs.store=store
 m.tell=(who,event,data)=>messages.push({who,event,data})
 const move=point=>Object.assign(p,point,{deck:null,jump:0,vy:0,shieldUntil:0,immunityUntil:0})
 const work=async pen=>{
  for(const [index,point] of pen.tasks.entries()){
   move(point)
   m.action(p,{type:'pigAct',index,rev:p.pigFarm?.rev})
   assert.equal(p.pigRun?.phase,'task')
   m.now+=taskMs
   await m.pigs.step(p)
  }
 }
 for(const op of ['decline','accept']){
  move(josuaStart)
  m.action(p,{type:'pigStart'})
  assert.equal(p.pigRun?.phase,'intro')
  m.action(p,{type:'missionSkip'})
  await work(demoPen)
  move(josuaStart)
  m.action(p,{type:'pigAct'})
  assert.equal(p.pigRun?.phase,'finish')
  m.action(p,{type:'missionSkip'})
  assert.equal(p.pigRun?.phase,'offer')
  const result=await m.pigs.trade(p,{op})
  assert.ok(!result.error,result.error)
  assert.ok(!p.pigRun)
  if(op==='decline'){
   assert.ok(!p.pigPen)
   const row=await read(p)
   assert.equal(row.missions.pigs,undefined)
   assert.equal(row.coins,13000)
  }else assert.equal(result.farm.id,p.pigPen)
 }
 assert.equal(p.wallet,10000)
 const bought=await m.pigs.trade(p,{op:'buy',quantity:20,rev:p.pigFarm.rev})
 assert.ok(!bought.error,bought.error)
 assert.equal(p.wallet,0)
 await work(pigPens[p.pigPen-1])
 await m.publicCoins.flush()
 assert.equal(p.pigFarm.stock,40000)
 assert.equal((await read(p)).navaGear.stock.pig,40000)
 assert.equal(messages.filter(({event,data})=>event==='missionResult'&&data.kind==='pigs').length,1)
 assert.equal(messages.filter(({event,data})=>event==='workXp'&&data.kind==='pigs').length,1)
 move(josuaStart)
 m.action(p,{type:'pigStart'})
 assert.ok(!p.pigRun)
})

test('Josua · el purín llega al equipo, sirve para abonar y no se duplica al ampliar el lote',integration,async t=>{
 const {m,store,add,accept,read,write,collection}=await setup(t)
 const gear={tractors:['vega'],tools:['tank'],selected:'vega',stock:{barley:14000},rev:9}
 const p=await add({navaGear:gear})
 let {farm}=await accept(p)
 for(const n of [0,-5,2.1,'2',NaN,21])assert.ok((await store.buy(p,n,farm.rev)).error)
 const orders=await Promise.all([store.buy(p,6,farm.rev),store.buy(p,6,farm.rev)])
 assert.equal(orders.filter(o=>o.error).length,1)
 farm=orders.find(o=>!o.error).farm
 assert.equal(farm.count,6)
 const thief=await add({name:'Otro'})
 await accept(thief)
 thief.pigPen=farm.id
 assert.ok((await store.care(thief,1,farm.rev)).error)
 p.cinematic=true
 for(const i of [0,1,3]){
  const r=await store.care(p,i,farm.rev)
  assert.equal(r.produced,0)
  farm=r.farm
  assert.ok((await store.care(p,i,farm.rev)).error)
 }
 const restored=await setupPigFarm(collection,m)
 assert.deepEqual((await restored.info(p)).farm,farm)
 const done=await restored.care(p,2,farm.rev)
 assert.equal(done.produced,12000)
 assert.equal(done.farm.attended,6)
 assert.ok((await store.care(p,2,farm.rev)).error)
 await write(p,{navaOwned:[]})
 farm=(await restored.buy(p,14,done.farm.rev)).farm
 assert.equal(farm.count,20)
 assert.equal(farm.mask,0)
 assert.equal(farm.attended,6)
 for(let i=0;i<4;i++){
  const result=await restored.care(p,i,farm.rev)
  assert.equal(result.produced,i===3?28000:0)
  farm=result.farm
 }
 assert.equal(farm.stock,40000)
 assert.equal(farm.attended,20)
 assert.equal(p.wallet,0)
 assert.deepEqual((await store.list())[0],{id:1,owner:p.name,count:20,mask:15})
 const row=await read(p)
 assert.deepEqual(row.walletPending.map(e=>e.amount),[-3000,-3000,-7000])
 assert.deepEqual(row.navaGear,{...gear,rev:11,stock:{barley:14000,pig:40000}})
 const choice=cropChoices({area:17700},{stage:'sown',cereal:'barley',readyAt:m.now+day},m.now,row.navaGear)
  .find(a=>a.choice==='pig')
 assert.equal(choice.gear.stock.pig,22300)
 assert.equal(choice.amount,0)
 m.now+=3000
 const next=await store.care(p,1,farm.rev)
 assert.ok(next.error)
 assert.equal(next.farm.mask,0)
 assert.equal(next.farm.attended,0)
 assert.equal((await store.list())[0].mask,0)
 m.now+=4*day
 assert.equal((await store.list())[0].count,0)
 const dead=await store.info(p)
 assert.equal(dead.farm.lost,20)
 assert.equal(dead.farm.stock,40000)
 assert.ok((await store.care(p,0,dead.farm.rev)).error)
})

test('Josua · perder respuestas al reservar, comprar y abonar la producción no repite ninguna operación',integration,async t=>{
 const {users,store,add,read,accept}=await setup(t)
 const p=await add()
 const save=users.findOneAndUpdate.bind(users)
 users.findOneAndUpdate=async(...args)=>{
  const result=await save(...args)
  if(result)throw Error('Conexión perdida después de escribir')
  return result
 }
 const {reward,farm}=await accept(p)
 assert.equal(reward.runs,1)
 const buy=await store.buy(p,20,farm.rev)
 assert.equal(buy.farm.count,20)
 for(const i of [0,1,2,3]){
  const result=await store.care(p,i,buy.farm.rev+i)
  assert.equal(result.produced,i===3?40000:0)
 }
 const row=await read(p)
 assert.equal(row.coins,0)
 assert.equal(row.navaGear.stock.pig,40000)
 assert.equal(row.missions.pigs.runs,1)
 assert.equal(row.walletPending.length,2)
})

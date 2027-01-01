import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {madridDay,setupPublicRewards} from '../server/publicRewards.js'
import {canRepeatMission} from '../shared/missionRules.js'
import {purchaseBox,setupRewards} from '../server/rewards.js'
import {TIERS} from '../shared/skins.js'

const uri=process.env.MONGO_TEST_URI
const integration={skip:!uri&&'Requiere MongoDB de prueba.',timeout:20000}
const now=Date.parse('2026-03-28T23:00:00Z')

async function accounts(t){
 const client=new MongoClient(uri)
 const db=client.db('public_rewards_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{
  try{await db.dropDatabase()}finally{await client.close()}
 })
 const users=db.collection('users')
 const ids=Array.from({length:3},()=>new ObjectId())
 await users.insertMany(ids.map(_id=>({_id})))
 const [id,other,third]=ids.map(x=>x.toHexString())
 return {db,users,_id:ids[0],id,other,third,...setupPublicRewards(db)}
}

test('Las misiones nuevas son irrepetibles y se respetan las excepciones anteriores',()=>{
 assert.equal(canRepeatMission('nueva'),false)
 assert.equal(canRepeatMission('hens'),false)
 assert.equal(canRepeatMission('builder'),false)
 for(const kind of ['mowing','forage','fiesta','cordero','harina','housing','sphinx'])assert.ok(canRepeatMission(kind))
})

test('La cuenta de la vieja · dos finales simultáneos solo registran una entrega y el mismo recibo se puede recuperar',integration,async t=>{
 const {users,_id,id,hens}=await accounts(t)
 await users.updateOne({_id},{$set:{'missions.wood.runs':1,vegaPlots:['V01']}})
 const attempts=await Promise.all(['a','b'].map(token=>hens(id,now,token,71000)))
 assert.equal(attempts.filter(a=>a.reward.error==='completed').length,1)
 const index=attempts.findIndex(a=>a.reward.first)
 assert.ok(index>=0)
 const retry=await hens(id,now+1,['a','b'][index],71000)
 assert.deepEqual(retry.reward,attempts[index].reward)
 const saved=await users.findOne({_id})
 assert.equal(saved.missions.hens.runs,1)
 assert.equal(saved.missions.hens.receipts.length,1)
 assert.equal(saved.xp,80)
})

test('De piedra y madera · misma escritura al entregar, un único recibo y 80 XP aunque se vuelva a comprar',integration,async t=>{
 const {users,_id,id,builder}=await accounts(t)
 const deliver=(token='a',plot='B03')=>builder(id,now,token,71000,plot)
 assert.equal((await deliver()).reward.error,'locked')
 await users.updateOne({_id},{$set:{boleaLots:[{plot:'B03'}],coins:157}})
 assert.equal((await deliver('a','B02')).reward.error,'locked')
 const attempts=await Promise.all([deliver('a'),deliver('b')])
 assert.equal(attempts.filter(a=>a.reward.error==='completed').length,1)
 const winner=attempts.findIndex(a=>a.reward.first)
 assert.deepEqual((await deliver(['a','b'][winner])).reward,attempts[winner].reward)
 await users.updateOne({_id},{$set:{boleaLots:[{plot:'B19'}]}})
 assert.equal((await deliver('c','B19')).reward.error,'completed')
 const saved=await users.findOne({_id})
 assert.equal(saved.missions.builder.runs,1)
 assert.equal(saved.missions.builder.bestAt,now)
 assert.equal(saved.missions.builder.receipts.length,1)
 assert.equal(saved.coins,157)
 assert.equal(saved.xp,80)
})

test('La fecha cambia a medianoche de Madrid, incluidos cambios de hora y año',()=>{
 for(const [midnight,hours] of [
  ['2026-03-28T23:00:00Z',23],['2026-10-24T22:00:00Z',25],['2026-12-31T23:00:00Z',24]
 ]){
  const start=Date.parse(midnight),end=start+hours*3600000
  assert.equal(madridDay(start-1),madridDay(start)-1)
  assert.equal(madridDay(end-1),madridDay(start))
  assert.equal(madridDay(end),madridDay(start)+1)
 }
})

test('Una conexión premiada por día, extras en 3 y 7 y reinicio al cumplir o romper la racha',integration,async t=>{
 const {id,daily,db}=await accounts(t)
 const first=await Promise.all(Array.from({length:5},()=>daily(id,now)))
 assert.deepEqual(first.map(r=>r.amount).sort(),[0,0,0,0,1])
 assert.ok(first.every(r=>r.day===1&&r.coins===1))
 const next=now+23*3600000
 assert.deepEqual(await daily(id,next-1),{coins:1,day:1,amount:0})
 let coins=1
 for(const [i,amount] of [1,2,1,1,1,4,1,1].entries()){
  const date=next+i*86400000,day=(i+1)%7+1
  coins+=amount
  assert.deepEqual(await setupPublicRewards(db).daily(id,date),{coins,day,amount})
  assert.deepEqual(await daily(id,date+1),{coins,day,amount:0})
 }
 assert.deepEqual(await daily(id,now),{coins,day:2,amount:0})
 assert.deepEqual(await daily(id,next+9*86400000),{coins:coins+1,day:1,amount:1})
})

test('El bloqueo de una hora sigue a ambas cuentas sin renovarse por bajas repetidas',integration,async t=>{
 const {id,other,third,kill,db,users,_id}=await accounts(t)
 assert.deepEqual(await kill(id,id,now),{coins:0,day:0,amount:0})
 const first=await Promise.all(Array.from({length:5},()=>kill(id,other,now)))
 assert.deepEqual(first.map(r=>r.amount).sort(),[0,0,0,0,1])
 assert.equal((await kill(other,id,now)).amount,1)
 assert.equal((await kill(id,third,now)).amount,1)
 const rejoined=setupPublicRewards(db)
 assert.deepEqual(await rejoined.kill(id,other,now+3599999),{coins:2,day:0,amount:0})
 assert.deepEqual(await rejoined.kill(id,other,now+3600000),{coins:3,day:0,amount:1})
 assert.equal((await users.findOne({_id})).publicKills.length,1)
})

test('La recogida de una moneda secreta tolera reintentos y limita los recibos',integration,async t=>{
 const {id,secret,users,_id,db}=await accounts(t)
 const token=randomUUID()
 const first=await Promise.all(Array.from({length:5},()=>secret(id,now,token)))
 assert.deepEqual(first.map(r=>r.amount).sort(),[0,0,0,0,1])
 assert.equal((await secret(id,now+1,randomUUID())).coins,2)
 assert.deepEqual(await setupPublicRewards(db).secret(id,now,token),{coins:2,day:0,amount:0})
 for(let i=2;i<34;i++)await secret(id,now+i,randomUUID())
 const user=await users.findOne({_id})
 assert.equal(user.coins,34)
 assert.equal(user.publicSecrets.length,32)
})

test('Cada baja de Echato suma una moneda sin alterar el límite entre jugadores',integration,async t=>{
 const {id,other,kill,echato,users,_id,db}=await accounts(t)
 const first=randomUUID()
 const grants=await Promise.all([
  kill(id,other,now),echato(id,now,first),echato(id,now,first)
 ])
 assert.deepEqual(grants.map(r=>r.amount).sort(),[0,1,1])
 assert.equal((await echato(id,now+60000,randomUUID())).coins,3)
 const rejoined=setupPublicRewards(db)
 assert.deepEqual(await rejoined.echato(id,now,first),{coins:3,day:0,amount:0})
 assert.deepEqual(await rejoined.kill(id,other,now+60000),{coins:3,day:0,amount:0})
 const user=await users.findOne({_id})
 assert.equal(user.publicKills.length,1)
 assert.equal(user.publicEchato.length,2)
})

test('El monedero conserva abonos concurrentes de ambos modos y descuenta la compra',integration,async t=>{
 const {db,id,other,_id,users,daily,kill,secret}=await accounts(t)
 await users.updateOne({_id},{$set:{coins:TIERS[0].price}})
 const order={tier:0,version:0,orderId:randomUUID().replaceAll('-','')}
 const player={id,team:'red',kills:2,deaths:0}
 const [purchase]=await Promise.all([
  purchaseBox(users,_id,order,{coins:1}),
  setupRewards(db)('duelo',player,'red',4),
  daily(id,now),kill(id,other,now),secret(id,now,randomUUID())
 ])
 assert.ok(purchase.reward)
 assert.deepEqual(await daily(id,now),{coins:7,day:1,amount:0})
})

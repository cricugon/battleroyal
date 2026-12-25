import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {setupStore} from '../server/store.js'
import {setupBoardBank} from '../server/boardBank.js'
import {boardStandPoint} from '../shared/boardTable.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
async function setup(t,coins){
 const mongo=new MongoClient(uri)
 const db=mongo.db('board_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{
  try{await db.dropDatabase()}finally{await mongo.close()}
 })
 const users=db.collection('users'),pots=db.collection('boardPots')
 const accounts=coins.map((coins,i)=>({_id:new ObjectId(),coins,normalized:'cliente'+i}))
 await users.insertMany(accounts)
 const ids=accounts.map(row=>row._id.toHexString()),store=setupStore(db)
 const balances=async()=>Promise.all(accounts.map(async({_id})=>(await users.findOne({_id})).coins))
 return {db,accounts,ids,users,pots,store,balances}
}

test('Mesa · las apuestas exigen un grupo de cuentas distintas y un importe de la lista',async()=>{
 const store=setupStore({collection:()=>({})}),id=randomUUID()
 const a=new ObjectId().toHexString(),b=new ObjectId().toHexString()
 for(const stake of [0,3,-1,1.5,50,'5',null,{}])assert.ok((await store.boardStart(id,[a,b],stake)).error)
 for(const players of [[],[a],[a,b,b],[a,'invitado'],[a,{}],Array.from({length:5},()=>new ObjectId().toHexString())]){
  assert.ok((await store.boardStart(id,players,5)).error)
 }
 assert.ok((await store.boardStart({},[a,b],5)).error)
})

test('Mesa · la apuesta bloquea solo su importe, se cobra una vez y el bote íntegro va al ganador',integration,async t=>{
 const {db,users,ids,store,balances}=await setup(t,[21,20,20,20])
 const round=randomUUID()
 const starts=await Promise.all(Array.from({length:4},()=>store.boardStart(round,ids,20)))
 assert.ok(starts.every(r=>!r.error&&r.coins[ids[0]]===1))
 assert.deepEqual(await balances(),[1,0,0,0])
 assert.ok((await store.boardStart(round,ids,10)).error)
 assert.ok((await store.boardStart(round,ids.slice(0,3),20)).error)
 assert.ok((await store.barOrder(ids[0],'magra',randomUUID())).error)
 assert.deepEqual(await store.barOrder(ids[0],'beer',randomUUID()),{coins:0})
 assert.ok((await store.boardFinish(round,new ObjectId().toHexString())).error)
 const winner=ids[1]
 const confirmations=await Promise.all([store.boardFinish(round,winner),store.boardFinish(round,winner),store.boardFinish(round,null)])
 assert.deepEqual(Object.values(confirmations[0].coins).sort((a,b)=>a-b),[0,0,0,80])
 assert.equal(confirmations[1].coins[winner],80)
 assert.ok(confirmations[2].error)
 assert.deepEqual(await balances(),[0,80,0,0])
 assert.equal(await users.countDocuments({boardHold:{$exists:true}}),0)
 const restart=setupStore(db)
 await restart.recoverBoards()
 assert.equal((await restart.boardFinish(round,winner)).coins[winner],80)
 assert.ok((await restart.boardStart(round,ids,20)).error)
 assert.deepEqual(await balances(),[0,80,0,0])
})

test('Mesa · si falta saldo o una cuenta, se devuelve a todos y el dinero queda disponible',integration,async t=>{
 const {ids,store,users,balances}=await setup(t,[10,9,10])
 for(const players of [ids,[ids[0],new ObjectId().toHexString()]]){
  const round=randomUUID()
  assert.ok((await store.boardStart(round,players,10)).error)
  assert.equal(await users.countDocuments({boardHold:{$exists:true}}),0)
  assert.deepEqual(await balances(),[10,9,10])
  assert.ok((await store.boardFinish(round,ids[0])).error)
 }
 const round=randomUUID()
 assert.ok(!(await store.boardStart(round,ids,5)).error)
 assert.deepEqual(await balances(),[5,4,5])
 assert.ok((await store.boardStart(randomUUID(),ids,1)).error)
 await store.boardFinish(round,null)
 await store.boardFinish(round,null)
 assert.deepEqual(await balances(),[10,9,10])
})

test('Mesa · con una única moneda la carta y la apuesta nunca la gastan a la vez',integration,async t=>{
 const {ids,store,balances}=await setup(t,[1,1])
 const round=randomUUID()
 const [game,order]=await Promise.all([store.boardStart(round,ids,1),store.barOrder(ids[0],'coffee',randomUUID())])
 assert.equal([game,order].filter(r=>!!r.error).length,1)
 assert.deepEqual(await balances(),game.error?[0,1]:[0,0])
 if(!game.error)await store.boardFinish(round,ids[1])
 assert.deepEqual(await balances(),game.error?[0,1]:[0,2])
})

test('Mesa · al arrancar se devuelven reservas parciales y partidas sin ganador, una sola vez',integration,async t=>{
 const {db,ids,accounts,users,store,balances}=await setup(t,[5,6,7])
 const broken=setupBoardBank({collection:name=>name==='users'?{
  async updateMany(filter,update){
   await users.updateOne({...filter,_id:accounts[0]._id},update)
   throw new Error('Interrupción durante el cobro')
  }
 }:db.collection(name)})
 await assert.rejects(broken.boardStart(randomUUID(),ids,5),/Interrupción/)
 assert.deepEqual(await balances(),[0,6,7])
 await store.recoverBoards()
 assert.deepEqual(await balances(),[5,6,7])
 await store.boardStart(randomUUID(),ids,5)
 await setupStore(db).recoverBoards()
 await setupStore(db).recoverBoards()
 assert.deepEqual(await balances(),[5,6,7])
 assert.equal(await users.countDocuments({boardHold:{$exists:true}}),0)
})

test('Mesa · un reintento tras un corte a mitad de la devolución no deja aportaciones retenidas',integration,async t=>{
 const {db,ids,users,store,balances}=await setup(t,[5,6,0])
 const round=randomUUID()
 const flaky=setupBoardBank({collection:name=>name==='users'?{
  countDocuments:(...args)=>users.countDocuments(...args),
  async updateMany(filter,update){
   if(Array.isArray(update))throw new Error('Devolución pendiente')
   return users.updateMany(filter,update)
  }
 }:db.collection(name)})
 await assert.rejects(flaky.boardStart(round,ids,5),/Devolución pendiente/)
 assert.deepEqual(await balances(),[0,1,0])
 assert.ok((await store.boardStart(round,ids,5)).error)
 assert.deepEqual(await balances(),[5,6,0])
})

test('Mesa · tras una caída a mitad del pago se conserva el ganador sin duplicar su bote',integration,async t=>{
 const {db,ids,users,accounts,store,balances}=await setup(t,[20,20,20])
 const round=randomUUID()
 await store.boardStart(round,ids,10)
 const broken=setupBoardBank({collection:name=>name==='users'?{
  async updateMany(filter,update){
   await users.updateOne({...filter,_id:accounts[0]._id},update)
   throw new Error('Se perdió la respuesta al pagar')
  }
 }:db.collection(name)})
 await assert.rejects(broken.boardFinish(round,ids[0]),/Se perdió/)
 assert.deepEqual(await balances(),[40,10,10])
 await setupStore(db).recoverBoards()
 assert.equal(await users.countDocuments({boardHold:{$exists:true}}),0)
 assert.deepEqual(await balances(),[40,10,10])
 assert.ok((await store.boardFinish(round,ids[1])).error)
 assert.deepEqual(await balances(),[40,10,10])
})

test('Mesa · al volver la conexión se abona el bote pendiente por la cola de sus participantes',integration,async t=>{
 const {db,ids,store,balances,pots}=await setup(t,[5,6])
 const round=randomUUID()
 await store.boardStart(round,ids,5)
 let offline=true
 const bank=setupBoardBank({collection:name=>name==='boardPots'?{
  findOne(...args){if(offline)throw new Error('Corte de red');return pots.findOne(...args)},
  findOneAndUpdate:(...args)=>pots.findOneAndUpdate(...args),updateOne:(...args)=>pots.updateOne(...args)
 }:db.collection(name)})
 await assert.rejects(bank.boardFinish(round,ids[1]),/Corte/)
 offline=false
 let calls=0
 const queue=async(players,pay)=>{
  calls++
  assert.deepEqual(players,ids)
  assert.equal((await pay()).coins[ids[1]],11)
 }
 await bank.retryBoards(queue)
 await bank.retryBoards(queue)
 assert.equal(calls,1)
 assert.deepEqual(await balances(),[0,11])
})

test('Mesa · la sala actualiza los saldos reales tras abandonar y devuelve apuestas al cerrar el servicio',integration,async t=>{
 const {createService}=await import('../dist/service.mjs')
 const {db,ids,users,balances}=await setup(t,[5,5,5])
 const service=await createService({uri,database:db.databaseName})
 const m=service.match
 try{
  const players=ids.map((id,seat)=>{
   const p=m.join({id,name:'Cliente'+seat,wineDone:true})
   Object.assign(p,boardStandPoint(),{wallet:5})
   m.action(p,{type:'boardSit',seat})
   return p
  })
  async function start(game,stake){
   for(const p of players)m.action(p,{type:'boardJoin',game,stake})
   m.action(players[0],{type:'boardStart'})
   await m.publicCoins.flush()
   assert.equal(m.board.phase,'playing')
   assert.deepEqual(players.map(p=>p.wallet),await balances())
  }
  await start('domino',5)
  assert.deepEqual(await balances(),[0,0,0])
  m.action(players[0],{type:'boardLeave'})
  assert.equal(m.board.phase,'playing')
  m.action(players[2],{type:'boardLeave'})
  // El bono diario se encola detrás de la entrega del bote.
  for(const p of players)m.publicCoins.connect(p,m.now)
  await m.publicCoins.flush()
  assert.deepEqual(players.map(p=>p.wallet),[1,16,1])
  assert.deepEqual(await balances(),[1,16,1])
  m.board.reset()
  await start('brisca',1)
  assert.deepEqual(await balances(),[0,15,0])
 }finally{await service.close()}
 assert.deepEqual(await balances(),[1,16,1])
 assert.equal(await users.countDocuments({boardHold:{$exists:true}}),0)
})

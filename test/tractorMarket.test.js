import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {Match} from '../dist/match.mjs'
import {setupSecano} from '../server/navaCrops.js'
import {julesStart} from '../shared/julesYard.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:30000}
const amounts=row=>row.walletPending?.map(r=>r.amount)??[]
const purchase=({id:listing,item,price},rev=0)=>({action:'buyUsed',listing,item,price,rev})

async function setup(t){
 const client=new MongoClient(uri),db=client.db('tractor_market_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const now=Date.now(),users=db.collection('users'),messages=[]
 const server=new Match({now,crowd:false,publicRewards:{}})
 const {players,publicCoins}=server
 const m={players,publicCoins,missionFor(){},notice:(p,msg)=>messages.push([p.id,msg])}
 const actors=['Ana','Daniel','Mar'].map(name=>({_id:new ObjectId(),coins:20000,name,missions:{nava:{runs:1}}}))
 await users.insertMany(actors)
 const [a,b,c]=actors.map(({_id,name,coins})=>{
  const p={id:String(_id),connected:true,navaUnlocked:true,wallet:coins,name,...julesStart}
  players.set(p.id,p)
  return p
 })
 const account=p=>({_id:new ObjectId(p.id)})
 const read=p=>users.findOne(account(p))
 const write=(p,op)=>users.updateOne(account(p),op)
 const shop=(await setupSecano(users,m,()=>now)).shop
 async function post(item='sierra',price=963){
  await shop(a,{action:'buy',item,rev:0})
  const {listings:[ad]}=await shop(a,{action:'list',item,price,rev:1})
  assert.equal(ad.mine,true)
  return ad
 }
 return {users,m,messages,a,b,c,shop,post,read,write,now}
}

test('Jules · recompra a mitad, conserva aperos y semilla y retira anuncios',integration,async t=>{
 const {a,shop,read}=await setup(t)
 let rev=0
 for(const [item,cost] of [['plow',1045],['barley',103],['sierra',1500],['vega',2840],['nava',10000]]){
  assert.equal((await shop(a,{action:'buy',item,rev:rev++,area:10000})).amount,-cost)
 }
 const sale=(item,r=rev)=>shop(a,{action:'sell',item,rev:r,price:999999})
 for(const item of ['plow','barley','constructor'])assert.ok((await sale(item)).error)
 assert.equal((await shop(a,{action:'list',item:'nava',price:30000,rev:rev++})).listings.length,1)
 for(const [item,amount,next] of [['nava',5000,'sierra'],['sierra',750,'vega'],['vega',1420,null]]){
  const receipt=await sale(item)
  assert.equal(receipt.amount,amount)
  assert.equal(receipt.gear.rev,++rev)
  assert.equal(receipt.gear.selected,next)
  assert.deepEqual(receipt.listings,[])
  assert.ok((await sale(item)).error)
  assert.ok((await sale(item,rev-1)).error)
 }
 const row=await read(a)
 assert.deepEqual(amounts(row),[-1045,-103,-1500,-2840,-10000,5000,750,1420])
 assert.equal(a.wallet,row.coins)
 assert.deepEqual(row.navaGear.tools,['plow'])
 assert.deepEqual(row.navaGear.stock,{barley:10000})
 assert.deepEqual(row.navaGear.tractors,[])
})

test('Tablón · precios libres, cambios y retirada, control de ubicación, misión y saldo',integration,async t=>{
 const {a,b,shop,read,write}=await setup(t)
 const item='vega'
 await shop(a,{action:'buy',item,rev:0})
 const post=(price,rev=1,listing)=>shop(a,{action:'list',item,price,rev,listing})
 for(const price of [0,null,-1,1.5,'1',Number.MAX_SAFE_INTEGER+1])assert.ok((await post(price)).error)
 const [first]=(await post(30000)).listings
 assert.ok((await shop(b,purchase(first))).error)
 const [second]=(await post(1,2,first.id)).listings
 assert.notEqual(first.id,second.id)
 const buy=q=>shop(b,{...purchase(second),...q})
 for(const q of [{listing:first.id},{item:'nava'},{price:2},{rev:1},{price:{$gt:0}}])assert.ok((await buy(q)).error)
 assert.ok((await shop(a,purchase(second,3))).error)
 b.x+=6
 assert.ok((await buy()).error)
 Object.assign(b,julesStart)
 await write(b,{$unset:{missions:1}})
 assert.ok((await buy()).error)
 await write(b,{$set:{'missions.nava.runs':1}})
 assert.deepEqual((await shop(b,{})).listings,[{...second,seller:'Ana',mine:false}])
 const remove={action:'unlist',item,rev:3,listing:second.id}
 assert.ok((await shop(a,{...remove,listing:first.id})).error)
 assert.ok((await shop(b,{...remove,rev:0})).error)
 assert.deepEqual((await shop(a,remove)).listings,[])
 assert.ok((await buy()).error)
 assert.deepEqual(amounts(await read(a)),[-2840])
 assert.deepEqual(amounts(await read(b)),[])
})

test('Tablón · bloquea la venta durante una labor y paga al dueño desconectado',integration,async t=>{
 const {a,b,c,m,now,shop,post,write,read}=await setup(t)
 const ad=await post()
 const sell=()=>shop(a,{action:'sell',item:'sierra',rev:2})
 const buy=()=>shop(b,purchase(ad))
 a.farmWork={model:'sierra'}
 assert.ok((await sell()).error)
 assert.ok((await buy()).error)
 delete a.farmWork
 await write(a,{$set:{navaWorkUntil:now+1}})
 assert.ok((await sell()).error)
 assert.ok((await buy()).error)
 await write(a,{$set:{navaWorkUntil:now}})
 await shop(c,{action:'buy',item:'sierra',rev:0})
 assert.ok((await shop(c,purchase(ad,1))).error)
 m.players.delete(a.id)
 const receipt=await buy()
 assert.equal(receipt.amount,-ad.price)
 assert.equal(receipt.gear.selected,'sierra')
 assert.deepEqual(receipt.listings,[])
 assert.ok((await buy()).error)
 const owner=await read(a)
 assert.equal(owner.navaGear.selected,null)
 assert.equal(owner.coins,19463)
 assert.deepEqual(amounts(owner),[-1500,963])
 assert.equal(b.wallet,19037)
 assert.deepEqual(amounts(await read(b)),[-963])
})

test('Tablón · dos compradores simultáneos, una transferencia y un solo cobro',integration,async t=>{
 const {a,b,c,users,m,messages,shop,read,post}=await setup(t)
 const order=purchase(await post('nava',8167))
 const other=await setupSecano(users,{...m,publicCoins:{board:(_,op)=>op()}})
 const receipts=await Promise.all([shop(b,order),other.shop(c,order)])
 assert.equal(receipts.filter(r=>r.amount===-8167).length,1)
 assert.equal(receipts.filter(r=>r.error).length,1)
 const rows=await Promise.all([a,b,c].map(read))
 assert.equal(rows.filter(row=>row.navaGear?.selected==='nava').length,1)
 assert.deepEqual(amounts(rows[0]),[-10000,8167])
 assert.deepEqual(rows.slice(1).map(r=>r.coins).sort(),[11833,20000])
 assert.ok(rows.every(r=>!r.tractorOrder))
 assert.equal(messages.length,1)
})

test('Tablón · reintentar un cargo y una entrega conserva las demás compras y ambos saldos',integration,async t=>{
 const {a,b,users,shop,read,post,messages}=await setup(t)
 const order=purchase(await post('vega',1819),1)
 await shop(b,{action:'buy',item:'plow',rev:0})
 const update=users.updateOne.bind(users)
 users.updateOne=async(...args)=>{
  const result=await update(...args)
  const set=args[1].$set
  if(set?.tractorOrder||set?.tractorReceipt)throw Error('Respuesta perdida')
  return result
 }
 const receipt=await shop(b,order)
 assert.equal(receipt.amount,-1819)
 assert.deepEqual(receipt.gear.tools,['plow'])
 assert.deepEqual(receipt.gear.tractors,['vega'])
 assert.equal(a.wallet,18979)
 assert.equal(b.wallet,17136)
 assert.deepEqual(amounts(await read(a)),[-2840,1819])
 assert.deepEqual(amounts(await read(b)),[-1045,-1819])
 assert.equal(messages.length,1)
 assert.equal(messages[0][0],a.id)
})

test('Tablón · la reserva se devuelve si se retira el anuncio antes de pagar',integration,async t=>{
 const {a,b,users,shop,read,post,write}=await setup(t)
 const order=purchase(await post())
 const update=users.updateOne.bind(users)
 users.updateOne=async(...args)=>{
  const result=await update(...args)
  if(args[1].$set?.tractorOrder)await write(a,{$unset:{tractorListings:1},$inc:{'navaGear.rev':1}})
  return result
 }
 assert.ok((await shop(b,order)).error)
 assert.deepEqual(amounts(await read(b)),[-963,963])
 assert.equal(b.wallet,20000)
 assert.equal((await read(a)).navaGear.selected,'sierra')
 assert.deepEqual(amounts(await read(a)),[-1500])
})

test('Tablón · tras perder la confirmación de pago y reiniciar, solo falta entregar la máquina',integration,async t=>{
 const {users,m,a,b,read,post}=await setup(t)
 const order=purchase(await post())
 const isolated=await setupSecano(users,{...m,publicCoins:{board:(_,op)=>op()}})
 const update=users.updateOne.bind(users)
 users.updateOne=async(...args)=>{
  const result=await update(...args)
  if(args[1].$set?.tractorPaid)throw Error('Corte de conexión')
  return result
 }
 await assert.rejects(isolated.shop(b,order),/Corte/)
 users.updateOne=update
 assert.ok((await read(b)).tractorOrder)
 const restored=await setupSecano(users,m)
 await isolated.retrySales()
 assert.ok((await restored.shop(b,order)).error)
 assert.equal(a.wallet,19463)
 assert.equal(b.wallet,19037)
 assert.deepEqual(amounts(await read(a)),[-1500,963])
 const buyer=await read(b)
 assert.equal(buyer.tractorOrder,undefined)
 assert.deepEqual(buyer.navaGear.tractors,['sierra'])
 assert.deepEqual(amounts(buyer),[-963])
})

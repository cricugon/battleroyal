import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import test from 'node:test'
import {MongoClient,ObjectId} from 'mongodb'
import {io} from 'socket.io-client'
import {setupNavaMarket} from '../server/navaMarket.js'
import {navaPlots} from '../shared/nava.js'
import {hallNotice,hallPoint} from '../shared/townHall.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:30000}
const order=({id,price})=>({type:'buyNava',plot:id,price})
const [one,two,three]=navaPlots
const plot=one.id

async function setup(t){
 const client=new MongoClient(uri),database='nava_market_'+randomUUID().replaceAll('-','')
 const db=client.db(database),users=db.collection('users')
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 return {users,database}
}

async function neighbours(t){
 const {users}=await setup(t)
 const players=['Alba','Mario','Rosa'].map(name=>({_id:new ObjectId(),name,coins:10000,navaOwned:[]}))
 await users.insertMany(players)
 const [seller,buyer,other]=players.map(p=>String(p._id))
 const events=[],market=await setupNavaMarket(users,sale=>events.push(sale))
 const read=id=>users.findOne({_id:new ObjectId(id)})
 async function advertise(price,listing){
  const r=await market.listSale(seller,{plot,price,listing})
  assert.ok(!r.error,r.error)
  return price===null?r:{plot,price,listing:r.listings[plot].id}
 }
 return {market,users,seller,buyer,other,events,read,advertise}
}

test('La Nava · precio municipal, dos títulos separados de huertas y solares y reintentos sin doble cargo',integration,async t=>{
 const {market,users,seller,buyer,read,events}=await neighbours(t)
 const _id=new ObjectId(seller),otherLand={vegaPlots:['V01'],boleaLots:[{plot:'B01'}]}
 await users.updateOne({_id},{$set:{...otherLand,coins:one.price-1}})
 assert.match((await market.buy(seller,order(one))).error,/monedas/)
 await users.updateOne({_id},{$set:{coins:one.price+two.price}})
 for(const price of [0,null,String(one.price),one.price-1,one.price+1]){
  assert.ok((await market.buy(seller,{plot,price})).error)
 }
 for(const id of ['Jules','V01','B01','__proto__',{$ne:plot}]){
  assert.ok((await market.buy(seller,{...order(one),plot:id})).error)
 }
 const token=randomUUID(),receipt=await market.buy(seller,order(one),token)
 assert.deepEqual(receipt,{owners:{[plot]:'Alba'},listings:{},owned:[plot],coins:two.price})
 assert.deepEqual(await market.buy(seller,order(one),token),receipt)
 assert.deepEqual(events,[{plot,owner:'Alba'}])
 assert.ok((await market.buy(seller,order(one))).error)
 assert.ok((await market.buy(buyer,order(one))).error)
 assert.equal((await read(buyer)).coins,10000)
 assert.deepEqual((await market.buy(seller,order(two))).owned,[plot,two.id])
 assert.match((await market.buy(seller,order(three))).error,/máximo/)
 const saved=await read(seller)
 for(const key of Object.keys(otherLand))assert.deepEqual(saved[key],otherLand[key])
 assert.deepEqual(saved.navaFields,{[plot]:{rev:0},[two.id]:{rev:0}})
 assert.deepEqual(saved.walletPending.map(m=>m.amount),[-one.price,-two.price])
 assert.equal(saved.coins,0)
})

test('La Nava · solo el titular puede modificar el anuncio y la última oferta transmite el cultivo',integration,async t=>{
 const {market,users,seller,buyer,read,advertise}=await neighbours(t)
 await market.buy(seller,order(one))
 await market.buy(seller,order(two))
 const field={rev:4,cereal:'trigo',progress:[2,3],at:81234}
 await users.updateOne({_id:new ObjectId(seller)},{$set:{['navaFields.'+plot]:field}})
 for(const price of [0,null,'42',-22,5.5,Number.MAX_SAFE_INTEGER+1]){
  assert.ok((await market.listSale(seller,{plot,price})).error)
 }
 assert.ok((await market.listSale(buyer,{plot,price:1})).error)
 const old=await advertise(1700),edited=await advertise(1500,old.listing)
 assert.ok((await market.listSale(buyer,{...edited,price:null})).error)
 assert.ok((await market.listSale(seller,{...old,price:null})).error)
 assert.deepEqual((await advertise(null,edited.listing)).listings,{})
 const current=await advertise(1500)
 for(const q of [old,edited,{...current,price:1},{...current,listing:{$ne:''}},{...current,plot:two.id}]){
  assert.ok((await market.buy(buyer,q)).error)
 }
 assert.equal((await read(buyer)).walletPending,undefined)
 const token=randomUUID(),result=await market.buy(buyer,current,token)
 assert.deepEqual(result.owned,[plot])
 assert.deepEqual(result.listings,{})
 assert.deepEqual(await market.buy(buyer,current,token),result)
 const former=await read(seller),owner=await read(buyer)
 assert.deepEqual(former.navaOwned,[two.id])
 assert.deepEqual(former.navaFields,{[two.id]:{rev:0}})
 assert.deepEqual(owner.navaFields,{[plot]:field})
 assert.equal(former.walletPending.at(-1).amount,current.price)
 assert.equal(owner.walletPending[0].amount,-current.price)
 assert.equal(former.coins+owner.coins,20000-one.price-two.price)
 assert.deepEqual((await market.buy(seller,order(three))).owned,[two.id,three.id])
})

test('La Nava · solo cabe una compra más, incluso con ofertas privadas y municipales simultáneas',integration,async t=>{
 const {market,users,seller,buyer,other,read,advertise}=await neighbours(t)
 await market.buy(seller,order(one))
 await market.buy(buyer,order(two))
 const ad=await advertise(1300),remote=await setupNavaMarket(users)
 const results=await Promise.all([market.buy(buyer,order(three)),remote.buy(buyer,ad)])
 assert.equal(results.filter(r=>!r.error).length,1)
 const saved=await read(buyer)
 assert.equal(saved.navaOwned.length,2)
 assert.equal(saved.coins,10000-two.price-(results[0].error?ad.price:three.price))
 if(!saved.navaOwned.includes(plot)){
  assert.ok((await market.buy(buyer,ad)).error)
  assert.ok(!(await remote.buy(other,ad)).error)
 }
 assert.equal((await read(seller)).coins,10000-one.price+ad.price)
 assert.equal(await users.countDocuments({navaOwned:plot}),1)
})

test('La Nava · dos servidores compiten por un mismo anuncio y solo uno cobra la compra',integration,async t=>{
 const {market,users,seller,buyer,other,read,advertise}=await neighbours(t)
 await market.buy(seller,order(one))
 const ad=await advertise(1700),remote=await setupNavaMarket(users)
 const pair=await Promise.all([market.buy(buyer,ad),remote.buy(other,ad)])
 assert.equal(pair.filter(r=>!r.error).length,1)
 const [winner,loser]=pair[0].error?[other,buyer]:[buyer,other]
 assert.equal((await read(winner)).coins,10000-ad.price)
 assert.equal((await read(loser)).coins,10000)
 assert.equal((await read(seller)).coins,10000-one.price+ad.price)
 assert.equal(await users.countDocuments({navaOwned:plot}),1)
})

test('La Nava · una labor durante la venta conserva el cultivo y devuelve la reserva',integration,async t=>{
 const {market,users,seller,buyer,read,advertise}=await neighbours(t)
 await market.buy(seller,order(one))
 const ad=await advertise(1200),update=users.updateOne.bind(users)
 users.updateOne=async(filter,changes)=>{
  const result=await update(filter,changes)
  if(changes.$set?.navaOrder)await update({navaOwned:plot},{$inc:{['navaFields.'+plot+'.rev']:1}})
  return result
 }
 assert.match((await market.buy(buyer,ad)).error,/cultivo/)
 assert.equal((await read(seller)).navaFields[plot].rev,1)
 const saved=await read(buyer)
 assert.equal(saved.coins,10000)
 assert.equal(saved.navaOrder,undefined)
 assert.deepEqual(saved.walletPending.map(m=>m.amount),[-ad.price,ad.price])
})

test('La Nava · un reinicio entre cobro y entrega reserva la tierra y recupera la cosecha una sola vez',integration,async t=>{
 const {market,users,seller,buyer,other,read,advertise}=await neighbours(t)
 await market.buy(seller,order(one))
 const field={rev:2,cereal:'cebada'}
 await users.updateOne({navaOwned:plot},{$set:{['navaFields.'+plot]:field}})
 const ad=await advertise(1810),remote=await setupNavaMarket(users)
 const write=users.findOneAndUpdate.bind(users)
 users.findOneAndUpdate=async()=>{throw Error('Corte antes de la escritura')}
 const token=randomUUID()
 await assert.rejects(market.buy(buyer,ad,token),/Corte/)
 users.findOneAndUpdate=write
 assert.ok((await remote.buy(other,order(one))).error)
 const transfers=[]
 const restored=await setupNavaMarket(users,null,transfer=>transfers.push(transfer))
 assert.deepEqual((await restored.buy(buyer,ad,token)).owned,[plot])
 assert.deepEqual(transfers,[{buyer,seller,plot,price:ad.price,owner:'Mario',field}])
 assert.equal((await read(seller)).coins,10000-one.price+ad.price)
 const saved=await read(buyer)
 assert.deepEqual(saved.navaFields[plot],field)
 assert.equal(saved.coins,10000-ad.price)
 assert.equal(saved.navaOrder,undefined)
 assert.deepEqual((await read(seller)).navaOwned,[])
})

test('La Nava · en Secretaría se exige Por el surco y ambos jugadores reciben los cambios de titular y rento',integration,async t=>{
 const {createService}=await import('../dist/service.mjs')
 const {users,database}=await setup(t)
 const service=await createService({uri,database}),sockets=[]
 service.server.listen(0,'127.0.0.1')
 await once(service.server,'listening')
 const url='http://127.0.0.1:'+service.server.address().port
 async function connect(name,unlocked){
  const response=await fetch(url+'/api/register',{method:'POST',
   headers:{'Content-Type':'application/json'},body:JSON.stringify({name,password:randomUUID()})})
  assert.equal(response.status,201)
  const cookie=response.headers.get('set-cookie').split(';')[0]
  const {user:{id}}=await response.json()
  await users.updateOne({_id:new ObjectId(id)},{$set:{coins:10000,vegaVisited:true,...(unlocked&&{'missions.nava.runs':1})}})
  const socket=io(url,{extraHeaders:{Cookie:cookie},auth:{mode:'public'},autoConnect:false,
   transports:['websocket'],reconnection:false})
  sockets.push(socket)
  const ready=once(socket,'welcome',{signal:AbortSignal.timeout(7000)})
  socket.connect()
  await ready
  const player=service.match.players.get(id)
  Object.assign(player,hallNotice)
  return {player,vega:q=>socket.timeout(4000).emitWithAck('vega',q),
   change:()=>once(socket,'navaMarket',{signal:AbortSignal.timeout(4000)})}
 }
 try{
  const seller=await connect('Alba',true),buyer=await connect('Mario',true),learner=await connect('Rosa',false)
  const read={type:'navaLots'}
  for(const q of [read,order(one),{type:'listNava',plot,price:1600}]){
   assert.match((await learner.vega(q)).error,/Jules/)
   Object.assign(seller.player,hallPoint(0,-1))
   assert.ok((await seller.vega(q)).error)
   Object.assign(seller.player,hallNotice)
  }
  const initial=await seller.vega(read)
  assert.deepEqual(initial.owned,[])
  const bought=buyer.change()
  assert.deepEqual((await seller.vega(order(one))).owned,[plot])
  assert.deepEqual(await bought,[{plot,owner:'Alba'}])
  assert.deepEqual(seller.player.navaOwned,[plot])
  assert.equal(seller.player.wallet,initial.coins-one.price)
  const price=1380,posted=buyer.change()
  const ad=await seller.vega({type:'listNava',plot,price})
  assert.deepEqual(await posted,[{plot}])
  assert.ok(ad.listings[plot].id)
  assert.deepEqual((await buyer.vega(read)).listings,ad.listings)
  const sold=seller.change()
  const resale=await buyer.vega({type:'buyNava',plot,price,listing:ad.listings[plot].id})
  assert.deepEqual(resale.owned,[plot])
  assert.deepEqual(await sold,[{plot,owner:'Mario'}])
  assert.deepEqual(seller.player.navaOwned,[])
  assert.deepEqual(buyer.player.navaOwned,[plot])
  assert.equal(buyer.player.wallet,resale.coins)
  const former=await seller.vega(read)
  assert.equal(former.coins,initial.coins-one.price+price)
  assert.deepEqual(former.listings,{})
  assert.deepEqual((await buyer.vega({type:'list'})).owned,[])
  assert.deepEqual((await buyer.vega({type:'lots'})).owned,[])
  const tenant=await connect('Marta',true)
  const rent={type:'rent',plot}
  const offer=await buyer.vega({...rent,action:'list',percent:22,daily:7})
  assert.ifError(offer.error)
  const listing=offer.rents[plot].id,take={...rent,listing,action:'take'}
  assert.match((await learner.vega(take)).error,/Jules/)
  Object.assign(tenant.player,hallPoint(0,-1))
  assert.ok((await tenant.vega(take)).error)
  Object.assign(tenant.player,hallNotice)
  const signed=await tenant.vega(take)
  assert.ifError(signed.error)
  assert.equal(signed.rents[plot].mine,true)
  assert.equal(signed.rents[plot].tenant,'Marta')
  assert.equal(signed.owners[plot],'Mario')
  assert.deepEqual(signed.owned,[])
  assert.deepEqual(service.match.privateState(tenant.player).navaRented,[plot])
  assert.deepEqual(service.match.privateState(buyer.player).navaLeased,[plot])
  const back=await buyer.vega({...rent,listing,action:'cancel',compensation:0})
  assert.ifError(back.error)
  assert.deepEqual(back.rents,{})
  assert.deepEqual(back.owned,[plot])
  assert.deepEqual(tenant.player.navaRented,[])
 }finally{
  for(const socket of sockets)socket.disconnect()
  await service.close()
 }
})

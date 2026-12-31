import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import test from 'node:test'
import {MongoClient,ObjectId} from 'mongodb'
import {io} from 'socket.io-client'
import {createService} from '../dist/service.mjs'
import {rollBird} from '../shared/birdSpecies.js'
import {salesBoardPoint} from '../shared/salesBoard.js'
import {furniturePoint} from '../shared/streetMarket.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:45000}

async function fixture(t){
 const client=new MongoClient(uri)
 const db=client.db('sales_'+randomUUID().replaceAll('-',''))
 const users=db.collection('users'),sockets=[]
 let service
 t.after(async()=>{
  for(const s of sockets)s.disconnect()
  await service?.close()
  try{await db.dropDatabase()}finally{await client.close()}
 })
 if(!(await db.command({hello:1})).setName){
  t.skip('Requiere réplicas para las compras.')
  return
 }
 service=await createService({uri,database:db.databaseName})
 service.server.listen(0,'127.0.0.1')
 await once(service.server,'listening')
 const url='http://127.0.0.1:'+service.server.address().port
 const {match}=service
 async function register(name,birds=[],marketSeen=false){
  const res=await fetch(url+'/api/register',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({name,password:randomUUID()})})
  assert.equal(res.status,201)
  const {user:{id}}=await res.json()
  const _id=new ObjectId(id)
  await users.updateOne({_id},{$set:birds?{coins:500,birdGear:{birds,cages:2,bait:0},
   missions:{wine:{runs:1},fishing:{runs:1},crayfish:{runs:1},birds:{runs:1}}}:
   {coins:500,marketSeen,missions:{wine:{runs:1}}}})
  return {id,_id,cookie:res.headers.get('set-cookie').split(';')[0]}
 }
 async function join({cookie,id},mode='public'){
  const socket=io(url,{extraHeaders:{Cookie:cookie},auth:{mode},autoConnect:false,transports:['websocket'],reconnection:false})
  sockets.push(socket)
  const welcome=once(socket,mode==='public'?'welcome':'duel:queue',{signal:AbortSignal.timeout(7000)})
  socket.connect()
  await welcome
  await match.publicCoins.pending.get(id)
  return {socket,player:match.players.get(id),send:q=>socket.timeout(6000).emitWithAck('sales',q)}
 }
 return {db,users,match,register,join}
}

test('Tablón del Bar Nuevo · sala, acceso a distancia, ofertas al reconectar y compraventa con dos cuentas',integration,async t=>{
 const game=await fixture(t)
 if(!game)return
 const {db,users,match,register,join}=game
 const [one,two]=[rollBird('park',randomUUID(),()=>.4),rollBird('vega',randomUUID(),()=>.999)]
 const owner=await register('Anselmo',[one,two]),bidder=await register('Lola')
 const seller=await join(owner),buyer=await join(bidder)
 const queue=await join(await register('Ramiro'),'duel')
 assert.ok((await queue.send({action:'mine'})).error)
 assert.ok((await buyer.send({action:'board'})).error)
 const before=[seller.player.wallet,buyer.player.wallet]
 const ad=await seller.send({action:'list',birdId:one.id,price:160})
 assert.equal(ad.free,1,ad.error)
 const listing=ad.listings[0].id
 const bid={action:'offer',listing,price:123}
 assert.ok((await buyer.send(bid)).error)
 assert.ok((await buyer.send({action:'buy',listing,price:160})).error)
 Object.assign(buyer.player,salesBoardPoint)
 assert.deepEqual((await buyer.send({action:'board'})).listings[0].bird,one)
 const refresh=once(seller.socket,'salesChanged',{signal:AbortSignal.timeout(6000)})
 const proposed=await buyer.send(bid)
 assert.equal(proposed.listings[0].myOffer.price,123)
 await refresh
 assert.equal(match.privateState(seller.player).saleOffers,1)
 assert.equal(match.publicState(seller.player).saleOffers,undefined)
 seller.socket.disconnect()
 const back=await join(owner)
 assert.equal(match.privateState(back.player).saleOffers,1)
 const mine=await back.send({action:'mine'})
 const offer=mine.listings[0].offers[0]
 assert.equal(offer.buyer,'Lola')
 buyer.socket.disconnect()
 const accept={action:'accept',listing,offer:offer.id}
 const sold=await back.send(accept)
 assert.deepEqual(sold.listings,[],sold.error)
 assert.equal(sold.coins,before[0]+123)
 assert.ok((await back.send(accept)).error)
 const received=await join(bidder)
 assert.equal(received.player.wallet,before[1]-123)
 assert.deepEqual(received.player.birdGear.birds,[one])
 Object.assign(received.player,salesBoardPoint)
 const second=await back.send({action:'list',birdId:two.id,price:220})
 assert.equal(second.free,2,second.error)
 const order={action:'buy',listing:second.listings[0].id,price:220}
 const direct=await received.send(order)
 assert.equal(direct.free,0,direct.error)
 assert.deepEqual(received.player.birdGear.birds,[one,two])
 assert.equal(back.player.wallet,before[0]+343)
 assert.equal(received.player.wallet,before[1]-343)
 assert.equal(await db.collection('birdListings').countDocuments(),0)
 assert.deepEqual((await users.findOne({_id:owner._id})).birdGear.birds,[])
})

test('Mercadillo · compra sin mesa, control de ubicación, aviso en el puesto y aceptación sin conexión',integration,async t=>{
 const game=await fixture(t)
 if(!game)return
 const {db,users,match,register,join}=game
 const owner=await register('Amalia',null),bidder=await register('Pedro',null,true)
 const seller=await join(owner),buyer=await join(bidder)
 const before=[seller.player.wallet,buyer.player.wallet]
 const retail={action:'retail',kind:'aviary',price:210}
 assert.ok((await seller.send(retail)).error)
 assert.ok((await buyer.send({action:'market'})).error)
 Object.assign(seller.player,furniturePoint)
 Object.assign(buyer.player,furniturePoint)
 assert.match((await seller.send({action:'market'})).error,/Habla primero/)
 match.action(seller.player,{type:'marketTalk'})
 assert.ok(seller.player.marketIntro)
 match.action(seller.player,{type:'missionSkip'})
 assert.ok(seller.player.marketSeen)
 assert.ok((await seller.send({...retail,price:1})).error)
 const order=await seller.send(retail)
 assert.equal(order.coins,before[0]-210,order.error)
 assert.equal(order.wood.aviary,1)
 assert.equal(order.wood.bench,false)
 assert.equal(order.birdsDone,false)
 assert.equal(match.privateState(seller.player).wood.aviary,1)
 const refresh=once(buyer.socket,'salesBoardChanged',{signal:AbortSignal.timeout(6000)})
 Object.assign(seller.player,salesBoardPoint)
 const sale=await seller.send({action:'list',kind:'aviary',price:170})
 assert.equal(sale.wood.aviary,0,sale.error)
 assert.equal(sale.wood.rev,order.wood.rev+1)
 await refresh
 const listing=sale.listings[0].id
 const ad=(await buyer.send({action:'market'})).listings[0]
 assert.deepEqual(ad,{id:listing,kind:'aviary',price:170,seller:'Amalia',mine:false})
 Object.assign(buyer.player,salesBoardPoint)
 assert.deepEqual((await buyer.send({action:'board'})).listings,[])
 assert.ok((await buyer.send({action:'buy',listing,price:170})).error)
 const bid={action:'offer',listing,price:145,market:true}
 assert.ok((await buyer.send(bid)).error)
 Object.assign(buyer.player,furniturePoint)
 const proposed=await buyer.send(bid)
 assert.equal(proposed.listings[0].myOffer.price,145,proposed.error)
 assert.equal(match.privateState(seller.player).saleOffers,1)
 assert.equal(match.publicState(seller.player).saleOffers,undefined)
 buyer.socket.disconnect()
 seller.socket.disconnect()
 const back=await join(owner)
 assert.equal(match.privateState(back.player).saleOffers,1)
 const offer=(await back.send({action:'mine'})).listings[0].offers[0]
 const sold=await back.send({action:'accept',listing,offer:offer.id})
 assert.deepEqual(sold.listings,[],sold.error)
 assert.equal(sold.coins,before[0]-210+145)
 const received=await join(bidder)
 assert.equal(received.player.wallet,before[1]-145)
 assert.equal(received.player.wood.aviary,1)
 assert.equal(received.player.wood.bench,false)
 assert.equal(await db.collection('furnitureListings').countDocuments(),0)
 const ownerAccount=await users.findOne({_id:owner._id})
 assert.equal(ownerAccount.wood.aviary,0)
 assert.equal(ownerAccount.marketSeen,true)
 assert.equal((await users.findOne({_id:bidder._id})).wood.aviary,1)
})

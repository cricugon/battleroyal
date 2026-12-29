import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import test from 'node:test'
import {MongoClient,ObjectId} from 'mongodb'
import {io} from 'socket.io-client'
import {createService} from '../dist/service.mjs'
import {setupBoleaMarket} from '../server/boleaMarket.js'
import {boleaPlots} from '../shared/boleaPlots.js'
import {hallNotice,hallPoint} from '../shared/townHall.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:30000}
const request=({id,price})=>({type:'buyLot',plot:id,price})

async function setup(t){
 const client=new MongoClient(uri),database='bolea_market_'+randomUUID().replaceAll('-','')
 const db=client.db(database),users=db.collection('users')
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 return {users,database}
}

test('Bolea · venta municipal al precio del catálogo, sin usos de huerta ni cobros duplicados',integration,async t=>{
 const {users}=await setup(t)
 const [first,second]=boleaPlots,order=request(first)
 const _id=new ObjectId(),id=String(_id),token=randomUUID(),events=[]
 await users.insertOne({_id,name:'Alba',coins:first.price-1})
 const market=await setupBoleaMarket(users,sale=>events.push(sale))
 assert.match((await market.buy(id,order)).error,/monedas/)
 const coins=first.price+second.price
 await users.updateOne({_id},{$set:{coins}})
 for(const price of [0,null,'10000',first.price-1,first.price+1]){
  assert.ok((await market.buy(id,{...order,price})).error)
 }
 for(const plot of ['V01','__proto__',null,{$ne:first.id}]){
  assert.ok((await market.buy(id,{...order,plot})).error)
 }
 assert.deepEqual(await market.catalogue(id),{owners:{},owned:[],coins})
 const receipt=await market.buy(id,order,token)
 assert.deepEqual(receipt,{owners:{[first.id]:'Alba'},owned:[first.id],coins:second.price})
 assert.deepEqual(await market.buy(id,order,token),receipt)
 assert.ok((await market.buy(id,order)).error)
 assert.deepEqual(events,[{plot:first.id,owner:'Alba'}])
 const saved=await users.findOne({_id})
 for(const key of ['vegaPlots','vespino','farms','farmStock','vegaOrders'])assert.equal(saved[key],undefined)
 const [{at,...deed}]=saved.boleaLots
 assert.deepEqual(deed,{plot:first.id,area:first.area,price:first.price,token})
 assert.deepEqual(saved.walletPending,[{at,amount:-first.price,label:'Ayuntamiento · Compra de solar '+first.id+' en la Bolea'}])
 const restart=await setupBoleaMarket(users)
 assert.deepEqual(restart.owners,receipt.owners)
 assert.deepEqual(await restart.catalogue(id),receipt)
 const next=await restart.buy(id,request(second))
 assert.deepEqual(next.owned,[first.id,second.id])
 assert.equal(next.coins,0)
})

test('Bolea · dos compradores en servidores distintos solo generan un cargo y una escritura',integration,async t=>{
 const {users}=await setup(t)
 const [first]=boleaPlots,order=request(first)
 const players=['Rosa','Lucas'].map(name=>({_id:new ObjectId(),name,coins:first.price}))
 await users.insertMany(players)
 const markets=[await setupBoleaMarket(users),await setupBoleaMarket(users)]
 const results=await Promise.all(markets.map((m,i)=>m.buy(String(players[i]._id),order)))
 assert.equal(results.filter(r=>!r.error).length,1)
 const winner=results.findIndex(r=>!r.error),owner=players[winner].name
 for(const [i,p] of players.entries()){
  const won=i===winner
  assert.deepEqual(results[i].owners,{[first.id]:owner})
  const account=await users.findOne({_id:p._id})
  assert.equal(account.coins,won?0:first.price)
  assert.equal(account.walletPending?.length??0,won?1:0)
  assert.equal(account.boleaLots?.length??0,won?1:0)
 }
})

test('Bolea · solo se compra a pie en el tablón público y el cartel cambia para visitantes y nuevas conexiones',integration,async t=>{
 const {users,database}=await setup(t)
 const service=await createService({uri,database}),sockets=[]
 service.server.listen(0,'127.0.0.1')
 await once(service.server,'listening')
 const url='http://127.0.0.1:'+service.server.address().port
 const [first]=boleaPlots,order=request(first)
 async function connect(name,mode='public'){
  const response=await fetch(url+'/api/register',{method:'POST',
   headers:{'Content-Type':'application/json'},body:JSON.stringify({name,password:randomUUID()})})
  assert.equal(response.status,201)
  const cookie=response.headers.get('set-cookie').split(';')[0]
  const {user:{id}}=await response.json()
  await users.updateOne({_id:new ObjectId(id)},{$set:{coins:first.price}})
  const socket=io(url,{extraHeaders:{Cookie:cookie},auth:{mode},autoConnect:false,
   transports:['websocket'],reconnection:false})
  sockets.push(socket)
  const event=once(socket,mode==='public'?'welcome':'duel:queue',{signal:AbortSignal.timeout(7000)})
  socket.connect()
  const [welcome]=await event
  return {socket,player:service.match.players.get(id),welcome,
   vega:q=>socket.timeout(4000).emitWithAck('vega',q)}
 }
 try{
  const buyer=await connect('Eloy'),visitor=await connect('Sara')
  assert.deepEqual(visitor.welcome.boleaOwners,{})
  Object.assign(buyer.player,hallPoint(0,-1))
  assert.ok((await buyer.vega(order)).error)
  assert.ok((await buyer.vega({type:'lots'})).error)
  Object.assign(buyer.player,hallNotice)
  const initial=await buyer.vega({type:'lots'})
  assert.equal(initial.coins,first.price+1)
  const change=once(visitor.socket,'boleaMarket',{signal:AbortSignal.timeout(4000)})
  const result=await buyer.vega(order)
  assert.equal(result.coins,1)
  assert.equal(buyer.player.wallet,1)
  assert.deepEqual(await change,[{plot:first.id,owner:'Eloy'}])
  assert.ok((await buyer.vega({...order,type:'listSale'})).error)
  assert.deepEqual((await buyer.vega({type:'list'})).owned,[])
  const late=await connect('Juan')
  assert.deepEqual(late.welcome.boleaOwners,{[first.id]:'Eloy'})
  const queue=await connect('Jose','duel')
  assert.ok((await queue.vega(order)).error)
 }finally{
  for(const socket of sockets)socket.disconnect()
  await service.close()
 }
})

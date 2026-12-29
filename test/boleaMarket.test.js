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
 assert.deepEqual(await market.catalogue(id),{owners:{},listings:{},owned:[],coins})
 const receipt=await market.buy(id,order,token)
 assert.deepEqual(receipt,{owners:{[first.id]:'Alba'},listings:{},owned:[first.id],coins:second.price})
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
 assert.match(next.error,/un solar/)
 assert.deepEqual(next.owned,[first.id])
 assert.equal(next.coins,second.price)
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

async function neighbours(t){
 const {users}=await setup(t)
 const ids=['Lola','Antonio','Pablo'].map(name=>({_id:new ObjectId(),name,coins:60000}))
 await users.insertMany(ids)
 const market=await setupBoleaMarket(users)
 const [seller,buyer,other]=ids.map(p=>String(p._id))
 const [first,second]=boleaPlots,plot=first.id
 const read=id=>users.findOne({_id:new ObjectId(id)})
 const list=async(price,listing)=>{
  const data=await market.listSale(seller,{plot,price,listing})
  assert.ok(!data.error,data.error)
  return price===null?data:{type:'buyLot',plot,price,listing:data.listings[plot].id}
 }
 return {market,users,first,second,plot,seller,buyer,other,read,list}
}

test('Bolea · solo el dueño anuncia, cambia el precio o retira. Una oferta anterior nunca sirve',integration,async t=>{
 const {market,first,second,plot,seller,buyer,read,list}=await neighbours(t)
 await market.buy(seller,request(first))
 for(const price of [0,null,'42',-22,5.5,Number.MAX_SAFE_INTEGER+1]){
  assert.ok((await market.listSale(seller,{plot,price})).error)
 }
 assert.ok((await market.listSale(buyer,{plot,price:1})).error)
 assert.ok((await market.listSale(seller,{plot:'__proto__',price:1})).error)
 const old=await list(49000)
 assert.ok((await market.buy(seller,old)).error)
 assert.ok((await market.buy(seller,request(second))).error)
 assert.ok((await market.listSale(buyer,{...old,price:null})).error)
 const ad=await list(15000,old.listing)
 assert.notEqual(ad.listing,old.listing)
 assert.ok((await market.listSale(seller,{...old,price:null})).error)
 for(const q of [old,request(first),{...ad,price:100},{...ad,listing:{$ne:''}},{...ad,plot:second.id}]){
  assert.ok((await market.buy(buyer,q)).error)
 }
 assert.deepEqual((await list(null,ad.listing)).listings,{})
 assert.ok((await market.buy(buyer,ad)).error)
 assert.equal((await read(buyer)).coins,60000)
 assert.equal((await read(buyer)).walletPending,undefined)
 assert.deepEqual((await market.catalogue(seller)).owned,[plot])
})

test('Bolea · el único hueco se comparte entre el Ayuntamiento y los vendedores, incluso con dos procesos',integration,async t=>{
 const {market,users,first,second,plot,seller,buyer,other,read,list}=await neighbours(t)
 await market.buy(seller,request(first))
 const ad=await list(30),remote=await setupBoleaMarket(users)
 const results=await Promise.all([market.buy(buyer,request(second)),remote.buy(buyer,ad)])
 assert.equal(results.filter(r=>!r.error).length,1)
 const won=results[0].error?ad:request(second)
 const account=await read(buyer)
 assert.deepEqual(account.boleaLots.map(lot=>lot.plot),[won.plot])
 assert.equal(account.coins,60000-won.price)
 assert.equal(account.walletPending.length,1)
 assert.equal(account.boleaOrder,undefined)
 if(won.plot!==plot){
  assert.ok((await market.buy(buyer,ad)).error)
  assert.ok(!(await remote.buy(other,ad)).error)
 }
 assert.equal((await read(seller)).coins,60000-first.price+30)
 assert.deepEqual((await market.catalogue(seller)).owned,[])
 assert.ok(!(await market.buy(seller,request(boleaPlots[2]))).error)
})

test('Bolea · dos compradores de un anuncio generan una sola escritura y dos apuntes opuestos',integration,async t=>{
 const {market,users,first,plot,seller,buyer,other,read,list}=await neighbours(t)
 await market.buy(seller,request(first))
 const ad=await list(21234),remote=await setupBoleaMarket(users)
 assert.deepEqual((await remote.catalogue(buyer)).listings[plot],{price:ad.price,id:ad.listing})
 const results=await Promise.all([market.buy(buyer,ad),remote.buy(other,ad)])
 assert.equal(results.filter(r=>!r.error).length,1)
 const [winner,loser]=results[0].error?[other,buyer]:[buyer,other]
 const owner=await read(winner),former=await read(seller)
 assert.equal(owner.coins,60000-ad.price)
 assert.equal(owner.boleaLots[0].price,ad.price)
 assert.equal(owner.walletPending[0].amount,-ad.price)
 assert.equal(former.coins,60000-first.price+ad.price)
 assert.equal(former.walletPending[1].amount,ad.price)
 assert.match(former.walletPending[1].label,/Venta de solar B01/)
 assert.equal(former.boleaLots,undefined)
 assert.equal((await read(loser)).coins,60000)
 const data=await market.catalogue(loser)
 assert.equal(data.owners[plot],owner.name)
 assert.deepEqual(data.listings,{})
 assert.ok((await remote.buy(loser,ad)).error)
})

test('Bolea · un reinicio entre el cobro y la entrega no permite una venta municipal ni duplica ingresos',integration,async t=>{
 const {market,users,first,plot,seller,buyer,other,read,list}=await neighbours(t)
 await market.buy(seller,request(first))
 const ad=await list(19000),otherMarket=await setupBoleaMarket(users)
 const update=users.updateOne.bind(users)
 users.updateOne=async(filter,changes)=>{
  if(changes.$push?.boleaLots)throw Error('Corte antes de la escritura')
  return update(filter,changes)
 }
 const token=randomUUID()
 await assert.rejects(market.buy(buyer,ad,token),/Corte/)
 users.updateOne=update
 assert.ok((await otherMarket.buy(other,request(first))).error)
 const restored=await setupBoleaMarket(users)
 assert.deepEqual((await restored.buy(buyer,ad,token)).owned,[plot])
 assert.equal((await read(seller)).coins,60000-first.price+ad.price)
 assert.equal((await read(buyer)).coins,60000-ad.price)
 assert.equal((await read(other)).coins,60000)
 assert.equal((await read(buyer)).boleaOrder,undefined)
})

test('Bolea · una retirada durante la reserva devuelve el dinero y el dueño conserva sus solares anteriores',integration,async t=>{
 const {market,users,first,second,plot,seller,buyer,read,list}=await neighbours(t)
 await users.updateOne({_id:new ObjectId(seller)},{$set:{boleaLots:[{plot},{plot:second.id}]}})
 const ad=await list(11000)
 const update=users.updateOne.bind(users)
 users.updateOne=async(filter,changes)=>{
  const result=await update(filter,changes)
  if(changes.$set?.boleaOrder)await list(null,ad.listing)
  return result
 }
 assert.ok((await market.buy(buyer,ad)).error)
 users.updateOne=update
 const refunded=await read(buyer)
 assert.equal(refunded.coins,60000)
 assert.equal(refunded.boleaOrder,undefined)
 assert.deepEqual(refunded.walletPending.map(m=>m.amount),[-11000,11000])
 assert.deepEqual((await market.catalogue(seller)).owned,[plot,second.id])
 assert.ok(!(await market.buy(buyer,await list(1))).error)
 assert.deepEqual((await market.catalogue(seller)).owned,[second.id])
 assert.ok((await market.buy(seller,request(boleaPlots[2]))).error)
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
  const ad={type:'listLot',plot:first.id,price:2000}
  Object.assign(buyer.player,hallPoint(0,-1))
  assert.ok((await buyer.vega(ad)).error)
  Object.assign(buyer.player,hallNotice)
  const posted=once(visitor.socket,'boleaMarket',{signal:AbortSignal.timeout(4000)})
  const {listings,error}=await buyer.vega(ad)
  assert.ok(listings,error)
  assert.deepEqual(await posted,[{plot:first.id,owner:'Eloy',price:ad.price}])
  const late=await connect('Juan')
  assert.deepEqual(late.welcome.boleaOwners,{[first.id]:'Eloy'})
  assert.deepEqual(late.welcome.boleaListings,listings)
  assert.ok((await buyer.vega({...order,type:'listSale'})).error)
  assert.deepEqual((await buyer.vega({type:'list'})).owned,[])
  const bid={...ad,type:'buyLot',listing:listings[first.id].id}
  Object.assign(visitor.player,hallNotice)
  const sold=once(late.socket,'boleaMarket',{signal:AbortSignal.timeout(4000)})
  const resale=await visitor.vega(bid)
  assert.deepEqual(resale.owned,[first.id])
  assert.deepEqual(resale.listings,{})
  assert.equal(visitor.player.wallet,first.price+1-ad.price)
  assert.deepEqual(await sold,[{plot:first.id,owner:'Sara'}])
  const former=await buyer.vega({type:'lots'})
  assert.deepEqual(former.owned,[])
  assert.equal(former.coins,1+ad.price)
  assert.equal(buyer.player.wallet,former.coins)
  const queue=await connect('Jose','duel')
  assert.ok((await queue.vega(order)).error)
  assert.ok((await queue.vega(ad)).error)
 }finally{
  for(const socket of sockets)socket.disconnect()
  await service.close()
 }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {setupStore} from '../server/store.js'
import {setupBirdBank} from '../server/birdBank.js'
import {setupPlotMarket} from '../server/plotMarket.js'
import {returnPlot} from '../server/plotReturn.js'
import {shopLabel,barLabel} from '../server/walletLabels.js'
import {rollBird} from '../shared/birdSpecies.js'
import {plots} from '../shared/vega.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:45000}
const now=Date.UTC(2026,11,28,12)
async function fixture(t,...balances){
 const client=new MongoClient(uri)
 const db=client.db('wallet_trade_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),accounts=balances.map((coins,i)=>({_id:new ObjectId(),coins,name:'Vecino'+i}))
 await users.insertMany(accounts)
 const ids=accounts.map(a=>String(a._id))
 const read=id=>users.findOne({_id:new ObjectId(id)})
 const set=(id,fields)=>users.updateOne({_id:new ObjectId(id)},{$set:fields})
 async function check(id,expected){
  const {coins,walletPending=[]}=await read(id)
  assert.deepEqual(walletPending.map(r=>[r.amount,r.label]),expected)
  assert.equal(coins,balances[ids.indexOf(id)]+walletPending.reduce((n,r)=>n+r.amount,0))
  for(const entry of walletPending){
   assert.ok(Number.isSafeInteger(entry.at)&&entry.at>0)
   assert.notEqual(entry.amount,0)
  }
 }
 return {users,read,set,check,ids,store:setupStore(db,undefined,()=>now,()=>0)}
}

test('Monedero · los recibos antiguos identifican tienda, artículo y cantidad sin mostrar códigos internos',()=>{
 assert.equal(shopLabel({id:'light',shop:'super',sell:false}),'Súper M · Compra · 9 mm × 30')
 assert.equal(shopLabel({id:'light',shop:'estanco',sell:true}),'Estanco · Venta · 9 mm × 60')
 assert.equal(shopLabel({id:'seed-potato',shop:'super',count:10}),'Súper M · Compra · Semillas de patata × 10')
 assert.equal(shopLabel({id:'crayfish',shop:'estanco',count:16,sell:true}),'Estanco · Venta · Cangrejo de río × 16')
 assert.equal(shopLabel({id:'fish-298',shop:'estanco',sell:true}),'Estanco · Venta · Pescado')
 assert.equal(shopLabel({id:'hunt-23-small',shop:'hunter',sell:true}),'Cazador · Venta · Caza menor')
 assert.equal(shopLabel({id:'hunt-97-whole',fine:200,species:'lynx'}),'Multa por caza furtiva · Lince')
 assert.equal(shopLabel({id:'obsolete',shop:'other',delta:-2}),'Tienda · Compra')
 assert.equal(barLabel({item:'coffee'}),'Bar Nuevo · Café')
 assert.equal(barLabel({item:'whisky',quantity:4}),'Bar Nuevo · Whisky con hielo × 4')
})

test('Monedero · la compra, la venta y la ronda se anotan sin duplicados al reintentar',integration,async t=>{
 const {ids:[id],store,read,set,check}=await fixture(t,200)
 const p={id,bag:{},weapons:[],fishingDone:true,fishBag:[{id:'fish-72',name:'Carpa',price:39,weight:1}]}
 await set(id,{missions:{fishing:{runs:1}}})
 const token=randomUUID(),order={id:'light',sell:false,version:0}
 await store.trade(id,order,p,token)
 assert.ok((await store.trade(id,order,p,token)).error)
 await store.trade(id,{id:'fish-72',sell:true,version:1},p,randomUUID(),'estanco')
 await store.trade(id,{id:'seed-potato',count:5,sell:false,version:2},p)
 await store.trade(id,{id:'pistol-mag',sell:false,quote:36,version:3},null)
 const round=randomUUID()
 await Promise.all([store.barOrder(id,'cubata',round,true,3),store.barOrder(id,'cubata',round,true,3)])
 assert.ok((await store.barOrder(id,'whisky',round,true,3)).error)
 await check(id,[[-1,'Súper M · Compra · 9 mm × 30'],[39,'Estanco · Venta · Carpa'],
  [-45,'Súper M · Compra · Semillas de patata × 5'],[-36,'Súper M · Compra · Cargador ampliado · Pistola'],
  [-6,'Bar Nuevo · Cubata × 3']])
 const saved=await read(id)
 assert.deepEqual(saved.walletPending.map(r=>r.at),[now,now,now,now,saved.barReceipts[0].at])
})

test('Monedero · el vendedor recibe el neto, el coto cobra su parte y un decomiso solo registra la multa',integration,async t=>{
 const {ids:[id,owner],store,set,check}=await fixture(t,0,0)
 await set(id,{missions:{hunt:{runs:1},poaching:{runs:1}}})
 const p={id,bag:{},huntUnlocked:true,poachingUnlocked:true}
 p.hunt={mode:'carry',animal:{id:1,species:'deer',value:{whole:100},coto:{plot:'V01',owner}}}
 await store.trade(id,{id:'hunt-1-whole',sell:true,version:0},p,randomUUID(),'hunter')
 // Interrupción después de abonar al titular y antes de retirar la marca.
 await set(id,{cotoPending:[owner]})
 await store.recoverCotos()
 p.hunt={mode:'carry',animal:{id:2,species:'vulture',value:{whole:400}}}
 await store.trade(id,{id:'hunt-2-whole',sell:true,version:1},p,randomUUID(),'hunter')
 await check(id,[[70,'Cazador · Venta · Ciervo entero · Coto descontado'],[-200,'Multa por caza furtiva · Buitre']])
 await check(owner,[[30,'Coto de caza · Ingresos']])
})

test('Monedero · Axel paga la tasación guardada. Cebar y recoger no alteran el saldo',integration,async t=>{
 const {ids:[id],users,set,check}=await fixture(t,0)
 await set(id,{missions:{crayfish:{runs:1},birds:{runs:1}},birdGear:{cages:1,bait:1,birds:[]}})
 const act=setupBirdBank(users),bird=rollBird('park',randomUUID(),()=>0)
 await act(id,randomUUID(),'bait')
 await act(id,randomUUID(),'catch',bird)
 await check(id,[])
 const token=randomUUID()
 await act(id,token,'sell',{...bird,price:999})
 await act(id,token,'sell',bird)
 await check(id,[[30,'Axel · Venta de gorrión · pardo · pequeño']])
})

test('Monedero · cada apuesta, bote, reparto y devolución se asienta solo en las cuentas afectadas',integration,async t=>{
 const {ids,store,check}=await fixture(t,20,20,20,20)
 const [a,b,c,d]=ids,brisca=randomUUID(),domino=randomUUID(),old=randomUUID()
 await store.boardStart(brisca,[a,b],5,'brisca')
 await store.boardFinish(brisca,a)
 await store.boardFinish(brisca,a)
 await store.boardStart(domino,ids,1,'domino')
 await store.boardFinish(domino,{offender:a,recipients:[b,c,d]})
 await store.boardStart(old,[c,d],2)
 await store.boardFinish(old,null)
 const first=[-5,'Bar Nuevo · Brisca · Apuesta'],second=[-1,'Bar Nuevo · Dominó · Apuesta']
 const split='Bar Nuevo · Dominó · Reparto del bote'
 await check(a,[first,[10,'Bar Nuevo · Brisca · Bote'],second])
 await check(b,[first,second,[2,split]])
 for(const id of [c,d])await check(id,[second,[1,split],[-2,'Bar Nuevo · Apuesta'],[2,'Bar Nuevo · Apuesta devuelta']])
})

test('Monedero · compra, reembolso si cambió el terreno, reventa y devolución de huerta',integration,async t=>{
 const {ids:[seller,buyer,other],users,set,check}=await fixture(t,2500,2500,10)
 const {id:plot,price}=plots[0]
 const market=await setupPlotMarket(users,()=>now,'red')
 await market.buy(seller,{plot,price})
 const ad=await market.listSale(seller,{plot,price:310})
 const request={plot,price:310,listing:ad.listings[plot].id}
 // El vendedor trabaja la tierra mientras sigue pendiente la compra.
 const race=await setupPlotMarket({
  createIndex:(...args)=>users.createIndex(...args),
  find:(...args)=>users.find(...args),findOne:(...args)=>users.findOne(...args),
  async updateOne(filter,update){
   const result=await users.updateOne(filter,update)
   if(update.$push?.vegaOrders)await set(seller,{['farms.'+plot+'.rev']:1})
   return result
  }
 },()=>now,'red')
 assert.ok((await race.buy(buyer,request)).error)
 assert.ok(!(await market.buy(buyer,request)).error)
 await check(seller,[[-price,'Vega · Compra de huerta '+plot],[310,'Vega · Venta de huerta '+plot]])
 await check(buyer,[[-310,'Vega · Compra de huerta '+plot],[310,'Vega · Reembolso de huerta '+plot],
  [-310,'Vega · Compra de huerta '+plot]])
 const land=plots.slice(1,4).map(p=>p.id)
 await set(other,{vegaPlots:land,vegaReturn:{pending:true,plots:land}})
 const match={players:new Map(),emit(){}},choice={plot:land[0],rev:0}
 await returnPlot(users,match,other,choice)
 await returnPlot(users,match,other,choice)
 await check(other,[[plots[1].price,'Vega · Devolución de huerta '+land[0]]])
})

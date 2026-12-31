import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {Match} from '../dist/match.mjs'
import {setupSalesBank} from '../server/salesBank.js'
import {rollBird,lessonBird} from '../shared/birdSpecies.js'

// Las transacciones trabajan en una copia que se publica solo si terminan.
// La sala y la cola de cuentas sí son las de la partida pública.
function database(){
 const db={data:{users:new Map(),birdListings:new Map()}}
 db.client={startSession:()=>({
  async withTransaction(operation){
   this.data=structuredClone(db.data)
   const result=await operation(this)
   db.data=this.data
   return result
  },
  endSession(){}
 })}
 db.collection=name=>{
  const rows=session=>(session??db).data[name]
  return {
   createIndex(){},
   find({sellerId},{session}={}){
    const items=[...rows(session).values()].filter(row=>!sellerId||row.sellerId===sellerId)
    return {sort(){return this},toArray:async()=>structuredClone(items)}
   },
   async findOne({_id,sellerId},{session}={}){
    const row=rows(session).get(String(_id))
    if(!sellerId||sellerId===row?.sellerId)return structuredClone(row)
   },
   async insertOne(row,{session}){
    if([...rows(session).values()].some(r=>r.bird.id===row.bird.id))throw Object.assign(new Error(),{code:11000})
    rows(session).set(row._id,structuredClone(row))
   },
   async updateOne({_id},update,{session}){
    const row=rows(session).get(String(_id))
    if(!row||db.failAccount===String(_id))return {matchedCount:0}
    Object.assign(row,structuredClone(update.$set))
    if(update.$inc)row.coins+=update.$inc.coins
    if(update.$push)(row.walletPending??=[]).push(update.$push.walletPending)
    return {matchedCount:1}
   },
   async deleteOne({_id},{session}){
    return {deletedCount:Number(rows(session).delete(_id))}
   }
  }
 }
 return db
}

async function fixture(){
 const db=database(),match=new Match({now:1234,crowd:false,publicRewards:{}}),notices=[]
 match.counter={beginTrade(p){p.trading=true},endTrade(p){p.trading=false}}
 match.notice=(p,message)=>notices.push([p.name,message])
 const bird=rollBird('vega',randomUUID(),()=>.999)
 const add=(name,birds=[])=>{
  const id=String(new ObjectId()),birdGear={cages:1,bait:4,birds}
  const missions={fishing:{runs:1},crayfish:{runs:1},birds:{runs:1}}
  db.data.users.set(id,{_id:id,name,missions,birdGear:structuredClone(birdGear),coins:100})
  const player=match.join({id,name,birdGear,fishingDone:true,crayfishDone:true,birdsDone:true})
  player.wallet=100
  return player
 }
 const seller=add('Ana',[bird]),buyer=add('Luis'),third=add('Eva')
 const bank=await setupSalesBank(db,match,()=>1234)
 const run=(p,action,data={},valid=()=>true)=>bank.request(p,{action,...data},valid)
 const list=()=>run(seller,'list',{birdId:bird.id,price:80})
 const user=p=>db.data.users.get(p.id)
 return {db,match,notices,seller,buyer,third,bird,run,user,list,summary:bank.summary,sync:bank.sync}
}

test('Tablón · el anuncio libera la jaula y solo admite al dueño, la captura y el precio válidos',async()=>{
 const {seller,buyer,bird,run,user,list}=await fixture()
 for(const price of [0,-1,'80',8.5,NaN,Number.MAX_SAFE_INTEGER+1]){
  assert.ok((await run(seller,'list',{birdId:bird.id,price})).error)
 }
 assert.ok((await run(buyer,'list',{birdId:bird.id,price:80})).error)
 assert.ok((await run(seller,'list',{birdId:lessonBird().id,price:80})).error)
 const results=await Promise.all([list(),list()])
 assert.equal(results.filter(r=>r.error).length,1)
 const entry=results.find(r=>!r.error),[ad]=entry.listings
 assert.equal(entry.free,1)
 assert.deepEqual(ad.bird,bird)
 assert.equal(ad.price,80)
 assert.deepEqual(seller.birdGear,{cages:1,bait:4,birds:[]})
 assert.deepEqual(user(seller).birdGear,seller.birdGear)
 const listing=ad.id
 for(const [p,action,price] of [[seller,'buy',80],[seller,'offer',20],[buyer,'buy',1],
  [buyer,'withdraw'],[buyer,'offer',80],[buyer,'offer',81],[buyer,'offer',-1]]){
  assert.ok((await run(p,action,{listing,price})).error)
 }
 assert.ok((await run(buyer,'buy',{listing:{$ne:null},price:80})).error)
 assert.equal((await run(buyer,'mine')).listings.length,0)
 assert.equal((await run(buyer,'board')).listings.length,1)
})

test('Tablón · ofertas privadas, sustitución, rechazo, cancelación y retirada con jaula',async()=>{
 const {seller,buyer,third,bird,run,user,list,match,notices,summary}=await fixture()
 const listing=(await list()).listings[0].id
 const offer=async price=>(await run(buyer,'offer',{listing,price})).listings[0].myOffer.id
 const first=await offer(30),second=await offer(35)
 assert.notEqual(first,second)
 assert.equal(await offer(35),second)
 assert.equal(seller.saleOffers,1)
 assert.equal(await summary(seller.id),1)
 assert.equal(user(buyer).coins,100)
 const own=(await run(seller,'mine')).listings[0]
 assert.deepEqual(own.offers,[{id:second,buyer:'Luis',price:35}])
 const board=(await run(third,'board')).listings
 assert.deepEqual(board,[{id:listing,bird,seller:'Ana',price:80,mine:false}])
 for(const [p,action,id] of [[seller,'accept',first],[buyer,'cancel',first],[third,'cancel',second],
  [third,'reject',second],[third,'accept',second]]){
  assert.ok((await run(p,action,{listing,offer:id})).error)
 }
 assert.ok(!(await run(seller,'reject',{listing,offer:second})).error)
 assert.equal(seller.saleOffers,0)
 assert.ok(notices.some(([name,text])=>name==='Luis'&&text.includes('rechazado')))
 assert.ok(!(await run(buyer,'cancel',{listing,offer:await offer(39)})).error)
 assert.equal(await summary(seller.id),0)
 await offer(40)
 match.birds.sticks.set('palo',{owner:seller.id})
 assert.match((await run(seller,'withdraw',{listing})).error,/jaula libre/)
 assert.equal(await summary(seller.id),1)
 match.birds.sticks.clear()
 const result=await run(seller,'withdraw',{listing})
 assert.deepEqual(result.listings,[])
 assert.equal(result.free,0)
 assert.deepEqual(user(seller).birdGear.birds,[bird])
 assert.equal(seller.saleOffers,0)
 assert.equal(user(buyer).walletPending,undefined)
})

test('Tablón · se comprueba la jaula y el saldo al ofertar y de nuevo al aceptar sin conexión',async()=>{
 const {seller,buyer,bird,run,user,list,match,db,summary}=await fixture()
 const listing=(await list()).listings[0].id
 const bid=()=>run(buyer,'offer',{listing,price:65})
 match.birds.sticks.set('palo',{owner:buyer.id})
 assert.match((await bid()).error,/jaula libre/)
 assert.match((await run(buyer,'buy',{listing,price:80})).error,/jaula libre/)
 match.birds.sticks.clear()
 user(buyer).coins=64
 assert.match((await bid()).error,/monedas/)
 user(buyer).coins=100
 const offer=(await bid()).listings[0].myOffer.id
 const accept=()=>run(seller,'accept',{listing,offer,price:1})
 buyer.trading=true
 assert.ok((await accept()).error)
 assert.equal(buyer.trading,true)
 match.players.delete(buyer.id)
 match.birds.sticks.set('palo',{owner:buyer.id})
 assert.match((await accept()).error,/jaula libre/)
 match.birds.sticks.clear()
 user(buyer).coins=64
 assert.match((await accept()).error,/monedas/)
 user(buyer).coins=100
 user(seller).coins=Number.MAX_SAFE_INTEGER
 assert.ok((await accept()).error)
 user(seller).coins=100
 assert.equal(await summary(seller.id),1)
 const bank=await setupSalesBank(db,match,()=>1234)
 const result=await bank.request(seller,{action:'accept',listing,offer,price:1},()=>true)
 assert.deepEqual(result.listings,[])
 assert.equal(result.coins,165)
 assert.equal(seller.saleOffers,0)
 assert.deepEqual(user(buyer).birdGear.birds,[bird])
 assert.equal(user(buyer).coins,35)
 assert.equal(user(buyer).walletPending[0].amount,-65)
 assert.equal(user(seller).walletPending[0].amount,65)
 assert.ok((await accept()).error)
})

test('Tablón · dos compradores simultáneos pagan una sola vez aunque el vendedor esté fuera',async()=>{
 const {seller,buyer,third,bird,run,user,list,match}=await fixture()
 const listing=(await list()).listings[0].id
 match.players.delete(seller.id)
 const buyers=[buyer,third]
 const results=await Promise.all(buyers.map(p=>run(p,'buy',{listing,price:80})))
 assert.equal(results.filter(result=>result.error).length,1)
 const winner=buyers[results.findIndex(result=>!result.error)]
 assert.equal(winner.wallet,20)
 assert.deepEqual(winner.birdGear.birds,[bird])
 assert.equal(user(seller).coins,180)
 assert.equal(user(seller).walletPending.length,1)
 assert.equal(user(seller).walletPending[0].amount,80)
 assert.match(user(seller).walletPending[0].label,/Bar Nuevo/)
 assert.equal(user(buyer).coins+user(third).coins,120)
 assert.deepEqual(buyers.flatMap(p=>user(p).birdGear.birds),[bird])
 assert.deepEqual((await run(third,'board')).listings,[])
})

test('Tablón · al reconectar se recuperan ofertas, jaulas y saldo sin pisar un traslado en curso',async()=>{
 const {seller,buyer,bird,run,list,match,sync}=await fixture()
 const updates=[]
 match.tell=(id,event)=>updates.push([id,event])
 const listing=(await list()).listings[0].id
 const offer=(await run(buyer,'offer',{listing,price:50})).listings[0].myOffer.id
 delete seller.saleOffers
 seller.birdGear.birds=[bird]
 await sync(seller)
 assert.equal(seller.saleOffers,1)
 assert.deepEqual(seller.birdGear.birds,[])
 assert.ok(!(await run(seller,'accept',{listing,offer})).error)
 assert.deepEqual(updates,[[seller.id,'salesChanged'],[buyer.id,'salesChanged']])
 buyer.birdGear={cages:1,bait:4,birds:[]}
 buyer.wallet=100
 buyer.trading=true
 await sync(buyer)
 assert.deepEqual(buyer.birdGear.birds,[])
 buyer.trading=false
 await sync(buyer)
 assert.equal(buyer.wallet,50)
 assert.deepEqual(buyer.birdGear.birds,[bird])
})

test('Tablón · salir antes de confirmar o fallar entre los pagos deja el anuncio y los saldos intactos',async()=>{
 const {seller,buyer,run,user,list,match,db}=await fixture()
 const listing=(await list()).listings[0].id
 const buy=valid=>run(buyer,'buy',{listing,price:80},valid)
 assert.ok((await buy(()=>!buyer.trading)).error)
 db.failAccount=buyer.id
 assert.ok((await buy()).error)
 assert.equal(user(seller).walletPending,undefined)
 assert.equal(user(seller).coins,100)
 assert.equal(user(buyer).coins,100)
 assert.equal(match.birds.pending.size,0)
 assert.equal(buyer.trading,false)
 assert.equal((await run(seller,'mine')).listings.length,1)
 delete db.failAccount
 assert.ok(!(await buy()).error)
 assert.equal(seller.wallet,180)
 assert.equal(buyer.wallet,20)
})

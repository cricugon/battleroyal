import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {Match} from '../dist/match.mjs'
import {setupSalesBank} from '../server/salesBank.js'
import {rollBird,lessonBird} from '../shared/birdSpecies.js'
import {furniture,furniturePrice} from '../shared/furniture.js'

// Las transacciones trabajan en una copia que se publica solo si terminan.
// La sala y la cola de cuentas sí son las de la partida pública.
function database(){
 const db={data:{users:new Map(),birdListings:new Map(),furnitureListings:new Map()}}
 db.client={startSession:()=>({
  async withTransaction(operation){
   this.data=structuredClone(db.data)
   const result=await operation(this)
   db.data=this.data
   if(db.lostReply){
    db.lostReply=false
    throw new Error('Respuesta perdida después de confirmar')
   }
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
    if(row.bird&&[...rows(session).values()].some(r=>r.bird.id===row.bird.id))throw Object.assign(new Error(),{code:11000})
    rows(session).set(row._id,structuredClone(row))
   },
   async updateOne({_id,...filter},update,{session}){
    const row=rows(session).get(String(_id))
    if(!row||db.failAccount===String(_id))return {matchedCount:0}
    for(const [path,value] of Object.entries(filter)){
     const current=row.wood?.[path.slice(5)]??null
     if(value?.$gt!=null?!(current>value.$gt):current!==value)return {matchedCount:0}
    }
    Object.assign(row,structuredClone(update.$set))
    for(const [path,n] of Object.entries(update.$inc??{})){
     if(path==='coins')row.coins+=n
     else{
      assert.match(path,/^wood\./)
      const key=path.slice(5)
      row.wood??={}
      row.wood[key]=(row.wood[key]??0)+n
     }
    }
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

test('Mercadillo · catálogo completo sin nivel, mesa ni jaulas, precio del servidor y una entrega por pedido',async()=>{
 const {buyer,run,user,db}=await fixture()
 delete user(buyer).missions
 delete user(buyer).birdGear
 delete buyer.birdsDone
 delete buyer.birdGear
 const retail=(kind,price=furniturePrice(kind))=>run(buyer,'retail',{kind,price})
 for(const kind of ['constructor','__proto__','logs','rev','bench','wood.rack',['rack'],null]){
  assert.ok((await retail(kind,120)).error)
 }
 for(const price of [0,-5,1,1.5,'120',121,Number.MAX_SAFE_INTEGER+1]){
  assert.ok((await retail('rack',price)).error)
 }
 assert.match((await retail('rack')).error,/monedas/)
 assert.equal(user(buyer).wood,undefined)
 let balance=user(buyer).coins=10000,rev=0
 for(const [kind,{cost}] of Object.entries(furniture)){
  assert.equal(furniturePrice(kind),6*cost)
  const result=await retail(kind)
  assert.deepEqual(result.listings,[],result.error)
  assert.equal(result.wood[kind],1)
  assert.equal(result.wood.rev,++rev)
  assert.equal(result.coins,balance-=6*cost)
  assert.equal(user(buyer).walletPending.at(-1).amount,-6*cost)
  assert.equal(result.wood.bench,false)
  assert.equal(result.birdsDone,false)
 }
 db.lostReply=true
 const second=await retail('rack')
 assert.equal(second.wood.rack,2)
 assert.equal(second.wood.rev,rev+1)
 assert.equal(user(buyer).coins,balance-120)
 assert.equal(user(buyer).walletPending.length,rev+1)
 assert.equal(buyer.birdGear,undefined)
})

test('Mis ventas · solo stock sin colocar, anuncios independientes, ofertas y retirada por el dueño',async()=>{
 const {seller,buyer,third,bird,run,user,list,summary,db}=await fixture()
 const id=(await list()).listings[0].id
 const publish=()=>run(seller,'list',{kind:'shelf',price:55})
 user(seller).farms={plot:{furniture:[{kind:'shelf'}]}}
 assert.match((await publish()).error,/guardado/)
 for(const kind of ['logs','bench','rev','trailer','__proto__',null]){
  assert.ok((await run(seller,'list',{kind,price:45})).error)
 }
 user(seller).wood={shelf:2,logs:24,trailer:10,bench:true,rev:7}
 db.lostReply=true
 assert.equal((await publish()).wood.shelf,1)
 const results=await Promise.all([publish(),publish()])
 assert.equal(results.filter(r=>r.error).length,1)
 const mine=(await run(seller,'mine')).listings
 assert.equal(mine.length,3)
 assert.deepEqual(mine.find(m=>m.bird).bird,bird)
 assert.deepEqual(user(seller).wood,{shelf:0,logs:24,trailer:10,bench:true,rev:9})
 const board=await run(buyer,'board'),market=await run(buyer,'market')
 assert.deepEqual(board.listings.map(a=>a.id),[id])
 assert.equal(market.listings.length,2)
 const [listing,other]=market.listings.map(a=>a.id)
 assert.notEqual(listing,other)
 assert.deepEqual(market.listings[0],{id:listing,kind:'shelf',seller:'Ana',mine:false,price:55})
 const bid={listing,price:27,market:true}
 for(const action of ['offer','buy']){
  assert.ok((await run(buyer,action,{...bid,listing:id})).error)
  assert.ok((await run(buyer,action,{...bid,market:false})).error)
 }
 assert.ok((await run(seller,'offer',bid)).error)
 assert.ok((await run(buyer,'offer',{...bid,price:55})).error)
 assert.ok((await run(buyer,'withdraw',{listing})).error)
 await run(buyer,'offer',{listing:id,price:70})
 const propose=async()=>(await run(buyer,'offer',bid)).listings.find(a=>a.id===listing).myOffer.id
 const first=await propose()
 assert.equal(await summary(seller.id),2)
 assert.equal(seller.saleOffers,2)
 assert.deepEqual((await run(third,'market')).listings,market.listings)
 assert.ok(!(await run(seller,'reject',{listing,offer:first})).error)
 assert.equal(seller.saleOffers,1)
 const offer=await propose()
 assert.ok((await run(third,'cancel',{listing,offer,market:true})).error)
 assert.ok(!(await run(buyer,'cancel',{listing,offer,market:true})).error)
 await propose()
 const withdrawal=await run(seller,'withdraw',{listing})
 assert.equal(withdrawal.wood.shelf,1)
 assert.equal(withdrawal.wood.rev,10)
 assert.equal(withdrawal.listings.length,2)
 assert.ok((await run(seller,'withdraw',{listing})).error)
 assert.equal(await summary(seller.id),1)
 assert.equal(user(buyer).walletPending,undefined)
})

test('Mercadillo · dos compradores y fallo entre pagos dejan una sola entrega y un solo cobro',async()=>{
 const {seller,buyer,third,run,user,match,db}=await fixture()
 user(seller).wood={cabin:1}
 const listing=(await run(seller,'list',{kind:'cabin',price:90})).listings[0].id
 match.players.delete(seller.id)
 const buy=p=>run(p,'buy',{listing,market:true,price:90,kind:'table'})
 db.failAccount=buyer.id
 assert.ok((await buy(buyer)).error)
 assert.equal(user(seller).coins,100)
 assert.equal(user(seller).walletPending,undefined)
 assert.equal(user(buyer).wood,undefined)
 delete db.failAccount
 const buyers=[buyer,third],results=await Promise.all(buyers.map(buy))
 assert.equal(results.filter(r=>r.error).length,1)
 const winner=buyers[results.findIndex(r=>!r.error)]
 assert.equal(winner.wallet,10)
 assert.equal(winner.wood.cabin,1)
 assert.equal(winner.wood.table,0)
 assert.equal(user(seller).wood.cabin,0)
 assert.equal(user(seller).coins,190)
 assert.equal(user(seller).walletPending.length,1)
 assert.match(user(seller).walletPending[0].label,/Mercadillo.*Cabaña/)
 assert.equal(user(buyer).coins+user(third).coins,110)
 assert.deepEqual((await run(buyer,'market')).listings,[])
})

test('Mercadillo · aceptación sin conexión, revisión vigente y sincronización sin pisar cambios posteriores',async()=>{
 const {seller,buyer,run,user,match,sync}=await fixture()
 for(const p of [seller,buyer]){
  delete user(p).missions
  delete p.birdsDone
  delete p.birdGear
 }
 user(seller).wood={aviary:1}
 const listing=(await run(seller,'list',{kind:'aviary',price:90})).listings[0].id
 const offer=(await run(buyer,'offer',{listing,market:true,price:65})).listings[0].myOffer.id
 const accept=()=>run(seller,'accept',{listing,offer,price:1})
 match.players.delete(buyer.id)
 user(buyer).coins=64
 assert.match((await accept()).error,/monedas/)
 delete seller.saleOffers
 await sync(seller)
 assert.equal(seller.saleOffers,1)
 assert.equal(seller.birdGear,undefined)
 user(buyer).coins=90
 user(buyer).wood={rev:12,logs:7,rack:2}
 assert.deepEqual((await accept()).listings,[])
 assert.ok((await accept()).error)
 assert.equal(user(buyer).coins,25)
 assert.equal(seller.wallet,165)
 assert.equal(seller.saleOffers,0)
 assert.deepEqual(user(buyer).wood,{rev:13,logs:7,rack:2,aviary:1})
 match.players.set(buyer.id,buyer)
 await sync(buyer)
 assert.equal(buyer.wood.aviary,1)
 assert.equal(buyer.wallet,25)
 buyer.wood={rev:14,logs:7,rack:3,aviary:1}
 await sync(buyer)
 assert.equal(buyer.wood.rack,3)
})

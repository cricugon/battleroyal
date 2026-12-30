import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {setupStore} from '../server/store.js'
import {taxidermyBank} from '../server/taxidermy.js'
import {taxidermyPrice} from '../shared/taxidermy.js'
import {gameParts,huntOffers,smallGameLot} from '../shared/hunting.js'
import {huntValue} from '../shared/wildlife.js'
import {patrolLines} from '../shared/huntTutorial.js'
import {hunterRemark} from '../shared/hunterRemarks.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const minute=60000
const animal=(id,coto)=>({
 id,species:id%2?'deer':'boar',points:4,size:1,damage:0,coto,
 value:{whole:100,meat:30,hide:10,trophy:20}
})
const player=(id,poachingUnlocked=false)=>({id:String(id),bag:{},gameBag:[],huntUnlocked:true,poachingUnlocked})
const carry=(p,id,coto)=>{p.hunt={mode:'carry',animal:animal(id,coto)}}
const sell=(store,p,version,shop='hunter',index=0)=>{
 const {id}=huntOffers(p,shop)[index]
 return store.trade(p.id,{id,sell:true,version},p,randomUUID(),shop)
}
function limited(result,waitMs){
 assert.match(result.error,/3/)
 assert.match(result.error,/\d+:\d+|\d+\s*(?:min|s|h)/i)
 assert.equal(result.huntWaitMs,waitMs)
}

async function fixture(t,poaching=false){
 const client=new MongoClient(uri)
 const db=client.db('hunt_sales_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),owner=new ObjectId(),seller=new ObjectId()
 await users.insertMany([owner,seller].map(_id=>({_id,coins:0,missions:{hunt:{runs:1},...(poaching&&{poaching:{runs:1}})}})))
 // Empezar junto al cambio de hora para detectar un reinicio a la hora en punto.
 const start=Date.UTC(2026,11,27,15,59)
 let now=start
 const restart=random=>setupStore(db,undefined,()=>now,random)
 return {users,restart,store:restart(),at:elapsed=>{now=start+elapsed},seller,owner,
  account:_id=>users.findOne({_id}),coto:{plot:'V01',owner:String(owner)}}
}

test('Caza · los dos especiales intactos valen mil monedas y respetan el coto y el cupo de ventas',integration,async t=>{
 const {store,seller,owner,coto,account}=await fixture(t)
 const p=player(seller)
 for(const [i,species] of ['deer','boar','boar'].entries()){
  const a={id:501+i,species,points:i?8:12,size:1.52,damage:0,...(i===2&&{coto})}
  p.hunt={mode:'carry',animal:{...a,value:huntValue(a)}}
  const [offer]=huntOffers(p,'hunter')
  assert.match(offer.name,/especial/)
  assert.equal(offer.sellPrice,i===2?700:1000)
  assert.equal((await sell(store,p,i)).coins,[1000,2000,2700][i])
 }
 assert.equal((await account(owner)).coins,300)
 carry(p,504)
 limited(await sell(store,p,3),60*minute)
 assert.equal((await account(seller)).coins,2700)
})

test('Caza · la primera venta de cada animal abre su propia hora en los tres mostradores',integration,async t=>{
 const {store,restart,seller,owner,coto,account,at}=await fixture(t)
 const p=player(seller)
 p.gameBag=gameParts(animal(1))
 assert.equal((await sell(store,p,0,'super')).coins,10)
 at(2*minute)
 carry(p,2)
 assert.equal((await sell(store,p,1)).coins,110)
 at(4*minute)
 carry(p,3)
 assert.equal((await sell(store,p,2)).coins,210)

 // Con el cupo completo todavía se pueden vender las cuernas y la carne del primer ciervo.
 const next=restart()
 at(30*minute)
 assert.equal((await sell(next,p,3,'estanco')).coins,230)
 at(59*minute)
 assert.equal((await sell(next,p,4,'super')).coins,260)
 assert.deepEqual(p.gameBag,[])
 const before=await account(seller)
 const q=player(seller)
 carry(q,4,coto)
 at(60*minute-1)
 limited(await sell(next,q,5),1)
 assert.equal(q.hunt.animal.id,4)
 assert.deepEqual(await account(seller),before)
 assert.equal((await account(owner)).coins,0)
 at(60*minute)
 assert.equal((await sell(next,q,5)).coins,330)
 assert.equal((await account(owner)).coins,30)
 assert.ok(!q.hunt)
 carry(q,5)
 limited(await sell(next,q,6),2*minute)
 at(62*minute)
 assert.equal((await sell(next,q,6)).coins,430)
})

function prey(species,id,damage=0){
 const a={species,id,damage,points:0,size:1.24}
 return {...a,value:huntValue(a)}
}

test('Un buitre o un lince solo se entrega entero al Cazador y tiene diálogo propio en ambas ramas',()=>{
 const p=player('vecino')
 for(const [species,price] of [['vulture',400],['lynx',600]]){
  const a=prey(species,7)
  p.hunt={mode:'carry',animal:a}
  p.poachingUnlocked=false
  assert.deepEqual(huntOffers(p,'hunter'),[])
  p.poachingUnlocked=true
  assert.deepEqual(gameParts(a),[])
  assert.deepEqual(huntOffers(p,'super'),[])
  assert.deepEqual(huntOffers(p,'estanco'),[])
  const [whole]=huntOffers(p,'hunter')
  assert.equal(whole.sellPrice,price)
  assert.equal(whole.illegal,true)
  assert.match(whole.info,/30 %.*200/)
  assert.ok(prey(species,8,42).value.whole<price)
  const first=hunterRemark(a,null,()=>0)
  assert.match(first,species==='lynx'?/lince/:/buitre/)
  assert.ok(hunterRemark(a,first,()=>0).includes(price+' monedas'))
  const rows=patrolLines[species]
  assert.deepEqual(rows.map(row=>row[2]),['El Cazador','Guardia moreno','Guardia pelirrojo','Guardia moreno'])
  for(const [start,end,,line] of rows)assert.ok(end-start>=line.length/10+2)
  assert.match(rows.at(-1)[3],/200 de multa/)
 }
})

test('La venta y la multa requieren que consten Doce puntas y Ni un tiro más en la cuenta',integration,async t=>{
 const {users,restart,seller,account}=await fixture(t)
 const p=player(seller,true)
 for(const done of ['hunt','poaching']){
  await users.updateOne({_id:seller},{$set:{missions:{[done]:{runs:1}}}})
  const before=await account(seller)
  for(const roll of [0,.5]){
   p.hunt={mode:'carry',animal:prey('lynx',58)}
   const result=await sell(restart(()=>roll),p,0)
   assert.ok(result.error&&!result.fine)
   assert.equal(p.hunt.animal.id,58)
   assert.deepEqual(await account(seller),before)
  }
 }
})

test('El control solo sortea ventas válidas en Huertas y una multa de 200 admite saldo negativo',integration,async t=>{
 const {restart,account,seller}=await fixture(t,true)
 const p=player(seller,true),rolls=[.29999,.3,.81,.02]
 const store=restart(()=>rolls.shift())
 p.hunt={mode:'carry',animal:prey('lynx',10)}
 const order={id:'hunt-10-whole',version:0,sell:true}
 for(const shop of ['super','estanco']){
  assert.ok((await store.trade(p.id,order,p,randomUUID(),shop)).error)
 }
 assert.equal(rolls.length,4)
 const token=randomUUID()
 const seized=await store.trade(p.id,order,p,token,'hunter')
 assert.equal(seized.fine,200)
 assert.equal(seized.coins,-200)
 assert.equal(p.hunt,undefined)
 assert.ok((await store.trade(p.id,order,p,token,'hunter')).error)
 assert.equal((await account(seller)).coins,-200)
 p.hunt={mode:'carry',animal:prey('vulture',11)}
 const paid=await sell(store,p,1)
 assert.ok(!paid.fine)
 assert.equal(paid.coins,200)
 p.hunt={mode:'carry',animal:prey('lynx',12)}
 assert.equal((await sell(store,p,2)).coins,800)
 p.hunt={mode:'carry',animal:prey('vulture',13,45)}
 assert.equal((await sell(store,p,3)).coins,600)
 const saved=await account(seller)
 assert.deepEqual(saved.storeReceipts.map(r=>r.delta),[-200,400,600,-200])
 assert.equal(saved.huntSales.length,2)
 assert.equal(rolls.length,0)
})

test('Un corte tras el decomiso conserva el resultado del control y no cobra dos multas',integration,async t=>{
 const {users,account,seller}=await fixture(t,true)
 const p=player(seller,true),token=randomUUID()
 p.hunt={mode:'carry',animal:prey('lynx',41)}
 const order={id:huntOffers(p,'hunter')[0].id,sell:true,version:0}
 let rolls=0,offline=true
 const interrupted={
  async findOneAndUpdate(...args){
   await users.findOneAndUpdate(...args)
   throw Error('Se perdió la respuesta')
  },
  async findOne(...args){
   if(offline)throw Error('Sin conexión')
   return users.findOne(...args)
  }
 }
 const store=setupStore({collection:()=>interrupted},undefined,Date.now,()=>rolls++?1:0)
 const retry=()=>store.trade(p.id,order,p,token,'hunter')
 await assert.rejects(retry,/Sin conexión/)
 offline=false
 const result=await retry()
 assert.equal(result.fine,200)
 assert.equal(result.coins,-200)
 assert.equal(rolls,1)
 assert.equal((await account(seller)).storeReceipts.length,1)
 assert.ok(!p.hunt)
})

test('Si el vendedor muere mientras se confirma el pago, solo la pieza rechazada cae con el botín',integration,async t=>{
 const {store,seller,account}=await fixture(t)
 const loot=[]
 for(const version of [1,0]){
  const p=player(seller),lot=smallGameLot(prey('rabbit',50+version))
  p.gameBag.push(lot)
  const sale=store.trade(p.id,{id:lot.id,sell:true,version},p,randomUUID(),'hunter',item=>loot.push(item))
  assert.equal(p.gameBag.length,0)
  p.bag={}
  delete p.gameBag
  const reward=await sale
  assert.equal(!!reward.error,version===1)
  assert.equal(loot.length,1)
  assert.equal(loot[0].id,'hunt-51-small')
 }
 assert.equal((await account(seller)).coins,30)
})

test('La caza menor entera se vende en los tres mostradores con el cupo de caza mayor lleno',integration,async t=>{
 const {store,seller,account}=await fixture(t)
 const p=player(seller)
 for(let v=0;v<3;v++){
  carry(p,v+1)
  assert.ok(!(await sell(store,p,v)).error)
 }
 const sales=(await account(seller)).huntSales
 let coins=300
 for(let i=0;i<9;i++){
  const a=prey(['pigeon','partridge','rabbit'][i%3],10+i,i%2?42:0)
  const lot=smallGameLot(a)
  assert.ok(lot.weight>0)
  assert.equal(lot.price,i%2?15:30)
  assert.deepEqual(gameParts(a),[])
  p.gameBag.push(lot)
  const shop=['hunter','super','estanco'][Math.floor(i/3)]
  const result=await sell(store,p,i+3,shop)
  assert.equal(result.coins,coins+=lot.price)
  assert.equal(p.gameBag.length,0)
 }
 const saved=await account(seller)
 assert.deepEqual(saved.huntSales,sales)
 assert.equal(saved.coins,coins)
})

test('Caza · el cuarto animal despiezado se conserva y otras compras no borran el límite',integration,async t=>{
 const {store,seller,owner,coto,account}=await fixture(t)
 const p=player(seller)
 carry(p,10)
 assert.ok((await sell(store,p,1)).error)
 assert.equal(p.hunt.animal.id,10)
 for(let version=0;version<3;version++){
  carry(p,11+version)
  assert.equal((await sell(store,p,version)).coins,(version+1)*100)
 }
 // Superar los 32 recibos que conserva la tienda.
 for(let version=3;version<36;version++){
  const order={id:'seed-beans',count:1,sell:false,version}
  const purchase=await store.trade(p.id,order,p)
  assert.ok(!purchase.error,purchase.error)
 }
 const before=await account(seller)
 for(const shop of ['super','estanco']){
  p.gameBag=gameParts(animal(14,coto))
  const lot=structuredClone(p.gameBag)
  limited(await sell(store,p,36,shop,1),60*minute)
  assert.deepEqual(p.gameBag,lot)
  assert.deepEqual(await account(seller),before)
  assert.equal((await account(owner)).coins,0)
 }
 // Un segundo usuario sigue teniendo sus tres plazas.
 const other=player(owner)
 carry(other,15)
 assert.equal((await sell(store,other,0)).coins,100)
})

test('Caza · dos sesiones que compiten por la tercera venta solo cobran una vez',integration,async t=>{
 const {store,restart,seller,account}=await fixture(t)
 const p=player(seller)
 for(let version=0;version<2;version++){
  carry(p,20+version)
  assert.ok(!(await sell(store,p,version)).error)
 }
 const q=player(seller)
 carry(p,22)
 carry(q,23)
 const results=await Promise.all([sell(store,p,2),sell(restart(),q,2)])
 assert.equal(results.filter(r=>!r.error).length,1)
 const [kept,sold]=results[0].error?[p,q]:[q,p]
 assert.ok(!sold.hunt)
 assert.ok(kept.hunt)
 limited(await sell(restart(),kept,3),60*minute)
 assert.ok(kept.hunt)
 assert.equal((await account(seller)).coins,300)
})

test('Taxidermia · tres encargos, presentación, precio y retirada de la captura guardada en la misma escritura',integration,async t=>{
 const {store,users,seller,account}=await fixture(t,true)
 const lot=animal(43,null),id=String(seller),price=taxidermyPrice(lot,'head'),token=randomUUID(),stamp=20
 const order=(shop=store,key=token)=>shop.orderTrophy(id,key,lot,'head',stamp)
 const set=fields=>users.updateOne({_id:seller},{$set:fields})
 await set({coins:price,carried:{at:stamp,stock:{animal:lot,bag:{light:1}}}})
 assert.ok((await store.learnTaxidermy(id)).error)
 await set({'missions.ambush.runs':1})
 assert.ok((await order()).error)
 assert.ifError((await store.learnTaxidermy(id)).error)
 await set({coins:price-1})
 assert.match((await order()).error,/monedas/)
 assert.deepEqual((await account(seller)).carried.stock.animal,lot)
 await set({coins:price})
 assert.ok((await store.orderTrophy(id,token,lot,'whole',stamp)).error)
 assert.ok((await store.orderTrophy(id,token,lot,'head',stamp-1)).error)
 const lost=taxidermyBank({
  async findOneAndUpdate(...args){
   await users.findOneAndUpdate(...args)
   throw new Error('Respuesta perdida')
  },
  findOne:(...args)=>users.findOne(...args)
 })
 const completed=await order(lost)
 assert.equal(completed.coins,0)
 assert.equal(completed.trophy.points,lot.points)
 assert.equal(completed.price,price)
 assert.equal(completed.wood.rev,1)
 assert.deepEqual(await order(),completed)
 const after=await account(seller)
 assert.deepEqual(after.trophies,[completed.trophy])
 assert.equal(after.walletPending.length,1)
 assert.equal(after.walletPending[0].amount,-price)
 assert.match(after.walletPending[0].label,/Taxidermia/)
 assert.equal(after.huntSales,undefined)
 assert.deepEqual(after.carried.stock,{bag:{light:1}})
 await set({coins:price})
 assert.ok((await order(store,randomUUID())).error)
})

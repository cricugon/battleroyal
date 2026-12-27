import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {setupStore} from '../server/store.js'
import {gameParts,huntOffers} from '../shared/hunting.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const minute=60000
const animal=(id,coto)=>({
 id,species:id%2?'deer':'boar',points:4,size:1,damage:0,coto,
 value:{whole:100,meat:30,hide:10,trophy:20}
})
const player=id=>({id:String(id),bag:{},gameBag:[],huntUnlocked:true})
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

async function fixture(t){
 const client=new MongoClient(uri)
 const db=client.db('hunt_sales_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),owner=new ObjectId(),seller=new ObjectId()
 await users.insertMany([owner,seller].map(_id=>({_id,coins:0,missions:{hunt:{runs:1}}})))
 // Empezar junto al cambio de hora para detectar un reinicio a la hora en punto.
 const start=Date.UTC(2026,11,27,15,59)
 let now=start
 const restart=()=>setupStore(db,undefined,()=>now)
 return {restart,store:restart(),at:elapsed=>{now=start+elapsed},seller,owner,
  account:_id=>users.findOne({_id}),coto:{plot:'V01',owner:String(owner)}}
}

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

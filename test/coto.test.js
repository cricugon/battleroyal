import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {setupStore} from '../server/store.js'
import {setupFarms} from '../server/farms.js'
import {setupPublicRewards} from '../server/publicRewards.js'
import {Match} from '../dist/match.mjs'
import {plots} from '../shared/vega.js'
import {gameParts,huntOffers} from '../shared/hunting.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
async function fixture(t){
 const client=new MongoClient(uri)
 const db=client.db('coto_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),owner=new ObjectId(),seller=new ObjectId()
 const missions={hunt:{runs:1}}
 await users.insertMany([{_id:owner,coins:1000,vegaPlots:['V01'],missions},{_id:seller,coins:0,missions}])
 const animal={id:71,species:'deer',points:6,size:1.2,damage:0,value:{whole:200,meat:67,hide:40,trophy:50},
  coto:{plot:'V01',owner:String(owner)}}
 const player={id:String(seller),bag:{},huntUnlocked:true,hunt:{mode:'carry',animal}}
 return {db,users,owner,seller,animal,player}
}
const sale=(p,version,shop='hunter')=>({id:huntOffers(p,shop)[0].id,sell:true,version})

test('Un coto reconoce al propietario ausente y una compra nueva al instante',integration,async t=>{
 const {db,owner}=await fixture(t)
 const ids=new Map(),farms=await setupFarms(db,Date.now,ids)
 assert.equal(ids.get('V01'),String(owner))
 const {id:plot,price}=plots[1]
 const result=await farms.buy(String(owner),{plot,price})
 assert.ok(!result.error)
 assert.equal(ids.get(plot),String(owner))
})

test('Venta entera, despiece y aviso del coto al entrar, sin abonar dos veces ni perder ingresos posteriores',integration,async t=>{
 const {db,owner,users,player:p,animal}=await fixture(t)
 const store=setupStore(db),ownerId=String(owner)
 const sell=(order,shop='hunter')=>store.trade(p.id,order,p,randomUUID(),shop)
 const account=()=>users.findOne({_id:owner})
 assert.ok((await sell(sale(p,3))).error)
 assert.equal((await account()).coins,1000)
 assert.equal((await sell(sale(p,0))).coins,140)
 assert.ok(!p.hunt)
 assert.equal((await account()).coins,1060)
 const m=new Match({publicRewards:setupPublicRewards(db),crowd:false})
 const q=m.join({id:ownerId,name:'Propietario'}),coins=m.publicCoins
 const join=async()=>{coins.connect(q,Date.now());await coins.flush()}
 await join()
 assert.equal(q.wallet,1061)
 assert.deepEqual(q.cotoNotice,{amount:60,total:60})
 assert.deepEqual(m.privateState(q).cotoNotice,q.cotoNotice)
 p.gameBag=gameParts({...animal,id:72})
 let total=0,net=140,version=1
 while(p.gameBag.length){
  const shop=version%2?'super':'estanco'
  const {price}=p.gameBag[0],fee=Math.round(price*.30)
  total+=fee
  net+=price-fee
  assert.equal((await sell(sale(p,version++,shop),shop)).coins,net)
 }
 assert.equal((await account()).coins,1061+total)
 await coins.seenCoto(q,60+total)
 assert.ok(q.cotoNotice)
 await coins.seenCoto(q,60)
 await join()
 assert.deepEqual(q.cotoNotice,{amount:total,total:60+total})
 await coins.seenCoto(q,q.cotoNotice.total)
 await join()
 assert.ok(!q.cotoNotice)
 const own={...p,id:ownerId,hunt:{mode:'carry',animal:{...animal,id:73}}}
 assert.equal((await store.trade(own.id,sale(own,0),own,randomUUID(),'hunter')).coins,1261+total)
 assert.equal((await account()).cotoIncome,60+total)
})

test('El recibo recupera el coto si se pierden la respuesta de venta y la primera lectura',integration,async t=>{
 const {db,users,owner,player:p}=await fixture(t)
 let offline=true
 const store=setupStore({collection:()=>({
  async findOneAndUpdate(...args){
   await users.findOneAndUpdate(...args)
   throw Error('Sin respuesta')
  },
  async findOne(...args){
   if(offline)throw Error('Sin lectura')
   return users.findOne(...args)
  },
  updateOne:(...args)=>users.updateOne(...args),
  find:(...args)=>users.find(...args)
 })})
 const order=sale(p,0),token=randomUUID()
 const trade=()=>store.trade(p.id,order,p,token,'hunter')
 await assert.rejects(trade(),/Sin lectura/)
 assert.ok(!p.hunt)
 offline=false
 assert.equal((await trade()).coins,140)
 assert.equal((await users.findOne({_id:owner})).coins,1060)
 await store.retryCotos()
 assert.equal((await setupStore(db).read(String(owner))).coins,1060)
})

test('Reintentar un pago interrumpido después de acreditar al dueño nunca duplica su saldo',integration,async t=>{
 const {db,users,owner,player:p,seller}=await fixture(t)
 const saleOrder=sale(p,0),stock=p.hunt,token=randomUUID()
 const failing=setupStore(db,()=>{throw Error('Corte antes de marcar como liquidado')})
 assert.equal((await failing.trade(p.id,saleOrder,p,token,'hunter')).coins,140)
 assert.deepEqual((await users.findOne({_id:seller})).cotoPending,[String(owner)])
 const store=setupStore(db)
 await Promise.all([store.recoverCotos(),store.recoverCotos()])
 assert.deepEqual((await users.findOne({_id:seller})).cotoPending,[])
 assert.equal((await users.findOne({_id:owner})).coins,1060)
 p.hunt=stock
 assert.ok((await store.trade(p.id,sale(p,1),p,token,'hunter')).error)
 assert.equal((await users.findOne({_id:owner})).coins,1060)
})

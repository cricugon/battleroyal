import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {kartAccount,kartSessions,kartTimes,setupKart} from '../server/kart.js'
import {driveHz,driveKart,resetKart,tracks} from '../shared/kartDrive.js'
import {defaults,kartStats,parts} from '../shared/kartParts.js'
import {kartPilot} from './helpers/kartPilot.js'

const driver=()=>({_id:new ObjectId(),name:'Piloto',coins:1000,missions:{kart:{runs:1}}})

// El cliente graba únicamente los mandos. El reloj de la prueba es externo
// al motor, para distinguir datos válidos de una tanda enviada antes de tiempo.
function recorder({session,equipped}){
 const k=resetKart(),stats=kartStats(equipped)
 return ()=>{
  const bytes=Buffer.alloc(driveHz*100*2)
  for(let i=0;i<bytes.length;i+=2){
   const input=kartPilot(k,tracks.town,stats)
   bytes.writeUInt16LE(input,i)
   const ms=driveKart(k,tracks.town,stats,input)
   if(ms){
    const inputs=bytes.subarray(0,i+2).toString('base64')
    return {ms,now:Math.ceil(k.ticks*1000/driveHz),q:{session,seq:k.lap,inputs}}
   }
  }
  assert.fail('El piloto no llegó a meta en 100 s.')
 }
}

test('El servidor reproduce tandas continuas, valida el reloj, los mandos, la cuenta y la secuencia',async()=>{
 const saved=[]
 const laps={
  async updateOne(filter,update){saved.push(update.$setOnInsert)},
  async findOne(){return [...saved].sort((a,b)=>a.ms-b.ms)[0]}
 }
 let now=0
 const sessions=kartSessions(laps,()=>now),u=driver(),id=String(u._id)
 assert.ok(sessions.start({...u,missions:{}}).error)
 u.kart={equipped:{engine:'engine-2'}}
 const run=sessions.start(u),next=recorder(run)
 const first=next(),second=next(),third=next()
 const send=q=>sessions.lap(id,q)
 assert.ok((await send(first.q)).error,'Tiempo de pared insuficiente')
 now=first.now
 assert.ok((await sessions.lap(String(new ObjectId()),first.q)).error)
 const bytes=Buffer.from(first.q.inputs,'base64')
 for(const invalid of [
  {session:'otra'}, {seq:0}, {seq:2}, {inputs:''}, {inputs:'b'},
  {inputs:bytes.subarray(0,-2).toString('base64')},
  {inputs:Buffer.concat([bytes,Buffer.alloc(2)]).toString('base64')},
  {inputs:Buffer.alloc(bytes.length).toString('base64')}
 ])assert.ok((await send({...first.q,...invalid})).error)
 assert.equal(saved.length,0)
 const firstReceipt=await send({...first.q,ms:1})
 assert.equal(firstReceipt.ms,first.ms)
 assert.equal(firstReceipt.best,first.ms)
 assert.ok(firstReceipt.record)
 assert.deepEqual(await send(first.q),firstReceipt)
 assert.equal(saved.length,1)
 assert.equal(saved[0].equipped.engine,'engine-2')
 assert.ok((await send(second.q)).error)
 now=second.now
 const [a,b]=await Promise.all([send(second.q),send(second.q)])
 assert.equal(a.ms,second.ms)
 assert.ok(b.error||b.ms===a.ms)
 assert.equal(a.best,Math.min(first.ms,second.ms))
 assert.equal(saved.length,2)
 now=third.now
 assert.ok((await send(first.q)).error)
 assert.equal((await send(third.q)).ms,third.ms)
 assert.equal(saved.length,3)
 sessions.start(u)
 assert.ok((await send(third.q)).error,'Restablecer invalida la tanda anterior')
 const expired=recorder(sessions.start(u))()
 now+=1800001
 assert.ok((await send(expired.q)).error)
 assert.equal(saved.length,3)
})

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
function fixture(t){
 const client=new MongoClient(uri)
 const db=client.db('kart_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 return {db,users:db.collection('users'),laps:db.collection('kartLaps')}
}

test('El cambio de trazado retira las contrarrelojes antiguas y protege las nuevas al reiniciar',integration,async t=>{
 const {db,users,laps}=fixture(t),u=driver(),id=String(u._id)
 u.kart={results:[{race:randomUUID(),coins:20}],owned:['engine-2']}
 await users.insertOne(u)
 const old={player:u._id,name:u.name,ms:1000,at:1,equipped:defaults}
 await laps.insertMany([{...old,_id:'anterior'},{...old,_id:'otro',player:new ObjectId()},
  {...old,_id:'bot',bot:true},{...old,_id:'prueba',circuit:'pruebas'}])
 const restart=()=>setupKart({post(){}},db)
 await restart()
 assert.deepEqual((await laps.distinct('_id')).sort(),['bot','prueba'])
 assert.deepEqual((await kartTimes(laps,id,'best',0)).rows,[])
 // Una instancia del despliegue anterior todavía ha podido cerrar una tanda.
 await laps.insertOne({...old,_id:'tardia'})
 let now=0
 const sessions=kartSessions(laps,()=>now),lap=recorder(sessions.start(u))()
 now=lap.now
 const receipt=await sessions.lap(id,lap.q)
 assert.ok(receipt.record)
 assert.equal(receipt.best,lap.ms)
 for(const view of ['mine','all','best']){
  const result=await kartTimes(laps,id,view,0)
  assert.equal(result.best,lap.ms)
  assert.deepEqual(result.rows.map(r=>r.ms),[lap.ms])
 }
 await restart()
 assert.equal(await laps.countDocuments(),3)
 assert.equal(await laps.findOne({_id:'tardia'}),null)
 assert.equal((await kartTimes(laps,id,'mine',0)).best,lap.ms)
 assert.deepEqual(await users.findOne({_id:u._id}),u)
})

test('Taller desbloqueado, compra atómica y montaje gratuito de piezas ya adquiridas',integration,async t=>{
 const {users}=fixture(t),account=kartAccount(users),u=driver(),id=String(u._id)
 const engine=parts.find(p=>p.slot==='engine'&&p.price)
 const buy={id:engine.id,version:0,price:0}
 await users.insertOne({...u,missions:{},coins:engine.price})
 assert.ok((await account.trade(id,buy)).error)
 await users.updateOne({_id:u._id},{$set:{missions:u.missions,coins:engine.price-1}})
 assert.ok((await account.trade(id,buy)).error)
 await users.updateOne({_id:u._id},{$inc:{coins:1}})
 assert.ok((await account.trade(id,{...buy,id:'pieza-falsa'})).error)
 const result=await Promise.all([account.trade(id,buy),account.trade(id,buy)])
 assert.equal(result.filter(r=>!r.error).length,1)
 const saved=await account.read(id)
 assert.equal(saved.coins,0)
 assert.deepEqual(saved.kart.owned,[engine.id])
 assert.equal(saved.kart.version,1)
 const stock=await account.trade(id,{id:defaults.engine,version:1})
 assert.equal(stock.equipped.engine,defaults.engine)
 const again=await account.trade(id,{...buy,version:stock.version})
 assert.equal(again.equipped.engine,engine.id)
 assert.equal(again.coins,0)
 assert.deepEqual(again.owned,[engine.id])
})

test('Clasificación con varias cuentas, historial paginado y un récord por piloto',integration,async t=>{
 const {laps}=fixture(t),u=driver(),id=String(u._id),v=driver()
 let now=0
 const sessions=kartSessions(laps,()=>now),next=recorder(sessions.start(u))
 const times=[]
 for(let i=0;i<11;i++){
  const {ms,q,now:end}=next()
  now=end
  const receipt=await sessions.lap(id,q)
  assert.equal(receipt.ms,ms)
  assert.deepEqual(await sessions.lap(id,q),receipt)
  times.push(ms)
 }
 const other=recorder(sessions.start({...v,name:'Rival'}))()
 now+=other.now
 await sessions.lap(String(v._id),other.q)
 const best=await kartTimes(laps,id,'best',0)
 assert.equal(best.rows.length,2)
 assert.equal(best.rows.filter(r=>r.me).length,1)
 assert.equal(best.best,Math.min(...times))
 assert.equal(best.rows.find(r=>!r.me).name,'Rival')
 const mine=await kartTimes(laps,id,'mine',0)
 assert.deepEqual(mine.rows.map(r=>r.ms),times.slice(1).reverse())
 assert.ok(mine.more)
 const tail=await kartTimes(laps,id,'mine',1)
 assert.equal(tail.rows.length,1)
 assert.equal(tail.more,false)
 const all=await kartTimes(laps,id,'all',0)
 assert.deepEqual(all.rows.map(r=>r.ms),[...times,other.ms].sort((a,b)=>a-b).slice(0,10))
 assert.equal(await laps.countDocuments(),12)
})

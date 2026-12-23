import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {MongoClient,ObjectId} from 'mongodb'
import express from 'express'
import {setupPublicRewards} from '../server/publicRewards.js'
import {setupAuth} from '../server/auth.js'
import {purchaseBox} from '../server/rewards.js'
import {FLATS,PRICE} from '../shared/housing.js'
import {TIERS} from '../shared/skins.js'
import {levelForXp,MAX_XP,unlockedRewards} from '../shared/levels.js'

const uri=process.env.MONGO_TEST_URI
const integration={skip:!uri&&'Requiere MongoDB de prueba.',timeout:20000}
const now=Date.now()

async function fixture(t){
 const client=new MongoClient(uri)
 const db=client.db('housing_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{
  try{await db.dropDatabase()}finally{await client.close()}
 })
 const users=db.collection('users')
 const {housing}=setupPublicRewards(db)
 return {db,users,housing}
}

test('Rechazar permite repetir y conserva el récord. Reservar es definitivo y cobra solo una vez',integration,async t=>{
 const {db,users,housing}=await fixture(t)
 const _id=new ObjectId(),id=_id.toHexString()
 await users.insertOne({_id,coins:99,xp:370})
 const flat='primero B',token=randomUUID()
 assert.deepEqual(await housing(id,now,token,40000,flat,true),{error:'funds',wallet:99})
 assert.deepEqual(await users.findOne({_id}),{_id,coins:99,xp:370})
 const refusal=await housing(id,now,token,40000,flat,false)
 assert.deepEqual(refusal,{kind:'housing',paid:false,flat,coins:0,xp:80,level:levelForXp(450),elapsed:40000,
  runs:1,best:40000,first:true,wallet:99})
 assert.deepEqual(await housing(id,now+1,token,40000,flat,false),refusal)
 for(let i=1;i<=32;i++)await housing(id,now+i,randomUUID(),40000+i,FLATS[i%FLATS.length],false)
 await users.updateOne({_id},{$inc:{coins:1}})
 const final=randomUUID()
 await assert.rejects(housing(id,now+99,final,48000,'tercero C',true),/inválido/)
 assert.equal((await users.findOne({_id})).coins,100)
 const attempts=await Promise.all(Array.from({length:5},()=>housing(id,now+100,final,48000,'tercero A',true)))
 for(const result of attempts)assert.deepEqual(result,{kind:'housing',paid:true,flat:'tercero A',coins:-100,xp:0,
  level:levelForXp(450),elapsed:48000,runs:34,best:40000,first:false,wallet:0})
 const restart=setupPublicRewards(db)
 assert.deepEqual(await restart.housing(id,now+200,randomUUID(),20000,flat,false),
  {error:'reserved',flat:'tercero A',wallet:0})
 const user=await users.findOne({_id})
 assert.equal(user.xp,450)
 assert.equal(user.coins,0)
 assert.equal(user.missions.housing.receipts.length,32)
 assert.equal(user.missions.housing.bestAt,now)
 assert.deepEqual(user.housingReservation,{mode:'public',token:final,flat:'tercero A',at:now+100})
})

test('La tienda y la reserva no pueden gastar dos veces un mismo saldo',integration,async t=>{
 const {users,housing}=await fixture(t)
 const _id=new ObjectId(),id=_id.toHexString()
 await users.insertOne({_id,coins:PRICE})
 const [game,shop]=await Promise.all([
  housing(id,now,randomUUID(),22222,FLATS[0],true),
  purchaseBox(users,_id,{tier:0,version:0,orderId:randomUUID().replaceAll('-','')},{coins:1})
 ])
 assert.equal([game.paid,shop.reward].filter(Boolean).length,1)
 const user=await users.findOne({_id})
 assert.equal(user.coins,shop.reward?PRICE-TIERS[0].price:0)
 assert.equal(!!user.housingReservation,!shop.reward)
 assert.equal(!!user.missions,!!game.paid)
 assert.equal(user.xp??0,game.paid?80:0)
})

test('La reserva es por cuenta, sobrevive al reingreso y el perfil no publica el recibo',integration,async t=>{
 const {db,users,housing}=await fixture(t)
 const app=express(),auth=await setupAuth(app,db)
 const server=app.listen(0,'127.0.0.1')
 t.after(()=>new Promise(resolve=>server.close(resolve)))
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port+'/api/'
 const credentials={name:'Inquilino',password:randomUUID()}
 const signIn=path=>fetch(url+path,{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify(credentials)})
 const registration=await signIn('register')
 const {user}=await registration.json()
 const cookie=registration.headers.get('set-cookie').split(';')[0]
 const _id=new ObjectId(user.id)
 await users.updateOne({_id},{$set:{coins:250}})
 const attempts=await Promise.all(FLATS.map(flat=>housing(user.id,now,randomUUID(),25000,flat,true)))
 assert.equal(attempts.filter(r=>r.paid).length,1)
 assert.equal(attempts.filter(r=>r.error==='reserved').length,FLATS.length-1)
 const {flat,xp,level}=attempts.find(r=>r.paid)
 assert.equal(xp,80)
 assert.equal(level,levelForXp(80))
 const reservation={flat,at:now,mode:'public'}
 const me=await (await fetch(url+'me',{headers:{cookie}})).json()
 assert.equal(me.user.coins,150)
 assert.equal(me.user.xp,80)
 assert.equal(me.user.level,level)
 for(const {field,id} of unlockedRewards({from:1,level}))if(field==='skin')assert.equal(me.user.skinCounts[id],1)
 assert.deepEqual(me.user.housingReservation,reservation)
 assert.deepEqual((await auth.identify({headers:{cookie}},{forMatch:true})).housingReservation,reservation)
 assert.deepEqual((await (await signIn('login')).json()).user.housingReservation,reservation)
 const other=new ObjectId()
 await users.insertOne({_id:other,normalized:'otro',coins:100})
 assert.equal((await housing(other.toHexString(),now,randomUUID(),18000,flat,true)).paid,true)
})

test('Los reintentos de vivienda y otra misión simultánea no duplican ni pierden XP o aspectos',integration,async t=>{
 const {db,users,housing}=await fixture(t)
 const _id=new ObjectId(),id=_id.toHexString(),token=randomUUID()
 await users.insertOne({_id,coins:110})
 const decline=()=>housing(id,now,token,40000,FLATS[0],false)
 const [a,b]=await Promise.all([decline(),decline(),setupPublicRewards(db).forage(id,now,randomUUID(),60000)])
 assert.equal(a.xp,80)
 assert.equal(a.level,b.level)
 const user=await users.findOne({_id})
 assert.equal(user.xp,160)
 assert.equal(user.coins,120)
 assert.equal(user.missions.housing.runs,1)
 for(const {field,id} of unlockedRewards({from:1,level:levelForXp(160)}))
  if(field==='skin')assert.equal(user.skinCounts[id],1)
 const top=new ObjectId()
 await users.insertOne({_id:top,xp:MAX_XP-5})
 const capped=await housing(top.toHexString(),now,randomUUID(),40000,FLATS[0],false)
 assert.equal(capped.xp,5)
 assert.equal(capped.level,levelForXp(MAX_XP))
})

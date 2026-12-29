import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import express from 'express'
import {MongoClient,ObjectId} from 'mongodb'
import {setupPublicRewards} from '../server/publicRewards.js'
import {setupAuth} from '../server/auth.js'
import {setupHistory} from '../server/history.js'
import {setupPanelStats} from '../server/panelStats.js'
import {publicMissions,soloMissionKinds} from '../server/wineProgress.js'
import {purchaseBox} from '../server/rewards.js'
import {PRICE,WAIT} from '../shared/sphinx.js'
import {MAX_XP,levelForXp} from '../shared/levels.js'
import {TIERS} from '../shared/skins.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const at=Date.parse('2026-03-28T15:00:00+01:00'),now=at+WAIT,flat='segundo B'
const reservation={flat,at,mode:'public'}
function fixture(t){
 const client=new MongoClient(uri)
 const db=client.db('sphinx_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{
  try{await db.dropDatabase()}finally{await client.close()}
 })
 return {db,users:db.collection('users'),...setupPublicRewards(db)}
}

test('A peso de oro · 24 horas reales y una reserva válida, aunque ya conste un final de vivienda',integration,async t=>{
 const {users,sphinx}=fixture(t),_id=new ObjectId(),id=String(_id)
 assert.equal(WAIT,86400000)
 assert.equal(PRICE,1000)
 assert.ok(publicMissions.includes('sphinx')&&!soloMissionKinds.includes('sphinx'))
 await users.insertOne({_id,coins:PRICE,missions:{housing:{runs:2}}})
 const finish=(time,pay=true)=>sphinx(id,time,randomUUID(),65000,pay)
 for(const home of [null,{flat},{at},{flat:'ático',at},{flat,at,mode:'solo'},{flat,at:String(at)}]){
  await users.updateOne({_id},{$set:{housingReservation:home}})
  for(const pay of [false,true])assert.equal((await finish(now,pay)).error,'locked')
 }
 await users.updateOne({_id},{$set:{housingReservation:{flat,at}}})
 await assert.rejects(finish(now,'sí'),/inválido/)
 assert.equal((await finish(now-1)).error,'locked')
 const before=await users.findOne({_id})
 assert.equal(before.coins,PRICE)
 assert.ok(!before.missions.sphinx&&!before.sphinxPaid)
 const result=await finish(now)
 assert.deepEqual(result,{kind:'sphinx',flat,paid:true,coins:-PRICE,wallet:0,xp:80,
  level:levelForXp(80),first:true,runs:1,elapsed:65000,best:65000})
})

test('A peso de oro · rechazar es gratis y se puede repetir. Pagar cierra el encargo sin cambiar el piso',integration,async t=>{
 const {db,users,sphinx}=fixture(t),_id=new ObjectId(),id=String(_id)
 const home={...reservation,token:randomUUID()},token=randomUUID()
 await users.insertOne({_id,coins:PRICE-1,housingReservation:home})
 assert.deepEqual(await sphinx(id,now,token,71000,true),{error:'funds',wallet:PRICE-1})
 const refusal=await sphinx(id,now,token,71000,false)
 assert.equal(refusal.flat,flat)
 assert.equal(refusal.paid,false)
 assert.equal(refusal.xp,80)
 assert.equal(refusal.coins,0)
 assert.equal(refusal.wallet,PRICE-1)
 assert.deepEqual(await sphinx(id,now+1,token,71000,false),refusal)
 for(let i=1;i<=32;i++)assert.equal((await sphinx(id,now+i,randomUUID(),71000+i,false)).xp,0)
 await users.updateOne({_id},{$inc:{coins:1}})
 const final=randomUUID()
 const attempts=await Promise.all(Array.from({length:5},()=>sphinx(id,now+100,final,73000,true)))
 for(const result of attempts){
  assert.deepEqual(result,{kind:'sphinx',flat,paid:true,coins:-PRICE,wallet:0,xp:0,
   level:levelForXp(80),first:false,runs:34,elapsed:73000,best:71000})
 }
 const restart=setupPublicRewards(db)
 for(const pay of [false,true])assert.equal((await restart.sphinx(id,now+200,randomUUID(),20,pay)).error,'completed')
 const user=await users.findOne({_id})
 assert.deepEqual(user.housingReservation,home)
 assert.equal(user.sphinxPaid,true)
 assert.equal(user.coins,0)
 assert.equal(user.xp,80)
 assert.equal(user.missions.sphinx.bestAt,now)
 assert.equal(user.missions.sphinx.receipts.length,32)
 assert.equal(user.missions.sphinx.runs,34)
})

test('A peso de oro · dos recibos no pueden cobrar dos veces y la tienda no puede gastar el mismo saldo',integration,async t=>{
 const {users,sphinx}=fixture(t),_id=new ObjectId()
 await users.insertOne({_id,coins:2*PRICE,xp:MAX_XP-3,housingReservation:reservation})
 const results=await Promise.all([0,1].map(()=>sphinx(String(_id),now,randomUUID(),80000,true)))
 assert.equal(results.find(r=>r.paid).xp,3)
 assert.equal(results.filter(r=>r.error==='completed').length,1)
 const saved=await users.findOne({_id})
 assert.equal(saved.coins,PRICE)
 assert.equal(saved.missions.sphinx.runs,1)
 const second=new ObjectId()
 await users.insertOne({_id:second,coins:PRICE,housingReservation:reservation})
 const [game,shop]=await Promise.all([
  sphinx(String(second),now,randomUUID(),82000,true),
  purchaseBox(users,second,{tier:0,version:0,orderId:randomUUID().replaceAll('-','')},{coins:1})
 ])
 assert.equal([game.paid,shop.reward].filter(Boolean).length,1)
 const user=await users.findOne({_id:second})
 assert.equal(user.coins,shop.reward?PRICE-TIERS[0].price:0)
 assert.equal(!!user.sphinxPaid,!!game.paid)
 assert.equal(user.xp??0,game.paid?80:0)
})

test('A peso de oro · el perfil, las fechas y el panel distinguen la reserva del pago posterior sin publicar recibos',integration,async t=>{
 const {db,users,housing,sphinx}=fixture(t)
 const now=Date.now()-120000,at=now-WAIT
 const app=express(),auth=await setupAuth(app,db),panel=setupPanelStats(db)
 await setupHistory(app,db,auth)
 const server=app.listen(0,'127.0.0.1')
 t.after(()=>new Promise(resolve=>server.close(resolve)))
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port+'/api/'
 const register=async name=>{
  const res=await fetch(url+'register',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({name,password:randomUUID()})})
  const {user}=await res.json()
  return {id:user.id,headers:{cookie:res.headers.get('set-cookie').split(';')[0]}}
 }
 const {id,headers}=await register('Vecina'),_id=new ObjectId(id)
 await users.updateOne({_id},{$set:{coins:PRICE+100}})
 const homeToken=randomUUID(),payToken=randomUUID()
 await housing(id,at,homeToken,45000,flat,true)
 const login=()=>auth.identify({headers},{forMatch:true})
 assert.ok(!(await login()).sphinxPaid)
 assert.ok((await panel.detail(id)).missions.public.sphinx.eligible)
 await sphinx(id,now,randomUUID(),78000,false)
 assert.ok(!(await login()).sphinxPaid)
 await sphinx(id,now+120000,payToken,64000,true)
 const me=(await (await fetch(url+'me',{headers})).json()).user
 for(const user of [me,await login()]){
  assert.equal(user.sphinxPaid,true)
  assert.deepEqual(user.housingReservation,{flat,at,mode:'public'})
 }
 const history=async headers=>(await (await fetch(url+'history/missions',{headers})).json()).missions
 const missions=await history(headers)
 assert.deepEqual(missions.sphinx,{
  runs:2,best:64000,bestAt:now+120000,recent:[
   {at:now+120000,elapsed:64000,flat,paid:true,xp:0,coins:-PRICE},
   {at:now,elapsed:78000,flat,paid:false,xp:80,coins:0}
  ]
 })
 assert.equal(missions.housing.runs,1)
 assert.equal((await history((await register('Vecino')).headers)).sphinx,undefined)
 const report=await panel.detail(id)
 assert.deepEqual(report.missions.public.sphinx,{...missions.sphinx,eligible:false})
 assert.equal(report.missions.solo.sphinx,undefined)
 assert.equal(report.player.modes.public.missions,3)
 for(const token of [homeToken,payToken])assert.ok(!JSON.stringify([me,missions,report]).includes(token))
})
